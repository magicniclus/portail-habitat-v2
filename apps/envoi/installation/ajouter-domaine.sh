#!/usr/bin/env bash
# Ajoute un domaine d'envoi au serveur (D97) : clé DKIM (sélecteur « portail »), réception des
# retours, et affiche les enregistrements DNS à créer chez le registraire.
# Usage : ajouter-domaine.sh <domaine>      ex. ajouter-domaine.sh portailtravaux-pro.fr
# Rejouable : une clé existante est gardée (la changer casserait la signature publiée).
set -euo pipefail

DOMAINE="$(echo "${1:?domaine manquant}" | tr '[:upper:]' '[:lower:]')"
CLE="/etc/envoi/dkim/${DOMAINE}.pem"
NOM="$(postconf -h myhostname)"
IP="$(curl -4 -fsS https://api.ipify.org)"

if [ ! -f "$CLE" ]; then
  openssl genrsa -out "$CLE" 2048 2>/dev/null
fi
chown envoi:envoi "$CLE" && chmod 600 "$CLE"

grep -qx "$DOMAINE" /etc/envoi/domaines 2>/dev/null || echo "$DOMAINE" >> /etc/envoi/domaines
postconf -e "mydestination = ${NOM}, localhost, $(paste -sd, /etc/envoi/domaines | sed 's/,/, /g')"
systemctl reload postfix

PUBLIQUE="$(openssl rsa -in "$CLE" -pubout -outform der 2>/dev/null | openssl base64 -A)"

cat <<EOF

Enregistrements DNS à créer pour ${DOMAINE} :

  Type  Nom                              Valeur
  A     ${NOM}                 ${IP}      (une seule fois, pour le serveur)
  MX    ${DOMAINE}             10 ${NOM}
  TXT   ${DOMAINE}             v=spf1 ip4:${IP} -all
  TXT   portail._domainkey.${DOMAINE}   v=DKIM1; k=rsa; p=${PUBLIQUE}
  TXT   _dmarc.${DOMAINE}      v=DMARC1; p=quarantine; rua=mailto:dmarc@${DOMAINE}

Puis, chez l'hébergeur du serveur, le DNS inverse (rDNS / PTR) de ${IP} : ${NOM}
EOF
