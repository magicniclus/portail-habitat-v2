# Portail Travaux — règles du projet

> Claude Code relit ce fichier à chaque session : il doit rester court. Il décrit le projet tel qu'il est fait (état au 19/11/2026).

## Stack
Next.js 16 (App Router, `proxy.ts`, TypeScript 6 strict) · monorepo pnpm + turbo · Firebase (Auth, Firestore `eur3`, Storage et Functions v2 `europe-west1`, App Check) · Stripe Billing + Checkout · Resend + React Email · Zod · Tailwind · `@phosphor-icons/react` · Vitest · Playwright · pnpm.

## Commandes
- `pnpm dev` : Next.js + émulateurs Firebase
- `pnpm test` : Vitest (logique + règles Firestore sur émulateur)
- `pnpm typecheck`, `pnpm lint`
- `pnpm seed` : jeu de données de test (refuse de tourner hors émulateur ou staging)
- `pnpm test:unit` : tests sans émulateur ; `pnpm knip` (code mort) et `pnpm format` font partie des vérifications
- `pnpm e2e` : Playwright (particuliers) ; `pnpm e2e:pro` : Playwright de l'espace pro (avec jeu de test)

## Où trouver quoi (lire seulement la section utile)
- **Point d'entrée : `docs/PLAN_DEV.md`** (carte des documents, ordre des lots, maquettes → routes, liste de contrôle avant production)
- Écrans, routes, tokens : `docs/README.md`
- Décisions (outils, légal, prix) : `docs/DECISIONS.md` — ne jamais trancher seul une ligne ⏳, la signaler
- Critères de fin par écran : `docs/ACCEPTANCE.md` (un test Playwright par identifiant)
- Performance, migrations, supervision, feature flags : `docs/EXPLOITATION.md`
- Données à importer (seed, cas de test) : `docs/data/*.json`
- Organisation du code, composants, factorisation : `docs/ARCHITECTURE.md`
- Données, index, règles de sécurité : `docs/DATABASE.md` (**fait foi**)
- Comptes, entreprises, équipes, simulation : `docs/COMPTES.md` (prime sur DATABASE §2–3)
- Catalogue des 112 prestations estimables : `docs/data/prestations-catalogue.json` + `docs/data/prestations.json`
- **Mobile d'abord** : `docs/MOBILE.md` s'applique à chaque écran (conception à 390 px, cibles 44 px, champs 16 px, select natifs, feuilles du bas, tests iPhone/Pixel)
- Nombre de demandes affiché aux artisans : `docs/STATS_DEMANDES.md`
- Vocabulaire : jamais « lead » dans l'interface (demandes, mise en relation, appels d'offres)
- Recherche « Quel est votre projet ? » : `docs/RECHERCHE.md` + `docs/data/recherche-intentions.json`
- Parcours en plusieurs étapes et reprise : `docs/REPRISE_PARCOURS.md`
- Emails, SMS, notifications : `docs/EMAILS.md` (tout envoi passe par `notifier()`)
- **Devis et factures** (gratuit) : `docs/DATABASE.md` §8 bis-ter — mentions obligatoires vérifiées par `verifierMentions()` côté client ET serveur ; PDF uniquement téléchargeable ; facturation électronique (Factur-X) : D62 ⏳
- **Navigation espace artisan** : outils dans la barre latérale, « Mon compte » épinglé en bas (onglets Profil · Équipe · Abonnement · Aide)
- **Offres, prix, droits, paiements : `docs/PAIEMENTS.md` (fait foi ; aucun prix avant l'inscription)**
- Stripe, Functions, SEO, RGPD : `docs/INTEGRATIONS.md`
- Back-office : `docs/ADMIN.md` · Algorithme : `docs/MATCHING.md` · Demandes partenaires : `docs/IMPORT_LEADS.md` (contrat du webhook) + `docs/DATABASE.md` §4 bis
- Conversion et séquences d'emails : `docs/CONVERSION.md` · Comportement des visiteurs : `docs/COMPORTEMENT.md` · Assistant IA : `docs/IA_ADMIN.md`
- **Site internet artisan** : `docs/SITE_INTERNET.md` · **IA du site** (création, composants, textes, monétisation Site Pro) : `docs/IA_SITE.md` — l'IA ne renvoie que des opérations validées, jamais de HTML, et ne publie jamais
- **Blog artisan** : `docs/BLOG.md` (un blog par artisan, quotas IA 5/15, mode autonome en un clic, pilote automatique, mentions légales lues depuis les paramètres de devis)
- **Fonction payante cliquée** : toujours la fenêtre d'offre (PAIEMENTS §4), puis Stripe Checkout directement (CGV acceptées chez Stripe) ; jamais d'activation sans paiement
- **Coûts** : `docs/COUTS.md` (règles d'économie à respecter dans tout le code)
- Maquettes : `docs/designs/*.dc.html` (références visuelles ; la logique de `renderVals()` et les constantes s'extraient dans `packages/core/`)
- Avancement et décisions : `docs/AVANCEMENT.md` (journal détaillé, à mettre à jour à la fin de chaque lot) et `docs/PROGRESSION.md` (résumé par lot)

## Architecture (détail : `docs/ARCHITECTURE.md`, à suivre strictement)
```
apps/web            Next.js : routes + assemblage des features
apps/functions      Cloud Functions
packages/core       logique métier pure + schémas Zod + constantes + formats (partagé partout)
packages/ui         tokens + primitives + patterns + layouts (Storybook, 4 thèmes)
packages/emails     modèles React Email (tokens de ui, formats de core)
packages/firebase   chemins, convertisseurs Zod, repositories
packages/config     tsconfig, eslint, tailwind, vitest partagés
```
- Dépendances à sens unique, vérifiées par eslint-plugin-boundaries : `core` n'importe rien ; `ui` ignore Firebase ; les apps assemblent
- Un composant = une version pour les 4 thèmes (variables CSS via `data-theme`), variantes avec `cva`, accessibilité via Radix
- Aucun hex, aucun nom de collection, aucun libellé de statut, aucun formatage de prix en dur hors de leur paquet
- Toute écriture passe par l'enveloppe `action()` / `callable()` (schéma, permission, rate limit, audit, idempotence)
- Factoriser à la troisième répétition au plus tard ; composant > 200 lignes = à découper

## Règles non négociables
1. Montants en **centimes entiers**. Jamais de `float` pour de l'argent.
2. Toute entrée passe par un **schéma Zod** de `packages/core/src/schemas`, côté client **et** côté serveur.
3. Les prix (simulateur, demandes, diagnostic) sont **recalculés côté serveur** ; la valeur du client est ignorée.
4. `droits` (offre, options) et `siegesMax` : écrits **uniquement** par le webhook Stripe.
5. Écritures sensibles (demandes, avis, crédits, membres, prix) : **Function ou Server Action uniquement**, en transaction, avec vérification `peut()` et `auditLog` si admin.
6. Règles Firestore : tout est refusé par défaut, **chaque règle a son test**.
7. Aucune saisie de carte dans notre UI : Stripe Checkout et Customer Portal.
8. Données personnelles jamais dans `artisansPublic`, dans les logs ni dans les URL.
9. Accessibilité : cibles de 44 px, focus visible, labels, contraste AA, `prefers-reduced-motion`.

## Façon de travailler
- Commandes : `/nouveau-lot N`, `/fin-lot`, `/relecture`, `/nouveau-composant`, `/bug`, `/maquette`, `/duplication`, `/reprise`, `/decision`
- Commence chaque lot par un **plan** ; n'écris pas de code avant validation.
- Logique métier : **tests d'abord**, puis implémentation.
- Ne pas ajouter de dépendance, changer le modèle de données ou une règle de sécurité **sans le signaler** dans le plan.
- Un lot = une branche `lot-XX-nom` = des commits atomiques en français (`feat(simulateur): …`).
- Un lot est terminé quand `pnpm typecheck && pnpm lint && pnpm knip && pnpm test` passent et que les écrans correspondent aux maquettes.
- En cas de doute sur une règle métier : **demander**, ne pas inventer.

## Suivi et reprise
- À la fin de chaque lot (et avant toute pause longue) : mets à jour `docs/PROGRESSION.md` (statut, date, tests passés, ce qui reste), puis commite.
- Commits petits et fréquents : une fonctionnalité qui passe ses tests = un commit. Une session interrompue ne doit jamais perdre plus d'une heure de travail.
- Ne déploie jamais en production sans le « go » explicite du propriétaire.

- **Landings par outil** : `docs/LANDINGS.md` (gabarit `Landing Outil`, source enregistrée sur le compte, onboarding selon la source ; jamais d'avis fictif ni de chiffre non sourcé en production)
- **Studio vidéo (admin)** : `docs/STUDIO.md` (Claude ne produit qu'un plan de montage validé ; captures sur copie isolée, jamais dans le vrai annuaire ; robot de rendu `apps/studio` sur Cloud Run)
- **Projets à chiffrer** (landing `/pro/projets`, propositions, 5 % à la signature sur ce canal seulement) : `docs/PROJETS.md` (D95)
- **Prospection des entreprises** (fiches à revendiquer, emails) : `docs/PROSPECTION.md` — interrupteur livré sur arrêt, **seul le propriétaire l'allume**, jamais Claude ; aucun envoi hors émulateur
- **Domaines / DNS / HTTPS** : `docs/DOMAINES.md` (sous-domaine gratuit, achat OVH au nom de l'artisan, connexion domaine existant, vérification, valeurs DNS lues depuis l'API Vercel)

## Règles locales (conservées de l'ancien CLAUDE.md, priment en cas de conflit)
- Stack réelle du dépôt : **Next.js 16** (avec `proxy.ts`), **TypeScript 6** strict, monorepo pnpm + turbo (`apps/*`, `packages/*`).
- Commandes complètes : `pnpm dev` demande Java (émulateurs) ; `pnpm test:unit` lance les tests sans émulateur ; `pnpm knip` et `pnpm format` font partie des vérifications.
- Schémas Zod dans `packages/core/src/schemas` (et non `lib/schemas`) ; `z` s'importe de `@ph/core/zod` (messages en français), jamais de `zod`.
- La logique de `renderVals()` et les constantes des maquettes s'extraient dans `packages/core/` (et non `lib/`).
- Branche : en session web, la branche imposée par la session.
- Suivi : `docs/AVANCEMENT.md` reste le seul fichier de suivi détaillé (lots 0 à 15 ; le lot 15 « Plans » est en recette, rien en production) ; `docs/PROGRESSION.md` est tenu à jour en résumé.
