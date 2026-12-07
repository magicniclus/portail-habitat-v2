# Prospection des entreprises du bâtiment

> Objectif : 4 000 artisans avec une fiche validée (reprise par l'artisan) en 12 mois, France entière.
> État au 07/12/2026 : construit et testé sur émulateur, **rien en production, rien d'envoyé**.

## 1. Règle de lancement (ne se négocie pas)
- La machine est livrée **éteinte**. L'interrupteur est dans l'admin (`/admin/prospection`), sur « arrêt » par défaut.
- Tant qu'il est sur arrêt, aucun email de prospection ne part vers une vraie entreprise, quoi qu'il arrive (tâche planifiée, relance, erreur, nouveau déploiement).
- **Seul le propriétaire l'allume** (permission `prospection.lancer`, rôle superadmin seulement, mot « LANCER » à taper, motif, audit). Toute personne qui pilote la conversion peut l'**arrêter**.
- Claude ne l'allume jamais, même pour tester : les tests passent par l'émulateur.
- La mise en ligne des fiches publiques a son propre réglage, fermé par défaut lui aussi. Elle n'envoie rien à personne.

## 2. Ce que fait la machine
1. **Recenser** : scripts locaux (`pnpm prospection:*`) qui lisent les listes publiques et produisent `.prospection/entreprises.jsonl` (hors dépôt).
2. **Charger** : `pnpm prospection:charger` remplit `entreprisesProspect/{siret}` (rejouable, n'envoie rien).
3. **Mettre en ligne** : chaque matin, une vague de fiches « à revendiquer » (`/entreprises/{nom-commune-siret}`), sans téléphone, email ni adresse.
4. **Contacter** (interrupteur allumé seulement) : un email, une relance à 5 jours, une dernière 7 jours plus tard, puis plus rien.
5. **Rattacher** : quand l'entreprise s'inscrit, ses fiches à revendiquer renvoient vers sa vraie fiche et elle compte dans l'objectif.
6. **Mesurer** : tableau de bord dans l'admin.

## 3. Sources (toutes gratuites, Licence Ouverte 2.0)
| Source | Apporte | Script |
|---|---|---|
| Répertoire Sirene (Insee, fichier complet) | existence, nom, adresse, activité ; 1 144 514 établissements actifs et diffusibles du bâtiment et des métiers voisins (architectes, bureaux d'études, diagnostic) | `prospection:sirene` |
| Liste des entreprises RGE (ADEME) | email, téléphone, site, qualifications ; 58 248 entreprises | `prospection:rge` |
| Historique RGE (ADEME) | coordonnées des anciennes entreprises RGE (jamais présentées comme RGE) | `prospection:rge-historique`, puis `prospection:rge --historique` |
| API Recherche d'entreprises | fermeture et **opposition à la prospection** | `prospection:oppositions` |

`prospection:fusion` réunit le tout par SIRET : Sirene fait foi pour l'existence et l'identité, le RGE apporte les contacts.

Écartées d'office : entreprises fermées, diffusion partielle (pas de fiche du tout), SIRET invalide.
Jamais contactées, mais fiche publique possible : opposition à la prospection (28 % des entreprises RGE), email partagé par plusieurs entreprises, désabonnement, adresse en erreur.

## 4. Données (détail des champs : `packages/core/src/schemas/prospection.ts`)
- `entreprisesProspect/{siret}` : privée (lecture admin avec accès aux données personnelles, écriture serveur). Champs clés : `contact` (seul `contactable` autorise un envoi), `publication` (`attente` / `publiee` / `retiree`, priorité), `aContacterLe` (présent seulement si un email est dû), `sequence`, `artisanId`, `valideLe`.
- `config/prospection` : interrupteur (`actif`, `allumeLe`, `arretAuto`), plafond du jour, réglage de mise en ligne (`publication`).
- `prospectionStats/{jour}` et `prospectionStats/total` : compteurs (aucune donnée personnelle), dont la répartition par département et par métier.
- `sitemapsEntreprises/{n}` : adresses des fiches proposées aux moteurs, 5 000 par document.
- La vraie fiche `artisans/{id}` n'est créée que par l'inscription normale : aucun conflit avec `sirenIndex`.

## 5. Garde-fous des envois
- **Deux portes** : `notifier()` refuse de mettre en file tant que l'interrupteur n'est pas allumé ; chaque email est revérifié au moment de partir (interrupteur, plafond, taux, entreprise toujours contactable).
- **Plafond du jour** réglable, avec montée progressive (50 le premier jour, puis 100, 150, 250, 400, 600, 800, 1 000, 1 500, 2 000), réparti sur les heures de bureau, du lundi au vendredi.
- **Arrêt automatique** : plus de 3 % d'adresses en erreur ou 0,05 % de signalements sur 7 jours (10 erreurs ou 2 signalements à petit volume). Seul le propriétaire rallume.
- **Expéditeur à part** : `PROSPECTION_EMAIL_FROM` et `PROSPECTION_RESEND_API_KEY`, sur un domaine d'envoi distinct. Sans ces deux réglages, rien ne part.
- Désabonnement en un clic dans chaque email ; chaque email dit d'où vient l'adresse.
- Suppression de la fiche par l'entreprise depuis la page (effet immédiat, plus jamais contactée, pas recréée).

## 6. Fiches publiques et moteurs de recherche
- Fermé par défaut. Réglages : fiches par jour (5 000 au plus, quel que soit le réglage), départements ouverts, niveau proposé aux moteurs (0 aucune, 1 RGE, 2 + sociétés, 3 toutes).
- Ordre : RGE en cours de validité, puis sociétés, puis entrepreneurs individuels.
- Une fiche hors de son niveau est visible mais marquée « ne pas indexer » et absente des plans de site.
- Serveurs : page gardée en cache une semaine, plans de site une heure ; une lecture de la base par fiche et par semaine au plus.

## 7. Points ouverts (à trancher par le propriétaire, voir DECISIONS §9)
- D96 : validation juridique de la prospection par email (adresses personnelles du type gmail, entrepreneurs individuels, mentions).
- D97 : fournisseur d'envoi (les conditions de Resend interdisent l'email à froid).
- D98 : SMS « une demande près de chez vous » aux entreprises non inscrites (coût et cadre légal).
- D99 : ordre d'ouverture des départements.

## 8. Reste à faire
- Charger la liste complète en base de test et mesurer le coût réel.
- Oppositions à la prospection pour les entreprises hors RGE (environ 45 000 appels à l'API, une dizaine d'heures).
- Annuaire officiel des diagnostiqueurs (12 930 emails, sans SIRET : rapprochement à affiner).
- Recherche d'emails sur les sites des entreprises (outil maison).
- Nombre d'artisans ayant répondu à au moins un projet, à afficher à côté de l'objectif.
- Parcours Playwright de la fiche à revendiquer.
