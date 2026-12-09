#!/usr/bin/env bash
# Installation du serveur d'envoi de la prospection (D97) sur Ubuntu 24.04, en root, une seule fois.
# Usage : installer.sh <nom-du-serveur> <url-du-site> <email-du-proprietaire>
#   ex.   installer.sh envoi.portailtravaux-pro.fr https://www.portailtravaux.fr toi@exemple.fr
# Prérequis : dist/serveur.js et dist/retours.js copiés dans /opt/envoi/dist ; l'enregistrement DNS
# A de <nom-du-serveur> pointe déjà vers cette machine (pour le certificat HTTPS).
# Rejouable : ne régénère pas le jeton s'il existe.
set -euo pipefail

NOM="${1:?nom du serveur manquant}"
SITE="${2:?url du site manquante}"
PROPRIETAIRE="${3:?email du propriétaire manquant}"

export DEBIAN_FRONTEND=noninteractive
debconf-set-selections <<< "postfix postfix/main_mailer_type select Internet Site"
debconf-set-selections <<< "postfix postfix/mailname string ${NOM}"
apt-get update -q
apt-get install -y -q postfix curl ufw debian-keyring debian-archive-keyring apt-transport-https gnupg

# Node 22 (NodeSource) et Caddy (HTTPS automatique)
if ! command -v node >/dev/null || ! node -v | grep -q '^v22'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -q nodejs
fi
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q && apt-get install -y -q caddy
fi

# Utilisateur dédié, réglages et clés
id envoi >/dev/null 2>&1 || useradd --system --home /opt/envoi --shell /usr/sbin/nologin envoi
install -d -o envoi -g envoi -m 700 /etc/envoi /etc/envoi/dkim
if [ ! -f /etc/envoi/config.json ]; then
  JETON="$(openssl rand -hex 32)"
  printf '{"jeton":"%s","urlSite":"%s","port":8080,"dossierDkim":"/etc/envoi/dkim"}\n' "$JETON" "$SITE" > /etc/envoi/config.json
fi
chown envoi:envoi /etc/envoi/config.json && chmod 600 /etc/envoi/config.json
chown -R envoi:envoi /opt/envoi

# Postfix : remise sortante, réception des seuls retours pour nos domaines, aucun relais ouvert.
postconf -e "myhostname = ${NOM}" \
  "myorigin = ${NOM}" \
  "inet_interfaces = all" \
  "inet_protocols = ipv4" \
  "mynetworks = 127.0.0.0/8" \
  "smtpd_relay_restrictions = permit_mynetworks, reject_unauth_destination" \
  "recipient_delimiter = +" \
  "default_privs = envoi" \
  "smtp_tls_security_level = may" \
  "smtp_tls_loglevel = 1" \
  "maximal_queue_lifetime = 2d" \
  "bounce_queue_lifetime = 2d" \
  "smtp_destination_concurrency_limit = 2" \
  "smtp_destination_rate_delay = 1s" \
  "message_size_limit = 5242880" \
  "disable_vrfy_command = yes" \
  "smtpd_helo_required = yes"
[ -f /etc/envoi/domaines ] || : > /etc/envoi/domaines
postconf -e "mydestination = ${NOM}, localhost, $(paste -sd, /etc/envoi/domaines | sed 's/,/, /g')"

# Alias : retours vers le lecteur ; postmaster, abuse et rapports DMARC vers le propriétaire.
sed -i '/^\(rebond\|plainte\|postmaster\|abuse\|dmarc\|root\):/d' /etc/aliases
cat >> /etc/aliases <<EOF
rebond: "|/usr/bin/node /opt/envoi/dist/retours.js"
plainte: "|/usr/bin/node /opt/envoi/dist/retours.js"
postmaster: root
abuse: root
dmarc: root
root: ${PROPRIETAIRE}
EOF
newaliases
systemctl restart postfix

# Service d'envoi
cat > /etc/systemd/system/envoi.service <<'EOF'
[Unit]
Description=Serveur d'envoi de la prospection
After=network.target postfix.service

[Service]
User=envoi
ExecStart=/usr/bin/node /opt/envoi/dist/serveur.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ReadOnlyPaths=/etc/envoi /opt/envoi

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now envoi
systemctl restart envoi

# HTTPS (certificat Let's Encrypt automatique) devant le service local
cat > /etc/caddy/Caddyfile <<EOF
${NOM} {
  reverse_proxy 127.0.0.1:8080
}
EOF
systemctl reload caddy || systemctl restart caddy

# Pare-feu : SSH, SMTP (retours entrants), HTTP et HTTPS
ufw allow 22/tcp && ufw allow 25/tcp && ufw allow 80/tcp && ufw allow 443/tcp
ufw --force enable

echo
echo "Installation terminée."
echo "URL du serveur pour le site (PROSPECTION_ENVOI_URL) : https://${NOM}"
echo "Jeton (PROSPECTION_ENVOI_JETON) : dans /etc/envoi/config.json"
echo "Ajoutez ensuite chaque domaine d'envoi : ajouter-domaine.sh <domaine>"
