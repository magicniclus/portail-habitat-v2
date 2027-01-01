# Avancement — Portail Travaux

Produit au lot 0 (cadrage, 27/09/2026). Mis à jour à la fin de chaque lot, puis commité.
Légende : ⬜ à faire · 🟡 en cours · ✅ terminé (critères d'ACCEPTANCE verts) · ⏸ bloqué (raison dans Notes)

## 1. Lots

Suivi détaillé (ce fichier) ; `PROGRESSION.md`, fusionné ici au cadrage (ancien D43, aujourd'hui D76), existe de nouveau depuis le handoff du 13/10/2026 comme **résumé** (CLAUDE.md racine, « Règles locales »). En cas d'interruption, c'est ici qu'on regarde où on en est (prompt « Reprise » de PROMPT_CLAUDE_CODE.md).

**Numéros de décisions** : jusqu'au 09/10/2026 (§1 lignes 0 à 14, §2 à §23, début du journal), D40 à D50 désignent les **anciens numéros**, renumérotés le 13/10/2026 (D40 → D73, D41 → D74, D42 → D75, D43 → D76, D44 → D77, D45 → D78, D46 → D79, D47 → D80, D48 → D81, D49 → D82, D50 → D83 ; DECISIONS §6). À partir du §24, D40 à D72 sont les numéros actuels.

**Ordre des sections** : §1, puis les lots 1a à 14 (§6 à §23), puis le cadrage (§2 à §5), puis les ajouts depuis le 13/10/2026 (§24 à §31) ; les numéros d'origine sont gardés car d'autres documents y renvoient.

| Lot | Contenu | Statut | Terminé le | Tests | Notes |
|---|---|---|---|---|---|
| 0 | Cadrage | ✅ | 27/09/2026 | — | incohérences tranchées, documents corrigés (§2) |
| 1a | Socle technique : monorepo, outillage, CI, émulateurs | ✅ | 27/09/2026 | format, lint, types, Knip, 102 tests (dont règles sur émulateur), build, e2e | CI GitHub à confirmer au premier passage (§6) |
| 1b | Design system, composants, Storybook | ✅ | 27/09/2026 | 34 tests composants, catalogue 29 stories, e2e 44 (dont ERR-01/02, MOB-01 à 03), Lighthouse | D45 et D46 à valider (§7) |
| 2 | Données et sécurité | ✅ | 27/09/2026 | 172 tests core, 1 890 cas de règles Firestore, 272 cas Storage, 11 tests serveur (émulateur) | écarts de sécurité à relire (§8) |
| 3 | Logique métier pure | ✅ | 27/09/2026 | 3 324 tests core, couverture 100 % des lignes (99,8 % des instructions), pertinence 96,4 % au 1er rang | D47 et D48 à valider (§9) |
| 4 | Comptes, équipes, seed | ✅ | 27/09/2026 | 58 tests sur émulateur (COMPTES §10), 3 480 tests core, CI verte | notificateur provisoire jusqu'au lot 5 (§10) |
| 5 | Emails, SMS, notifications | ✅ | 28/09/2026 | 17 tests core, 156 tests emails, 18 tests Functions, 20 tests site, 20 tests sur émulateur | parcours Playwright + Mailpit reportés aux lots 8 et 10 (§11) |
| 6 | Pages publiques, SEO, cookies | ✅ | 28/09/2026 | ACC-01 à 04, DIA-05 (+ DIA-01 côté landing), 132 e2e (4 appareils), 57 tests site, 3 543 tests core, 2 tests sur émulateur | D49 à valider ; textes légaux et visuels à fournir (§12) |
| 7 | Recherche | ✅ | 28/09/2026 | RCH-01 à 08 (168 e2e sur 4 appareils), pertinence 96,4 % au 1er rang, tests API, Functions et émulateur | Typesense inactif tant que D4 n'est pas tranché et que les clés ne sont pas fournies (§13) |
| 8 | Parcours particuliers | ✅ | 28/09/2026 | SIM-01 à 10 (dont 01b, 06a à j), DIA-01 à 04 et 06, AVI-01 à 04, ESP-01 à 04 ; e2e sur 4 appareils, tests émulateur | Points à signaler : §14 |
| 9 | Annuaire, fiche publique | ✅ | 28/09/2026 | ANN-01 à 06, FIC-01 à 03 ; e2e sur 4 appareils, tests émulateur | Points à signaler : §15 |
| 10 | Espace artisan, équipes, PWA | ✅ | 29/09/2026 | CON-01 à 03, ACQ-01/02, ONB-01 à 04, 06, 06b, 07, PRO-01 à 03, PRO-07, EQU-01 à 04, INV-01 à 03, MOB-06 (installation ; push à vérifier en recette) ; 80 e2e espace pro sur émulateurs, service worker testé en unitaire | Points à signaler : §16 |
| 11 | Stripe (première version : Premium, Visibilité) | ✅ puis refait | 30/09/2026 | ACQ-03, PAY-01, PAY-02 (e2e sur émulateurs avec événements signés), webhook rejoué deux fois, Checkout, portail, catalogue et facturation testés sur émulateur avec un faux Stripe | Clés de test à fournir (docs/CLES.md) ; points à signaler : §17 |
| 12 | Matching, appels d'offres | ✅ | 02/10/2026 | PRO-04 à 06 (e2e sur émulateurs, mobile et ordinateur), course de 10 artisans sur la dernière place (émulateur), attribution, relances, déblocage, paiement par carte, scores de nuit sur émulateur ; 3 717 tests core (couverture des branches ≥ 95 %) | D50 (60 min d'avance Premium) ; points à signaler : §18 |
| 12b | Demandes partenaires | ✅ | 02/10/2026 | IMP-01 à 06 (émulateur + e2e IMP-06 sur 2 appareils), test de charge 200 demandes (chacune proposée en quelques secondes), 3 723 tests core | écrans admin au lot 13 ; points à signaler : §19 |
| 13 | Back-office | ✅ | 09/10/2026 | ADM-01 à 04, tableau de bord et file (e2e sur émulateurs) | 13a, 13b et 13c faits ; détail §20 ; reste : variantes B des pages (contenu à choisir) |
| 13b | Conversion, séquences | ✅ | 07/10/2026 | CONV-01 à 07 (émulateur), CONV-05 et 06 (e2e) ; 3 800 tests core | Moteur, codes, demandes offertes et écran faits ; reste et points à trancher : §21 |
| 13c | Comportement, IA | ✅ | 09/10/2026 | CMP-01 à 04, IA-01 à 07 (émulateur, faux modèle), e2e des écrans | 13c-1 à 13c-6 faits ; reste et points à trancher : §22 |
| 14 | Qualité, préparation de la mise en production | 🟡 | 09/10/2026 | ALL-02, 03, 06 (48 tests sur 4 appareils), en-têtes de sécurité, tâches planifiées (émulateur), migrations | détail §23 ; rien déployé |
| 11 (2026) | Paiements refaits selon PAIEMENTS.md (4 formules) | 🟡 | 14/10/2026 | PAY-01, 02, 05, 10 (e2e), PAY-03, 04, 08 (émulateur) | remplace la ligne 11 ci-dessus (Premium/Visibilité) ; détail et reste §24 |
| 10e | Landings par outil | ✅ | 14/10/2026 (ouvertes le 12/11/2026) | LAND-01 à 11 | §25 |
| 11b | Devis et factures | 🟡 | 14/10/2026, repris jusqu'au 09/11/2026 | DEV-01 à 07 | Factur-X : D62 ⏳ ; §26 et journal |
| 10b | Site internet artisan, domaines | 🟡 | 14/10/2026 → | SITE-02, 03, 07 à 13, DOM-02 à 04 (e2e) ; DOM-01, 06 à 08 (émulateur) | §27 et journal du 28/10 au 17/11 |
| 10c | IA du site | 🟡 | 16/10/2026 | SITE-IA-01 à 10 (sans clé IA) | essai réel avec la clé ; §28 |
| 10d | Blog | 🟡 | 16/10 et 17/10/2026 | BLOG-01 à 14 (sans clé IA ni DataForSEO) | §29, §30 |
| Studio | Studio vidéo de l'admin | 🟡 | 05/11 au 09/11/2026 | STUDIO-* (e2e), studio sur émulateur | robot à déployer, clés à créer ; journal du 05/11 au 09/11 |
| 15 | Plans (Dessin), éditeur 2D / 3D | 🟡 | 18/11 et 19/11/2026 | DES-01 à DES-48 sauf DES-45 (retiré) | 15a à 15j faits, 15k recette en cours ; §31 |

### Lot en cours
- Lot : **15k**, recette du lot 15 « Plans », fusionné dans la branche de développement le 19/11/2026 (§31). Aucune mise en production : le propriétaire teste d'abord.
- Restent ouverts aussi : 10b, 10c, 10d, 11, 11b, 14 et le Studio (voir le tableau et PROGRESSION.md).
- *Ancien contenu de cette rubrique (09/10/2026)* : lot 14 en cours, dernier lot terminé : 13.

## 6. Lot 1a — Socle technique (terminé le 27/09/2026)

**Fait**
- Monorepo pnpm 10 + Turborepo 2, Node 22 : `apps/web` (Next.js 16), `apps/functions` (Functions v2, `europe-west1`), `packages/core`, `packages/firebase`, `packages/config`. `packages/ui` arrive au lot 1b, `packages/emails` au lot 5.
- `@ph/core` : `format` (euros en centimes, dates Europe/Paris, relatif, téléphone E.164, SIREN/SIRET avec l'exception La Poste), `erreurs` (codes centralisés : message FR, statut HTTP, code callable), `resultat`, `enveloppe` (connexion → App Check → Zod → permission → débit → idempotence → traitement → audit ; une option dont la dépendance manque fait échouer le démarrage), `zod` (Zod configuré en français). 92 tests, couverture 100 % lignes, 99 % branches (seuil 95 %).
- `action()` (site, `apps/web/server/action.ts`) et `callable()` (Functions) branchés sur l'enveloppe ; Function `ping` vérifiée sur émulateur (succès et erreur de validation en français).
- `@ph/firebase/admin` : `appAdmin()` (émulateur, compte de service ou identifiants Google Cloud), `verifierJetonAppCheck()`.
- Firebase : `firebase.json`, `.firebaserc` (projet d'émulation `demo-portail-travaux`, alias dev/staging/prod), règles Firestore et Storage « tout refusé » avec leur test sur émulateur ; garde-fou qui refuse tout test Firebase hors émulateur local `demo-*`.
- ESLint 9 : boundaries (dépendances entre paquets), dépendances externes interdites par paquet, pas de couleur hexadécimale ni de `collection()` hors de leur paquet, pas d'import direct de `zod`. Vérifié avec des violations volontaires. Prettier, Knip.
- Sentry (site et Functions), inactif sans DSN. `/api/health`. `.env.example` complet.
- Playwright : projets iPhone 13, iPhone SE, Pixel 7, ordinateur ; test de fumée (sonde, langue, pas de défilement horizontal).
- CI GitHub Actions : format, lint, types, Knip, tests sous émulateurs, build ; e2e Chromium + WebKit.

**Vérifié dans cette session** : `pnpm format:check`, `lint`, `typecheck`, `knip`, `test` (sous émulateurs), `build` ; e2e sur Pixel 7 et ordinateur (seul Chromium est installé ici ; les projets iPhone tournent sur WebKit dans la CI).

**Reste / dettes connues**
- `pnpm dev` : le site et les Functions démarrent ; ici, l'interface web des émulateurs n'a pas pu être téléchargée (réseau du conteneur). À vérifier sur un poste : `pnpm dev`, puis http://localhost:4000.
- Premier passage de la CI GitHub à observer (téléchargement de WebKit, cache des émulateurs).
- Lot 2 : brancher `verifierPermission` (`peut()`), `limiterDebit`, `auditer` et `idempotence` sur Firestore ; lot 4 : `uid` depuis le cookie de session dans `action()`.
- Déploiement des Functions : `lib/index.js` est autonome (esbuild) ; le déploiement réel sera validé au lot 14.
- Lighthouse CI et build Storybook : lot 1b.

## 7. Lot 1b — Design system et composants (terminé le 27/09/2026)

**Fait**
- `@ph/ui/tokens` : source unique des 4 thèmes (rampes 100 → 900 des maquettes ; ardoise admin complétée en 800/900), neutres et ombres Broadsheet, statuts, Premium, rayons, polices, points de rupture. Génération de `themes.css` (`[data-theme]`) et du thème Tailwind 4 (`@theme`, palette par défaut désactivée) ; un test vérifie la synchronisation et les contrastes AA.
- Primitives : Logo (3 espaces + admin, version inversée), Button (`asChild`), IconButton, Chip, ChipGroup, Badge, StatusBadge, Field (libellé, aide, erreur reliés), Input (préréglages MOBILE §5 : tel, email, code postal, SIREN, code SMS…), Textarea, Select natif (`optgroup`), Checkbox, RadioCard, Skeleton.
- Patterns : Card composable, Stepper (barre de progression sous 640 px), Modal (feuille du bas sous 640 px, balayage pour fermer) et Sheet, ConfirmDialog (motif obligatoire), EmptyState, Banner, Combobox (ARIA 1.2), Toast (Radix), BottomNav, StickyActionBar (zones sûres iOS), PageErreur.
- Storybook 10 : les 4 thèmes côte à côte ou un seul, tailles 320 / 390 / 768 / 1280, extension a11y. Test « catalogue » Playwright sur le Storybook compilé : chaque story à 320 px, sans défilement horizontal, cibles ≥ 44 px, champs ≥ 16 px, axe avec contraste.
- Site : thème par espace (`(particuliers)`, `/pro`, `/diagnostic-immobilier`, `/admin`, ce dernier en `noindex`), posé aussi sur `<html>` pour les fenêtres ; `theme-color` et `viewport-fit=cover` par espace ; polices Source Sans 3 et Source Serif 4 italique (next/font).
- Pages d'erreur d'après la maquette : 404 par espace avec recherche et liens (ERR-01, code 404), 500 avec identifiant d'incident envoyé à Sentry en étiquette `incident` (ERR-02), page de maintenance et bascule `MAINTENANCE=1` dans `proxy.ts` (réécriture en 503, sauf `/admin` et `/api`).
- Tests : MOB-01 à 03 sur 5 pages, 4 appareils ; ERR-01 et ERR-02. `PW_CHROMIUM_SEUL=1` permet de lancer les projets iPhone sans WebKit.
- Performance : Sentry navigateur et pages d'erreur chargés à la demande (JavaScript initial de l'accueil passé de 226 à 154 Ko). Lighthouse CI mobile : performance ≥ 0,95, LCP ≤ 2 s, CLS ≤ 0,05, TBT ≤ 150 ms, accessibilité ≥ 0,95.
- CI : jobs « catalogue » (Storybook + Playwright) et « Lighthouse ».

**Écarts et décisions à valider**
- **D45** : les boutons principaux pro utilisent `#c94f0a` au lieu de `#e05a10` (contraste AA) ; ambre et or plus foncés pour le texte.
- **D46** : budget JavaScript initial irréaliste avec Next.js 16 (voir DECISIONS) ; seuil provisoire de 160 Ko en CI.
- Chips : 44 px de haut partout (MOB-02), au lieu d'environ 37 px dans les maquettes.
- ERR-03 : la maintenance se pilote par variable d'environnement ; le branchement sur `config/app.maintenance` se fera avec les feature flags (lot 2).

**Reste / dettes connues**
- Comparaison visuelle automatique aux maquettes (`/maquette`) : les `.dc.html` ne s'affichent pas en `file://` ; à outiller au lot 6 (serveur statique sur `docs/designs`).
- Layouts complets (PublicLayout, ProLayout avec sidebar, AdminLayout) : ils arrivent avec leurs écrans (lots 6, 10, 13), en réutilisant BottomNav, Sheet et Logo.

## 8. Lot 2 — Données et sécurité (terminé le 27/09/2026)

**Fait**
- `@ph/core/schemas` : un schéma Zod par collection et sous-collection de DATABASE §16 (registre `SCHEMAS`, test de couverture), `schemaVersion` partout, dates en `Date`, montants en centimes entiers, `artisansPublic`, `avis` et `iaRedactions` stricts (un champ privé en trop fait échouer l'écriture).
- `@ph/core/equipe` : `peut(membre, action, contexte)` (matrice COMPTES §4.1, collaborateur limité à ses métiers ou à ses demandes assignées, gérant sans pouvoir sur le propriétaire ni les gérants, surcharges jamais sur les actions du propriétaire). `@ph/core/admin` : permissions effectives (rôle + plus − moins, rôles personnalisés), codes de section des claims. `@ph/core/flags` : `flag(nom, sources)` avec surcharge par artisan.
- `firestore.rules` complet, `storage.rules`, 36 index composites, 14 TTL sur `expireLe`.
- Tests de règles : matrice de 118 cas Firestore et 17 cas Storage, chacun vérifié pour 16 profils (anonyme, particulier, propriétaire, gérant, collaborateur, comptable, membre suspendu, autre artisan, 6 rôles staff, impersonation) ; test dédié : les prix du référentiel sont illisibles côté client. Test de mutation fait : une règle affaiblie fait échouer la matrice.
- `@ph/firebase` : `chemins` (seul endroit qui nomme les collections), conversion Timestamp/GeoPoint, convertisseur et dépôt validés par Zod, `dependancesEnveloppe` (permission via `membres` ou `admins`, limite de débit en transaction, audit, idempotence 24 h), branchés dans `action()` et `callable()`.

**Écarts de sécurité par rapport à DATABASE §12 (appliqués, à relire)**
1. **Avis** : un avis publié est lisible par tous et les règles ne masquent aucun champ. L'email, l'uid et l'empreinte IP de l'auteur passent donc dans `avis/{id}/prive/auteur` (modération avec droit aux données personnelles).
2. Lecture par l'équipe interne **par section** (`lit('dem')`, `lit('art')`, `lit('ao')`…) au lieu de « tout staff ».
3. Profils `users` et consentements : lisibles par le staff seulement avec le droit aux données personnelles (`staff.pii`, absent pour le rôle `lecture`).
4. Téléphone retiré des champs modifiables par l'utilisateur (changement par Function avec vérification par code, comme l'email).
5. Réalisations non publiées : visibles de l'équipe seulement ; publication impossible sans l'autorisation du propriétaire du chantier.
6. Rayon d'intervention contrôlé (10 à 100 km) et date d'acceptation non falsifiable.
7. Consentements : horodatage serveur obligatoire, champs et types contrôlés.
8. Documents : chemin de stockage imposé, 10 Mo maximum. Écritures Storage vérifiées aussi sur le document `membres` (révocation immédiate).
9. Correction de `notesInternes` (`staff().r`) et ouverture en lecture de `referentiel/recherche/*` (intentions, métiers, synonymes).
10. Zone Storage `televersements/{uid}/` pour les photos d'avis et de demande (écrites par leur auteur, déplacées par Function).

**Écarts de modèle de données (DATABASE.md mis à jour)**
- Nouvelle collection `idempotence/{cle}` (TTL 24 h) pour l'enveloppe des actions.
- TTL toujours sur `expireLe` : un TTL sur `createdAt` ou `fenetreDebut`, comme le prévoyait §11, supprimerait les documents immédiatement.
- `demandes` et `dossiersDiag` sans TTL (anonymisation planifiée, §14).
- `referentiel/recherche/synonymes/global` (un document ne peut pas se trouver au chemin `referentiel/recherche/synonymes`).
- Points géographiques stockés en `GeoPoint`, manipulés en `{ latitude, longitude }`.

**Vérifications**
- Ici : `typecheck`, `lint`, `knip`, 172 tests core, 1 890 cas Firestore, 11 tests serveur sur émulateur, ping de bout en bout.
- Storage : 247 cas sur 255 passent ici. Les 8 restants (écritures qui relisent `membres` depuis Storage) échouent seulement dans ce conteneur, parce que `firebase-tools` y passe par le proxy réseau pour interroger Firestore. La CI GitHub les valide.

**Reste**
- `syncClaims` (claims `roles`, `ent`, `staff`) : lot 4.
- Migrations (`scripts/migrations`, curseur dans `migrations/{id}`) : dès la première évolution de schéma.
- Remote Config pour les valeurs globales des flags : branché avec le premier flag utilisé (lot 12).

## 9. Lot 3 — Logique métier pure (terminé le 27/09/2026)

**Méthode** : les cas attendus sont calculés **en exécutant le code des maquettes** dans un bac à sable Node (`packages/core/scripts/maquette.mjs`), puis le portage TypeScript doit les reproduire. Quand aucune maquette ne calcule le résultat (prix des appels d'offres, matching), les cas viennent d'une **implémentation de référence écrite séparément** à partir de la formule du document. `pnpm --filter @ph/core cas` régénère tous les fichiers `__tests__/*.cases.json`.

| Module (`@ph/core/…`) | Source | Cas |
|---|---|---|
| `simulateur` | `calculer()`, `coefRegion` de la maquette ; 9 formules + moteur générique des 103 prestations du catalogue ; prix passés en paramètre (`docs/data/prestations-prix-detaillees.json`) | 560 |
| `diagnostic` | Parcours Diagnostic (obligatoires, conseillés, validités, remise pack ; année de référence en paramètre, `docs/data/diagnostics-regles.json`) | 300 |
| `recherche` | `recherche-projets.js` porté à l'identique ; 411 requêtes étiquetées : **96,4 %** au 1er rang, 100 % dans le top 3, 17 exemples obligatoires | 554 + 411 |
| `parcours` | `migrer`, `valeursParDefaut`, `lisible`, champs des 112 prestations (`champsDuTarif`) ; brouillon strict, étape de reprise, arrivée avec paramètres | 260 |
| `stats` | `PH_DEMANDES.estimer` (Bordeaux ≈ 800, plombier 104, couvreur 28, Lozère 5) ; bascule vers le réel à 3 mois ; paramètres dans `docs/data/stats-demandes.json` | 204 |
| `leads` | DATABASE §5 : barème, Premium, crédits, promo ; barème initial `docs/data/bareme-appels-offres.json` | 120 |
| `annuaire` | `filtrer()` et `trier()` de la maquette, Premium en tête | 150 |
| `matching` | MATCHING §3 : filtres durs (raison consignée), score, sélection équitable, aiguillage D41, qualité de la demande ; config `docs/data/matching-config.json` | 600 + 40 populations |
| `referentiel` | `pnpm verifier:referentiel` : 112 prestations, 15 familles, 60 métiers, 137 intentions cohérents | — |

**Écarts assumés par rapport aux maquettes**
1. Recherche : bonus de correspondance exacte (libellé +8, mot-clé +4), mots vides « qui, que, quoi », mots-clés ajoutés (pompe à chaleur, fuite de toiture) pour passer de 93,9 % à 96,4 % au 1er rang (RECHERCHE.md mis à jour).
2. Reprise de parcours : la maquette enregistre la fourchette de prix dans le brouillon et l'affiche dans l'encart ; REPRISE_PARCOURS §3 l'interdit (aucun montant avant l'envoi des coordonnées). Le brouillon n'a donc pas de fourchette, et un brouillon contenant une clé inconnue (email, nom…) est rejeté.
3. Étape de reprise : la maquette reprend à l'étape enregistrée ; le code reprend à la première étape dont une réponse a disparu ou changé de bornes (SIM-06e), ou à l'étape 4 si le code postal est incomplet.

**Vérifications** : `typecheck`, `lint`, `knip`, `format`, 3 324 tests core (lignes 100 %, branches 97,4 %), tests de mutation sur la migration des réponses et la sélection du matching. Le test de pertinence calcule ses classements une seule fois (il dépassait 5 s en CI à côté des émulateurs).

**À valider** : D47 (compléments au barème des appels d'offres) et D48 (points non précisés du matching), appliqués en attendant.

**Reste** : branchement Firestore des moteurs (lots 4, 8, 9, 12) ; domaine RGE par prestation (lot 12b).

## 10. Lot 4 — Comptes, entreprises, équipes, jeu de données (terminé le 27/09/2026)

**Fait**
- `@ph/core/equipe` : claims (`ent` ne contient que les appartenances actives, 10 entreprises et 1 000 octets au maximum), répartition des sièges (suspension sans perte, propriétaire toujours actif), dernier propriétaire bloqué, email masqué. `@ph/core/entreprises` : contrôles de l'étape SIREN (fermée, hors bâtiment, récente, déjà inscrite). `@ph/core/geo` (geohash), `slugifier`, entrées Zod de toutes les opérations de compte.
- Enveloppe : écriture refusée en impersonation, mot de passe ressaisi depuis moins de 5 min et double authentification exigibles par option ; contexte tiré du jeton (`callable()`) ou du cookie de session (`action()`, vérifié avec révocation).
- Session : `POST/DELETE /api/session` (cookie httpOnly 14 j particuliers, 7 j pros, créé seulement après une connexion récente, contrôle de l'en-tête Origin).
- `@ph/firebase/comptes` : `finaliserOnboarding` (transaction + `sirenIndex`), invitations (jeton haché, même email vérifié, sièges revérifiés, 20 par jour), `modifierMembre`, `retirerMembre` (jetons révoqués, demandes désassignées), `quitterEntreprise`, `transfererPropriete` (2FA du destinataire, vérifiée après la permission), `appliquerSieges`, demandes d'accès, `supprimerMonCompte`, `fermerEntreprise`, `rattacherOuCreerParticulier`, `rechercherEntreprise` (API Recherche d'entreprises, cache 24 h), `synchroniserClaims`. Functions : callables, déclencheur `syncClaims`, expiration horaire des invitations.
- Jeu de données `pnpm seed` (déterministe, relançable) : 109 comptes dont les 5 fixes, 60 entreprises (tous plans et statuts), 5 équipes, une personne dans 2 entreprises, 200 demandes, 40 appels d'offres (auto, manuel, gratuit, promo), 300 avis, référentiel complet (prix séparés), 11 communes, invitation expirée, revendication en cours, SIREN en doublon. Chaque document est validé par son schéma. Refus hors émulateur ou préproduction.

**Écarts et changements du modèle (signalés)**
1. Nouveau statut de demande `appel_offres` (MATCHING [7] l'écrivait, le schéma ne l'avait pas) — DATABASE mis à jour.
2. Fiche créée par l'admin : `proprietaireUid` facultatif et `nbMembres` à 0 tant qu'elle n'est pas revendiquée (COMPTES §3.5).
3. Tarifs du catalogue stockés en objets dans `referentiel/prestations/prix` (Firestore refuse les tableaux imbriqués), conversion sans perte testée sur les 103 prestations.
4. `prive/facturation` n'est pas créé à l'onboarding (il exige un client Stripe) : créé par le lot 11.
5. Recherche d'entreprise : API Recherche d'entreprises seule ; l'appel Sirene INSEE (clé `INSEE_API_KEY`) n'apporte rien de plus pour ces contrôles, à ajouter si besoin.
6. Nouvelle dépendance de développement : `tsx` (exécution du script de seed).

**Reste**
- Emails réels (invitation, bienvenue, demande d'accès…) : notificateur provisoire qui trace sans données personnelles, remplacé par `notifier()` au lot 5.
- Revendications (`demanderRevendication`, `validerRevendication`), `adminCreerEntreprise`, `adminImpersonerLecture` : lot 13 (back-office).
- Parcours d'authentification côté navigateur (lien magique, Google, liaison, 2FA) : avec les écrans (lots 6, 8, 10). `/dev/comptes` non réalisé (non nécessaire, tout est testé sur émulateur).
- `matchingConfig` et `grillesTarifaires` : schémas à aligner sur MATCHING §2 et le barème (D47) au lot 12, puis ajout au seed.

## 11. Lot 5 — Emails, SMS et notifications (terminé le 28/09/2026)

**Fait**
- `@ph/core/notifications` : catalogue des **110 modèles** (EMAILS §4, catégorie, charte, SMS, in-app, différé, groupé) ; décisions de canal (sécurité et transactionnel jamais coupés, un email de sécurité passe une fois malgré la liste de blocage), heures calmes des SMS (21 h – 8 h, heure de Paris, sauf codes), limites de pression (1 email non transactionnel par jour, offres pro 2 par semaine et jamais le week-end), clé d'idempotence. *Le message du commit f65dd86 annonce 150 modèles par erreur : il y en a 110.*
- `@ph/emails` (React Email) : 16 blocs (les 14 de la documentation, plus `code` et `lien`), mise en page commune aux 4 chartes (couleurs issues des tokens, `couleursEmail` ajouté à `@ph/ui`), pied légal, préférences et désabonnement selon la catégorie, version texte générée. **41 modèles rédigés** (§4.1 à 4.3 et `reprise-simulateur`), 69 squelettes (sujet et données d'exemple) complétés dans leurs lots. Aperçu : `pnpm email:dev`.
- `@ph/firebase/notifications` : `notifier()` (une écriture `emails/{id}` par clé d'idempotence, préférences, liste de blocage, in-app, planification) ; **les secrets (liens magiques, jetons d'invitation) ne passent que par la tâche d'envoi**, jamais par Firestore ; suivi des statuts, 5 tentatives puis abandon et tâche de modération ; webhook (rebond définitif ou plainte → `suppressions`) ; désabonnement par catégorie ; jetons HMAC des liens.
- Functions : tâche Cloud Tasks `envoyerEnvoi` (10 envois/s, 5 tentatives), relances annulées si `encoreValable` est faux (onboarding, invitation, reprise, fiche incomplète), liens absolus avec `utm_campaign`, en-têtes `List-Unsubscribe` en un clic, liste blanche de staging ; fournisseurs Resend, Brevo (SMS) et capture Mailpit (`pnpm mailpit`, `EMAIL_CAPTURE=mailpit`). Callables `demanderLienConnexion`, `demanderReinitialisation`, `renvoyerVerificationEmail` : liens Firebase envoyés par `notifier()`, même réponse que l'adresse existe ou non, 5 envois par heure et par adresse.
- Site : `/api/resend/webhook` (signature Svix vérifiée, anti-rejeu 5 min), `/api/desabonnement` (POST RFC 8058 et lien), page `/preferences` sans connexion (jeton signé).
- Functions du lot 4 branchées sur `notifier()` : bienvenue, invitation (et relance J+3), invitation acceptée ou expirée, demande d'accès et réponse, rôle modifié, membre retiré, transfert de propriété, sièges suspendus, entreprise fermée.

**Nouvelles dépendances (signalées)** : `@react-email/components`, `@react-email/render`, `react`, `react-dom` (emails et Functions) ; en développement `react-email`, `@react-email/ui` (aperçu).

**Non fait ou non vérifié**
1. **Parcours Playwright + Mailpit** (inscription particulier, onboarding avec relance, invitation, mot de passe oublié) : ils exigent les écrans de connexion, d'inscription et d'équipe (lots 8 et 10). À écrire avec ces écrans ; Mailpit sera ajouté comme service de la CI à ce moment-là.
2. `pnpm email:dev` : configuré mais pas lancé ici (serveur local refusé dans ce conteneur).
3. `.env.example` : inaccessible depuis cette session ; variables à y ajouter : `MAILPIT_URL`, `EDITEUR_MENTION`, `NEXT_PUBLIC_SITE_URL` (liste complète dans EMAILS §9).
4. Regroupement 15 min des modèles « groupés » (`nouveau-message`) : branché avec la messagerie (lots 8 et 10).
5. Mention légale de l'éditeur (raison sociale, adresse) : valeur provisoire dans `EDITEUR_MENTION`, à fournir.

**Point de vigilance CI** : l'affichage principal de `/maintenance` mesuré à 2,55 s une fois (seuil provisoire 2,5 s, D46), passé aux exécutions suivantes ; à surveiller avec D46.

## 12. Lot 6 — Pages publiques, SEO, cookies (terminé le 28/09/2026)

**Fait**
- **Accueil particuliers** `/` : hero (formulaire projet + code postal + délai, chips « Projets populaires » qui remplissent le champ et fixent la prestation, ACC-02 ; envoi vers `/simulateur?prestation=&cp=&delai=`, ACC-03), métiers, comment ça marche, aperçu du simulateur, artisans, avis, inspirations, application, villes, bandeau artisan, FAQ, appel final. Chiffres lus dans `stats/public` (ACC-01) avec régénération horaire (ISR) ; sans document, les chiffres sont masqués. La recherche avec suggestions reste au lot 7.
- **En-tête public** commun (bandeau, navigation, bouton principal, menu plein écran Radix sous 1024 px avec `aria-expanded`, ACC-04) : nouveau pattern `MenuPleinEcran` dans `@ph/ui` ; pied de page commun.
- **Diagnostic immobilier** `/diagnostic-immobilier` (hero préremplissant le parcours `?motif&type&periode`, cartes, tableau, repères, tarifs, FAQ) et **11 pages communes** générées au build depuis `docs/data/communes.json` (DIA-05 : titre unique, liens vers les 10 autres ; commune inconnue → 404). Les tableaux deviennent des cartes sous 640 px.
- **Acquisition artisans** `/pro` : accroche, carte d'inscription (champs, métiers groupés par famille en `<optgroup>`, `?metier=` présélectionne et affiche le bandeau), exemples de demandes, étapes, espace artisan, application, **tarifs annuel / mensuel** lus dans `config/app.prix` (repli : D24/D25 dans `@ph/core/facturation`), FAQ. La page reste statique (paramètre lu dans le navigateur).
- **Pages légales** `/legal/[public]/[doc]` : 12 documents statiques, textes extraits de la maquette vers `docs/data/documents-legaux.json`.
- **Aide et contact** `/aide` (maquette Contact) : sujets `?sujet=`, champ de précision selon le sujet, Server Action (Zod, limite 5/h, App Check), `contacts/{CT-XXXXXX}` en transaction, piège à robots. La page d'aide de l'espace pro (maquette « Aide et Contact ») est `/pro/aide`, au lot 10.
- **SEO** : metadata par page, canoniques (`metadataBase`), JSON-LD `Organization`, `FAQPage`, `BreadcrumbList`, `LocalBusiness` (communes) ; `sitemap.xml` (27 adresses) ; `robots.txt` (espaces privés exclus, tout bloqué hors production).
- **Bandeau cookies CNIL** : « Tout refuser », « Personnaliser », « Tout accepter » au même niveau ; « Mesure d'audience détaillée » décochée par défaut ; choix redemandé après 6 mois (`@ph/core/consentement`) ; lien « Gérer les cookies » dans les pieds de page ; événement `ph:consentement` pour les futurs traceurs.
- Core : `calculerStatsPublic` (le seed écrit maintenant `stats/public`), `formatNombre`, `nombreArrondi` (« 2 000+ »), `formatFourchette`, `grilleTarifs`, sujets de contact. Captures Playwright à 1440 et 390 px comparées aux maquettes (`CAPTURES=1 pnpm e2e captures`).

**Modèle de données (signalé)** : `contacts.referenceDossier?` ; identifiant du contact = référence donnée à l'usager ; nouvel index `avis (statut, publieLe desc)`. DATABASE corrigé (prix de `config/app` alignés sur D24/D25, qui faisaient foi).

**Décision proposée** : **D49** (contenus de la maquette sans source réelle : artisans, témoignages, inspirations tirés des vraies données et masqués sinon ; pas de badge App Store / Google Play tant que l'application est une PWA ; témoignages d'artisans de la landing pro masqués). Appliquée en attendant.

**Performance (Lighthouse mobile, budget D46)** : la CI a échoué après l'accueil puis le bandeau cookies (JS 272 Ko, LCP 3,1 s sur `/maintenance`). Corrections : bandeau rendu côté serveur et masqué avant l'affichage par un script en tête quand un choix existe (il devenait l'élément LCP), lecture du cookie sans Zod, détail des catégories et panneau du menu chargés à la première ouverture (`PanneauPleinEcran` sans déclencheur dans `@ph/ui`), classes `bouton` isolées de Radix, liens des pages d'erreur et du bandeau sans préchargement, sections sous la ligne de flottaison en `content-visibility: auto`, formulaire du hero en GET natif (plus de JavaScript à l'envoi ; le texte libre part en `?projet=`), police serif non préchargée, routes passées en propriétés aux composants client. Mesure locale : `/maintenance` conforme ; accueil LCP conforme, JS ≈ 164 Ko pour 160 Ko (socle Next + React ≈ 150 Ko).

**Non fait ou à fournir**
1. **Textes légaux** : emplacements entre crochets (raison sociale, SIREN, hébergeur, directeur de publication…) à compléter et à faire relire avant la mise en production ; `EDITEUR_MENTION` idem (lot 5).
2. **Visuels** : aucun visuel définitif (README « Visuels ») ; des aplats teintés occupent la place, au bon ratio.
3. Formulaire d'inscription pro : mise en page et validation seulement ; création du compte, autres métiers, chantiers acceptés et estimation par code postal au **lot 10** (le bouton affiche pour l'instant un message d'attente).
4. Accusé de réception par email du formulaire de contact : aucun modèle au catalogue EMAILS ; à ajouter si souhaité.
5. Enregistrement du choix cookies dans `consentements` pour les utilisateurs connectés : avec la connexion (lot 8).
6. Numéro de téléphone de la maquette Contact (fictif) non repris.

## 13. Lot 7 — Recherche de projet (terminé le 28/09/2026)

**Fait**
- **Champ « Quel est votre projet ? »** de l'accueil : suggestions dès 2 caractères, 7 au plus, mots reconnus en gras, métier, badge « Estimation en ligne », « Résultats pour … » (correction), message d'urgence (délai « Dès que possible » présélectionné), métiers vers l'annuaire, « Projets associés » à la place des chips, champ vide → « Projets les plus demandés ». Clavier (↓ ↑ Entrée Échap), ARIA combobox + listbox + `aria-activedescendant`, nombre de suggestions annoncé. Sur mobile, recherche en plein écran avec « Annuler » (MOBILE §7).
- **Poids** : l'accueil n'embarque qu'un champ ; moteur, index (≈ 16 Ko compressés) et liste sont chargés au premier focus. La liste suit la frappe sans délai (moteur local instantané ; un délai laissait une liste périmée que la touche Entrée pouvait choisir). Sans JavaScript ou avant le chargement, l'envoi GET natif reste possible.
- **Routage à la validation** (`cibleRecherche`, core) : prestation → `/simulateur?prestation&intention&cp&delai` ; `diagnostic` → parcours diagnostic ; rien de choisi → meilleur résultat s'il est net (score ≥ 8), sinon demande libre (`?projet=&metier=`).
- **Journal** `evenements` (type `recherche`) : `saisie`, `choix` (intention, rang), `zero` (après 800 ms sans frappe), `abandon` ; requête normalisée sans email ni suite de chiffres (téléphone, code postal), identifiant d'onglet aléatoire ; `POST /api/recherche/evenement` (même origine, 120 / h, sans App Check, envoi `fetch` en `keepalive`).
- **`GET /api/recherche?q=`** : cache CDN 1 h, 30 requêtes / min / IP (par instance, meilleur effort), Typesense si configuré sinon moteur local ; surlignage, correction, urgence, métiers et projets associés viennent toujours du moteur local.
- **Typesense** (D4 ⏳) : formats dans `@ph/core/recherche` (collection, documents, synonymes, mots vides, paramètres de RECHERCHE §4) ; Functions `syncIntentionTypesense` et `syncSynonymesTypesense` déclenchées à chaque modification du référentiel, **inactives sans configuration**.

**Variables à fournir si D4 est validé** : `TYPESENSE_HOTE`, `TYPESENSE_CLE_RECHERCHE` (site, clé de recherche seule), `TYPESENSE_CLE_ADMIN` (Functions, Secret Manager). Première indexation : réécrire les intentions (le seed le fait) ou lancer une synchronisation complète à ajouter au lot 13 (écran admin Recherche).

**Non fait (lots suivants)** : annuaire `/artisans?q=` (lot 9) ; écran admin Recherche, banc d'essai et popularité mensuelle (lot 13) ; saisonnalité (`saison`) non utilisée par le moteur.

## 14. Lot 8 — Parcours particuliers (terminé, 28/09/2026)

**Fait**
- **Création d'une demande** (`creerDemande`, `POST /api/demandes`) : réponses revérifiées, estimation **recalculée avec les prix privés** (lecture d'une seule prestation), géocodage du code postal (API Découpage administratif, gratuite), compte particulier créé ou rattaché **sans ouvrir de session** (SIM-09), consentements (confidentialité, mise en relation), référence `PT-XXXXXX`, email `demande-confirmee` (lien magique si le compte vient d'être créé, sinon page de connexion), 5 envois / h (SIM-10), idempotence. Aucun montant accepté dans la requête (SIM-08).
- **Simulateur** `/simulateur` : 5 étapes (112 prestations, recherche et 15 familles ; `?prestation=` démarre à l'étape 2), étape dans l'URL (SIM-02), messages d'erreur liés aux champs (SIM-03), **aucun prix avant l'envoi** (SIM-01b : descriptions d'options citant des euros retirées de la partie publique, aussi dans le seed), résultat affiché depuis la réponse du serveur, aides en négatif (SIM-05).
- **Reprise** (REPRISE_PARCOURS) : `useParcours` + `<RepriseParcours />` (réutilisable), brouillon local sans coordonnées, Reprendre / Recommencer (Annuler 8 s), autre onglet, arrivée avec une autre prestation (SIM-06j), stockage bloqué sans erreur ; **lien de reprise par email** (case non cochée par défaut, jeton à usage unique 30 jours, empreintes seules, 3 liens / adresse / jour), brouillon serveur supprimé à l'envoi.
- **Parcours diagnostic** `/diagnostic-immobilier/estimation` : préremplissage `?motif&type&periode&ville` (DIA-01), liste des diagnostics obligatoires gratuite **sans prix** (le navigateur reçoit un référentiel aux prix nuls), `creerDossierDiag` (`POST /api/diagnostics`) recalcule dossier et budget pack côté serveur (`PTD-XXXXXX`, email `dossier-diag-confirme`).
- **Laisser un avis** `/avis` : choix de l'artisan (fiches en ligne, liste régénérée toutes les heures), formulaire (note globale, 4 critères, points forts, commentaire limité à 1 200 caractères), publication bloquée sans note ni certification (AVI-01, AVI-02) ; `deposerAvis` (`POST /api/avis`) crée l'avis `en_attente` (AVI-03), refuse un deuxième avis même email + même artisan + même mois de chantier (AVI-04), 5 avis / jour, email `avis-recu`.
- **Connexion des particuliers** `/connexion` → `/connexion/lien` : lien magique (même réponse que le compte existe ou non), adresse reconfirmée au retour (mémorisée sur l'appareil qui a demandé le lien), code échangé **côté serveur** contre la session (API d'identité REST : aucun SDK Firebase dans le navigateur), profil particulier créé au premier clic, adresse vérifiée, retour vers la page demandée (chemins internes seulement).
- **Mon espace** `/mon-espace` : mes projets (statut, nombre d'artisans et de devis, ESP-01), détail d'une demande (suivi en 4 étapes, artisans, montant des devis, messages), demande d'un autre = « introuvable » (ESP-02), messages avec coordonnées masquées **avant enregistrement** tant que l'artisan n'a pas accepté (ESP-03), export JSON de mes données et suppression du compte en deux temps (fenêtre + « SUPPRIMER » tapé ; demandes en cours annulées) (ESP-04).
- **Reprise « compte »** (REPRISE_PARCOURS §5, niveau 2) : personne connectée → brouillon `brouillons/{uid}_simulateur` écrit à chaque changement d'étape (et au départ de la page), le plus récent de l'appareil et du compte est proposé ; supprimé à l'envoi de la demande. Aucun appel réseau sans session.
- **Budget JavaScript** (D46) : l'accueil ne précharge plus le simulateur ; `tailwind-merge` n'est plus chargé au démarrage des pages (−11 Ko : `optimizePackageImports`, page 404 et formulaire de l'accueil en éléments natifs).

**À signaler**
1. **DIA-02** cite le plomb pour une maison de 1968 ; les règles de la maquette (et la loi) ne l'imposent qu'avant 1949. Le code suit la maquette. → corriger ACCEPTANCE ?
2. **Lighthouse (D46 ⏳)** : le temps d'affichage de l'accueil et de `/maintenance` mesuré en CI oscille autour de 2,5 s selon la machine (même code rouge puis vert). Proposition : comparer la médiane de 5 passages, ou une marge (2,7 s) — à trancher.
3. **App Check côté navigateur** non branché : les routes l'exigent, `APP_CHECK_MODE=desactive` en local et en e2e. À faire avec la configuration Firebase du site.
4. Référentiels du simulateur (partie publique) et du diagnostic lus dans `docs/data` côté serveur (même source que le seed) ; la lecture Firestore viendra avec leur édition dans l'administration (lot 13).
5. Emails de relance J+3 (`reprise-simulateur-rappel`) non planifiés.
6. **Modèle de données** : `avis/{id}/prive/auteur` gagne `cleUnicite` (empreinte SHA-256 de « email + artisan + mois de chantier ») et un index de groupe de collections `prive.cleUnicite`, pour refuser les doublons (AVI-04) sans stocker l'email en clair ailleurs.
7. **Photos d'avis** non envoyées : l'emplacement de la maquette n'est pas encore branché (Storage + analyse antivirus D9). Lien `?jeton=` d'invitation à noter (D40) : au lot 10 avec les chantiers terminés.

8. **Connexion sans SDK Firebase dans le navigateur** (choix de coût et de poids JS, D46) : le lien magique est validé par le serveur. Google et mot de passe pour les particuliers (COMPTES §5) ne sont pas proposés : ils demanderaient ce SDK (+~60 Ko). À trancher si vous les voulez.
9. **Cookie `ph_connecte=1`** (lisible par le navigateur, sans donnée personnelle) posé avec la session : il évite tout appel de synchronisation pour les visiteurs non connectés. Durée = celle de la session. À ajouter à la liste des cookies strictement nécessaires (page cookies).
10. **Export des données** : téléchargement immédiat d'un fichier JSON (profil, demandes, messages, dossiers de diagnostic), au lieu de « archive envoyée par email sous 24 h » (maquette). Les avis déposés n'y sont pas encore (ils ne sont reliés au compte que par l'email).
11. **Mes avis** : l'onglet propose de laisser un avis ; la liste des avis déposés viendra avec leur modération (lot 13). « Voir le devis » (fichier) et la notification de l'artisan à chaque message viendront avec l'espace pro (lot 10).
12. **Index ajouté** : `demandes` (`particulierUid`, `createdAt` décroissant) pour « Mes projets ».
13. L'accès à `/mon-espace` sans cookie renvoie à la connexion ; la validité de la session est vérifiée par chaque route `/api/mon-espace/*`.

## 15. Lot 9 — Annuaire et fiche publique (terminé, 28/09/2026)

**Fait**
- **Fiche publique calculée par une seule fonction** (`projeterArtisanPublic`, partagée par le déclencheur `projeterArtisan` et le seed) : liste blanche de champs (aucune donnée privée, testé), labels **vérifiés et non expirés** seulement (FIC-01), téléphone seulement en Premium ou avec l'option Visibilité (ANN-06), `scoreClassement` de MATCHING §4, fiche retirée si hors ligne, suspendue ou supprimée (FIC-02). Index Typesense de l'annuaire mis à jour si configuré (D4).
- **`/artisans`** (page serveur, tout l'état dans l'URL, ANN-01) : recherche texte + lieu (commune ou code postal, API Découpage administratif ; Bordeaux par défaut), filtres métier, rayon 5–60 km, note, labels, disponibilité, budget ; colonne fixe sur ordinateur, feuille du bas sur mobile ; chips retirables et « Tout effacer » (ANN-02) ; « Artisans à la une » Premium signalés + mention L111-7 (ANN-03) ; tri ; état vide avec « Déposer mon projet » (ANN-05).
- **Recherche par rayon** : plages de geohash calculées par notre code (portage de geofire-common, **aucune dépendance ajoutée**), puis distance exacte ; un artisan n'apparaît que si le lieu est dans le rayon choisi **et** dans sa zone d'intervention (cadrage n° 13).
- **Texte** : Typesense s'il est configuré, sinon recherche de repli mot à mot sans accents (« douche italienne », ANN-04).
- **`/artisans/[slug]`** (ISR 1 h) : présentation, réalisations publiées, derniers avis publiés avec réponse de l'artisan, labels vérifiés, zone, devis moyen, « Demander un devis » (le simulateur cible l'artisan : `?artisan=`, `source: fiche_artisan`), JSON-LD `LocalBusiness` avec note et nombre d'avis (FIC-03), 404 si hors ligne (FIC-02). `?apercu=1` : bandeau d'aperçu et en-tête `X-Robots-Tag: noindex`.
- **Sitemap** : annuaire et fiches en ligne (régénéré toutes les heures).
- **Composant partagé** `NoteMoyenne` (packages/ui) : « ★ 4,8 (24 avis) », rien sans avis ; remplace 2 copies existantes.

**À signaler**
1. **Formule de pertinence** : README et maquette (`note × 12 + avis × 0,4 − km × 0,6`) contredisent MATCHING §4 (`scoreClassement − 0,6 × km`). Appliqué : MATCHING, la formule de la maquette ne servant que si le score manque. À confirmer.
2. **Mode démonstration `ANNUAIRE_DEMO=1`** (tests de bout en bout sans base) : l'annuaire et les fiches sont servis par le jeu de test généré en mémoire. **Refusé en production** (erreur au démarrage si `VERCEL_ENV=production`), conformément à D49.
3. **Aperçu `?apercu=1`** d'une fiche **hors ligne** par son artisan : demande une session pro (lot 10) ; pour l'instant l'aperçu ne montre que les fiches en ligne.
4. **Métiers proposés en filtre** : les 8 de la maquette (plomberie, électricité, peinture, carrelage, menuiserie, chauffage, couverture, maçonnerie) + ceux déjà choisis. L'intention reconnue par la recherche du lot 7 n'est pas encore transformée en filtre métier : le texte passe par la recherche plein texte.
5. **Test du jeu de données (`seed.test.ts`)** : dépasse 5 s sur ce poste (déjà le cas avant ce lot), passe en CI.

## 16. Lot 10 — Espace artisan (terminé le 29/09/2026)

**Fait**
- **10a Connexion pro** (`/connexion?espace=pro`) : message identique que l'email existe ou non (CON-01), attente croissante après 5 échecs (CON-03), double authentification par application (TOTP) ; propriétaire ou gérant Premium sans 2FA → activation demandée avant la facturation (CON-02). **SMS : prêt mais coupé** par le flag `deuxFacteursSms` (activable en un clic dans `config/flags`, une fois les SMS Identity Platform payés).
- **10b Inscription** : étape 1 sur `/pro` (métiers, chantiers, estimation des demandes), zone 30/50/100 km, entreprise par SIREN (fermée refusée, déjà inscrite → « Demander à rejoindre »), mot de passe, activation ; lien de reprise par email (ONB-04).
- **10c Cadre et tableau de bord** : barre latérale repliable (ordinateur), onglets du bas + « Plus » (mobile), menu selon le rôle (le comptable ne voit que la facturation), sélecteur d'entreprise (plusieurs entreprises, bascule vérifiée côté serveur), tableau de bord : indicateurs, complétude, « 3 étapes pour être en ligne » (ONB-06).
- **10d Mes demandes** (`/pro/demandes`) : nouvelle demande affichée sans recharger (écoute Firestore, PRO-01), coordonnées du particulier seulement après « Accepter la demande » (PRO-02 ; numéros et emails masqués dans le texte avant), « Je m'en occupe » et « Pris en charge par … » (PRO-03), compteurs, recherche, filtre d'état ; comptable exclu.
- **10e** : **Statistiques** réservées aux Premium (PRO-07 ; période dans l'URL, vues, appels, demandes de devis, vues par semaine) ; **Mes avis** (résumé, répartition, filtres, réponse publique unique) ; **Ma fiche** modifiable section par section (présentation, informations, devis moyen, zone), complétude recalculée côté serveur ; **documents** (dépôt Storage, vérification serveur : type, taille, SHA-256) avec **mise en ligne automatique** dès que le SIREN est vérifié (ou le Kbis envoyé) et la décennale envoyée (ONB-06b, COMPTES §3) ; **logo** et **projets réalisés** (accord du propriétaire du chantier).
- **10f Équipe et invitations** : page **Équipe** (membres, sièges avec invitations en cours, inviter, annuler, changer de rôle, retirer, « Quitter » refusé au dernier propriétaire — EQU-01 à 04) ; page **Invitation** (entreprise, rôle, invitant ; accès créé pour qui n'a pas de compte, l'email étant prouvé par le lien ; autre adresse connectée : refus avec email masqué ; lien expiré ou annulé : nouvelle invitation — INV-01 à 03) ; **Rejoindre** une entreprise déjà inscrite (demande au propriétaire, acceptée ou refusée depuis Équipe).
- **10g Mon compte** (`/pro/compte`, ancres `#profil`, `#telephone`, `#securite`, `#appareils`, `#notifications`, `#donnees`) : nom, changement d'email (lien à la nouvelle adresse, alerte masquée à l'ancienne), mobile ; mot de passe (alerte de sécurité par email) ; Google lié ou délié ; **double authentification par application** (QR code, clé, lien direct sur téléphone ; retrait avec mot de passe + code) et emails `2fa-activee` / `2fa-desactivee` ; **SMS (vérification du mobile, SMS de secours) prêts mais cachés** tant que le flag `deuxFacteursSms` est coupé ; « Tout déconnecter » (jetons révoqués partout) ; notifications par catégorie et canal (enregistrées aussitôt, consentements journalisés) et par entreprise (nouvelles demandes, avis, factures) ; export des données et suppression (bloquée pour le dernier propriétaire). Firebase Auth fait foi : `users/{uid}` (email, `mfaActive`, méthodes, téléphone vérifié) est recopié à chaque ouverture de la page.
- **10h Application pro (PWA)** : manifest `/pro/manifest.webmanifest` (« Portail Travaux Pro », autonome, raccourcis), icônes 192 / 512 / maskable / Apple générées à la compilation, service worker `/pro/sw.js` (pages de l'espace gardées pour le **mode hors ligne**, page « Vous êtes hors ligne » sinon, pages effacées à la déconnexion), invitation à installer **dès la 2e visite** (bouton du navigateur, ou guide « Partager → Sur l'écran d'accueil » sur Safari iOS ; « Plus tard » retenu), bouton **Se déconnecter** (manquait dans l'espace pro). **Notifications push prêtes mais coupées** : flag `notificationsPush` + clé `NEXT_PUBLIC_FIREBASE_VAPID_KEY` ; activées par la personne depuis Mon compte (jamais au chargement), puis toute notification in-app (nouvelle demande, message, avis) part aussi en push ; jetons périmés oubliés ; désabonnement à la déconnexion.
- **Tests de bout en bout sur émulateurs** (`pnpm e2e:pro`, job CI dédié) : vraie connexion, vraies règles, comptes du seed. Sous émulateur, les envois d'emails sont capturés (`capturesEmulateur`, jamais en ligne) pour lire les liens secrets.

**À signaler**
1. **Dépendances ajoutées** : `firebase` (SDK client, chargé à la demande dans l'espace pro seulement) et `@phosphor-icons/react` dans le site.
2. **Modèle de données** : `brouillonsOnboarding.jetonHash` (empreinte du lien de reprise) ; collection `capturesEmulateur` (émulateur uniquement, refusée par les règles).
3. **Écarts avec la maquette et ACCEPTANCE** : email demandé dès l'étape 1 (nécessaire au lien de reprise) ; SIREN demandé à l'étape 3 ; rayon en choix 30/50/100 km sans carte ; tableau de bord : « Devis envoyés » et « Chantiers signés » remplacés par « Taux de réponse » et « Fiche complétée » (données inexistantes), pas encore de liste « Demandes récentes » sur le tableau de bord (le bouton mène à Mes demandes) ; encart Premium sans « 24 h d'avance » (non décidé).
4. **Complétude de la fiche : pondération proposée, à valider** — métiers et zone 20, téléphone vérifié 15, présentation ≥ 60 caractères 20, logo 10, 3 photos 20, certifications 15. Seuil de mise en ligne : 60 % (EMAILS `bienvenue-pro`).
5. **Double authentification** : nécessite **Identity Platform** activé sur le projet Firebase (TOTP gratuit ; SMS facturés, d'où le flag).
6. PRO-04 à 06 (débloquer, paiement) passent au lot 11 (Stripe). D45 (contraste) toujours à valider.
7. **Corrections de fond** : cookies `Secure` refusés par WebKit sur `http://localhost` (émulateur seulement) ; configuration Firebase du navigateur lisible après navigation côté client.
8. **Mes demandes** : l'onglet « Appels d'offres » de la maquette arrive avec les appels d'offres (lot 12) ; l'écriture au particulier passe pour l'instant par email / téléphone (messagerie intégrée avec le devis) ; le routage des collaborateurs par métier attend la correspondance prestation → métier du matching (lot 12) ; refuser ne demande pas encore de motif.
9. **Espace pro, suite** : les statistiques quotidiennes (`statsJour`) ne sont pas encore alimentées (suivi des vues au lot 13c ; le seed en contient pour la démonstration) ; « Demander un avis » donne le lien de `/avis`, sans présélection de l'entreprise ; le nom commercial et les métiers ne se modifient pas encore depuis Ma fiche ; **contradiction à trancher** : COMPTES §3 met la fiche en ligne dès que le Kbis (ou SIREN vérifié) et la décennale sont envoyés, alors qu'EMAILS `bienvenue-pro` annonce 3 étapes (téléphone, décennale, fiche à 60 %). Le tableau de bord suit EMAILS ; la mise en ligne suivra COMPTES (prime sur les autres documents).
10. **Documents** : le refus d'un document par un modérateur (retrait de la fiche + email `document-refuse`) arrive avec le back-office (lot 13) ; les photos ne sont pas encore débarrassées de leurs données EXIF (Function prévue par storage.rules) ; les règles Storage qui vérifient l'appartenance en base échouent sur **ce** poste (émulateur local, déjà le cas avant ce lot), elles passent en CI.
11. **Équipe** : « Ajouter un siège » mène à la facturation (achat de sièges au lot 11) ; la **revendication** d'une fiche sans propriétaire passe par le support (vérification par un modérateur au lot 13) ; le transfert de propriété et le plafond de crédits par membre (services prêts) n'ont pas encore d'écran ; EQU-05 (accès coupé immédiatement) est couvert par les tests de service du lot 4.
12. **Contrôle MOB-01 renforcé** : il compare désormais la largeur de la page à celle de l'appareil (un navigateur mobile dézoome une page trop large, ce qui masquait le défaut). Il a révélé un débordement de l'en-tête de Ma fiche, corrigé.
13. SIM-06f (simulateur) échoue parfois sous forte charge locale (30 s), passe isolé ; à surveiller en CI.
14. **Mon compte — dépendance ajoutée** : `uqr` (QR code, sans dépendance, ~15 Ko) pour l'application d'authentification ; nouveau composant `Interrupteur` dans `@ph/ui` (Radix Switch, déjà présent).
15. **Mon compte — écarts avec la maquette** : la **liste des appareils** (« Safari sur iPhone · Mérignac ») demande un suivi des sessions qui n'existe pas dans DATABASE : seul l'appareil actuel est affiché, avec « Tout déconnecter » (y compris celui-ci) ; les notifications suivent le modèle de données (catégories `activite`, `relance`, `offres_pro`, `marketing` × canaux, plus `membres.notifs` pour l'entreprise) et non les 7 lignes de la maquette ; l'export est téléchargé tout de suite (JSON) au lieu d'une archive ZIP par email ; « Modifié il y a 4 mois » (mot de passe) n'est pas disponible dans Firebase.
16. **Mon compte — à savoir** : l'email « Ce n'était pas moi » renvoie vers l'aide (sujet « pro »), l'annulation d'un changement d'email en 7 jours et le blocage de 24 h (EMAILS) ne sont pas encore faits ; sans SMS, le mobile ne peut pas être « vérifié », donc les 15 points « téléphone vérifié » de la complétude restent inaccessibles tant que le flag SMS est coupé (**à trancher** : compter un mobile renseigné en attendant ?) ; l'application d'authentification (TOTP) n'est pas gérée par l'émulateur Firebase : l'activation complète se vérifie sur le projet de recette, une fois Identity Platform activé.
17. **Corrections** : un changement de mot de passe révoque les sessions en cours, la session est donc renouvelée avant tout autre appel ; la lecture des envois capturés (e2e) parcourt maintenant toutes les pages.
18. **PWA — pour activer le push en un clic** : dans la console Firebase, Cloud Messaging → « Certificats Web push » → générer la paire de clés ; mettre la clé publique dans `NEXT_PUBLIC_FIREBASE_VAPID_KEY` (et `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`), puis passer `notificationsPush` à vrai dans `config/flags`. Sur iPhone, le push ne marche que dans l'application installée (iOS 16.4+, D39).
19. **PWA — modèle de données** : nouvelle sous-collection `users/{uid}/appareilsPush/{empreinte}` (`jeton`, `appareil`, `majLe`), écrite par le serveur seulement (règles : tout refusé côté client, testé). **Écarts** : pas de file d'envoi rejouée hors ligne (aucun formulaire de l'espace n'en a encore besoin : le brouillon de devis arrive au lot 12) ; raccourci « Appels d'offres » ajouté avec la page (lot 12) ; le mode hors ligne est vérifié par un test unitaire du worker (Playwright ne coupe pas le réseau du service worker), l'enregistrement du worker par un test de bout en bout ; la réception réelle d'une notification (MOB-06) se vérifie sur le projet de recette avec la clé VAPID.

## 17. Lot 11 — Paiements Stripe (terminé le 30/09/2026)

**Fait**
- **Catalogue** (`@ph/core/facturation`) : Premium 99,90 € HT/mois ou 958,80 € HT/an payé en une fois, Visibilité 12,90 € HT/mois ou 79,90 € HT/an, siège 9 € HT/mois, packs 10/25/50 crédits (D24 à D29), en centimes ; TVA 20 % ; récapitulatif HT/TVA/TTC (en annuel, le total dû couvre 12 mois, ACQ-03).
- **Script** `pnpm stripe:produits` : crée les produits (`ph_premium`…) et les prix retrouvés par **clé de recherche** (`ph_premium_annuel`…), relançable sans doublon ; aucun identifiant de prix à copier ; clé live refusée sans `--live`.
- **Webhook** `/api/stripe/webhook` : signature vérifiée, **un seul effet par événement** (`stripeEvents`, PAY-02), erreur notée puis retraitée au renvoi de Stripe, événements dans le désordre ignorés. Seul endroit qui écrit `plan`, `planPeriode`, `optionVisibilite` (Premium l'inclut), `siegesMax` (3 + sièges achetés ; équipe suspendue ou réactivée en conséquence), avec **7 jours de grâce** après un échec de paiement. Miroirs `abonnements`, `factures`, `paiements` ; crédits inclus Premium remis à 5 à chaque facture payée (D27) ; pack de crédits crédité une fois (mouvement `achat_pack`).
- **Emails** (§4.6) : `abonnement-active`, `recu`, `paiement-echoue`, `renouvellement` (annuel, 7 jours avant), `abonnement-resilie`, `abonnement-termine`, `pack-achete`.
- **Pages de paiement** `/pro/abonnement/premium` et `/pro/abonnement/visibilite` (formule préremplie par `?facturation=`, liens de la landing mis à jour), **Stripe Checkout** (client Stripe créé au premier paiement, TVA automatique, numéro de TVA, codes promo saisis chez Stripe), page de retour qui **attend le webhook** (PAY-01), **Facturation** (abonnement en cours, sièges, factures téléchargeables, « Gérer mon abonnement » = portail client Stripe ; CON-02 conservé ; comptable en lecture).

**À signaler**
1. **Dépendance ajoutée** : `stripe` (SDK officiel, serveur et script seulement).
2. **Modèle de données** : `abonnements/{id}.evenementLe` (date de l'événement Stripe, pour ignorer un état plus ancien).
3. **Écart avec les maquettes** : le formulaire de carte des maquettes est remplacé par un bouton vers la page sécurisée Stripe (règle 7) ; le code promo s'y saisit.
4. **Non vérifiable ici, à faire en recette avec la clé de test** : redirection réelle vers Checkout, portail client, **Test Clocks** (renouvellement, échec, résiliation) ; le parcours est couvert avec des événements signés et un faux Stripe.
5. **Reste pour d'autres lots** : achat de packs et déblocage à l'unité (lot 12, avec les appels d'offres) ; remboursements et litiges (`charge.refunded`, `charge.dispute.created` : lots 12 et 13) ; codes promo personnels (lot 13b) ; relances J+3 et J+6 après échec et `moyen-paiement-expire` (envois différés) ; bandeau « paiement refusé » sur le tableau de bord (la page Facturation l'affiche déjà) ; achat de sièges supplémentaires depuis l'écran Équipe (possible via le portail client si la modification de quantité y est activée).
6. Décisions ⏳ appliquées en attendant : D19 (TVA 20 %, Stripe Tax), D26 (siège 9 €), D27 (5 crédits), D29 (packs), D32 (pas d'essai).

## 18. Lot 12 — Matching et appels d'offres (terminé le 02/10/2026)

**Fait**
- **Attribution des nouvelles demandes** (Function `attribuerNouvelleDemande`, rejouable) : modération avant tout matching (qualité < 30), candidats de la zone lus dans `artisansPublic` (géohash + métier) puis filtres durs et score du cœur, trace `matching/{demandeId}`. Aiguillage D41 : demande **garantie** exclusive au meilleur Premium qui a du quota (24 h pour accepter, 4 h si urgente), sinon **appel d'offres** anonymisé au prix du barème (D47), 3 places, invitations notifiées (Premium tout de suite, les autres **60 minutes plus tard**, D50).
- **Relances** (`matchingRelance`, toutes les 15 min) : propositions expirées, garantie refusée ou expirée → appel d'offres sans réinviter l'artisan, appel d'offres sans preneur à 48 h signalé une fois dans la file admin, appel d'offres échu clos.
- **Déblocage** en une transaction : place libre, fenêtre Premium, RGE si exigé, droit `leads.debloquer` et plafond mensuel du collaborateur, prix recalculé côté serveur, crédits inclus Premium puis crédits achetés, achat + déblocage + attribution acceptée avec coordonnées. Dix artisans sur la dernière place : un seul réussit, aucun débit en trop (PRO-06).
- **Carte et packs** : Stripe Checkout en paiement unique (prix du déblocage recalculé avant la session, montant encaissé conservé) ; le webhook finalise le déblocage ou crédite le pack ; plus de place entre le paiement et le webhook → tâche de remboursement pour l'équipe finance.
- **Écran `/pro/appels-d-offres`** (maquette « Appels d Offres ») : bandeau Premium, filtres par métier, cartes (réservé avec compte à rebours, ouvert, débloqué, complet), feuille de déblocage (crédits, sinon carte ou pack, PRO-05). Collaborateur sans droit de dépense : pas de bouton (PRO-04). Paiements derrière le flag `appelsOffresPayants` (coupé par défaut : la page s'affiche en consultation).
- **Scores de nuit** (`scoresNuit`, 3 h) : taux de réponse, médiane du temps de réponse, refus et charge récents, labels automatiques `rapide` et `recommande` ; recopiés sur l'entreprise seulement si une valeur change (chaque écriture relance la projection publique).

**À signaler**
1. **Modèle de données** : attribution `rang`, `expireLe`, `appelOffresId` ; demande `metierRequis`, `qualiteLead`, `moderation`, `appelOffresId` ; `appelsOffres.artisansInvites` (≤ 50) ; `achatsLeads.par` ; `artisans.attributions7j` et `tauxRefus30j` ; champs détaillés dans `artisanScores`. Nouveaux index : attributions (statut + expireLe, statut + reponduLe, proposeeLe en groupe), appels d'offres (statut + nbDeblocages + ouvertLe, statut + ouvertJusquau, artisansInvites + statut + ouvertLe).
2. **Décisions ⏳ appliquées en attendant** : D47 (barème) et D48 (paramètres du matching). D50 tranchée : 60 minutes d'avance Premium (la maquette affiche 24 h, texte adapté).
3. **Choix à valider** : pas de vagues supplémentaires pour une demande garantie (elle passe directement en appel d'offres) ; empreintes de conflit d'intérêts limitées aux contacts publics de l'artisan et à son SIREN ; double authentification exigée pour payer par carte ou acheter un pack (comme la facturation, CON-02), pas pour dépenser des crédits ; achat de pack réservé au droit `abonnement.gerer` (propriétaire, gérant).
4. **Reste pour d'autres lots** : contestation d'un déblocage par l'artisan et remboursement (écran admin, lot 13) ; onglet « Appels d'offres » dans Mes demandes (l'entrée du menu mène à la page) ; réponse écrite à un appel d'offres (`reponses`) avec le devis ; scores `tauxDevis`, `tauxConversion`, `tauxRemboursementLeads` quand ces données existeront.
5. **Non vérifiable ici** : redirection réelle vers Checkout pour une carte (même mécanique que les abonnements, à vérifier en recette avec la clé de test).

## 19. Lot 12b — Demandes partenaires (terminé le 02/10/2026)

**Fait**
- **Webhook** `importerDemandePartenaire` (Function HTTPS, contrat IMPORT_LEADS) : clé API (empreinte seule en base) et IP autorisées, quota du jour, corps de 32 Ko au plus, validation stricte, **idempotence** par `idExterne` y compris pour deux envois simultanés (IMP-01), consentement exact (version, texte, finalités) sinon rejet tracé **sans donnée personnelle** (IMP-02), téléphone français, zone couverte, doublons sur 30 jours, qualification **A/B/C**, estimation recalculée (surface fournie), preuve de consentement (IP et navigateur hachés), demande `source: 'partenaire'` sans compte particulier ; le matching démarre aussitôt.
- **SMS de confirmation** (votre choix) quand le partenaire n'a pas vérifié le téléphone : lien vers `/confirmer-telephone`, confirmation par un clic (les aperçus de liens ne confirment pas à la place de la personne), niveau relevé (B → A).
- **Matching** : RGE vérifié exigé si éligible aux aides, avec un domaine qui couvre la prestation (IMP-03) ; niveau C jamais en exclusive, prix × 0,4 / 0,7 / 1 selon le niveau et × 1,2 / 0,9 selon l'éligibilité (IMP-05) ; exclusive **non vue sous 2 h** réattribuée (ouvrir Mes demandes la marque vue) ; rayon de l'artisan respecté (filtres existants, IMP-06).
- **Invendues** : marquées à 24 h sans déblocage, archivées à 72 h (appel d'offres clos, jamais revendue). **Supervision** : alerte dans les journaux si une demande attend plus de 15 min.
- **Espace artisan** : niveau et « Aides estimées du client (… montant indicatif) » sur la carte de Mes demandes et dans l'email nouvelle-demande (IMP-06).
- **Script** `pnpm partenaire:source <fichier.json>` (exemple : `docs/data/source-partenaire.exemple.json`) : crée la source, affiche la clé API une seule fois.
- **Test de charge IMP-04** : 200 demandes importées puis proposées, chacune bien en dessous des 5 minutes.

**À signaler**
1. **Modèle de données** : `sourcesDemandes.departementsCouverts` et `versionConsentement` ; `importsDemandes.details` (chemins des champs en cause, jamais leur valeur) et `traiteLe` ; `demandes.partenaire.cleDoublon` et `jetonTelephoneHash` ; `demandes.invendueLe`, `archiveeLe` ; `attributions.expireLeSiVue`. Index : doublons (empreinte + date), quota (source + date), demandes en attente (statut + date). `notifier()` accepte un téléphone sans compte (SMS de confirmation).
2. **Choix à valider** : barème du score de qualification 0-100 (téléphone 35, propriétaire 25, bailleur 20, horizon jusqu'à 25, aides jusqu'à 15) ; « bailleur » compte comme propriétaire pour le niveau A ; horizon 3-6 mois → délai « 3 mois », plus de 6 mois → « je me renseigne » ; un RGE sans domaine déclaré est accepté (pas encore de table prestation → domaine RGE) ; pas de compte particulier créé pour une demande partenaire (pas d'email au particulier, seulement le SMS si besoin).
3. **À fournir avant la mise en ligne** (IMPORT_LEADS §5) : IP de sortie du partenaire, table de correspondance de ses types de travaux, texte exact et version de la case de consentement, quota et zone couverte ; clé Brevo pour l'envoi réel des SMS (docs/CLES.md).
4. **Reste pour d'autres lots** : écrans admin (sources, journal des imports et rejets, rentabilité par métier et zone) au lot 13 ; offre de la demande invendue aux artisans Gratuit contre l'activation de Visibilité au lot 13b.

## 20. Lot 13 — Back-office (fait le 04/10/2026, points à confirmer ci-dessous)

Découpage validé le 02/10/2026 : 13a socle, 13b tableau de bord et file, 13c artisans, 13d demandes et appels d'offres (dont sources partenaires), 13e avis, litiges, finances, 13f référentiels et réglages, 13g équipe, audit, RGPD. Conversion, comportement et IA : lots 13b/13c du plan général.

**Fait (13a et Artisans)**
- **Connexion admin** `/connexion?espace=admin` : session de **8 h** au plus, déconnexion après **30 min d'inactivité** (vérifiée par le serveur à chaque page, `admins/{uid}.dernierAcces`, et dans le navigateur), **double authentification obligatoire** (sinon seule la page d'activation est accessible), compte artisan refusé.
- **Coque** d'après la maquette : menu à icônes filtré par les permissions, repliable à 72 px (mémorisé), menu plein écran sur mobile ; section hors permissions → **403** (`forbidden()`).
- **Enveloppe `actionAdmin`** : permission relue dans `admins/{uid}`, double authentification, audit, refus pendant une impersonation ; audit détaillé (avant, après, motif) écrit dans la transaction de chaque action.
- **Données personnelles masquées**, « Afficher » journalisé (liste fermée de champs), rien pour le rôle lecture (ADM-02) ; **motif + confirmation** pour les actions sensibles (ADM-03) ; **« Voir en tant que »** réservé au superadmin, journalisé, lecture seule avec **bandeau rouge** (ADM-04).
- **Artisans** : liste (filtres, recherche), fiche (identité, abonnement, activité, sanctions, notes), vérifier, suspendre / lever (fiche retirée de l'annuaire), créditer (5 au plus sans permission illimitée).
- **Artisans, suite** (13c) : onglet Documents (aperçu journalisé, valider avec date de fin ou refuser avec motif ; label vérifié décennale, RGE ou Qualibat sur la fiche ; artisan prévenu par email ; chaque dépôt crée sa tâche dans la file), onglet Équipe (membres, sièges), notes internes. **Fait le 07/10/2026** : création d'une entreprise non revendiquée (`adminCreerEntreprise`, SIREN lu au répertoire, aucun membre, hors ligne, invitation de revendication facultative), invitation à revendiquer (le destinataire devient propriétaire ; modèle : `invitations.revendication`, rôle `proprietaire` autorisé seulement dans ce cas), transfert de propriété assisté (membre actif, l'ancien propriétaire devient gérant), suppression définitive (nom ressaisi + case + motif ; membres retirés et déconnectés, coordonnées effacées, SIREN libéré, factures et avis conservés), recalcul forcé de la fiche publique. Tout est audité ; tests sur émulateur et e2e. **À noter** : la suppression n'annule pas l'abonnement Stripe en cours (à faire depuis Stripe, ou à brancher).
- **Tableau de bord** (13b) : demandes 30 jours et du jour, demandes par jour sur 14 jours, artisans en ligne, appels d'offres sans preneur, chiffre d'affaires HT (rôles finances seulement), urgences par type, santé (webhooks Stripe, envois) ; compteurs par agrégations Firestore.
- **File de travail** (13b) : tâches filtrées par permission, priorité puis ancienneté, SLA vert / orange / rouge, prendre, rendre, clore avec résolution journalisée, lien vers l'élément.
- **Comptes de test** par rôle dans le seed ; **script** `pnpm admin:creer <email> "<Prénom Nom>"` pour le premier superadmin (lien pour choisir le mot de passe).
- **Demandes** (13d, 04/10/2026) : liste filtrée et recherche par référence, fiche avec contact masqué et **trace de l'algorithme** (candidats retenus, écartés, exclus avec la raison), artisans sollicités ; marquer comme spam, annuler, relancer l'algorithme (nouvelle demande : nouveau calcul ; demande garantie sans réponse : appel d'offres), proposer à un artisan choisi.
- **Appels d'offres et prix** (13d) : liste (prix, mode, déblocages, qualité, ancienneté) ; **éditeur de prix** : détail du calcul automatique, prix manuel dans les bornes et **30 € HT au plus sans `leads.prix_illimite`**, gratuit, retour au calcul, promo (au plus tard à la clôture), déblocages maximum et accès ; historique des prix (`historiquePrix`) et audit.
- **Barèmes** (13d, **ADM-05**) : édition des prix de base par métier, coefficients budget et urgence, remise Premium, valeur du crédit, plancher et plafond ; **simulation sur les 50 derniers leads** obligatoire avant publication ; versions `grillesTarifaires/gironde-2026-vN` (une seule active), lues par l'algorithme pour les nouveaux appels d'offres.
- **Contestations** (13d) : l'artisan conteste depuis Mes demandes (7 jours, une fois par achat ; « hors zone » refusé d'office dans son rayon) ; l'équipe rembourse en crédits, sur la carte (Stripe) ou refuse avec motif ; artisan prévenu ; au-delà de 3 contestations acceptées, la demande est marquée douteuse.
- **Sources partenaires** (13d, **IMP-02**) : sources avec les imports des 7 derniers jours (créées, doublons, rejetées), journal des imports avec le motif de rejet et le champ en cause (jamais de donnée personnelle), couper ou rouvrir une source (`matching.config`). La création et les clés restent faites par script (`pnpm partenaire:source`).
- **Reste en 13d** : onglet « Facebook et invendues » (il dépend du moteur de conversion, lot 13b du plan). **Packs de crédits** : ils restent fixés par le catalogue et le script Stripe (D29, 10/25/50) ; un écran d'édition demanderait de créer des prix Stripe depuis l'admin, à décider.

- **Avis** (13e) : file d'après la maquette (en attente, risque élevé, publiés), **score de risque** (auteur lié à l'entreprise 40, même IP 30, texte proche 25, compte de moins de 48 h 20, sans preuve 10) ; publier (note de l'entreprise recalculée), refuser avec un motif prédéfini envoyé à l'auteur, demander une preuve, suspendre, supprimer définitivement ; jamais de modification du texte. Chaque nouvel avis crée sa tâche dans la file.
- **Litiges** (13e) : fil d'échanges, message du médiateur aux deux parties, clôture (résolu ou clos sans suite) avec rappel ou avertissement éventuel à l'artisan.
- **Finances** (13e) : MRR, abonnés et part en annuel, appels d'offres du mois, factures, codes promo (lecture), remboursements ; **export CSV mensuel** journalisé (date, pièce, client, HT, TVA, TTC, moyen).

- **Algorithme** (13f) : poids (en %, total 100), seuils et options ; **bac à sable** qui rejoue une demande passée et compare rangs et scores sans rien écrire ; publication versionnée lue par les Functions du matching.
- **Référentiels** (13f) : prix privés de chaque prestation (chaque nombre du barème, nouvelle version, ancienne archivée), retrait ou remise en ligne d'une prestation ; **fonctionnalités** (feature flags) activables avec motif.
- **Contenus** (13f) : annonces in-app (public, ton, période) affichées en haut des espaces artisan et particulier.

- **Équipe et audit** (13g) : membres, invitation (lien pour choisir le mot de passe, double authentification à la première connexion), changement de rôle, désactivation (sessions coupées) ; jamais soi-même ni le dernier superadmin ; journal d'audit filtrable (action, acteur, cible) et exportable.
- **RGPD** (13g) : demandes enregistrées avec l'échéance d'un mois, export des données, anonymisation d'un compte particulier, constat pour les autres cas ; preuve archivée et téléchargeable, consultation journalisée.
- **Tests** : 24 scénarios sur émulateur (`tests/admin.test.ts`) et un test de bout en bout par écran (`e2e-pro/admin*.spec.ts`), tous verts ; CI verte.
- **Pages communes (fait le 07/10/2026)** : Référentiels › Pages communes, textes SEO des 11 communes (introduction, bâti, secteurs, risques, points fréquents) ; chaque enregistrement crée une version (la précédente archivée, motif, audit, permission `communes.modifier`) et régénère la page publique ; sans version en base, les textes de `docs/data/communes.json` s'affichent. Modèle : `referentiel/communes/items/{slug}`.
- **Reste du lot 13** : métiers et labels éditables depuis l'admin. **Choix** : je ne l'ai pas fait, car les métiers et labels sont des identifiants utilisés par le matching, la recherche, le SEO et les données des artisans ; les rendre modifiables sans migration casserait des données. Ajouter un métier reste une modification du dépôt (`docs/data`), à décider si un écran est utile.

**À signaler**
1. **ADM-01** dit « le modérateur ne voit que Projets et Avis » ; la maquette et les permissions du lot 2 lui donnent aussi la file de travail, les artisans, les demandes, les appels d'offres et les litiges. J'ai suivi la maquette (le test vérifie qu'il ne voit ni les finances, ni l'équipe, ni le RGPD, ni l'algorithme, et que ces adresses renvoient une 403). À confirmer.
2. **Tests** : les émulateurs n'ont pas d'application d'authentification ; `ADMIN_MFA=desactive` coupe l'exigence pour les tests de bout en bout seulement (refusé en production). La vraie double authentification se vérifie en recette.
3. **Invitations admin** : pas de limite de domaine pour l'instant (votre choix).
4. **Modèle** : `admins/{uid}.dernierAcces` utilisé pour l'inactivité ; jeton d'impersonation avec le claim `imp` ; `filesModeration.resolution`, `traiteePar`, `traiteeLe` ; index factures et emails (statut + date).
5. **Permissions modifiées** : le modérateur reçoit en plus `artisans.verifier`, `leads.lire`, `leads.rembourser`, `litiges.traiter` (comme la maquette). **Priorités** des tâches réalignées sur la maquette (5 = la plus urgente) et deux permissions inexistantes corrigées dans les tâches créées par le matching.
6. **Permissions choisies (13d), à confirmer** : promo avec `leads.prix` ; déblocages maximum et accès avec `leads.publier` ; simuler un barème avec `leads.prix`, le **publier avec `leads.prix_illimite`** (admin et superadmin) ; rembourser sur la carte avec `finances.rembourser_carte` (admin et superadmin).
7. **Barèmes** : les paliers de qualité, de concurrence, de niveau et d'aides restent modifiables seulement par script pour l'instant (pas dans l'écran) ; les métiers s'affichent par leur identifiant.
9. **Points 13e à trancher** : (a) l'ouverture d'un litige par le particulier ou l'artisan n'existe pas encore (seul l'admin les traite) ; (b) codes promo en lecture seule : leur création se fait dans Stripe, à brancher si vous le souhaitez ; (c) l'export comptable lit Firestore : les factures d'abonnement, les déblocages par carte et les packs (prix du catalogue D29) ; les **avoirs** (remboursements) n'y figurent pas encore et Stripe reste la référence comptable ; (d) poids du score de risque des avis choisis par moi ; (e) trois nouveaux modèles d'email en squelette : `avis-preuve-demandee`, `litige-message`, `litige-decision`.
11. **Points 13g** : l'export RGPD et la réponse à la personne s'envoient à la main (le fichier est téléchargé depuis l'admin) ; un modèle d'email dédié reste à écrire ; nouveau modèle « invitation-equipe-admin » en squelette.
10. **Points 13f** : les métiers, labels et pages communes ne sont pas encore éditables depuis l'admin (le matching et le SEO en dépendent, à faire avec précaution) ; `config/app` n'est lu par aucun code, je ne l'ai donc pas exposé (les fonctionnalités passent par `config/flags`) ; modèle : `matchingConfig` reçoit `options` et `motif`, `referentiel/prestations/prix/{id}/versions`.
8. **Modèle (13d)** : `grilleTarifaire` reçoit `prixBaseDefaut` et `seuilsConcurrence` ; `remboursementLead` reçoit `appelOffresId`, `demandeId`, `motifDecision` (identifiant = celui de l'achat) ; `demande` reçoit `contestationsAcceptees` et `douteux` ; index `demandes` et `appelsOffres` (statut + date décroissante) ; client Stripe : `refunds.create` (remboursement intégral du paiement, clé d'idempotence).

## 21. Lot 13b — Conversion et séquences (en grande partie fait le 05/10/2026)

**Fait**
- **Cœur** (`@ph/core/conversion`) : score, offre cible, étape, groupe témoin, pression et créneaux, séquences par défaut (S1, S4 à S9), chiffres obligatoires par modèle, position dans le secteur, signaux (concurrent passé devant, crédits achetés, demandes exclusives manquées, garantie Premium tenue, passage à l'année après la 3e échéance mensuelle payée — lien vers la page Facturation, car le changement de formule se fait dans le portail client Stripe, qui doit autoriser le passage mensuel → annuel ; proposition de Premium 30 jours avant le renouvellement d'une Visibilité annuelle ; appel d'offres du métier complet avant le résumé de 7 h ; une réponse à un email de conversion (Resend Inbound) crée une tâche « réponse commerciale » et met la séquence en pause, artisan ou prospect, sans stocker le texte, une fois par semaine — champ `appelsOffres.completLe` ajouté), remises et codes personnels, demandes offertes, libellés.
- **Moteur** : `cycleCalculer` (5 h : vues, position, dépense 30 jours, étape, séquence, signaux), `cyclePlanifier` (7 h et 18 h 15 : signaux d'abord, puis séquences), `cycleHebdo` (lundi : `prem-demandes-manquees`), `cycleCodesExpires` (chaque heure), `cycleDemandesInvendues` (chaque heure). Chaque décision est tracée, y compris les non-envois et leur raison.
- **22 emails de conversion rédigés** (catégorie `offres_pro`), avec les vrais chiffres ; sans chiffre, l'email ne part pas.
- **Codes promo personnels** (CONV-01, 02) : réservés à l'envoi, créés chez Stripe au premier clic (usage unique, réservés au client, date de fin réelle), appliqués sans saisie par le lien ; le paiement les marque utilisés, recalcule l'étape tout de suite (plus aucune offre ensuite) et trace la conversion. Le rappel J+17 ne part que si l'offre a été ouverte.
- **Demandes invendues offertes** (CONV-07) : 24 h sans déblocage → 5 artisans Gratuit du secteur ; les 3 premiers qui activent Visibilité la reçoivent débloquée ; une fois par entreprise.
- **Tâches d'appel automatiques** : activation (J+10, score ≥ 40), appel commercial (J+7, score ≥ seuil réglable), risque de résiliation (14 jours sans activité du propriétaire, lue sur `membres.derniereActivite`) ; séquence en pause tant que la tâche est ouverte.
- **Mise en veille** : chaque email offres_pro remis compte comme non ouvert jusqu'à son ouverture (webhook Resend) ; après N d'affilée (réglage), plus d'email commercial ; une ouverture ou un clic remet à zéro. Champ ajouté : `emails.compteNonOuvert`.
- **Statistiques** : `cycleAgreger` (1 h 30) écrit `cycleStats/{jour}` (étapes, envois, ouvertures, clics, conversions et revenu par modèle, témoin) ; chaque conversion est attribuée au dernier email planifié dans les 7 jours, avec le montant réellement payé (remise déduite, prix du catalogue HT). La vue d'ensemble lit ces agrégats.
- **Prospects** (validé le 05/10/2026) : sur `/pro`, « Pas encore prêt ? Recevez cette estimation par email » (texte d'usage de l'adresse à côté du bouton) ; un prospect par adresse, jamais si l'adresse a déjà un compte (même réponse dans tous les cas) ; `prospect-estimation` part tout de suite (demandes estimées comme sur la page, inscrits à 20 km, budget moyen des vraies demandes du département sur 90 jours, absent sinon) ; l'inscription arrête la séquence. Conservation 3 ans. Suite (`cycleProspects`, 7 h 05) : une vraie demande du métier à moins de 15 km arrivée la veille (de J+1 à J+30, une par semaine), « dernière » signée à J+12, résumé de la zone le 1er du mois pendant 6 mois (à partir de J+20) ; un email par jour au plus, sans chiffre rien ne part. Index ajouté : demandes (métier + date).
- **Facebook et invendues** (onglet de l'admin des appels d'offres, CONV-08) : texte du jour (5 à 8 demandes des dernières 24 h du département choisi, travaux, commune, budget, délai — rien d'autre n'est lu), bouton copier, « marquer comme publiée » (audit, permission `leads.publier`), résultats 30 jours (prospects venus du groupe, demandes offertes et reçues), demandes invendues offertes de la semaine. Les prospects arrivés par le lien du groupe sont marqués `source: facebook`. Les noms de départements n'existent pas dans les données : le titre dit « département 33 ».
- **Résiliation (S8, sans maquette, fait « au mieux » le 05/10/2026)** : lien « Résilier mon abonnement » sur la page Facturation → `/pro/abonnement/resilier` : raison obligatoire, une alternative calculée côté serveur (Premium trop cher → Visibilité via le portail Stripe ; pas assez de demandes ou Visibilité trop chère → −50 % pendant 2 mois, coupon `ph_retention_50_2m` appliqué à l'abonnement ; saison creuse → facturation suspendue 2 mois, reprise automatique ; autre → tâche d'appel), une seule offre de rétention par 12 mois, puis résiliation en fin de période (`cancel_at_period_end`, raison en métadonnée). L'email `resiliation-alternative` reprend le produit et la date de fin réels. Les valeurs (−50 %, 2 mois) suivent CONVERSION et restent liées à D32c ⏳. **À régler dans Stripe** : le portail client permet encore de résilier directement ; désactiver la résiliation dans le portail pour que tout passe par ce parcours.
- **Tests A/B (fait « au mieux » le 05/10/2026)** : objet B rédigé par moi pour `vis-position`, `vis-offre-lancement` et `prem-bilan-visibilite` (à relire), séquences S4, S5 et S6 en test A/B sur ces étapes, variante enregistrée sur chaque email ; `cycleTestsAB` (lundi 6 h) compare les taux de clic sur 60 jours (200 envois minimum par variante) et ne garde que la gagnante à 95 % de confiance (nouvelle version de la séquence, audit `moteur-ab`).
- **Écran `/admin/conversion`** : vue d'ensemble, séquences (créer, modifier, dupliquer, pause, supprimer avec devenir des entreprises, versions et audit), journal filtré, fiche cycle (pause, exclusion, étape forcée), tâches, réglages.

**À trancher ou signaler**
1. **D32c (⏳) remises** : valeurs codées par défaut (−30 % sur 12 mois, 72 h, 7 j en reconquête, une remise tous les 90 jours). La relance `vis-offre-relance` passe de J+90 à **J+104** (validé le 05/10/2026) pour respecter la règle des 90 jours.
2. **D32d (⏳) catégorie offres_pro** et **D32e (⏳) relances signées Julie** : en place, à valider juridiquement.
3. **Choix faits par moi** : valeur d'un crédit dans les emails = 10 € (« 5 crédits (50 €) ») ; budget d'une demande manquée = milieu de la fourchette ; distance minimale affichée 1 km ; délai d'activation d'une demande offerte 48 h.
4. **Modèle de données** : `codesPromo.stripePromotionCodeId` devient facultatif ; `cycleEtat` reçoit `codeActif`, `demandeOfferte`, `demandeOfferteRecue`, `derniersSignaux`, `signal`, `signaux.montantAchete30j` ; `appelsOffres` reçoit `offerteLe`, `offerteA` ; `emails` reçoit `ouvertLe`, `cliqueLe` ; nouveau moyen de déblocage `offerte_conversion` ; abonnement Stripe : métadonnée `codePromo` ; index ajoutés (attributions exclusives, codes, artisans par métier et plan, traces par séquence, témoin, tâches). La liste des délais souhaités est passée dans `@ph/core/demandes`.
5. **Fait (07/10/2026)** : `prospect-temoignage` (J+5) part avec le délai moyen réel avant la 1re demande (artisans du métier inscrits depuis moins de 6 mois dans le département du prospect, au moins 3 mesures, sinon rien) et les demandes estimées gardées à l'inscription du prospect. `vis-recherches-manquees` : chaque recherche « métier + ville » de l'annuaire (robots exclus, écrite après la réponse) incrémente un compteur du jour ; `cycleCalculer` en tire les recherches du secteur sur 30 jours et celles des 7 jours où la fiche n'était pas dans les 10 premières ; signal à partir de 10, au plus tous les 14 jours. Tests : core, `prospects.test.ts`, `cycle.test.ts`, règles.
   - ⚠️ **Changements de données à valider** : nouvelle collection `recherchesSecteur/{jour}_{metier}_{ville}` (Admin SDK seulement, aucune donnée personnelle, TTL 40 jours sur `expireLe`) ; `prospects.codePostal` et `prospects.demandes30j` (facultatifs) ; `cycleEtat.signaux.recherchesManquees7j` ; `signaux.recherchesSecteur30j` enfin alimenté ; index `attributions` (groupe) `artisanId` + `proposeeLe`.
   - **Journal en direct (fait)** : écoute de la dernière trace `cycleTraces` dans le navigateur (règle de lecture `cnv` existante), relecture serveur à chaque nouvelle décision ; export CSV filtré (1 000 lignes au plus, `conversion.lire`, double authentification, export audité `adminExportJournalConversion`). Lot 13b terminé.

## 22. Lot 13c — Comportement et IA (en grande partie fait le 05/10/2026)

Découpage validé le 05/10/2026 : 13c-1 traceur, 13c-2 `/api/t` et stockage, 13c-3 agrégation de nuit, alertes et tests A/B des pages, 13c-4 écran `/admin/comportement`, 13c-5 assistant IA, 13c-6 aide à la rédaction. Replays « maison, légers » (curseur, clics, défilement rejoués sur une capture, pas de DOM) ; assistant prêt mais coupé tant que `ANTHROPIC_API_KEY` n'est pas posée.

**Fait (13c-1)**
- **Nouveau paquet `@ph/tracker`** (dépendance signalée, 3,7 Ko compressé, test de poids < 6 Ko) : résumé de la page vue tenu en mémoire et envoyé une fois (`sendBeacon` à la sortie ou au changement de page, repli `fetch` keepalive, envoi de secours à 60 s) ; cellules de 20 px sur la mise en page de référence (1280 / 768 / 390 px), attention pondérée par la durée des arrêts, profondeur par paliers de 5 %, temps par section, survols et clics des éléments `data-ph`, clics morts, clics de rage, hésitations (arrêt de 2 s sans clic dans les 5 s), champs (temps, abandon, jamais la valeur), sortie (section, type, intention), conversion, trajet simplifié (10 % des sessions ordinateur, 40 points), replay compact plafonné à 2 000 événements (5 % des sessions, ou rage, ou abandon).
- **Consentement** : démarre seulement avec « Mesure d'audience détaillée » et hors Do Not Track / Global Privacy Control ; retrait du consentement en cours de visite = rien n'est envoyé et les repères de session sont effacés. Lien « Ne plus mesurer ma visite » dans le pied de page public.
- **Pages suivies** (`PAGES_SUIVIES`, `@ph/core/comportement`) : accueil, annuaire, simulateur, `/pro`, diagnostic ; sections marquées (`data-ph-section`), offres, prix et boutons marqués (`data-ph`) ; conversions signalées : inscription commencée sur `/pro`, demande envoyée par le simulateur. Les espaces connectés ne sont pas suivis.
- **Schéma** `entreeResumeVisite` (strict, borné, clés sans texte libre).

**Fait (13c-2)**
- **Route `/api/t`** : robots et navigateurs automatisés écartés, même origine, 64 Ko au plus, schéma strict, page et espace vérifiés, débit limité par IP hachée avec un sel du jour (`COMPORTEMENT_SALT_SECRET`), mesure coupable et échantillonnable par session (`config/comportement`, relue toutes les 5 min). Enveloppe `actionMesure` (sans session ni App Check : un `sendBeacon` ne porte pas d'en-tête).
- **`comportementSessions/{vueId}`** : une écriture par envoi, le dernier l'emporte ; champ `jour` (Paris) pour l'agrégation ; expiration à 35 jours.
- **Replays** : JSON compressé dans `replays/{page}/{jour}/{vueId}.json.gz` (bucket `REPLAYS_BUCKET`, à créer avec une règle de cycle de vie à 30 jours ; aucune règle Storage ne l'ouvre aux clients) ; 300 par jour au plus (compteur dans `rateLimits`), un seul quota par page vue même après un envoi de secours.
- Tests : émulateur (7) et e2e CMP-02 côté serveur.

**Fait (13c-3)**
- **Calculs purs** (`@ph/core/comportement`) : agrégation d'une journée par appareil (et `tous`, sans cartes), en compteurs additifs (cartes de clics, d'attention et de mouvements, sessions par palier de défilement, sections vues / lues plus de 3 s / sorties / conversions si lue, éléments, sources, variantes) ; cumuls par simple somme ; détection (aucune alerte sous 200 sessions ; clics morts > 2 %, rages > 0,5 %, hésitations > 10 %, section dont le taux de sortie dépasse 1,5 fois la moyenne, baisse de conversion > 20 % sur 7 jours contre les 28 précédents) ; tests A/B des pages (répartition `hash(sessionId) % 100`, bêta-binomial, bascule **proposée** à 95 %, 100 sessions minimum par variante).
- **`comportementAgreger`** (3 h) : `comportementAgregats/{page}_{jour}_{appareil}` puis cumuls `{page}_{7j|30j|90j}_{appareil}` (une lecture par écran d'admin), alertes dédoublonnées (une par page, type et élément ; une alerte ignorée le reste ; une alerte traitée qui revient est rouverte), tâche `friction_page` dans la file si gravité ≥ 4, résultat des tests A/B en cours (jamais de bascule). Index ajoutés : sessions (page + jour), agrégats (page + appareil + jour).
- Tests : 32 tests purs, 5 sur émulateur (CMP-03 côté données, CMP-04).

**Fait (13c-4)** — écran `/admin/comportement` (maquette « Admin Comportement ») : page réelle dans un cadre à la largeur de référence (le traceur ne mesure jamais une page encadrée), six calques (clics, trajets, attention, défilement avec seuils 75/50/25 %, clics morts et rage encadrés, sorties par section) avec opacité réglable ; filtres page / appareil / période dans l'URL ; **une seule lecture** de l'agrégat pré-cumulé par affichage (CMP-03) ; indicateurs, alertes ouvertes (« Demander à l'IA » préremplit la question, « Marquer traitée » / « Ignorer » avec audit, permission `comportement.configurer`), éléments et sections (le survol d'une ligne la surligne sur la page). Onglet **Replays** (permission `comportement.replays`) : 30 dernières sessions avec leur issue, lecteur (curseur, trace, clics, défilement, vitesses ×1/×2/×4), chaque lecture journalisée (`adminLectureReplay`). Palette des cartes ajoutée aux tokens (`echelleChaleur`, `couleursComportement`). Index : sessions (page + aReplay + date), alertes (page + statut + gravité). e2e : CMP-03 et lecture de replay.

**Fait (13c-5)** — assistant IA de l'admin (`/admin/ia`, maquette « Admin IA ») :
- **Contrat** (`@ph/core/ia`) : sortie validée par Zod (et schéma JSON envoyé au modèle), contrôle automatique que **chaque valeur citée existe dans le contexte** (IA-01), bornes par mode (rapide 3 à 6, audit 7 étapes notées et 6 à 12, IA-04), étape et gain obligatoires (IA-05), coût en centimes (arrondi au-dessus), prompt système versionné (jamais « lead », aucun chiffre inventé), clé de cache.
- **Serveur** (`@ph/firebase/ia`) : contexte de nuit `iaContexte/{périmètre}` (landings, parcours, emails, offres, fiches ; agrégats seulement, ≤ 6 000 jetons), analyse avec cache 24 h sans nouvel appel (IA-02, « Relancer » pour forcer), quota 30 par jour et par membre, budget 10 €/mois (alerte à 80 %, coupure à 100 %, IA-03), seuls les périmètres choisis envoyés (IA-06), une nouvelle tentative si la sortie est refusée, puis échec sans rien enregistrer d'inventé ; actions : tâche `recommandation_ia`, brouillon `abTests`, « faite », « ignorer » avec motif qui rejoint `config/ia.consignes` (audit à chaque action). Synthèse du lundi 7 h (`iaSyntheseHebdo`, Sonnet) envoyée aux superadmins avec l'évolution des notes (IA-07) ; `iaContexteNuit` à 3 h 30.
- **Modèles** : Claude Haiku 4.5 par défaut, Claude Sonnet 5.5 pour l'analyse approfondie et la synthèse (avec repli serveur si le modèle décline) ; prompt système et contexte mis en cache. **Nouvelle dépendance** : `@anthropic-ai/sdk` dans `@ph/firebase`.
- **Coupé sans clé** : sans `ANTHROPIC_API_KEY`, l'écran l'indique et le bouton est désactivé ; la Function du lundi ne fait rien.
- Tests : 9 purs, 11 sur émulateur avec un faux modèle, e2e de l'écran.

**Fait (13c-6)** — assistant de rédaction de Ma Fiche (IA_ADMIN §8) : dans l'éditeur « À propos », « Relire et corriger » et « Réécrire » (Plus professionnel, Plus chaleureux, Plus court, Plus convaincant) ; la proposition s'affiche à côté, « Remplacer mon texte » ou « Garder le mien », rien n'est enregistré sans « Enregistrer ». Serveur : route `/api/pro/redaction` (droit `fiche.modifier`), Claude Haiku 4.5, 900 jetons, 20 utilisations par jour et par entreprise (`iaQuotas/{artisanId_jour}`), limites 1 200 (présentation) et 400 (chantier) caractères, **toute certification citée (RGE, Qualibat, décennale) doit figurer dans les labels de la fiche** sinon la proposition est écartée après une nouvelle tentative ; journal `iaRedactions` sans le texte (type, action, ton, accepté, jetons, coût ; TTL 90 jours). Sans clé : message clair, édition manuelle intacte. Tests : 6 purs, 5 sur émulateur, e2e.

**Fait ensuite (07/10/2026)** : « Ajouter un projet » reçoit une description (400 caractères) et l'assistant (« Rédiger à partir des infos », relire, réécrire) ; les réglages de l'IA sont modifiables à l'écran (assistant actif, synthèse du lundi, budget saisi en euros et stocké en centimes, quota du jour, retrait des consignes apprises ; audit `adminReglagesIa`).

**Fait le 09/10/2026** :
- **Questions de suivi** sur une analyse : même modèle et même contexte (préfixe en cache), quota et budget de l'assistant, 10 au plus par analyse, chaque valeur citée vérifiée dans le contexte (une nouvelle tentative, sinon refus sans rien enregistrer) ; échanges gardés dans `iaAnalyses.suivis`.
- **Effet à 30 jours** : chaque nuit après le contexte (`iaContexteNuit`, seulement avec la clé), au plus 10 recommandations « faites » depuis 30 jours ; Haiku compare les valeurs des preuves d'origine au contexte du jour ; « avant » doit être une preuve d'origine, « après » une valeur du contexte actuel, sinon « Effet non mesurable » (une seule fois). Affiché sur la carte (verdict, résumé, avant → après). Champs `iaRecommandations.faiteLe` et `effet` ; index `statut` + `faiteLe`.
- **Taux d'acceptation de la rédaction** dans Admin › IA (30 jours, par action, coût).
- **« Utiliser ce texte »** : copie la proposition. Il n'existe pas d'éditeur de textes d'emails ou de pages dans l'admin (les modèles d'email sont dans le code, l'éditeur de séquence ne règle que l'ordre et les délais) : l'ouverture directe d'un éditeur attendra qu'un tel éditeur existe.

**Reste du lot 13c** : variantes B affichées sur les pages (tests A/B des pages) — **à décider avec vous** : quelles pages et quels textes tester (le calcul et la bascule proposée sont prêts).

**À signaler**
1. COMPORTEMENT §3 parle de cellules de 40 px, §4 de 20 px : j'ai pris 20 px (l'agrégation pourra regrouper).
2. Modèle : `sessionComportement` reçoit `sessionId`, `appareil`, `hauteur`, `champs`, `abandon`, `elements.*.hesitations`, `sortie.intention`, `jour` ; `conversion` devient l'objectif atteint (`inscription`, `demande`, `paiement`) au lieu d'un booléen.
3. **Choix faits par moi (13c-3)** : seuil d'hésitation à 10 % des sessions (non chiffré dans COMPORTEMENT) ; « section qui fait partir » = taux de sortie > 1,5 × la moyenne des sections avec au moins 30 sorties ; les médianes des cumuls sont la moyenne des médianes du jour pondérée par les sessions (approximation) ; `scroll` stocke des nombres de sessions (la part se calcule à l'affichage). L'alerte « élément vu par moins de 30 % » n'est pas calculée : le traceur ne sait pas si un élément a été vu, seulement les sections.
4. **Tests A/B des pages** : l'évaluation est prête, mais aucune page n'affiche encore de variante B (à décider page par page avec le contenu).
5. **Choix faits par moi (13c-5)** : l'analyse se lance depuis une **action serveur** de l'admin (comme toutes les écritures du back-office) et non depuis une Function appelable ; la synthèse du lundi est une Function. La clé doit donc être posée côté site **et** côté Functions. Conversion dollars → euros à 0,95 pour le budget. « Utiliser ce texte » crée une tâche (l'ouverture directe de l'éditeur de séquence reste à faire) ; pas encore de questions de suivi sur une analyse ni de mesure de l'effet à 30 jours ; réglages de l'IA en lecture seule à l'écran. L'email `ia-synthese-hebdo` utilise le squelette (texte + bouton).
6. **À créer avant la production** : le bucket des replays (UE) avec sa règle de cycle de vie à 30 jours, le secret `COMPORTEMENT_SALT_SECRET` et, pour activer l'assistant, `ANTHROPIC_API_KEY` (site et Functions).

## 23. Lot 14 — Qualité et préparation de la mise en production (09/10/2026, rien déployé)

Plan validé le 09/10/2026.

**Fait**
- **En-têtes de sécurité** (`apps/web/lib/securite.ts`, posés par `proxy.ts`) : CSP, HSTS (production seulement), `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`. **Choix à valider** : pages publiques **sans nonce** (`script-src 'self' 'unsafe-inline'` + Google), car un nonce rendrait chaque page dynamique et supprimerait le cache (budget EXPLOITATION §1) ; espaces connectés (pro, admin, Mon espace) **avec nonce et `strict-dynamic`**. Cadres limités au site (et non `DENY`) : l'écran Comportement de l'admin affiche les pages publiques dans un cadre. Test e2e : en-têtes présents, aucune violation de CSP ; suites publique et pro vertes avec la CSP.
- **App Check côté navigateur** (trou corrigé) : le serveur exigeait un jeton que le navigateur n'envoyait jamais (toutes les actions protégées auraient échoué en production). Chargé au premier geste du visiteur (pas d'effet sur l'affichage), jeton relu en en-tête ou dans un cookie court `ph_appcheck` (les Server Actions ne portent pas d'en-tête). Limite : une action déclenchée à la toute première interaction, avant l'arrivée du jeton (~1 s), est refusée une fois.
- **Statistiques des fiches** (`statsJour`, trou corrigé : jamais écrites jusqu'ici, alors que la page Statistiques, le cycle de conversion et le rapport hebdomadaire en dépendent) : vues (une par onglet), clics sur le téléphone et sur « Demander un devis » par `POST /api/fiche/evenement` (compteur anonyme, sans cookie ni identifiant, robots écartés, même origine, débit limité) ; demandes reçues comptées à l'attribution. Non fait : `vuesAnnuaire`, `demandesRepondues`, `devisEnvoyes`, `sources`.
- **Tâches planifiées** (`apps/functions/src/exploitation`) : `assurancesNuit` (décennale : J-30, J-7, J0, puis fiche retirée et label ôté jusqu'à la nouvelle attestation) ; `rapportHebdo` (lundi 8 h, Premium) ; `compteursMois` (**trou corrigé** : `demandesRecuesMois` n'était jamais remis à zéro, tout artisan restait bloqué à son quota dès le 2e mois) ; `intentionsPopularite` (1er du mois, 90 jours de demandes, rien sous 200 demandes) ; `comptesInactifs` (dimanche : avertissement `compte-inactif` puis suppression à 3 ans, jamais un artisan ni l'équipe, 100 suppressions au plus par passage). Tous testés sur émulateur. `purgesNuit` (2 h 30) : demandes et dossiers de diagnostic arrivés à `expireLe` (3 ans) anonymisés — coordonnées remplacées, précisions, photos (fichiers compris), IP, navigateur et messages effacés, statistiques gardées — et traces `matching` supprimées à 18 mois. Champ ajouté : `anonymiseeLe`.
- **Flags et maintenance** (trous corrigés) : le site lisait les flags à la racine de `config/flags` alors que l'admin les écrit dans `valeurs` (aucun interrupteur de l'admin n'avait d'effet) ; l'interrupteur « maintenance » de l'admin est maintenant suivi par le proxy (relu toutes les 30 s), `MAINTENANCE=1` reste le recours. e2e.
- **Migrations** : `executerMigration` (idempotent, lots de 400, reprise au curseur `migrations/{id}`) et `pnpm migrer <id> --dry-run | --executer` ; registre vide pour l'instant.
- **Tests transverses** (`e2e/transverse.spec.ts`) sur 11 pages publiques et 4 appareils : aucune erreur axe sérieuse ou critique, focus visible au clavier, console et réseau sans erreur (ALL-02, ALL-03), titres et descriptions uniques (ALL-06). Corrigé au passage : liens au fil du texte soulignés (aide, avis), suffixe « PRO » du logo et prix barrés de `/pro` plus contrastés. **Dépendance** : `@axe-core/playwright` en développement dans `@ph/web` (déjà dans `@ph/ui`).
- **Docs** : `docs/RUNBOOK.md` (incidents, maintenance, retour arrière, sauvegardes) et `docs/DEPLOIEMENT.md` (environnements, variables, ordre de déploiement, à faire une fois, tâches planifiées, liste de contrôle avec les 🔒 D13, D18, D20, D22).
- Export et suppression de compte : déjà faits (Mon espace, Mon compte pro), vérifiés.

**Reste**
- Sauvegardes : commande `gcloud` à lancer une fois par environnement (DEPLOIEMENT §4), pas de code.
- ALL-01 (captures comparées aux maquettes) : non automatisé. ALL-04 : une erreur dans l'espace pro, l'admin ou Mon espace s'affiche **dans le cadre** de l'espace (`ErreurSection` : message, identifiant d'incident envoyé à Sentry, « Réessayer ») ; les squelettes `loading.tsx` ont été écartés, car ils font partir la réponse en streaming (statut 200) et cassent le 403 de l'admin et les redirections de session ; ALL-02/03 étendus aux espaces connectés (`e2e-pro/transverse.spec.ts`, 8 pages pro et 8 pages admin) ; corrigé : logo de l'admin illisible sur le fond foncé, liens du tableau de conversion soulignés, image de test de connexion de Firestore autorisée par la CSP.
- Lighthouse : budget suivi par la CI.
- Rien n'est déployé : la mise en ligne attend le « go » du propriétaire et les 🔒 de DECISIONS.

## 2. Incohérences et zones floues

**Toutes tranchées le 27/09/2026** : propositions retenues et documents corrigés (DECISIONS D5, D6, D8, D15, D17 passées en ✅ ; nouvelles décisions D40 à D43). Détail conservé ci-dessous pour mémoire.

1. **Deux fichiers de suivi.** CLAUDE.md, PLAN_DEV §2 et README citent `PROGRESSION.md` ; CLAUDE.md (« Où trouver quoi »), ARCHITECTURE §13 et les commandes `/nouveau-lot`, `/fin-lot`, `/reprise` citent `AVANCEMENT.md`.
   → *Proposition* : `AVANCEMENT.md` = suivi détaillé (ce fichier), `PROGRESSION.md` = tableau de statut court ; les deux mis à jour par `/fin-lot`. Ou fusionner dans `AVANCEMENT.md` et supprimer `PROGRESSION.md` (plus simple).
2. **Routes divergentes entre README/ACCEPTANCE et PLAN_DEV §4.**
   | Écran | README / ACCEPTANCE / INTEGRATIONS | PLAN_DEV §4 / CONVERSION |
   |---|---|---|
   | Diagnostic | `/diagnostic-immobilier`, `/estimation`, `/[commune]` | `/diagnostic`, `/diagnostic/[commune]` |
   | Connexion | `/pro/connexion` | `/connexion` |
   | Avis | `/avis` | `/avis/[jeton]` |
   | Paiement | `/pro/abonnement/premium` et `/visibilite` | `/pro/paiement?offre=&facturation=&code=` |
   → *Proposition* : garder les routes de README (plus SEO pour `/diagnostic-immobilier/...`, déjà dans ACCEPTANCE) ; `/avis` avec `?jeton=` facultatif ; `/connexion` unique pour tous les publics avec redirection `/pro/connexion` → `/connexion?espace=pro` ; paiement : `/pro/abonnement/[offre]?facturation=&code=`. Mettre PLAN_DEV §4 et CONVERSION à jour en conséquence.
3. **Emplacement du code : `lib/…` vs `packages/…`.** CLAUDE.md (règle 2 : `lib/schemas`), README, COMPTES §6.1, DATABASE (`lib/simulateur/formules.ts`), EMAILS et INTEGRATIONS parlent de `lib/` ; ARCHITECTURE et les prompts des lots 1-3 imposent `packages/core/*`.
   → *Proposition* : ARCHITECTURE fait foi ; `lib/schemas` = `packages/core/schemas`, `lib/simulateur` = `packages/core/simulateur`, `lib/notifications/notifier.ts` = `apps/functions/src/notifications/notifier.ts` (ou `packages/firebase` côté serveur). Corriger CLAUDE.md et les autres documents.
4. **Packs de crédits.** DECISIONS D29 : packs de 10, 25 et 50 crédits ; INTEGRATIONS §1 : `price_pack_5`, `price_pack_10`, `price_pack_25`.
   → *Proposition* : D29 fait foi (10/25/50) ; les identifiants Stripe deviennent `price_pack_10/25/50`, et les packs restent pilotés par `packsCredits`.
5. **Variables Stripe incomplètes.** INTEGRATIONS §8 n'a qu'un `STRIPE_PRICE_VISIBILITE` alors qu'il y a deux prix (annuel, mensuel) ; rien pour le siège supplémentaire (D26, quantité `seat`) ni pour les packs.
   → *Proposition* : `STRIPE_PRICE_VISIBILITE_ANNUEL`, `STRIPE_PRICE_VISIBILITE_MENSUEL`, `STRIPE_PRICE_SIEGE`, `STRIPE_PRICE_PACK_10/25/50` (ou lecture par `lookup_key` Stripe, sans variables : plus robuste, créé par le script idempotent du lot 11).
6. **Code promo.** INTEGRATIONS §1 : « −30 % sur le premier mois » (coupon `duration: once`) ; D32c/CONVERSION : codes personnels −30 % max, 1 fois / 90 j, expiration réelle. Un −30 % « premier mois » n'a pas de sens sur un annuel payé en une fois.
   → *Proposition* : −30 % appliqué à la première facture (mensuelle ou annuelle), codes personnels selon D32c ; supprimer la mention générique d'INTEGRATIONS.
7. **Fournisseur SMS.** D2 : Brevo ; EMAILS §1 : « Brevo SMS ou Twilio » ; variables génériques `SMS_API_KEY`.
   → *Proposition* : Brevo seul, derrière une interface `EnvoiSms` pour pouvoir changer ; variable `BREVO_API_KEY`.
8. **BigQuery.** README décrit COMPORTEMENT comme « chaîne BigQuery » et IA_ADMIN §3 lit « Firestore + BigQuery », alors que COMPORTEMENT §3 et COUTS excluent BigQuery au lancement.
   → *Proposition* : pas de BigQuery au lancement ; `construireContexte` lit les agrégats Firestore (`cumuls 7/30/90 j`). Corriger README et IA_ADMIN.
9. **Tailwind 4 et « preset ».** D37 : Tailwind 4 + preset ; Tailwind 4 se configure en CSS (`@theme`), la notion de preset JS est héritée de la v3.
   → *Proposition* : le script de tokens génère `themes.css` + un fichier `@theme` partagé (`packages/config/tailwind/theme.css`) importé par le site et Storybook ; pas de `tailwind.config.js`.
10. **Nombre de prompts.** README annonce « les 13 prompts » ; il y a 18 lots (0 à 14, plus 12b, 13b, 13c). → corriger README.
11. **Route admin des appels d'offres.** ADMIN §2.5 : `/admin/leads` (le mot « lead » apparaît dans l'URL, visible par l'équipe) ; maquette `Admin Appels d offres`.
    → *Proposition* : `/admin/appels-d-offres` (règle de vocabulaire D34b).
12. **Case « jusqu'à 3 artisans ».** DATABASE §4 `miseEnRelation` : « case jusqu'à 3 artisans » ; MATCHING (en tête) dit que ce « 3 artisans par demande » est remplacé (demande garantie Premium = 1 artisan ; appels d'offres = 3 réponses max).
    → *Proposition* : renommer le libellé de la case (« Être mis en relation avec des artisans ») et documenter dans DATABASE quel canal il déclenche. **À trancher par vous** : une demande du site qui n'est pas une demande garantie Premium devient-elle automatiquement un appel d'offres ?
13. **Rayons.** Annuaire : filtre 5–60 km ; transmission des demandes : 10–100 km (D31c). Cohérent en soi, mais l'annuaire filtre-t-il sur la distance au client ou sur le rayon d'intervention déclaré par l'artisan ?
    → *Proposition* : distance au client ≤ filtre ET client dans le rayon déclaré de l'artisan.
14. **Branches.** CLAUDE.md : une branche `lot-XX-nom` par lot ; la session actuelle impose `claude/relaxed-meitner-lxsu0r`.
    → *Proposition* : en session web, travailler sur la branche imposée ; sinon `lot-XX-nom`. Merci de confirmer.
15. **Composants du lot 1.** Le prompt du lot 1 et ARCHITECTURE §5.3 citent Chip, Combobox, Toast… ; MOBILE ajoute Sheet, BottomNav, StickyActionBar. Aucun écart, mais le lot 1 est très gros (monorepo + ~22 composants + Storybook + CI + Lighthouse + Playwright + Sentry).
    → *Proposition* : le découper en 1a (monorepo, config, CI, émulateurs, `core/format`, enveloppes) et 1b (tokens, composants, Storybook, layouts, pages d'erreur).
16. **Données de départ.** Les chiffres annoncés concordent avec `docs/data/` (9 + 103 prestations, 15 familles, 137 intentions, 60 métiers, 11 communes). Aucun écart constaté.

## 3. Lignes ⏳ de DECISIONS.md qui bloquent les premiers lots

| Décision | Proposition | Lot touché | Pourquoi c'est bloquant |
|---|---|---|---|
| D5 Hébergement | Vercel `cdg1` | 1 | config Next.js (runtime, `output`), CI de prévisualisation |
| D6 Suivi des erreurs | Sentry UE | 1 | intégration site + Functions au lot 1 |
| D8 Feature flags | Remote Config + surcharge Firestore | 1-2 | `packages/core/flags.ts`, `config/flags` et règles au lot 2 |
| D15 Projets Firebase | `portail-travaux-dev/-staging/-prod` | 1-2 | `.firebaserc`, garde-fou du seed (émulateur ou staging) |
| D17 Dépôt Git | GitHub privé, `main` protégée, CI obligatoire | 1 | configuration de la CI et des branches |
| D9 Antivirus | extension « Scan files » | 2 | champ de statut de scan et règles Storage des documents |
| D26 Sièges | 3 inclus, +9 € HT | 2-4 | valeur par défaut de `siegesMax`, tests des invitations |
| D27 / D28 Crédits | 5 / mois, 10 € HT l'unité | 2-3 | portefeuilles et `packages/core/leads/prix` |
| D1 Emails | Resend | 4-5 | branchement des emails Auth (lot 4) et `notifier()` (lot 5) |
| D14 Sous-domaines | tout sur le domaine, emails `notifications.` | 5 | expéditeurs et DNS Resend |

Non bloquants avant le lot 5 : D2, D3, D4 (lot 7), D7, D19, D21, D23, D29, D32, D32c-e. Les 🔒 (D13, D18, D20, D22) ne bloquent que la mise en ligne.

## 4. Variables d'environnement et comptes externes

**Comptes à créer (MISE_EN_PROD étape 1)** : GitHub · Firebase Blaze (3 projets) · Vercel · Stripe (test) · Resend (domaine vérifié) · Brevo (SMS, expéditeur `PortailTrav`) · Typesense Cloud UE · clé API Sirene INSEE · Sentry UE · Anthropic · registrar du domaine. Pour le lot 1, seuls **GitHub, Firebase (dev) et Sentry** sont nécessaires ; tout le reste fonctionne sur émulateurs et captures locales jusqu'aux lots concernés.

| Service | Variables | Lot |
|---|---|---|
| Firebase (client) | `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_APP_ID`, `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` (App Check) | 1 |
| Firebase (admin) | `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY` | 1 |
| Site | `NEXT_PUBLIC_SITE_URL` | 1 |
| Sentry | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` (+ `SENTRY_AUTH_TOKEN` pour les sourcemaps en CI, absent des docs) | 1 |
| INSEE | `INSEE_API_KEY` | 4 |
| Resend / emails | `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `EMAIL_FROM`, `EMAIL_FROM_PRO`, `EMAIL_FROM_HUMAIN`, `EMAIL_REPLY_TO`, `EMAIL_REPLY_TO_COMMERCIAL`, `EMAIL_CAPTURE`, `EMAIL_WHITELIST`, `NOTIF_SIGNING_SECRET` | 5 |
| SMS (Brevo) | `SMS_API_KEY`, `SMS_SENDER` | 5 |
| Typesense | `TYPESENSE_HOST`, `TYPESENSE_ADMIN_KEY`, `NEXT_PUBLIC_TYPESENSE_SEARCH_KEY` | 7 |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_PREMIUM_MENSUEL`, `STRIPE_PRICE_PREMIUM_ANNUEL`, `STRIPE_PRICE_VISIBILITE` (à dédoubler, voir §2 n° 5) | 11 |
| Partenaires | `PARTENAIRE_API_KEYS` (Secret Manager) | 12b |
| Conversion | `RESEND_INBOUND_SECRET` (webhook Resend Inbound, adresse du signataire, route `/api/resend/inbound`) | 13b |
| Comportement | `REPLAYS_BUCKET`, `COMPORTEMENT_SALT_SECRET` (Secret Manager) | 13c |
| IA | `ANTHROPIC_API_KEY` (Secret Manager) | 13c |

Les clés passent uniquement par `.env.local` (non commité) et les secrets Vercel / Firebase, jamais par le chat.

## 5. Réponses du cadrage (27/09/2026)
1. Suivi : fusion dans `AVANCEMENT.md` (D43).
2. Routes : proposition validée (D40).
3. Une demande du site hors quota Premium garanti devient automatiquement un appel d'offres (D41, MATCHING, DATABASE §4).
4. Lot 1 découpé en 1a et 1b (D43, PROMPT_CLAUDE_CODE, PLAN_DEV §3).
5. D5, D6, D8, D15, D17 : propositions par défaut retenues.
6. Corrections documentaires appliquées (§2 n° 3 à 11). N° 13 (rayon de l'annuaire) : proposition retenue, à reporter dans MATCHING §4 au lot 9. N° 12 : libellé de la case corrigé dans DATABASE.

## 24. Handoff du 13/10/2026 et lot 11 (formules 2026)

**Handoff** : docs remplacés (blog, domaines, landings, paiements, site, IA du site, devis et factures). Régressions corrigées : décisions D40 à D50 du développement reprises en D73 à D83 ; synonymes de recherche du lot 7 remis (RECHERCHE §6).

**Lot 11 refait selon PAIEMENTS.md (fait foi)**
- `artisans.droits` (écrit par le webhook seulement) remplace `plan` et `optionVisibilite` ; `droitsDe()` dans `@ph/core/paiements` ; migration `001-formules-droits` (Visibilité → Fiche Pro, Premium → Tout inclus, D60).
- Catalogue Stripe : Fiche Pro 29 €, Site Pro 9,90 €, Fiche + Site 34,90 €, Tout inclus 49 € (HT, mensuel), packs 50/110/290 crédits, pack IA 2,90 €. Plus d'annuel.
- Changement de formule : Checkout sans abonnement ; montée immédiate au prorata (PAY-03) ; descente à l'échéance par planning Stripe (PAY-04). Grâce de 7 jours (PAY-08).
- `/pro/abonnement` (maquette Mon Abonnement) : formule, crédits, carte, factures ; `?offre=` ouvre la fenêtre de paiement (récapitulatif HT/TVA/TTC, CGV) ; `/pro/facturation` et `/pro/abonnement/premium|visibilite` redirigent.
- Fenêtre d'offre partagée (`features/offres/FenetreOffre`, PAY-10) : statistiques (Fiche Pro), appels d'offres (Tout inclus).
- PAY-01 : plus aucun prix ni lien d'abonnement sur `/pro` (section Tarifs retirée).
- Matching (D31) : demande envoyée depuis une fiche → l'artisan seul, quelle que soit sa formule ; sinon appel d'offres (plus de demandes garanties Premium). Tout inclus : −15 % et 12 h d'avance sur les appels d'offres.
- Fiche publique : badge « Artisan recommandé » et téléphone avec Fiche Pro ; mention L111-7 reformulée.

**Choix faits par moi, à valider**
1. Paiement : la maquette montre une carte enregistrée et un bouton « Payer » ; CLAUDE.md règle 7 interdit toute saisie de carte chez nous. La fenêtre envoie vers Stripe Checkout (premier abonnement) ou laisse Stripe changer la formule (carte déjà enregistrée).
2. Sièges (D26 ⏳, validée le 17/10/2026) : 3 inclus en Tout inclus (ex-Premium), 1 sinon.
3. Moteur de conversion (CONVERSION.md, toujours écrit en Visibilité/Premium) : ses étapes restent nommées ainsi ; elles vendent Fiche Pro et Tout inclus.
4. Pack IA et sections « IA du site » de Mon abonnement : en attente du lot 10c (aucune IA du site encore).
5. « Plus tard » de la fenêtre d'offre ne masque pas encore l'encart 30 jours (`encartsMasques`).
6. Navigation « Mon compte » épinglée (D63, NAV-01) : pas encore faite.

**Fait le 16/10/2026** : NAV-01 / D63 — la barre latérale ne garde que les outils ; « Mon compte » (initiales, « Équipe · Abonnement · Aide ») est épinglé en bas ; ses onglets Profil et sécurité · Équipe · Abonnement · Aide & contact s'affichent à l'identique sur les quatre pages selon le rôle ; sélecteur d'entreprise déplacé dans l'en-tête ; nouvelle page `/pro/aide` (formulaire, email, raccourcis, questions fréquentes ; pas de numéro de téléphone tant qu'un vrai n'est pas fourni). Le comptable arrive toujours sur l'abonnement.

Encarts contextuels (16/10/2026) : règle commune dans `@ph/core/paiements` (jamais une offre incluse, Fiche + Site pour qui a déjà l'autre moitié, aucun encart tant que la fiche n'est pas en ligne, « Plus tard » 30 jours dans `users/{uid}.encartsMasques` — nouveau champ), encarts de Ma fiche (numéro masqué, puis 5 projets atteints ; un seul par écran ; visibles par qui peut souscrire). Les emails n'affichent plus « Visibilité » ni « Premium » (identifiants internes seulement).

**Reste** : encart du tableau de bord « au-delà du top 5 du secteur » (la position dans le secteur n'est pas encore calculée), plafond de 5 projets pour le compte gratuit (règle à confirmer : PAIEMENTS ne donne que le déclencheur), lancer la migration et changer les prix Stripe des abonnés existants (préavis 30 jours, D60).

## 25. Lot 10e : landings par outil (14/10/2026)

**Fait**
- `/pro/trouver-des-chantiers` en ligne ; `/pro/site-internet-artisan` et `/pro/logiciel-devis-factures` ouvertes le 12/11/2026 (flags `landingSite` et `landingDevis` à vrai par défaut, site artisan et devis livrés) ; refermables depuis l'admin (`config/flags`).
- Gabarit unique `features/landings/PageLanding` ; contenu dans `@ph/core/landings` (`contenuLanding`, à migrer dans le CMS).
- Source d'acquisition (LAND-01) : le formulaire envoie `acquisition {source, utm_*}` ; gardée dans le brouillon (la première landing l'emporte), écrite dans `artisans.acquisition` à la création du compte (`pro` par défaut) ; l'URL de l'étape 2 porte `?source=`.
- Étapes « scrollytelling » avec GSAP 3.12 + ScrollTrigger (`useGSAP`, `gsap.matchMedia`) : un geste = une étape, sortie libre ; liste simple sur téléphone et avec `prefers-reduced-motion`.
- Barre mobile masquée quand un formulaire est visible ; tous les CTA vont au formulaire ; en-tête sans bouton orange (LAND-02).
- Événements `dataLayer` avec `landing` (`lib/dataLayer.ts`) ; aucun gestionnaire de balises n'est chargé pour l'instant.
- Preuve sociale lue dans `config/preuveSociale` (nouveau schéma) : masquée sans donnée réelle ; un témoignage sans `accordLe` n'est jamais affiché.
- Flag `preuvesMarketing` (= `config.marketing.preuves`, désactivé) : seul lui affiche les avis fictifs du bandeau défilant, « Plus de 200 demandes… » (200 par jour, 6 000 par mois : chiffres du propriétaire, 12/11/2026) et « Premier réseau de France ».
- Landings dans le sitemap et autorisées dans robots.txt malgré `/pro/` ; ajoutées aux pages pro statiques (CSP sans nonce).
- Tests : `landings.test.ts` (core), LAND-01 sur émulateur (brouillon et compte), `e2e/landings.spec.ts` (LAND-01 à LAND-07 sur 4 appareils).

**Nouvelles dépendances** : `gsap` 3.12.5 et `@gsap/react` 2.1.1 (demandées par le handoff). **Modèle de données** : `config/preuveSociale`, `donnees.acquisition` du brouillon d'inscription, `acquisition` écrit sur chaque nouveau compte.

**Choix faits seuls (à valider)**
1. Phrases retirées ou reformulées faute de preuve (LANDINGS §7) : « En ligne en 5 minutes » → « Textes rédigés par l'IA » ; « plusieurs centaines d'euros » → « Ce qu'une agence vous facturerait » ; « 0 € pour commencer » → « Gratuit pour commencer » (aucun prix dans le hero).
2. `pricing_section_viewed` part quand la section « Un seul compte / gratuit » est vue (la maquette n'a pas de section prix, et aucun prix avant l'inscription).

**Reste**
- `demo_played` et `site_example_clicked` : la démo `SiteGenerationDemo` et les exemples par métier attendent le site artisan (10b) et de vraies vidéos et captures.
- Onboarding selon la source (LANDINGS §4) : la source est enregistrée ; la première action dédiée (site, devis) viendra avec ces outils.
- Photos du hero (`public/landing/photos`) à fournir. Traceur de comportement branché (pages `landing-chantiers`, `landing-site`, `landing-devis`, rattachées à l’espace « pro » du traceur), visibles dans admin › Comportement et le contexte IA des landings.

## 26. Lot 11b : devis et factures (14/10/2026)

**Fait**
- Cœur (`@ph/core/devis`) : totaux en centimes (remise avant TVA, TVA par taux, acompte, marge privée, franchise), `verifierMentionsDevis` et `verifierMentionsFacture` (mêmes fonctions à l'écran et sur le serveur), numéros D-/F-aaaa-nnnn, `assainirHtml` (b, i, u, a, ul, ol, li), textes légaux (conditions, rétractation, attestation TVA), libellés.
- Données : collections `devis`, `facturesClients`, `modelesDevis`, `prestationsBiblio`, `parametresFacturation`, `compteurs` (schémas Zod) ; règles : lecture selon le rôle, **aucune écriture directe** (tout passe par le serveur), testées.
- Permissions d'équipe ajoutées : `devis.gerer` (propriétaire, gérant, collaborateur) et `factures.emettre` (propriétaire, gérant).
- Serveur : enregistrement (totaux et mentions recalculés), envoi (mentions revérifiées, DEV-01/02), statuts, facture et facture d'acompte (acomptes déduits du solde), paiements partiels, avoir ; numérotation dans la transaction de création, idempotente, **sans trou sous 100 créations simultanées (DEV-06)**.
- PDF côté serveur (`@ph/emails/pdf`, pdfkit) : stocké à l'envoi dans Storage et servi tel quel ; le PDF téléchargé est identique, octet pour octet, à celui reçu par le client (DEV-05) ; annexes rétractation (DEV-03) et attestation TVA (DEV-04).
- Email `devis-recu` au client avec un lien personnel de téléchargement (seule l'empreinte du jeton est stockée).
- Écrans `/pro/devis` (devis, factures), éditeur avec totaux et mentions ✓/! en direct, sans aperçu PDF, détail d'un devis envoyé (accepté, refusé, acompte, facture, archive), facture (paiement, avoir, PDF), paramètres de facturation ; lien « Devis & factures » dans le menu.
- Tests : core (24), serveur sur émulateur (11, dont DEV-06), règles, PDF (5), e2e DEV-01, DEV-02, DEV-05 + facture et paiement.

**Nouvelle dépendance** : `pdfkit` (dans `@ph/emails` et `apps/web`, paquet externe de Next), au lieu de Chromium headless prévu par DATABASE §8 ter : beaucoup plus léger et moins cher dans une Function. À valider.

**Choix faits seuls (à valider)**
1. Le collaborateur peut faire des devis ; seuls propriétaire et gérant facturent. Le comptable lit les factures (règles) mais n'a pas l'écran dans son menu.
2. Un devis envoyé est figé (le dupliquer pour en faire un nouveau) ; une facture est émise directement (pas de brouillon de facture), donc le numéro n'est jamais pris pour rien.
3. Le client télécharge le PDF par un lien personnel (pas de pièce jointe) ; l'acceptation se fait encore « Bon pour accord » signé ou par l'artisan dans l'écran.

**Reste**
- **Factur-X** : bloqué par D62 ⏳ (plateforme agréée) ; mention « en cours de mise en conformité » gardée.
- ~~Lien de paiement Stripe Connect sur les factures : D61 ⏳.~~ D61 tranchée le 17/10/2026 : pas en v1 (virement seulement).
- ~~Dépôt d'un logo propre aux devis dans l'onglet Paramètres~~ : fait le 17/10 (voir plus bas).

**Relances et échéances (17/10/2026)**
- Cœur `devis/relances.ts` (tests d'abord) : relances des factures à J−3, J+1, J+15 autour de l'échéance (la plus avancée des étapes atteintes, une étape manquée n'est pas rattrapée, « J−3 » jamais après l'échéance, jamais deux relances le même jour, manuelle comprise) ; passage « impayée » après l'échéance avec un reste dû ; devis « expiré » après sa validité ; relance du client à J+7 d'un devis sans réponse, une seule fois.
- Function `echeancesDevisFactures` chaque matin (8 h 50, Paris) : requêtes de groupe sur `devis` et `facturesClients` (3 index composites ajoutés ; fenêtre J−3 à J+20 pour borner la lecture). La relance est écrite en transaction, puis l'email part par `notifier()` ; conditions `encoreValable` ajoutées (devis toujours envoyé, facture toujours due).
- Emails : `relance-devis` rédigé, nouveau `facture-relance` (reste dû, échéance, pénalités rappelées à J+15, + 40 € si client pro, lien personnel vers le PDF `/api/facture-client/…`).
- Écrans : bouton « Relancer » et historique des relances sur la facture ; « Marquer expirés » sur la liste des devis (devis envoyés hors validité) ; mention des relances automatiques sous les factures (maquette).
- **Modèle de données (signalé)** : `devis.relanceLe` (relance J+7 partie) et `facturesClients.jetonHash` (empreinte du dernier lien envoyé ; chaque relance crée un lien neuf, les précédents cessent de marcher).
- **Choix à confirmer** : les relances de facture partent au client de l'artisan au nom de l'entreprise (catégorie `activite`) ; la relance J+7 d'un devis ne contient pas de lien (le client garde celui du premier email, qui reste valable).
- Tests : 7 tests du cœur, 5 tests sur émulateur (`tests/relancesDevis.test.ts`).

**Devis depuis « Mes demandes » (17/10/2026)**
- Bouton « Créer un devis » sur une demande acceptée (membre avec `devis.gerer`) → `/pro/devis/nouveau?demande=` : client (nom, email, téléphone, code postal et ville) et objet repris, précisions du particulier affichées au-dessus de l'éditeur. Rien n'est lu avant l'acceptation (`lireDevisDepuisDemande` renvoie `null`) et le serveur refuse un `demandeId` non accepté.
- La mise en relation suit le devis (`attributionApresDevis`, cœur testé) : envoyé → `devis_envoye` (avec `devis: { montantCentimes, storagePath, envoyeLe }` une fois le PDF produit), accepté → `devis_accepte`, refusé → `devis_refuse` ; le particulier le voit dans son espace. `demandes.statut` n'est pas modifié (à décider si « devis reçus » doit suivre).
- Tests : 2 tests du cœur, 3 sur émulateur, 1 test de l'éditeur, étape ajoutée à l'e2e PRO-02.

**Modèles et bibliothèque de prestations (17/10/2026)**
- Onglet « Modèles » de Devis & factures (maquette) : cartes des modèles (lignes, « à partir de » HT, « Utilisé n fois », « Utiliser ce modèle » → `/pro/devis/nouveau?modele=`) et tableau de la bibliothèque (désignation, unité, prix HT, TVA, coût privé ; ajout et suppression).
- Éditeur : liste « + Depuis la bibliothèque… » (select natif) qui ajoute la ligne d'un clic (la ligne vide de départ est remplacée). « Enregistrer comme modèle » sur un devis envoyé (titre = objet).
- Serveur : `gererPrestation`, `gererModele`, `lireBibliotheque`, compteur `usage` incrémenté à la création d'un devis depuis un modèle ; plafonds 300 prestations et 50 modèles (choix signalé, pour borner les lectures à chaque ouverture de l'éditeur). Routes `/api/pro/devis/bibliotheque` et `/api/pro/devis/modeles` (`devis.gerer`). L'ancien schéma `entreePrestationBiblio` (jamais utilisé) est remplacé.
- Tests : 2 sur émulateur, 1 e2e (bibliothèque, modèle utilisé, reprise dans l'éditeur).

**Logo sur les PDF (17/10/2026)**
- Le logo de « Ma fiche » (déjà vérifié au dépôt, 2 Mo) est repris en haut des devis et factures produits à partir de maintenant ; absent, hors du dossier `artisans/{id}/logo/` ou illisible (SVG, WebP non pris en charge par le moteur PDF) : le PDF part sans lui. Un PDF déjà produit n'est jamais régénéré (DEV-05).
- Choix signalé : pas de second logo propre aux devis pour l'instant (la maquette prévoit un dépôt dans l'onglet Paramètres) ; à ajouter si l'artisan doit pouvoir avoir un logo différent de sa fiche.

**Signature en ligne par le client (17/10/2026)**
- Quand l'artisan coche « Signature électronique », l'email `devis-recu` ajoute « Accepter le devis en ligne » (lien personnel `/devis-client/{artisan}.{devis}.{jeton}`, même jeton que le PDF, dont seule l'empreinte est gardée). La page montre le résumé, le PDF à télécharger et le formulaire : nom et prénom + « Bon pour accord » obligatoires.
- Serveur `signerDevis` (transaction) : jeton vérifié, `signatureDevis` (cœur testé : devis envoyé, valable, signature activée), devis `accepte`, `signature: { nom, ip, le, hashPdf }` (DATABASE §8 bis), mise en relation suivie (`devis_accepte`), email `devis-accepte` rédigé pour le propriétaire. Un devis déjà accepté, expiré ou à signer sur papier affiche la raison.
- Choix signalé : signature électronique **simple** (eIDAS) ; l'adresse IP est conservée avec la signature comme preuve (donnée personnelle, mentionnée sur la page). Une signature avancée (prestataire type Yousign) serait une nouvelle dépendance à décider.
- Tests : 2 cœur, 2 sur émulateur, 1 e2e.

**IBAN chiffré (17/10/2026)**
- Champ IBAN dans les paramètres de facturation : vérifié (pays, longueur, clé modulo 97, cœur `ibanValide`), chiffré par le serveur en AES-256-GCM (`ibanChiffre`), seuls les 4 derniers caractères (`ibanFin`) sont lus par l'espace pro ; jamais renvoyé au navigateur. Laisser le champ vide le garde, « Retirer l'IBAN » le supprime.
- Factures (pas les avoirs) : ligne « Paiement par virement : IBAN FR76 … » dans les conditions, déchiffrée au moment du PDF.
- **À configurer (signalé)** : secret `IBAN_CLE_CHIFFREMENT` (32 octets en base64) en staging et production. Sans lui en production, l'IBAN est refusé avec un message ; hors production, une clé de développement fixe est utilisée. Changer la clé rend les IBAN déjà enregistrés illisibles (l'artisan les ressaisit).
- **Modèle de données (signalé)** : `parametresFacturation.ibanChiffre`, `ibanFin` (DATABASE §8 bis prévoyait `iban` chiffré).
- Tests : 3 cœur, 2 sur émulateur.

**Cachet de l'entreprise (17/10/2026)**
- Paramètres de facturation : « Ajouter un cachet » (PNG ou JPEG, 2 Mo, fond transparent conseillé), « Changer », « Retirer ». Le cachet est posé à côté de « Bon pour accord » sur les devis où « Tampon » est coché, et sous les conditions des factures. Un PDF déjà produit ne change pas (DEV-05).
- **Règle de sécurité ajoutée (signalée)** : `storage.rules` `artisans/{aid}/tampon/{fichier}` : jamais lisible par un client (lu par le serveur pour le PDF), création par propriétaire ou gérant, image de 2 Mo, sans écrasement. 3 cas de test.
- **Modèle de données (signalé)** : `parametresFacturation.tamponChemin` (DATABASE §8 bis prévoyait `tampon: Media?`), gardé quand les paramètres sont réenregistrés.
- Tests : 1 PDF, 2 sur émulateur.
- CI : la médiathèque passe désormais (la configuration Firebase manquait sur la page de l'éditeur).

**Logo propre aux devis et factures (17/10/2026)**
- Paramètres de facturation : « Ajouter un logo », « Changer », « Retirer » (PNG ou JPEG, 2 Mo). Sans lui, le logo de « Ma fiche » reste repris en haut des PDF. Un PDF déjà produit ne change pas.
- Rangé dans le dossier public existant `artisans/{aid}/logo/` (nom `devis-…`) : **aucune nouvelle règle Storage**. Même service que le cachet (`enregistrerImageFacturation`, route `/api/pro/devis/image`).
- **Modèle de données (signalé)** : `parametresFacturation.logoChemin` (DATABASE §8 bis prévoyait `logo: Media`), gardé quand les paramètres sont réenregistrés.
- **Écart avec la maquette (signalé)** : elle accepte aussi SVG et WebP ; le générateur de PDF ne sait poser que PNG et JPEG, donc seuls ces deux formats sont proposés.
- Tests : 1 sur émulateur (dépôt, conservation, refus d'un fichier non image, retrait).

**Devis v2 : organisation des captures du propriétaire (26/10/2026)**
- Éditeur de devis et de facture **pleine page** (sans la barre latérale de l'espace pro) : `/pro/devis/nouveau`, `/pro/devis/{id}/modifier` (brouillons ; la page du devis y renvoie), `/pro/devis/factures/nouvelle`. Barre du haut : fermer, titre, « Options » (panneau à droite refermable sur ordinateur, feuille du bas sur mobile). Actions flottantes centrées en bas : « Créer le devis » / « Enregistrer », « Envoyer au client ».
- Feuille : logo et entreprise (Paramètres) ; client en cases pointillées (nom, adresse, complément, code postal | ville, pays, email, téléphone) ; adresse de livraison, SIREN, TVA intracommunautaire si cochés ; rangée « Devis », date d'émission, période de validité en jours ; lignes avec en-tête coloré, « Presta/Fourn. », unité « Aucune » ; remise globale ; « + Ligne simple | ▾ » (ligne de texte, lignes types) ; total TTC en pastille ; mention de TVA, conditions d'acceptation (compteur de caractères), champ libre, signature.
- Panneau Options = **uniquement des cases et des choix** (type de facturation, client, infos complémentaires) qui font apparaître les blocs sur la feuille ; décocher retire la valeur. Nouveau devis : conditions d'acceptation et champ signature cochés par défaut.
- Liste : recherche (client, objet, numéro), montants HT ou TTC, tableau (date, icône de statut, numéro, client — objet, montant, statut modifiable sur la ligne quand c'est permis, action), 25 par page ; cartes sous 800 px. Mêmes règles de statut côté serveur et écran (`statutsPossibles`, cœur, testé).
- Pas de changement du modèle de données stocké ; `DevisResume`/`FactureResume` lisent en plus le HT et la date.

**Devis v2, retouches du 26/10/2026**
- Bas de la feuille : menu déroulant « Je suis soumis à la TVA / Je ne suis pas soumis à la TVA », la mention visible juste dessous. **Nouvelle écriture (signalée)** : `POST /api/pro/devis/regime-tva` (schéma `entreeRegimeTva`, `factures.emettre`, en transaction) ne modifie que `parametresFacturation.franchiseTva` ; refusé si les paramètres n'ont jamais été saisis. Totaux recalculés à l'écran tout de suite, et toujours par le serveur.
- Adresse de livraison / du chantier en cases (à l'attention de, adresse, complément, code postal | ville, pays). **Modèle de données (signalé)** : champ facultatif `livraison` (objet) sur les devis ; `adresseChantier` reste le texte imprimé, recalculé par le serveur (`texteAdresse`, cœur, testé). Les anciens devis s'ouvrent avec ce texte dans la case adresse.
- Unité : menu déroulant (`UNITES_LIGNE` : u, forfait, h, jour, m, ml, m², m³, kg, t, l, lot, ens. ; « Aucune ») ; une unité ancienne hors liste reste proposée.
- Champs sélectionnés : fond blanc (plus de fond orange).

**Base clients, actions des devis et des factures (27/10/2026)**
- **Base clients** : onglet « Clients » (recherche, ajout, modification, suppression) ; dans l'éditeur, « Choisir dans ma base » remplit le bloc client et « Enregistrer ce client dans ma base » crée la fiche. Choix du propriétaire : ajout et modification par ceux qui font des devis (`devis.gerer`), le comptable lit ; une fiche modifiée ne change pas les documents déjà faits (copie conservée). **Modèle de données (signalé)** : collection `artisans/{id}/clients` (`clientCarnet`, `nomTri`) et `clientId` facultatif sur les devis et factures. **Règle (signalée)** : lecture équipe opérationnelle et comptable, écriture serveur seulement (2 cas de test). Une fiche utilisée par une facture émise ne se supprime pas.
- **Devis, menu « ⋮ »** : brouillon (modifier, dupliquer, supprimer) ; envoyé (PDF, dupliquer, relancer par email une fois par jour, « Suppression impossible » : il s'archive). Route `/api/pro/devis/action`.
- **Factures** : **brouillons** (choix du propriétaire) sans numéro, modifiables et supprimables, émis ensuite avec le premier numéro libre (suite sans trou). Menu « ⋮ » : PDF, **envoyer par email** (nouveau modèle `facture-envoi`, lien personnel), relancer, dupliquer (en brouillon), **annuler la facture** (avoir total avec motif) ; jamais de suppression d'une facture numérotée. Statut sur la ligne : « Payée » enregistre le règlement du reste (moyen, date). Avoir et facture annulée se citent l'un l'autre dans la liste.
- Tests : base clients (4 + 2 règles), actions devis (3), brouillons et actions factures (4), e2e (base clients, duplication et suppression d'un devis, brouillon émis puis annulé).

## 27. Lot 10b : site internet artisan (14/10/2026, en cours)
Fait :
- Cœur `packages/core/src/sites/` : schémas (section → ligne → colonne → 16 éléments, réglages par appareil), validation des actions et liens (SITE-09), sous-domaine, formulaire (4 champs figés en gratuit), DNS, site de départ depuis la fiche (sans IA ni chiffre inventé), contrôles SEO, logique de l'éditeur (historique de 80 états, sections, éléments, nouvelles pages).
- Données (DATABASE §15 bis) : `sites/{id}` (+ `pages`, `reglages/navigation`, `versions`), index `sitesSlugs` et `sitesDomaines` ; aucune écriture directe (règles testées). Permission `site.gerer` (propriétaire, gérant).
- Serveur `@ph/firebase/sites` : création avec réservation du sous-domaine, pages, navigation à part (SITE-11), thème, formulaire (Site Pro seulement, SITE-13), publication avec liens vérifiés et 20 versions gardées (SITE-08, SITE-09), remise en ligne d'une version, envoi du formulaire → demande attribuée directement, hors matching (SITE-03, SITE-12).
- Offre du site suivie depuis les droits écrits par le webhook Stripe (Site Pro ↔ gratuit, SITE-06 pour l'offre ; le domaine personnel viendra avec les domaines).
- Rendu public : `proxy.ts` réécrit l'hôte d'un site vers `/s/{hôte}` (jamais servi sur le domaine de la plateforme) ; HTML statique sans cookie (SITE-07), cache partagé 30 s ; CSP propre aux sites (script fixe par empreinte + Turnstile), HSTS sans sous-domaines sur le domaine de l'artisan ; API `/api/sites/demande` sur le domaine du site (Turnstile, débit limité).
- Écrans : menu « Mon site » ; `/pro/site` (création du site, onglets Pages, Domaine, Statistiques, Formulaire ; Publier ; versions) ; éditeur `/pro/site/editeur` (calques, réglages des éléments, masquage par appareil et texte mobile, pages, SEO, navigation, styles, aperçu 1200/768/390, annuler/rétablir, enregistrer, publier).
- e2e `e2e-pro/site.spec.ts` : SITE-03, 07, 08, 09, 10, 11, 13 (iPhone et ordinateur) ; sites servis en local sur `{slug}.localhost`.

Choix à signaler :
- **Hébergement** : D45 (SITE_INTERNET §5) prévoit Cloudflare for SaaS + R2 ; DOMAINES.md et le handoff prévoient Vercel. Le rendu est fait par l'application Next.js (Vercel) avec un cache de 30 s ; passer à Cloudflare plus tard ne change que la couche de service (le modèle de données et les versions restent). **À confirmer.**
- Aperçu de l'éditeur dans un cadre sans script (sécurité de l'espace pro) : le menu mobile ne s'ouvre pas dans l'aperçu, il fonctionne sur le site publié.
- Formulaire : le type « photos » n'est pas encore proposé (envoi de fichiers à faire).

Domaines (fait, cas C) : connexion d'un domaine existant en Site Pro (A et CNAME lus chez l'hébergeur Vercel, TXT `_portailtravaux`, jamais de MX), vérification par ligne via DNS-over-HTTPS (DOM-04), Function `verifierDomaines` toutes les 2 min (2 min la 1re heure, 30 min jusqu'à 72 h, puis `echec`), « Vérifier maintenant » 1 / 30 s, index des hôtes écrit seulement après vérification, 301 vers l'adresse canonique (DOM-05), retrait par l'artisan, résiliation → retour au sous-domaine (DOM-07), emails `site-domaine-actif` et `site-domaine-echec`. Modèle de données : champ `sites/{id}.domaine` (DOMAINES §5). Secrets à fournir : `VERCEL_API_TOKEN`, `VERCEL_PROJET_SITES`, `VERCEL_EQUIPE` ; sans eux, la connexion est refusée en production.

Statistiques (fait) : mesure maison sans cookie, ni IP, ni identifiant de visiteur ; une balise par page vue (`/api/sites/t`, robots écartés, même origine, débit limité) ; compteurs `sites/{id}/statsJour/{jour}` et `statsMois/{mois}` (vues, demandes, vues par page) ; onglet Statistiques : 30 jours pour tous, 12 mois avec Site Pro (12 lectures mensuelles, COUTS.md), tableau lisible en plus du graphique.
Contrôle quotidien (fait, DOM-06) : Function `controlerDomaines` (6 h) ; DNS incorrect 3 jours → `casse`, index retirés (le sous-domaine reprend le relais), email `site-domaine-casse` ; corrigé → réactivé.

**Panneau « Ajouter » (17/10/2026)** : premier panneau de la barre de gauche (SITE_INTERNET §4.1). Les 16 éléments s'ajoutent juste après l'élément sélectionné (ou dans une nouvelle section en bas de page) et leurs réglages s'ouvrent ; 12 sections prêtes (bandeau, présentation, services, chiffres clés, avis, réalisations, étapes, atouts, appel à l'action, contact, zone d'intervention, articles du blog) s'insèrent après la section de l'élément sélectionné. Une étape d'historique par ajout. Aucun fait inventé : chiffres et avis restent « [à compléter] », ce qui bloque la publication tant qu'ils ne sont pas remplis. Cœur `sites/ajout.ts` (6 tests), e2e dans `site.spec.ts`.

**Mots liés et SITE-02 (17/10/2026)** : dans les réglages d'un titre ou d'un texte, sélectionner un passage puis « Lier la sélection » le stocke en `[mot](#Ln)` (premier numéro libre) ; chaque mot lié reçoit son action (même champ que les boutons, validée en direct) et peut être retiré (le mot reste). Cœur `lierSelection`, `retirerLien`, `motsLies` (4 tests). SITE-02 couvert en e2e : texte différent sur mobile et masquage sur mobile sans effet sur l'aperçu ordinateur.

**Mes sections (17/10/2026)** : « Enregistrer » sur une section dans Calques la garde (`sites/{id}/sectionsEnregistrees`, 30 au plus, DATABASE §15 bis) ; elle réapparaît dans Ajouter › Mes sections (lue à l'ouverture du panneau seulement) et s'insère avec des identifiants neufs (`copieSection`, aussi utilisé par « Dupliquer »). Route `/api/pro/site/sections` (`site.gerer`). Tests : 1 sur émulateur, 1 cœur, 1 e2e. **D47 est ⏳** : « Mes sections » suit SITE_INTERNET §4.7 et se retire sans effet sur le reste si D47 change ; les **6 modèles fournis** ne sont pas codés en attendant la validation de D47.

**Médiathèque (17/10/2026)** : « Importer une image » dans les réglages d'un élément image : dépôt dans Storage `sites/{id}/medias/`, vérification serveur (image JPEG, PNG, WebP ou AVIF, 8 Mo), document `sites/{id}/medias/{mediaId}` (DATABASE §15 bis), clé `up:{mediaId}` choisie pour l'élément. Les images importées s'ajoutent aux photos de réalisations publiées dans la liste ; le site public ne lit que celles citées par ses pages.
- **Règle de sécurité ajoutée (signalée)** : `storage.rules` `match /sites/{aid}/medias/{fichier}` : lecture publique ; création par propriétaire ou gérant seulement (`site.gerer`), image de 8 Mo au plus, jamais d'écrasement ; suppression par les mêmes. 5 cas ajoutés dans `tests/regles/storage.test.ts` (refus vérifiés ici ; les envois autorisés échouent dans ce conteneur comme tous les envois Storage, CI fait foi).
- L'image importée s'ajoute tout de suite aux médias de l'éditeur (liste et aperçu), sans recharger la page.
- Pas encore : variantes WebP 640/1280/1920 (redimensionnement côté serveur, nouvelle dépendance à valider), suppression d'une image depuis l'éditeur, fichiers téléchargeables (`Action.fichierId`, antivirus).

Reste (lot 10b) : achat de domaine OVH (cas B, compte revendeur et clés à fournir ; DOM-03), statistiques Search Console sans cookie, variantes WebP de la médiathèque, 6 modèles de site fournis (D47 ⏳), Lighthouse SITE-04.
*Mise à jour du 19/11/2026* : 6 modèles faits le 17/10/2026 (D47 ✅, §30), revus les 30/10, 31/10 et 17/11 (journal) ; achat de domaine codé le 29/10/2026, puis OVH avec un **compte client ordinaire** et Gandi en secours le 10/11/2026 (D42), clés réelles à fournir. Restent : Search Console, variantes WebP, SITE-04, et l'écart d'hébergement D45 (Cloudflare prévu, Vercel en place) à trancher.

## 28. Lot 10c : IA du site (16/10/2026, en cours)
Fait (tranche 1, IA_SITE §2, §4, §5) :
- Opérations sur l'arbre du site, jamais de HTML (D49) : texte, réglages, insérer / remplacer / supprimer / déplacer une section, créer / supprimer une page (jamais l'accueil ni les mentions), thème, navigation, SEO, mot lié. Sections proposées sans identifiants, complétées par le catalogue des réglages par défaut, puis revalidées par le schéma ; une seule erreur et rien n'est appliqué (SITE-IA-04).
- Garde-fou des faits : chiffres, années, notes et certifications absents de la fiche, des réponses de l'artisan ou des textes du site deviennent « [à compléter] » ; la publication est refusée tant qu'il en reste (SITE-IA-05).
- Service `demanderIaSite` : droits revérifiés côté serveur (SITE-IA-03, aucun appel au modèle sans droit), crédit réservé avant l'appel et rendu en cas d'échec (SITE-IA-08), une seule relance avec l'erreur, session `sites/{id}/iaSessions` avec version du prompt et coût, aucune écriture des pages ni des versions (SITE-IA-10). Sortie structurée : `{resume, question, operations}` où `operations` est un texte JSON (les sorties structurées n'acceptent ni objets libres ni schémas récursifs) validé par Zod.
- Panneau IA de l'éditeur : action, portée (sélection, page, site), proposition lisible, Appliquer en une étape d'historique (SITE-IA-06), Autre version, question de précision, faits à compléter signalés, cadenas et fenêtre d'offre pour les actions réservées à Site Pro.
- Modèle de données : `sites/{id}/ia/{mois|essai}` (crédits) et `sites/{id}/iaSessions/{id}`.

À valider (⏳, codés en réglages modifiables dans `packages/core/src/sites/ia/reglages.ts`) — *mise à jour du 19/11/2026 : D48, D50 et D51 validées en bloc le 17/10/2026* :
- D48 : essai gratuit = 3 améliorations de texte à vie (aperçu IA de l'accueil : tranche 2).
- D50 : Haiku 5.5 pour textes, SEO, sections, thème ; Sonnet 5.5 pour les pages.
- D51 : 5 créations, 60 sections/pages, 300 textes par mois en Site Pro, doublés en Tout inclus.
- Clé `ANTHROPIC_API_KEY` à fournir en secret ; sans elle, l'IA répond « pas encore disponible » et ne consomme rien.

Fait (tranche 2, IA_SITE §3.1, §4) :
- Création assistée (`/pro/site/editeur?creation=1`, boutons « Créer avec l'IA » dans Mon site et le panneau IA) : « J'ai repris de votre fiche » avec une case pour exclure chaque information, puis une question à la fois (puces, « Passer », « Je ne sais pas »), 6 questions au plus plus les pages locales si le rayon dépasse 10 km ; rien de la fiche n'est redemandé (SITE-IA-07).
- Génération page par page, l'accueil d'abord, barre de progression ; chaque page est appliquée en une étape d'historique (Ctrl Z annule la dernière), « Réessayer » reprend où l'échec a eu lieu. Le brouillon est enregistré avant de commencer ; l'ancien site est gardé en « Avant IA – date » dans le nouveau panneau « Modèles », restaurable en une étape (SITE-IA-09).
- Aperçu gratuit (compte sans Site Pro) : seule l'accueil est générée, une fois, et montrée sur une copie avec le filigrane « Aperçu » ; Publier désactivé, le site n'est pas modifié ; « Activer Site Pro » ouvre la fenêtre d'offre (SITE-IA-01).
- Reprise après paiement : la page de confirmation propose « Terminer la création de mon site » (`?ia=reprendre`), l'éditeur reprend l'accueil de l'aperçu puis génère les autres pages avec les mêmes réponses, sans question (SITE-IA-02). Sans clé IA, la reprise refuse avant de consommer un crédit.
- Modèle de données : `sites/{id}/iaCreation/courante` (réponses, plan, pages faites, aperçu) et `sites/{id}/modeles/{id}`.
- Tests : 20 e2e du site (dont SITE-IA-01, 02, 07, 09 sans clé IA), 10 tests serveur sur émulateur.

Choix signalé : le lien de paiement de la fenêtre d'offre reste `/pro/abonnement?offre=site` (comme partout) ; le retour dans l'éditeur se fait par la page de confirmation plutôt que par un paramètre `retour` dans l'URL de paiement (IA_SITE §4).

Fait (tranche 3, IA_SITE §1, §4, §5) :
- Filtre de modération avant tout appel et tout crédit : propos injurieux, pratiques interdites (sans facture, au noir), informations trompeuses (faux avis, certification inventée), critique d'un concurrent nommé. Même règle ajoutée au prompt (version `site.v2`). La réponse « Autre » du questionnaire passe aussi par le filtre.
- Routeur : action « Automatique (l'IA choisit) » par défaut avec Site Pro ; un appel court (Haiku, 200 jetons, sans crédit) choisit le mode et la portée, sortie illisible → textes. Sans Site Pro, pas de routeur : textes sur les essais.
- Demandes restantes affichées dans le panneau (« 52 modifications restantes ce mois-ci », essais gratuits restants), mises à jour après chaque demande.

- Aperçu en direct d'une proposition de l'IA avant « Appliquer » : appliquée à une copie, la page concernée (ou la page créée) s'affiche avec les sections nouvelles et les éléments modifiés entourés ; rien n'est surligné sur le site publié.
- Fin de la création : trois variantes visuelles (Moderne, Chantier, Élégant : palette, polices, boutons) à choisir, sans appel à l'IA, appliquées en direct (Ctrl Z pour revenir).

Lot 10c : tout le périmètre d'IA_SITE est codé. Reste à vérifier la génération réelle avec la clé `ANTHROPIC_API_KEY` (temps de création des 7 pages, SITE-01 < 90 s) et à valider D48, D50, D51. La palette « extraite du logo » reste la palette par défaut des tokens tant que l'extraction depuis le logo n'est pas faite (traitement d'image côté serveur, à prévoir avec les médias). Génération réelle à vérifier dès que la clé `ANTHROPIC_API_KEY` est fournie.

## 29. Lot 10d : Blog des artisans (16/10/2026, en cours)
Plan validé le 16/10/2026 (« adapter ce qu'il faut »). *Mise à jour du 19/11/2026 : D67 à D71 tranchées le 17/10/2026 ; D70 et D71 codées le 17/10 (§30).* D67 à D71 ⏳ non codés (état du 16/10) : pas de mode autonome ni de pilote automatique (D70, BLOG-10 à 13), pas de fournisseur de mots-clés (D68), textes réseaux à copier seulement (D69), pas de commentaires (D67).

Fait (tranche 1, cœur et serveur) :
- Cœur `@ph/core/blog` : statuts et libellés, adresse unique tirée du titre, corps assaini (liste blanche du blog, `script`/`iframe`/`style` retirés avec leur contenu, liens externes `nofollow`, liens internes simples, BLOG-09), contrôle SEO (6 points bloquants, 6 recommandations, score), mentions légales lues dans les paramètres de Devis & factures (BLOG-05), crédits de rédaction 5/15 (D66), export CSV (BLOG-08), articles planifiés à publier.
- `versCsv` partagé (`;`, BOM UTF-8, CRLF, formules neutralisées) : les deux exports du back-office l'utilisent aussi (troisième répétition).
- Nettoyage HTML des devis généralisé (règles par usage) ; correction : les balises à chiffre (`h2`, `h3`) sont reconnues.
- Serveur `@ph/firebase/blog` : enregistrer (adresse qui suit le titre, ancienne adresse gardée pour la redirection 301, article en ligne jamais enregistré avec un point bloquant), publier / planifier / archiver / brouillon / corbeille / restaurer en groupe (refus détaillé par article, BLOG-04), catégories (nom unique, ordre, renommage sans copie, suppression refusée si utilisée), tags (retirés des articles à la suppression), lectures (liste, article, classement, articles publiés d'un site seulement, BLOG-06 et 07, adresse ou redirection).
- Tâches planifiées : `publierArticlesBlog` (5 min) et `viderCorbeilleBlogNuit` (03 h 20, 30 jours).
- Index Firestore des requêtes du blog. Règles inchangées : `sites/{id}/**` est déjà en lecture membre et en écriture serveur seulement ; le site public est rendu côté serveur.
- Tests : cœur (blog 100 % des lignes), 10 tests serveur sur émulateur.

Écarts signalés :
- Compteur des rédactions IA prévu dans `sites/{id}/ia/{mois}` (à côté de celui du site) plutôt que `usageIA/…` (tranche 3).
- `blogAbonnes` et positions Search Console reportés (non décrits dans BLOG.md / clés à fournir).
- Image à la une : référence de média du site (`src`) plutôt qu'une URL, comme les images des pages.
- Hébergement affiché dans les mentions : Portail Travaux, sites hébergés chez Vercel (choix d'hébergement par défaut, à confirmer avec D45).
- Directeur de la publication : raison sociale par défaut (aucun champ dédié dans les paramètres).

Fait (tranche 2, écrans) :
- Onglet **Blog** de Mon site : résumé, crédits IA du mois (« Tout inclus : 15 articles / mois » pour Site Pro), vues Articles · Catégories et tags · Corbeille ; recherche (titre, tag, catégorie), sélection, actions groupées avec bilan des refus, export CSV (sélection ou liste affichée, BLOG-08). Sans Site Pro : encart et fenêtre d'offre, éditeur inaccessible (BLOG-01).
- **Éditeur d'article** (`/pro/site/blog/nouveau`, `/pro/site/blog/{id}`) : image à la une (photos des Réalisations) et texte alternatif, titre, sous-titre, adresse qui suit le titre, corps riche (gras, italique, souligné, H2, H3, paragraphe, listes, citation, lien vers les pages du site ou https, annuler), méta-description, catégorie, auteur, tags créés à la volée, mentions lues dans Devis & factures. Panneaux Mots-clés (principal et secondaires, sans données inventées : D68), SEO (score, aperçu Google, bloquants puis recommandations) et Diffusion (texte prêt à copier par réseau, D69). Publier ou Planifier avec un point bloquant ouvre l'onglet SEO (BLOG-04).
- Tests : `e2e-pro/blog.spec.ts` (BLOG-01, 04, 08) ; site et export du back-office repassés.

Choix signalés : pas de pilote automatique ni d'« Article en un clic » à l'écran (D70) ; statistiques de lecture et panneau IA de l'éditeur avec la tranche 3.

Fait (tranche 3a, le blog sur le site) :
- Élément « Articles du blog » rendu (grille de cartes de 240 px minimum, liste, à la une ; nombre, catégorie, résumé), réglable dans l'éditeur de site et visible dans son aperçu ; articles lus seulement si la page contient l'élément (COUTS.md), cache de 30 s.
- Pages publiques : `/blog` (onglets des catégories dans leur ordre), `/blog/{slug}` (ancienne adresse → 301), `/blog/categorie/{slug}` indexée, `/blog/tag/{slug}` en `noindex`, `/blog/rss.xml`, `BlogPosting` lié à l'entreprise, mentions légales lues en direct sous chaque article (BLOG-05). `sitemap.xml` (pages, blog, catégories utilisées, articles) et `robots.txt` du site.
- Vues par article comptées par la mesure sans cookie existante (colonne Vues de l'onglet Blog).
- Tests : rendu (cartes, index, article, `BlogPosting`, RSS, plan du site), e2e de bout en bout (article publié visible sur `{slug}.localhost`, mentions modifiées visibles sans republier, RSS).

Fait (tranche 3b, IA du blog) :
- Panneau **IA** de l'éditeur d'article : rédaction complète (sujet, type d'article, longueur, citer chantiers et avis) qui remplace le texte et pose le badge « rédigé avec l'IA » ; retouches illimitées : titres, méta-description, texte alternatif, catégorie et tags (tags proposés ajoutés d'un clic), textes réseaux (onglet Diffusion), idées d'articles (une idée devient le sujet). Rien n'est enregistré ni publié par l'IA.
- Serveur `demanderIaBlog` : filtre de modération, droits revérifiés, crédit `blogArticles` du mois réservé puis rendu en cas d'échec (BLOG-02 : 6e refusée en Site Pro, 16e en Tout inclus ; BLOG-14 : simple message en Tout inclus), retouches sans décompte (BLOG-03), une relance si la sortie est hors format, faits non sourcés remplacés par « [à compléter] » (texte seulement, jamais dans les liens), session journalisée (`blog.v1`, coût).
- Contrôle SEO : un « [à compléter] » restant bloque la publication.
- Tests : cœur (schémas, lecture des sorties, garde-fou HTML, messages), 4 tests serveur avec un faux client, e2e sans clé (message clair, quota intact).

Emails (16/10/2026) : `blog-quota-atteint` (dernier article du quota, date de remise à zéro, lien Tout inclus pour Site Pro) ; `site-domaine-attente` (rappel unique après 24 h sans DNS, avec le tableau des enregistrements manquants) ; modèles `site-domaine-renouvele` et `site-domaine-transfert` rédigés, déclenchés avec l'achat OVH (clés à fournir). `blog-a-valider` et `blog-publie` attendent le pilote automatique (D70). Catalogue : 77 modèles rédigés.

Lot 10d : tout ce qui ne dépend pas d'une décision ⏳ est codé. *(État du 16/10 ; le 17/10, D70 et D71 sont codées, D67, D68, D69 tranchées : §30.)* Restent, à valider : mode autonome et pilote automatique (D70, BLOG-10 à 13), données de mots-clés (D68), publication automatique sur les réseaux (D69), commentaires (D67), prix d'un blog renforcé (D71). Reportés : statistiques détaillées de lecture (lecteurs uniques, rebond, sources), positions Search Console (clés à fournir), abonnés au blog. La génération réelle est à vérifier avec la clé `ANTHROPIC_API_KEY`.

## 30. Décisions du 17/10/2026 : modèles de site, option Blog

**Modèles de site (D47 ✅)** : les 6 modèles de la maquette (Artisan classique, Premium photo, Dépannage 24/7, Minimal, Chaleureux, Bleu franc) dans Éditeur › Modèles, au-dessus de « Mes modèles ». « Appliquer à tout le site » change le thème et la mise en page (bandeau photo plein écran voilé, sombre avec boutons accent, ou minimal tout blanc) en **gardant les textes et photos** du site ; « Couleurs et polices seulement » ne change que le thème. Chaque modèle part du site d'avant le premier modèle appliqué (les variantes ne s'additionnent pas) ; « Revenir à l'état précédent » le restaure, Ctrl Z aussi. Cœur `appliquerModeleSite` (7 tests), 1 e2e. **Écart avec la maquette** : la maquette reconstruit les pages depuis des textes d'exemple ; ici on garde les textes de l'artisan (rien d'inventé).

**Option Blog (D71 ✅)** : 9,90 € HT/mois, +20 articles rédigés par l'IA (5 + 20 = 25), pour Site Pro et Fiche + Site seulement.
- Catalogue Stripe : prix `ph_option_blog` (mensuel), élément ajouté à l'abonnement en cours (prorata facturé tout de suite, carte déjà enregistrée chez Stripe, aucune saisie chez nous) ; retrait sans remboursement du mois entamé.
- Webhook : `droits.optionBlog` (nouveau champ, écrit par le webhook seulement, faux si la formule ne le permet pas) et `abonnements/{id}.optionBlog`. Passage à Tout inclus : l'option est retirée de l'abonnement dans la même modification ; descente à l'échéance : gardée seulement si la nouvelle formule la permet.
- Écrans : `?offre=blog` ouvre la fenêtre de l'option (HT, TVA, TTC, CGV) ; sans site, la fenêtre Site Pro s'ouvre d'abord ; encart « Option Blog » sur Mon abonnement quand elle est souscrite (Retirer) ; lien « Option Blog : +20 articles / mois » à côté du compteur d'articles.
- **Modèle de données (signalé)** : `droits.optionBlog`, `abonnements.optionBlog`. Le prix Stripe se crée avec `pnpm stripe:produits`.
- Tests : 4 cœur, 3 sur émulateur (webhook, ajout/retrait, montée vers Tout inclus).

**Blog autonome (D70 ✅, 17/10/2026)** : « ✦ Article en un clic » et pilote automatique dans l'onglet Blog.
- Article en un clic : sujet facultatif (sinon une idée de l'IA dont le mot-clé n'est pas déjà pris), rédaction (1 crédit), catégorie, photo des réalisations + texte alternatif, liens internes complétés jusqu'à 3 (« Pour aller plus loin »), corrections SEO automatiques (mot-clé dans le titre, longueurs, texte alternatif), textes réseaux. « Je relis » : brouillon ; « Planifier seul » : planifié le 1er du mois avant le pic de recherche — **sans DataForSEO (clés à fournir), date de repli : dans 7 jours à 8 h**.
- Pilote : rythmes 2 par mois, 1 par semaine, 2 par semaine (Tout inclus seulement, fenêtre d'offre sinon, BLOG-13) ; 3 prochains sujets, « Autre sujet » ; jamais deux articles sur le même mot-clé. Function `piloteBlog` (toutes les heures) : 48 h avant la date, l'article est rédigé en brouillon et l'email `blog-a-valider` part avec un lien personnel `/pro/blog-valider/…` ; la page ne valide qu'au clic sur « Valider la publication » (un lien d'email ouvert par un antivirus ne publie rien). Sans clic, jamais publié (BLOG-12). Clic après la date : publié tout de suite.
- **Modèle de données (signalé)** : `sites/{id}/reglagesBlog/pilote` (serveur seulement, aucune règle client), `articles.pilote {jetonHash, publierLe, valideLe}` ; index `reglagesBlog (actif, prochaineLe)` ; nouveau modèle d'email `blog-a-valider`.
- Tests : 10 cœur, 5 sur émulateur (BLOG-10 à 13), 1 e2e. Reste : la rédaction réelle attend `ANTHROPIC_API_KEY` ; les volumes et tendances de mots-clés attendent DataForSEO (D68).

## 31. Lot 15 — Dessin, éditeur de plans 2D / 3D (cadrage 15a le 18/11/2026)

Spécification : `docs/DESSIN.md`. Maquette : `docs/designs/Dessin.dc.html`. Branche : `lot-15-dessin`, fusionnée dans la branche de développement le 19/11/2026 (commit `a5524a8d`). Décisions D84 à D91 toutes tranchées le 18/11/2026, D92 à D94 le 18/11/2026 pendant la recette (plus aucun ⏳ bloquant). Nom pour l'utilisateur : « Plans » ; « Dessin » reste le nom interne. Les sous-sections ci-dessous sont rangées dans l'ordre des sous-lots (mise en ordre du 19/11/2026, contenu inchangé).

### Découpage
- [x] 15a Cadrage (ce paragraphe)
- [x] 15b Cœur pur : schémas, géométrie, commandes, historique, métré (18/11/2026, voir « Lot 15b fait » ci-dessous)
- [x] 15c Données : Firestore, règles et tests, serveur, purge, RGPD (18/11/2026, voir « Lot 15c fait » ci-dessous)
- [x] 15d Coque de l'éditeur et 2D (18/11/2026, voir « Lot 15d fait » ci-dessous)
- [x] 15e Ouvertures, escaliers, niveaux, plan importé (18/11/2026, voir « Lot 15e fait » ci-dessous)
- [x] 15f Aménager et décorer (18/11/2026, voir « Lot 15f fait » ci-dessous)
- [x] 15g 3D, visite, photo, placement automatique, rotation libre (18/11/2026, voir « Lot 15g fait » ci-dessous)
- [x] 15h Toiture, extérieur, piscine, implantation, façades et coupes (18/11/2026)
- [x] 15i Export PDF, partage, métré, « Demander des devis » (plan joint, devis par écrit sans appel) ; « Créer un devis depuis ce plan » retiré (18/11/2026)
- [x] 15j Landing publique, essai sans compte, mobile, accessibilité, performance (18/11/2026)
- [ ] 15k Recette et fin (en cours le 19/11/2026, voir « Lot 15k » ci-dessous ; pas de mise en production sans le go du propriétaire)

### Dépendances à ajouter (signalées, D86)
| Paquet | Où | Poids gzip (ordre de grandeur) | Sous-lot |
|---|---|---|---|
| `clipper2-ts` | `packages/core` (seule dépendance runtime ajoutée au cœur, pure) | ~30 Ko | 15b |
| `zustand`, `immer` | `apps/web` | ~1 Ko + ~5 Ko | 15d |
| `comlink` | `apps/web` | ~1 Ko | 15d |
| `idb-keyval` | `apps/web` | < 1 Ko | 15d |
| `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` | `apps/web`, import dynamique uniquement | ~150 + 40 + 20 à 60 + 30 Ko | 15g |
| `maplibre-gl` | `apps/web`, import dynamique (vue d'implantation) | ~220 Ko | 15h |
| `@gltf-transform/cli` | `scripts/` (développement seulement) | — | 15f |

*État réel au 19/11/2026* : seuls `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` (+ `postprocessing`), `pdfjs-dist` (D91) et `@gltf-transform/cli` (développement) ont été ajoutés ; `clipper2-ts`, `zustand`, `immer`, `comlink` et `idb-keyval` n'ont pas été nécessaires, `maplibre-gl` a été écarté (D87 modifiée). `packages/core` ne dépend toujours que de Zod.

`packages/core` n'importe aujourd'hui que Zod (ARCHITECTURE §3) : `clipper2-ts` est pure (aucun accès réseau ni DOM) ; à accepter explicitement, sinon les opérations booléennes seront écrites à la main (plus long, plus risqué).

### Règle du lot 15 : aucun code existant modifié
Le projet a avancé au fur et à mesure : **Dessin est entièrement ajouté à côté, sans modifier un seul fichier de code existant** (pas de refactorisation, pas d'extraction, pas de changement de schéma, de règle, de permission ou de composant existant). Le code existant peut être **lu** et **importé** tel quel, jamais réécrit.
Les quelques branchements qui exigeraient de toucher un fichier existant (lien « Dessin » dans la barre latérale pro, onglet « Mes plans » de l'espace particulier, plan joint et « devis par écrit sans appel » dans les demandes, permission d'équipe, flags, règles Firestore et Storage) sont **listés dans DESSIN.md §11 et ne seront faits qu'avec l'accord explicite du propriétaire**, au moment du sous-lot concerné, un par un.
*Suite (19/11/2026)* : ces branchements ont été faits avec l'accord du propriétaire aux lots 15c, 15d et 15i (voir ces sous-sections), puis la recette 15k a refactorisé le code de Dessin et la fusion du 19/11/2026 a réuni les fichiers communs (menu pro, carte de demande, CSP).

### Plan initial du lot 15b
Uniquement de **nouveaux fichiers** dans `packages/core/src/dessin/`, tests Vitest écrits avant le code, aucun React / Firebase / Next.
1. `dessin/historique.ts` : historique propre à Dessin (300 étapes, un glisser = une étape). L'historique de l'éditeur de site n'est pas touché.
2. `dessin/schemas/scene.ts` et `dessin/schemas/plan.ts` : scène, métadonnées, versions, partages (millimètres et dixièmes de degré entiers, `z` importé de `@ph/core/zod`).
3. `dessin/migrations.ts` : `migrerScene()`.
4. `dessin/geometrie/` : segments, intersections, polygones, contours des murs, jonctions L / T / X, détection des pièces, surfaces nettes, Carrez (opérations booléennes écrites dans `dessin/`, sans nouvelle dépendance si possible ; sinon `clipper2-ts`, à accepter d'abord).
5. `dessin/aimantation.ts`, 6. `dessin/commandes/`, 7. `dessin/formes.ts`, 8. `dessin/metre.ts`, 9. `dessin/format.ts` (longueurs, surfaces, angles).
Seul ajout hors de `dessin/` : l'entrée d'export du sous-chemin `@ph/core/dessin` dans `packages/core/package.json`, **à valider**.
Critère de fin : `pnpm typecheck && pnpm lint && pnpm test:unit` verts, couverture ≥ 90 % sur `dessin/`.

### Lot 15b fait (18/11/2026)
Nouveaux fichiers uniquement, aucun fichier existant modifié :
- `packages/core/src/schemas/dessinScene.ts` (scène complète : murs, ouvertures, pièces, objets, escaliers, cotes, textes, zones décoratives, toiture, terrasses, piscines, clôtures, végétation, terrain ; mm et dixièmes de degré entiers ; identifiants uniques, ouvertures rattachées à un mur existant) et `schemas/dessinPlan.ts` (plan, version, partage).
- `packages/core/src/dessin/` : `geometrie`, `murs` (contours, jonctions L/T/X, surface nette des faces), `pieces` (détection automatique, conservation des noms, Carrez), `aimantation`, `historique` (300 étapes, un glisser = une étape), `commandes` (ajouter, déplacer une extrémité, déplacer un mur, modifier une cote, scinder, fusionner, supprimer, renommer, revêtements), `formes` (rectangle, L, U, T), `metre`, `validations` (Blondel, échappée, garde-corps), `migrations`, `format`.
- Tests : 47 nouveaux, 4 200 au total, tous verts ; couverture de `dessin/` 99,4 % lignes ; `typecheck` et `lint` verts.
- Export `@ph/core/dessin` ajouté à `packages/core/package.json` avec l'accord du propriétaire (seule ligne existante modifiée), point d'entrée `dessin/index.ts`. `pnpm lint`, `pnpm typecheck` (8 paquets), `pnpm knip` et les 4 200 tests du cœur sont verts.
- Constats : le catalogue n'a pas de prestation « peinture intérieure » ni « carrelage » (`prestationId: null` dans le métré pour ces postes) ; les modèles de départ (studio, T2…) sont reportés au lot 15d, avec l'écran de création (faits finalement au lot 15k, DES-01).

### Lot 15c fait (18/11/2026)
Avec l'accord du propriétaire (« oui à tout »), ajouts seulement dans les fichiers existants : `firestore.rules` (2 blocs de lecture), `firestore.indexes.json` (index de purge), `chemins.ts` (chemins des plans), `permissions.ts` (`dessin.gerer` : propriétaire, gérant, collaborateur), `packages/firebase/package.json` (export `@ph/firebase/dessin`), `apps/functions/src/index.ts` (`purgeDessinNuit`), suppression de compte et export RGPD (plans inclus). **`storage.rules` n'a pas eu besoin d'être modifié** (refus total par défaut, accès serveur uniquement).
- Nouveaux : `packages/firebase/src/serveur/dessin/` (créer, lire, lister, enregistrer avec conflit, versions, restaurer, renommer, dupliquer, corbeille, partager, révoquer, lire un partage, purge, RGPD), `apps/functions/src/dessin/planifiees.ts`, `DATABASE.md` §8 quater.
- Tests : 150 cas de règles (`tests/regles/dessin.test.ts`), 13 tests serveur (`tests/dessin.test.ts`). Suite `@ph/firebase` sur émulateurs : 3 279 réussis ; **16 échecs dans `tests/regles/storage.test.ts`, déjà présents avant le lot** (même résultat sur la branche de départ, sans aucune modification). `typecheck`, `lint`, `knip`, `prettier` et les tests du cœur et des Functions sont verts.
- Non fait : données de démonstration (seed) des plans, reportées au lot 15d avec l'écran de liste.

### Lot 15d fait (18/11/2026)
- **Écrans** : « Mes plans » (`/mon-espace/plans`, onglet de l'espace particulier) et « Dessin » (`/pro/dessin`, barre latérale, permission `dessin.gerer`) : liste, création depuis une forme (rectangle, L, U, T, ou plan vide), copie, corbeille et restauration. Éditeur plein écran (`…/[planId]`) fidèle à la maquette : barre d'application (projet renommable, état d'enregistrement, niveau, annuler/rétablir, vues), bibliothèque à onglets (Structure : murs et cloisons, pièce rectangulaire ; Chiffrer : métré en direct), palette d'outils (sélection, mur, pièce, magnétisme), plan 2D en SVG (murs à l'épaisseur réelle, pièces colorées selon le sol, cotes cliquables, nom et surface des pièces, tracé avec aimantation), inspecteur (longueur saisie, peinture des faces, sol, plafond, nom, surface, périmètre, suppression), zoom et « ajuster à l'écran », calques Cotes et Surfaces, guide « Bien démarrer ».
- **Sauvegarde** : automatique 2 s après la dernière modification, bouton Enregistrer (version nommée), conflit entre onglets proposé à l'utilisateur, brouillon hors ligne dans IndexedDB repris à l'ouverture.
- **Clavier et mobile** : Ctrl/Cmd+Z, Ctrl/Cmd+Maj+Z, Échap, Suppr, flèches (1 cm, Maj = 10 cm) ; sur téléphone, bibliothèque et propriétés en feuilles du bas, palette en bas, hauteur calculée sous l'en-tête et au-dessus de la navigation pro.
- **Correction du cœur** : tirer sur une cote déplace le mur voisin parallèlement (la pièce reste d'équerre) au lieu de le mettre de biais.
- **Aucune dépendance ajoutée** : `useReducer` et les instantanés immuables du cœur suffisent (zustand, immer, idb-keyval, comlink non nécessaires à ce stade).
- **Touché dans l'existant (accord du propriétaire)** : flags `dessin` et `dessinPublic` (défaut `false`), page `dessin` du menu pro en option de `menuPro` (comportement inchangé sans l'option, tests existants intacts), adresse et icône, onglet « Mes plans » (prop `avecPlans`, absente = inchangé) et ses 4 pages, routes, export des tokens de couleur de Dessin (`@ph/ui/tokens`).
- **Tests** : 12 unitaires (état de l'éditeur, scènes de départ), 2 sur le menu pro, Playwright `e2e-pro/dessin.spec.ts` (créer un plan, tracer une cloison, annuler, modifier une cote, rechargement, refus du comptable) **vert sur iPhone 13 et ordinateur**. `typecheck`, `lint`, `knip`, `prettier`, 4 203 tests du cœur verts.
- **Reste pour les lots suivants** : modèles de départ (studio, T2…) et données de démonstration du seed, plusieurs niveaux (15e), 3D et visite (15g).

### Lot 15d, retours du propriétaire (18/11/2026)
- **Nom** : l'outil s'appelle « Plans » (menu pro « Plans », page « Mes plans ») ; « Dessin » reste le nom interne (flag `dessin`, `features/dessin`).
- **Éditeur en pleine page**, comme l'éditeur du site : hors du cadre de l'espace pro (`/pro/plans/editeur/{id}`) et de l'en-tête particulier (`/mes-plans/{id}`). Listes : `/pro/plans` et `/mon-espace/plans`.
- **Mise en page refaite** : barre d'une ligne en haut ; **rail vertical des menus à gauche** (Structure, Équiper, Finitions, Chiffrer, Rendu, Aide) et **rail vertical des outils à droite** (sélection, mur, pièce, magnétisme, cotes, surfaces, zoom, propriétés), chacun avec son **panneau repliable** ; plus aucun bouton horizontal posé sur le plan. Plan centré sur papier pointillé, recadré quand un panneau s'ouvre ou se replie. Sur téléphone, les rails restent et les panneaux passent par-dessus le plan.
- Playwright vert sur iPhone 13 et ordinateur ; lint, types, `knip`, tests verts.
- *Note du 19/11/2026* : les routes `/pro/dessin` et `…/[planId]` citées ci-dessus dans « Lot 15d fait » ont été remplacées par celles-ci ; il n'existe plus de route `/pro/dessin`.

### Lot 15e fait (18/11/2026)
- **Cœur** (`packages/core/src/dessin/`, nouveaux fichiers) : `ouvertures` (16 types avec dimensions par défaut, pose sur le mur cliqué recalée dans le mur, refus des chevauchements et des dépassements, modification, suppression), `escaliers` (6 types, marches et giron selon Blondel, emprise au sol tournée, modification avec recalcul), `niveaux` (étage, combles, sous-sol, murs extérieurs repris, renommer, supprimer sauf le dernier, 10 au plus, trémies issues des escaliers du dessous), `fond` (plan importé : pose, opacité, mise à l'échelle par deux points et une longueur réelle). 14 tests, 100 % des lignes.
- **Serveur** : `enregistrerFond` / `lireFond` (image vérifiée par sa signature JPEG/PNG/WebP, 3 Mo au plus, lue seulement dans le dossier du plan), opérations `fond` et `lire-fond` de `/api/dessin`. 2 tests sur émulateurs. Storage inchangé côté règles (accès serveur uniquement).
- **Éditeur** : menu Structure avec sous-menus (Murs & cloisons, Portes & fenêtres, Escaliers, Pièce rectangulaire, Niveaux, Importer un plan) ; symboles normalisés sur le plan (vantail et arc ouverts côté pièce, double trait des fenêtres, coulissants) ; escaliers avec marches ; niveau du dessous en transparence et trémies en pointillés ; sélecteur de niveau dans la barre ; inspecteur des ouvertures (largeur, hauteur, allège, position, sens, côté) et des escaliers (type, largeur, hauteur, marches, giron, alertes, pivoter) ; sur téléphone, choisir un outil à placer replie le menu. État de l'éditeur découpé (`etatBase`, `etatStructure`, `etat`), 6 tests de plus.
- **Playwright** : nouveau parcours (porte d'entrée, escalier droit de 15 marches, étage avec ses murs, plan importé affiché, rechargement) vert sur iPhone 13 et ordinateur, avec le parcours du 15d.
- **Import de PDF** (accord du propriétaire) : dépendance `pdfjs-dist` 6.4.299 ajoutée à `apps/web`, chargée seulement au choix d'un PDF ; la première page est rendue en JPEG dans le navigateur puis suit le même circuit que les images (vérification serveur). Testé de bout en bout avec un vrai PDF. Le fichier de verrouillage ne change que pour cet ajout (une montée de version indirecte a été annulée).
- **Reste** : déplacer et faire pivoter l'image importée (reporté au lot 15g).

### Lot 15f fait (18/11/2026)
- **Cœur** (`packages/core/src/dessin/`, nouveaux fichiers) :
  - `catalogue` : environ 60 éléments en 11 univers (cuisine, salle de bain, chambre, dressing, enfant, bureau, séjour, luminaires et déco, électricité, plomberie et chauffage, extérieur), avec dimensions, plages autorisées, symbole 2D et prestation du catalogue (`prestationId` existant). Recherche sans accents.
  - `objets` : pose (collée dos au mur à moins de 70 cm), déplacement, rotation, dimensions dans les plages, duplication, suppression, collisions (SAT).
  - `cuisine` : plan de travail continu au-dessus des meubles bas (débord de 3 cm), triangle d'activité (3,60 à 7,90 m).
  - `revetements` : familles par support, libellés, poses, murs d'une pièce en un clic, zones décoratives au sol.
  - Schéma : `format` et `pose` facultatifs sur un revêtement (rétrocompatible, aucune migration).
  - Métré : postes « plan de travail » et « équipements » (une ligne par prestation).
  - 8 tests.
- **Tokens** (`@ph/ui/tokens`) : `MATERIAUX_DESSIN` (environ 28 matériaux avec couleur, joint et format), `COULEURS_OBJETS`.
- **Éditeur** :
  - Menu **Équiper** : recherche, univers, clic sur un élément puis sur le plan ; conseil du triangle d'activité en cuisine.
  - Menu **Finitions** : surface visée (sol, murs de la pièce, plafond ; un côté ou les deux d'un mur ; zone), famille, pose, joint, matériaux, copier/coller le style, tracer une zone au sol.
  - Motifs SVG de carrelage et de parquet (droite, décalée, diagonale…), symboles 2D des meubles, plan de travail.
  - Inspecteur d'objet : dimensions, rotation ±15°/±90°, couleur, dupliquer, supprimer, alerte de chevauchement. Inspecteur de zone.
  - Glisser les objets à la souris ; flèches pour les déplacer ; touche R pour un quart de tour.
  - Sur téléphone, un seul panneau ouvert à la fois (le dernier ouvert l'emporte).
  - 4 tests d'état de plus.
- **Playwright** : nouveau parcours (lit posé puis tourné, parquet sur la pièce, zone au sol, rechargement) **vert sur iPhone 13 et ordinateur** avec les 3 parcours précédents.
- **Aucune dépendance ajoutée, aucune règle de sécurité modifiée.**
- **Reste** :
  - modèles 3D des objets (lot 15g, catalogue CC0 puis maison, D88) ;
  - déplacer ou faire pivoter l'image importée (15g).


### Lot 15g fait (18/11/2026)
Demandes du propriétaire ajoutées au lot : **placement automatique** des meubles et **rotation libre sur 3 axes**. Trois points validés par lui : inclinaison facultative dans le modèle, volumes simples en attendant les modèles 3D, emprise 2D calculée sur le meuble droit.
- **Placement automatique** (`packages/core/src/dessin/placement.ts`, à la pose et au glisser, en 2D comme en 3D) :
  - meuble « contre mur » : dos collé au mur le plus proche (dos à moins de 40 cm), tourné face à la pièce ;
  - autre meuble : redressé parallèle au mur s'il est à moins de 10° près, bord collé à moins de 15 cm ;
  - calé dans l'angle ;
  - bord à bord avec un voisin de même orientation et de hauteur commune, aligné ;
  - guides orange pendant le glisser ;
  - aimant coupé ou touche Alt : pose libre ; le clavier déplace sans aimanter.
  - Le glisser part désormais de la position du pointeur (et non par petits pas), sinon un meuble aimanté ne pouvait plus se décoller du mur.
- **Rotation libre** :
  - **Modèle (signalé, validé)** : `objet.inclinaison { x, y }` facultative, en dixièmes de degré ; à plat elle disparaît. Rétrocompatible, sans migration.
  - Inspecteur : 3 curseurs au degré près avec saisie, ±90°, « À plat » ; un seul pas d'historique par geste.
  - En 3D : poignée à 3 anneaux, crans de 15° (Maj : libre).
- **Vue 3D** (DES-33, `features/dessin/vue3d/`, import dynamique) :
  - murs découpés autour des portes et fenêtres (`volumes.ts`), sols et matériaux texturés à l'échelle réelle, escaliers en marches pleines sur la ligne de foulée, meubles en volumes simples reconnaissables (`formes3d.ts`) ;
  - ombres selon l'heure et le nord (`soleil.ts`), maison de poupée (murs avant abaissés selon l'angle de vue), niveau isolé ;
  - cadrage automatique adapté à la forme de l'écran ;
  - meubles cliquables, déplaçables au sol avec le même placement automatique.
- **Visite** (DES-34) :
  - première personne à 1,60 m, collisions avec murs et meubles (pas les tapis), passage des portes mais pas des fenêtres, escaliers praticables jusqu'à l'étage (`visite.ts`) ;
  - ZQSD ou flèches, glisser pour regarder, joystick tactile, mini-plan ;
  - départ sur une place libre.
- **Photo** (DES-37) :
  - cadrage (paysage, carré, portrait), ambiance jour ou soirée, rendu amélioré (occlusion ambiante, vignette, tonalité) ;
  - export HD dans le navigateur (2 400 px de large en paysage), en JPEG ou PNG ;
  - galerie « Mes photos » dans le menu Rendu : JPEG vérifié côté serveur, 30 au plus par plan, téléchargement, suppression. Opérations `photo`, `photos` et `supprimer-photo` de `/api/dessin` ; `lire-fond` relit aussi les photos.
- **Menu Rendu** : vue (Plan 2D, Vue 3D, Visite, Photo), soleil, maison de poupée, niveau isolé, galerie ; utilisable sur téléphone, où le sélecteur de vue de la barre est masqué.
- **Dépendances ajoutées (D86, signalées dans le plan)** : `three` 0.187.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9, `@react-three/postprocessing` 3.2.2, `postprocessing` 6.39.6 (`@types/three` en développement). Toutes sont chargées seulement au passage en 3D, visite ou photo. Dans le fichier de verrouillage, une montée indirecte sans rapport (`legacy-javascript`) a été annulée.
- **Aucune règle de sécurité modifiée** ; Storage reste fermé aux clients (accès par le serveur seulement).
- **Tests** :
  - cœur : `placement`, `volumes`, `visite`, plus les tests existants mis à jour ; 4 239 tests, couverture des branches 95,19 % ;
  - serveur : 2 tests de galerie sur émulateur ;
  - éditeur : 4 tests d'état ;
  - Playwright : parcours « 3D, visite, photo » (et rotation libre dans le parcours 15f), **vert sur iPhone 13 et ordinateur**, 10 parcours au total.
- **Reste** :
  - vrais modèles 3D des meubles (D88 : CC0 puis catalogue maison, `glb` et `ktx2`) ;
  - déplacer ou faire pivoter l'image importée (reporté une seconde fois) ;
  - emprise 2D des meubles inclinés ;
  - cartes d'ombre plus fines sur les grands terrains.

### Lot 15h fait (18/11/2026)
Plan validé par le propriétaire : menuiseries complètes d'abord, puis l'extérieur. Vitrage clair seulement (choix du propriétaire).
- **Menuiseries (fait)** :
  - **Modèle (validé)** : `remplissage` (plein, vitré, semi-vitré, cassettes), `petitsBois`, `materiau` (PVC, bois, alu), `couleur`, `imposte` (fixe, ouvrante), tous facultatifs, plus le type `porte_galandage_double` ;
  - portes coulissantes : galandage dans la cloison (poche en pointillés en 2D, vantail rangé dans le mur en 3D) et applique (rail devant le mur, du côté choisi) ;
  - **règles validées** : cloison de 7,2 cm au moins pour un galandage ; place libre sur le mur au moins égale à la largeur de la porte ; aucune autre baie dans une poche ou un rail ; pose du côté libre si la place manque à gauche ;
  - 3D : dormant, vantaux, verre clair, petits bois, poignée, imposte, volets roulants et battants, seuil ; portes ouvertes en visite ; menuiseries et linteaux masqués avec les murs avant en maison de poupée ;
  - inspecteur : remplissage, petits bois, matériau, volets, imposte, couleur, côté de rangement ;
  - Chiffrer : liste des menuiseries par modèle identique ;
  - **valeur par défaut changée (signalée)** : cloison de 7,2 cm (standard 72/48) au lieu de 7 cm, sinon aucun galandage n'était possible dans une cloison par défaut ;
  - **correction téléphone** : changer de modèle à placer replie aussi le menu (il cachait le plan).
- **Toiture (fait)**, sans changement de modèle (`niveau.toiture` existait) :
  - deux pans, quatre pans, croupe, monopente, toit plat (acrotère), mansarde (brisis à 70°) sur le rectangle des murs, dans le sens du faîtage ;
  - réglages : pente, débord, faîtage tournant, couverture ;
  - pignons, gouttières, fenêtres de toit inclinées comme le pan, cheminées, lucarnes ;
  - surface de couverture, gouttières et combles Carrez (≥ 1,80 m) au métré ; un toit plat se chiffre en étanchéité ;
  - en 2D, contour en pointillés ; en 3D, toit affichable (masqué en maison de poupée), cadrage qui inclut le faîtage.
- **Toiture « nickel et facile » (demande du propriétaire)**, toujours sans changement de modèle ni dépendance :
  - **maisons en L, T, U, H** : l'emprise est découpée en ailes rectangulaires (grille tirée des murs et des pièces, plus grands rectangles, recouvrement minimal) ; l'aile la plus large porte le faîtage le plus haut, les autres s'y raccordent en noue ; croupes et débords seulement aux bouts et côtés libres ; gouttières comptées seulement à l'air libre ;
  - **étage ou pas** : le toit d'un niveau ne couvre que la partie sans étage au-dessus ; une partie basse collée à l'étage reçoit un appentis (monopente) qui s'y adosse ;
  - **hauteurs** : « au plus bas » (égout, depuis le sol) règle la hauteur des murs du niveau ; « au plus haut » (faîtage, depuis le sol) calcule la pente ; le curseur de pente reste ;
  - **un clic** : choisir la forme pose le toit sur toute la maison, à chaque niveau concerné (jamais au sous-sol) ;
  - surface de couverture mesurée sur les ailes réunies, pente comprise ; combles Carrez idem ;
  - **toits réunis (retour du propriétaire, capture)** : chaque pan perd exactement les parties qui passent sous le toit d'une autre aile (`decoupeToit.ts`, calcul en plan, sans maillage approché). Plus de débord qui dépasse devant un pignon ; les noues sont nettes et la surface des pans visibles égale la couverture mesurée (testé).
- **Tests** : 26 unitaires de plus (menuiseries, toiture, ailes en L/T/U, étage partiel, hauteurs) ; Playwright « menuiseries », « toiture », « maison en L » et « extérieur » verts sur iPhone 13 et ordinateur, 18 parcours au total.
- **Terrasse, terrain, piscine (fait)**, sans changement de modèle (`niveau.exterieur` et `scene.terrain` existaient) :
  - menu Structure → « Terrasse, terrain, piscine » : terrasse et allée en deux coins, piscine d'un clic (7 formes), clôture point par point (bois, grillage, muret, haie, portail ; Échap pour finir), arbre, arbuste, haie, parcelle tracée ou « autour de la maison » ;
  - terrasse : matériau, sens de pose, hauteur (marches générées côté jardin, à l'opposé de la maison), garde-corps (ouvert aux marches), pergola ;
  - piscine : forme, dimensions, profondeurs (fond en pente), escalier, débordement, **volume d'eau**, plan d'eau, **distance aux limites de la parcelle (indicative)** ;
  - 2D : tout est dessiné sous la maison et sélectionnable ; le cadre du plan inclut l'extérieur ;
  - 3D : terrasse texturée, marches, garde-corps, pergola, eau et margelles (ou bassin hors-sol), allées, clôtures, arbres et haies, limites de parcelle ; cadrage sur la maison et son jardin ;
  - métré : terrasse (m²), clôtures (ml, prestation « cloture »), allées (m²), piscines ;
  - **correction (bug trouvé par le typecheck)** : l'identifiant de l'élément créé est rendu dans `elementId` ; renvoyé dans `id`, il écrasait celui du niveau ;
  - **placement de l'extérieur (retour du propriétaire, capture)** (`placementExterieur.ts`) : rien ne se pose dans la maison ; un arbre ou un arbuste recule jusqu'à ce que sa ramure touche juste la façade ; une terrasse à moins de 60 cm d'une façade s'y colle et ne peut pas recouvrir la maison ; une clôture ne traverse ni maison, ni terrasse, ni piscine, et chaque point s'aligne sur la limite de parcelle à moins d'1 m ; une piscine n'empiète jamais sur la maison, même agrandie ; aimant coupé : pose libre (sauf les refus) ;
  - **garde-corps refait (retour du propriétaire, capture)** : poteaux métalliques tous les 1,50 m au plus, main courante à 1 m, remplissage en verre clair ; seulement sur les côtés libres (rien contre la façade, ouvert au droit des marches) ; poteaux de pergola carrés ;
  - **plage de piscine (retour du propriétaire)** : bouton « Terrasse autour, jusqu'à la maison » (1,20 m autour, prolongée jusqu'à la façade la plus proche à moins de 6 m, sans jamais la recouvrir) ; la piscine est encastrée dans la terrasse en 3D et sa surface est déduite de la terrasse au métré ; un arbre garde 1,50 m entre sa ramure et la façade (arbuste 30 cm, haie contre le mur) ;
  - **réglage changé (signalé)** : zoom minimal du plan 6 px/m (au lieu de 15) pour voir une maison et son jardin sur un téléphone.
- **Implantation (fait, DES-35)** — plan validé par le propriétaire (« tout par notre serveur ») :
  - menu Structure → « Implantation » : adresse saisie → adresses proposées (Géoplateforme IGN) → parcelle sous le point (API Carto cadastre), posée centrée sur la maison ; recalage par flèches (50 cm) et rotation (5° ou 0,5°) : **le nord tourne avec la parcelle** (soleil compris) ;
  - photo aérienne + limites cadastrales (WMS Géoplateforme, Lambert-93) téléchargée **une fois par le serveur** et enregistrée dans le dossier du plan (l'ancienne remplacée), relue par `lire-fond` ; sans photo si le service d'images ne répond pas ;
  - plan de masse : photo sous le dessin, cotes de la maison aux limites (les 4 plus courtes), flèche du nord ; photo posée au sol en 3D ; le cadre du plan inclut la parcelle ;
  - France métropolitaine seulement (Lambert-93) ; distances indicatives, pas un avis d'urbanisme ;
  - **modèle (validé)** : `terrain.georef` (Lambert-93 en mm du point 0,0 du plan) et `terrain.orthophoto` (chemin, emprise), facultatifs ; **aucune règle de sécurité ni politique CSP modifiée** (appels sortants côté serveur) ; **aucune dépendance** : écart avec D87, qui citait MapLibre GL (validé par le propriétaire) ;
  - opérations `/api/dessin/adresses` et `/api/dessin/parcelle` (schémas `entreeAdresse`, `entreeParcelle`) ; aucune adresse enregistrée ni journalisée ;
  - **non vérifié contre les vrais services IGN** (accès réseau sortant indisponible dans la session) : formats tirés de la documentation publique, testés avec des réponses simulées. À vérifier en préproduction avant la mise en ligne ; **à surveiller au lot 15i** : le lien de partage ne doit montrer ni `georef` ni la photo aérienne (localisation du bien).
- **Façades et coupes (fait, DES-36)**, sans changement de modèle (état de l'éditeur seulement) :
  - vue « Façades » (barre du haut, et menu Rendu sur téléphone) : façades sud, nord, est, ouest selon le nord du plan, coupe le long d'un trait tracé en deux clics ;
  - projection orthogonale (`elevation.ts`) : murs découpés autour des baies, baies et portes, pans et pignons de toiture, ordre de dessin du lointain au proche ; en coupe, ce qui est devant le trait est ôté, murs, toit et planchers tranchés en noir ; repères d'altitude (sol des niveaux, égout, faîtage) ;
  - trait de coupe affiché sur le plan, flèches dans le sens du regard ; il n'est pas enregistré.
- **Tests du lot** : cœur 4 293 (couverture des branches 95,09 %) dont `implantation` et `elevation` ; serveur 3 tests d'implantation sur émulateur (services IGN simulés) ; éditeur 11 tests d'état ; Playwright **22 parcours verts** (iPhone 13 et ordinateur), dont « implantation » et « façades et coupe ».
- **Reste** :
  - murs obliques : le découpage en ailes suit le mur le plus long (formes à angles droits).

### Lot 15i fait (18/11/2026)
Plan validé par le propriétaire (4 étapes, 2 champs facultatifs sur la demande, pdfkit réutilisé, aucune règle Firestore modifiée).
- **Exports (fait, DES-41, DES-43)** : PDF à l'échelle produit par le serveur (1/50 ou 1/100, A4 ou A3 paysage ; murs, baies, débattements, pièces, cotes, nord, échelle graphique, cartouche, légende ; métré en annexe ; refus clair si le plan ne tient pas, échelle et format conseillés) ; PNG du plan ; onglet Chiffrer : métré de toute la maison, postes à cocher, CSV pour Excel.
- **Partage (fait, DES-42)** : `/plan/[jeton]` sans compte, non indexé, lecture seule (plan, 3D, visite, façades) ; le serveur retire Lambert-93, photo aérienne, référence cadastrale, commune et image importée ; validité 7 jours, 30 jours ou sans fin, liens actifs, révocation. Équipe : les plans de l'entreprise sont déjà visibles par les membres autorisés. *(Recette 15k : « sans fin » retiré, date de fin obligatoire et jeton stocké en empreinte.)*
- **Demander des devis (fait, DES-44, D90)** : bouton dans Chiffrer (particulier) → simulateur existant ; « Joindre mon plan » et « Recevoir des devis par écrit, sans être appelé » ; champs `contactSouhaite` et `planJoint` (DATABASE §4) ; plan vérifié comme appartenant au particulier connecté, lien d'un an créé dans la même transaction ; téléphone jamais renvoyé aux artisans dans ce cas ; « Voir le plan du client » après acceptation. *(Recette 15k : le plan joint est lu par une page authentifiée, sans jeton, D93.)*
- **« Créer un devis depuis ce plan » (DES-45) : retiré à la demande du propriétaire** (« j'aime pas cette fonctionnalité »), jamais poussé ; la page « Nouveau devis » et la bibliothèque sont inchangées.
- **Tests** : cœur (exports, partage sans localisation), emails (PDF du plan), serveur sur émulateur (partages, plan joint, téléphone masqué), simulateur 44 parcours, Playwright Plans « exports » et « partage » verts sur iPhone 13 et ordinateur. Suite complète Plans + demandes pro + devis : **51 parcours verts** (iPhone 13 et ordinateur) après le retrait de DES-45. Correction en clôture : les menuiseries de l'onglet Chiffrer, regroupées sur une ligne à l'étape 1, sont de nouveau une par ligne sous une seule case à cocher.
- **Côté artisan** (choix « fais le mieux » du propriétaire) : pas de remplacement du devis prérempli ; l'artisan dispose du lien de partage et du plan joint par le client.
- **Reste** : vérifier les services IGN en préproduction (15h) ; murs obliques pour la toiture.

### Lot 15j fait (18/11/2026)
Plan validé par le propriétaire (4 étapes ; aucun changement de modèle ni de règle, aucune dépendance ; Lighthouse non ajouté, mesures avec Playwright).
- **Public et essai (DES-03)** : `/dessin` pour les particuliers (flag `dessinPublic`, éteint en production) : héros avec plan illustré en SVG, fonctions, étapes, FAQ (JSON-LD), « Essayer gratuitement » ; aucun avis ni chiffre non sourcé ; dans le sitemap seulement si Plans et sa page publique sont ouverts. `/dessin/essai` : éditeur complet, scène gardée dans IndexedDB, bandeau « Essai sans compte » ; import, implantation, PDF, galerie, partage et demande de devis invitent à créer un compte ; « Enregistrer » mène à la connexion, puis « Mes plans » (`?essai=1`) crée le plan depuis l'essai, intact, et l'ouvre. **À faire à l'ouverture** : passer `/dessin` en `revalidate = 3600` (rendue dynamique tant qu'elle est fermée, pour suivre le flag sans délai).
- **Téléphone (DES-46)** : panneaux en feuilles du bas entre les deux rails, plan cadré au-dessus de la feuille ; pincer pour zoomer ; appui long = propriétés de l'élément ; cotes au clavier numérique (déjà).
- **Accessibilité (DES-47)** : touche « ? » = fenêtre des raccourcis (même liste dans le menu Aide) ; élément choisi et ses mesures annoncés (`aria-live`, `descriptionSelection` testé dans le cœur) ; « réduire les animations » coupe l'inertie de la caméra 3D ; flèches 1 cm / Maj 10 cm (déjà).
- **Performance (DES-48)** : scène de 500 murs et 1 000 objets ; cœur : métré ≈ 1,5 ms, glisser d'un meuble avec placement ≈ 5 ms ; navigateur (Playwright, ordinateur) : ouverture du plan 345 à 490 ms (< 2 s), rendu après zoom ≈ 90 ms et glisser ≈ 32 ms par mouvement, temps de pilotage de Playwright compris. Calques murs, pièces et meubles mémorisés (ne se redessinent que si leurs données changent) avec des rappels de glisser stables.
- **Tests** : Playwright Plans 32 parcours verts (iPhone 13 et ordinateur), dont DES-03, DES-46, DES-47, DES-48. Cœur 4 299 tests.
- **Reste** : vrais modèles 3D `glb`/`ktx2` (D88) *(faits au lot 15k le 19/11/2026, en `glb` compressé meshopt et textures WebP)* ; tests sur Pixel (seul l'iPhone 13 est émulé dans la configuration pro).

### Lot 15k — recette (en cours, 19/11/2026)
Relecture complète de la branche puis « oui corrige tout » du propriétaire ; aucune mise en production (le propriétaire teste d'abord, éventuellement sur une autre branche de dev).
- **Sécurité et RGPD (fait)** : PDF jusqu'à 4 Mo, débits propres par opération, jetons de partage stockés en empreinte SHA-256 avec date de fin obligatoire, plan joint lu par une route authentifiée, idempotence des créations, purge des partages, plans d'une entreprise fermée supprimés après 30 jours (D92), plan joint retiré = plus rien pour l'artisan (D93), jetons masqués dans Sentry.
- **Bugs de l'éditeur (fait)** : réglages et découpe des murs (DES-07, DES-09), mur porteur supprimé seulement après confirmation, type de pièce (DES-11), saisie de la longueur au clavier (DES-06), historique des versions (DES-40, 300 étapes : D94).
- **Fonctions manquantes (fait)** :
  - cotes libres et textes (DES-31), calques du plan enregistrés avec la scène (DES-30) ; électricité et plomberie affichées par défaut (aucun plan en production) ;
  - niveaux montés ou descendus, hauteur sous plafond et plancher réglables, altitudes recalculées (DES-04) ;
  - « Mes plans » : aperçu des murs, recherche, tri (DES-02) ; **champ `apercu` ajouté aux métadonnées du plan** (chemin SVG calculé par le serveur, remplace la vignette image) ;
  - sélection multiple (Maj + clic, rectangle à la souris, Ctrl + A), copier-coller vers un autre niveau, dupliquer, aligner, répartir, verrouiller un mur ou un meuble, **verrouiller le plan** (DES-29) ; **champs `verrouille?` ajoutés aux objets et à la scène** ;
  - modèles de départ studio, T2, T3, plain-pied, maison à étage (DES-01) ;
  - pièce libre polygonale (DES-12) ;
  - style « noir et blanc » du plan 2D pour l'imprimer, dans le menu Rendu (DES-32, affichage seulement) ;
  - peinture : couleur libre et finition mat, satin ou brillant, visible en 3D (DES-25) ; **champ `finition?` ajouté aux revêtements**.
- **Bugs trouvés pendant la recette (corrigés)** : « Mes plans » débordait en largeur sur téléphone avec un titre long (bouton « Créer le plan » inaccessible) ; le statut « Hors ligne » n'apparaissait jamais (écrasé par « Modifications en attente », nouvel envoi toutes les 2 s) : il reste affiché, chaque modification est gardée sur l'appareil, nouvel essai toutes les 30 s et au retour du réseau (DES-39).
- **Architecture (fait)** : longues fonctions découpées (`menuiserie3D`, `metreNiveau`, `detecterPieces`), peintures sans doublon, `'use client'` inutiles retirés. **Non fait, volontairement** : libellés des matériaux laissés dans `@ph/ui` (pur affichage, aucun calcul ne les lit) ; couleurs du plan non reliées aux thèmes (le plan imprimé et le PDF gardent des couleurs fixes, lisibles sur papier).
- **Tests** : cœur 4 325 (branches ≥ 95 %), web 146, serveur Plans 24 sur émulateur ; Playwright Plans : un parcours pour chaque DES de DES-01 à DES-48 (DES-44 dans le parcours particulier du simulateur, DES-45 retiré), iPhone 13 et ordinateur.
- **Vrais meubles 3D (D88, fait le 19/11/2026)** : 17 modèles CC0 de Poly Haven (canapé, fauteuil, tables, chaises, buffet, chevet, commode, armoire, bibliothèque, bureau, lit 90, suspension, plante, miroir, salon de jardin), compressés (meshopt, textures WebP 512 px) : 27 Mo bruts → 2,4 Mo, servis depuis `apps/web/public/dessin/modeles/` et chargés seulement quand l'objet est en 3D ; ajustés aux dimensions de l'inspecteur ; forme simple pendant le chargement ou si le fichier manque. Licences : `docs/data/dessin-licences.json`. **Signalés** : dépendance de développement `@gltf-transform/cli` (script `pnpm dessin:modele`) ; **CSP : `blob:` ajouté à `connect-src`** (textures décodées depuis le fichier déjà chargé) ; `.claude/settings.json` : interdiction de `curl`/`wget` remplacée, à la demande du propriétaire, par l'autorisation des seuls téléchargements Poly Haven et ambientCG. La couleur de façade choisie dans l'inspecteur ne s'applique pas aux vrais modèles.
- **Textures photo (D88, fait le 19/11/2026)** : 11 matériaux en vraie matière en 3D (chêne clair, chêne naturel, noyer, carrelage gris, tomette, faïence métro, béton ciré, travertin, brique, pierre de parement, enduit à la chaux) : couleur, relief et rugosité CC0 Poly Haven, WebP 512 px (544 Ko pour les 33 images), répétés à leur taille réelle ; vignettes photo dans le menu Finitions ; les autres matériaux gardent leur motif dessiné. Choix vérifiés sur une planche et des captures (trois textures écartées car trompeuses).
- **Murs transparents (19/11/2026, demande du propriétaire)** : réglage du menu Rendu ; murs translucides (opacité 22 %) avec un contour net, meubles et pièces visibles au travers ; affichage seulement, rien d'enregistré.
- **Maison de démonstration (19/11/2026, demande du propriétaire)** : modèle « Maison en L meublée (démo) » dans « Nouveau plan », sur deux niveaux (escalier droit, trémie ; étage : trois chambres dont une suite, salle d'eau, bureau, palier ; toit deux pans sur l'étage). Rez-de-chaussée : L de 13 × 11 m, deux chambres, salle de bains (faïence métro), WC, cuisine équipée, séjour avec salle à manger, 12 portes et fenêtres, 34 meubles, sols (parquets, carrelage), terrasse et patio, piscine, allée, arbres, grillage, toit deux pans (`sceneDemo`, données dans `demoDonnees.ts`).
- **Couleur des menuiseries (19/11/2026, demande du propriétaire)** : nuancier blanc, gris anthracite, noir, bois clair, bois naturel, chêne doré, bois foncé, vert sauge, plus une couleur libre (nuancier du navigateur, sans limite) ; « Appliquer à toutes les menuiseries » du niveau (`colorerMenuiseries`).
- **Correctif (19/11/2026)** : les panneaux de l'éditeur ne défilent plus en largeur (contenu coupé à gauche).
- **Fusion (19/11/2026)** : lot 15 fusionné dans la branche de développement (commit `a5524a8d`) : menu pro avec l'entrée « Plans » (flag), carte de demande pro avec les détails du projet, « devis par écrit sans appel » et plan joint ; fiche pro de la branche de développement gardée.
- **Reste** : tests sur Pixel (non émulé dans la configuration pro) ; papiers peints, stratifié gris, ardoise, carrelage blanc 60 × 60 sans texture libre convenable ; meubles sans modèle libre (cuisine, salle de bains, lits doubles…) ; services IGN à vérifier en préproduction ; `/dessin` en `revalidate = 3600` à l'ouverture.

### Lot 15 bis — Projets à chiffrer (29/11/2026, D95, PROJETS.md)
- **Fait** :
  - cœur (schémas, numéros à partir de 1750, commission 5 % en centimes, vue publique en liste blanche, correspondance fiche ↔ projet, état « non retenue » à J+7, conseils de fiche, textes de la landing) ;
  - Firebase (saisie, publication, clôture, décisions, signature, propositions, entreprises à prévenir, relance J+7) ;
  - règles Firestore (6 tests) et index ;
  - admin `/admin/projets` (section « Projets à chiffrer ») et PDF des propositions journalisé ;
  - landing `/pro/projets` et pages `/pro/projets/{numero}` (rendues à chaque visite, plan du site) ;
  - inscription guidée (source `projets`, projet gardé dans le brouillon et rappelé aux étapes zone et compte, arrivée sur l'écran de proposition) ;
  - espace `/pro/projets-a-chiffrer` (proposition par devis du module ou PDF, accueil avec logo facultatif, client pour le seul retenu) ;
  - devis prérempli depuis un projet ;
  - 4 emails rédigés ;
  - tâche planifiée `projetsSansReponse` (9 h 40) ;
  - import en masse (`/admin/projets/importer`, lignes collées d'un tableur → brouillons, champ `datePrevue`), date et publication groupées des brouillons (29/11/2026) ;
  - projets confiés par une entreprise (PROJETS §7) : dépôt depuis l'espace, réponses filtrées par l'équipe, choix du partenaire par l'entreprise, email `projet-confie-reponse`.
- **Tests** :
  - cœur 4 807 ; web 199 ; émulateur `tests/projets.test.ts` (5) ; analyse de l'import (5 tests, données fictives) ;
  - règles Firestore : les 18 échecs restants sont ceux des tests du stockage de fichiers, antérieurs (ils échouent aussi sans ce lot) ;
  - e2e `projets.spec.ts` 10/10 (PRJ-10 : import ; PRJ-11 : projet confié, sur iPhone 13 et ordinateur).
- **Reste** :
  - essai par le propriétaire ;
  - encaissement réel de la commission (facture de commission émise à la main pour l'instant) ;
  - maquette dédiée (aucune maquette `.dc.html` pour ces écrans : reprise du gabarit des landings et des cartes d'appels d'offres) ;
  - ouvrir le flag `projetsGratuits` à la mise en ligne.

## Décisions prises en cours de route
(date, décision, document mis à jour ; anciens numéros de décisions, voir l'en-tête de ce fichier. Les décisions depuis le 13/10/2026 sont dans PROGRESSION.md, « Décisions prises en cours de route », et DECISIONS §6 bis et §7.)
- 27/09/2026 — D40 routes, D41 aiguillage des demandes, D42 emplacement du code et Tailwind 4, D43 suivi et découpage du lot 1 (aujourd'hui D73 à D76) — DECISIONS, PLAN_DEV, README, ACCEPTANCE, INTEGRATIONS, CONVERSION, ADMIN, MATCHING, DATABASE, EMAILS, IA_ADMIN, COMPTES, ARCHITECTURE, PROMPT_CLAUDE_CODE, CLAUDE.md.
- 27/09/2026 — D44 versions du socle (Next.js 16, TypeScript 6, ESLint 9, Zod 4 en français ; aujourd'hui D77) — DECISIONS, CLAUDE.md, README, PROMPT_CLAUDE_CODE. EXPLOITATION §5 : DEPLOIEMENT.md au lot 14.
- 27/09/2026 — D47 barème des appels d'offres, D48 matching (propositions ⏳ ; aujourd'hui D80 et D81, validées le 17/10/2026) — DECISIONS, docs/data ; STATS_DEMANDES §4 (emplacement des paramètres).
- 05/10/2026 — Relance `vis-offre-relance` à J+104 ; formulaire de capture des prospects sur /pro (validés) — CONVERSION §3 S4, AVANCEMENT §21. *(Formulaire de capture retiré de `/pro` le 25/10/2026, DECISIONS §6 bis.)*

## Journal
- 27/09/2026 — Rangement du dépôt (`docs/`, `CLAUDE.md` et `.claude/` à la racine). Lot 0 : cadrage produit.
- 27/09/2026 — Réponses reçues, documents corrigés, lot 0 clos.
- 27/09/2026 — Lot 1a terminé (socle technique). Décision D44 : Next.js 16, TypeScript 6.
- 27/09/2026 — Lot 1b terminé (design system). Décisions D45 (contraste) et D46 (budget JS) proposées, à valider.
- 27/09/2026 — Lot 2 terminé (données et sécurité). Dix corrections de sécurité par rapport à DATABASE §12 (§8).
- 27/09/2026 — Lot 3 terminé (logique métier pure, 9 modules). Décisions D47 (barème) et D48 (matching) proposées, à valider.
- 27/09/2026 — Lot 4 terminé (comptes, équipes, session, seed). Nouveau statut de demande `appel_offres`, dépendance `tsx`.
- 28/09/2026 — Lot 5 terminé (emails, SMS, notifications). Parcours Playwright + Mailpit reportés aux lots 8 et 10.
- 28/09/2026 — Lot 6 terminé (pages publiques, SEO, cookies). Décision D49 proposée ; textes légaux et visuels à fournir.
- 28/09/2026 — Lot 7 terminé (recherche de projet). Typesense prêt mais inactif (D4 à valider, clés à fournir).
- 28/09/2026 — Lot 8 terminé (simulateur, reprise, diagnostic, avis, connexion particulier, Mon espace). Points à trancher : §14.
- 28/09/2026 — Lot 9 terminé (annuaire, fiche publique). Formule de pertinence à confirmer (§15).
- 02/10/2026 — Lot 12 terminé (matching, appels d'offres, déblocage, scores de nuit). D50 : 60 minutes d'avance Premium.
- 02/10/2026 — Lot 12b terminé (demandes partenaires : webhook, SMS de confirmation, matching A/B/C, invendues).
- 05/10/2026 — Lot 13b en grande partie fait (moteur de conversion, codes personnels, demandes offertes, écran admin). Restes et points à trancher : §21.
- 09/10/2026 — Lot 13 terminé (journal en direct, questions de suivi et effet à 30 jours de l'IA, recherches manquées, témoignage J+5). Lot 14 en cours : sécurité, App Check, statistiques des fiches, tâches planifiées, migrations, tests transverses, RUNBOOK et DEPLOIEMENT.
- 14/10/2026 — Handoff intégré ; lot 11 refait selon PAIEMENTS.md (formules 2026, droits, Mon abonnement, fenêtre d'offre). Détail et choix à valider : §24.
- 14/10/2026 — Lot 10e : landing « Trouver des chantiers » en ligne, landings site et devis prêtes derrière flags, source d'acquisition enregistrée sur le compte. Détail : §25.
- 14/10/2026 — Lot 11b en grande partie fait (devis, factures, PDF, numérotation sans trou, mentions vérifiées). Restes et choix : §26.
- 14/10/2026 — Lot 10b en cours : sites artisans créés, édités, publiés et servis (sous-domaine), formulaire → Mes demandes. Domaines et statistiques à faire. Détail et choix : §27.
- 16/10/2026 — Lot 10b : statistiques sans cookie et contrôle quotidien des domaines. Lot 10c en cours : IA du site (opérations validées, garde-fou des faits, crédits, panneau de l'éditeur). Détail : §27, §28.
- 16/10/2026 — Lot 10d : blog codé (cœur, serveur, écrans, affichage sur le site, IA) hors décisions ⏳ D67 à D71. Détail : §29.
- 16/10/2026 — Lot 10c : création assistée (questionnaire, pages une à une, aperçu gratuit avec filigrane, reprise après paiement, Mes modèles). Détail : §28.
- 17/10/2026 — Décisions du propriétaire (D47, D61, D62, D68, D70, D71 ; autres ⏳ validées en bloc) ; 6 modèles de site, option Blog, article en un clic et pilote automatique codés ; devis : relances, signature en ligne, modèles, bibliothèque, IBAN, cachet, logo. Détail : §26, §27, §30. *(Entrée ajoutée le 19/11/2026 : cette journée n'avait pas de ligne au journal.)*
- 25/10/2026 — Décisions du propriétaire : inscription limitée au métier principal, Ma fiche (barre de progression, jusqu'à 5 bannières), devis et factures en « feuille A4 ». Détail : DECISIONS §6 bis. *(Entrée ajoutée le 19/11/2026.)*
- 26/10/2026 — Devis v2 : éditeur pleine page organisé comme les captures, options en cases, nouvelle liste (recherche, HT/TTC, statut sur la ligne, pagination). Détail : §26.
- 27/10/2026 — Base clients, menus d'actions des devis et des factures (brouillons, duplication, annulation par avoir, envoi et relance par email, « Payée »). Détail : §26.
- 27/10/2026 — Devis et factures : décennale, médiateur, SIREN du client (devis) et date/durée des travaux deviennent des mentions **conseillées** (affichées, jamais bloquantes) ; restent bloquants : identité de l'entreprise, client et adresse, validité, lignes (et sur la facture : SIREN du client pro, dates, échéance). Décision du propriétaire. Paiement direct Stripe depuis la fenêtre d'offre ; « Valider » / « Envoyer au client » séparés ; PDF multi-pages.
- 28/10/2026 — Éditeur de site et tableau de bord « Mon site » refaits selon les maquettes Editeur de Site et Site Internet Artisan. Éditeur : barre du haut (retour, site et page, appareil et échelle, annuler/rétablir, état d'enregistrement, Aperçu, Publier), rail d'outils (Ajouter, Structure, Pages, SEO, Styles, Modèles, IA) et panneau qui se ferme, page cliquable au centre (cadre et barre d'actions sur la sélection, « + Zone » / « + Section », Échap pour remonter, Suppr, Ctrl D, Ctrl Z), panneau de droite Général/Avancé pour la zone, la section, le bloc, le contenu et la navigation (Général/Mobile/Avancé). Logique pure dans `@ph/core/sites` (`structure.ts` : trouver, régler, monter/descendre, dupliquer, supprimer à chaque niveau, nombre et disposition des blocs, ajout d'une section ou d'un contenu ; 11 tests). Brouillon **enregistré automatiquement** (2,5 s après la dernière modification, 8 s au moins entre deux enregistrements : sous la limite de 600 par heure) ; la navigation garde son bouton (SITE-11). **Sécurité** : l'aperçu passe de `sandbox=""` à `sandbox="allow-scripts"` (sans `allow-same-origin`, donc origine opaque, aucun accès à l'espace pro) avec un script d'édition autorisé par son empreinte dans la CSP de `/pro/site/editeur` seulement ; ce script n'est jamais servi sur un site publié (test). Tableau de bord : en-tête (adresse, état, Voir le site, Ouvrir l'éditeur, Publier), onglets soulignés, encart « Créer avec l'IA · Nouvelle page · Modèles de site », pages avec score SEO, visites du mois (un seul compteur lu), interrupteur Menu, Modifier, SEO, Dépublier / Mettre en ligne (nouvelle route `/api/pro/site/page/reglage`, effet à la publication, l'accueil reste en ligne ; testée sur émulateur). Rendu : ombre et alignement vertical des blocs appliqués.
- 28/10/2026 — Éditeur de site V2 (« un outil digne des meilleurs ») :
  - **Rendu des pages** refait selon la maquette : largeur du contenu limitée (960 / 1120 / 1280 px au choix dans Styles), fonds toujours pleine largeur, polices du site hébergées chez nous (fichiers OFL dans `public/polices-sites`, en-têtes CORS et cache), couleurs du texte automatiques sur fond sombre.
  - **13 zones prêtes** dessinées comme la maquette (bandeau, bandeau photo, chiffres, prestations, réalisations, avis, texte et image, FAQ, contact, appel à l'action, pied de page, blog, vide), avec vignettes ; les faits restent « [à compléter] ».
  - **Navigation complète** : logo (initiales, fond, taille), alignement, couleurs, hauteur ; onglet Mobile (burger, menu ouvert, séparateurs, barre « Appeler · Devis »).
  - **Vrai éditeur de texte** : gras, italique, souligné, liens, effacer ; modification directe sur la page au double-clic ; collage en texte simple.
  - **Actions en tuiles** : Page (avec zone d'arrivée, ancre créée toute seule), Zone, Lien web (nouvel onglet, nofollow), Appel, Email (objet, message), SMS, WhatsApp, Formulaire (défilement ou **fenêtre**, feuille du bas sur mobile), **Fichier PDF** à télécharger (10 Mo), Aucune ; le lien obtenu ou l'erreur s'affiche dessous. Couleur et soulignement des liens ; couleur par-dessus une image.
  - **Panneau IA** selon la maquette : quota du mois avec barre, portée (sélection, page, site), suggestions en un clic, « Réécrire les textes de la zone avec l'IA ».
  - **Mode Aperçu cliquable** : menu, fenêtre du formulaire, liens vers les autres pages (l'éditeur change de page), liens https ouverts à part ; rien n'est compté ni envoyé.
  - Référencement « Tout le site » : nom, zone, adresse.
  - **Signalé (données et sécurité)** : champs facultatifs ajoutés au modèle (navigation : `logo.taille`, `logo.fond`, `align`, `texte`, `hauteur`, `cta.texteCouleur`, `mobile.*` ; thème : `largeurContenu` ; titre et texte : `lienCouleur`, `lienSouligne` ; action : `fichierNom`) sans migration (valeurs par défaut à la lecture) ; médiathèque : `usage: 'fichier'` et nom affiché ; **règle Storage** `sites/{id}/medias` étendue aux PDF de 10 Mo (tests de règles ajoutés) ; la publication vérifie que chaque fichier cité existe ; second script de l'aperçu autorisé par son empreinte dans la CSP de `/pro/site/editeur` seulement ; restants IA renvoient aussi le maximum du mois.
  - Restes : vignettes de la galerie de modèles et aperçu en direct dans la fenêtre de création comme la maquette, couleurs récentes du nuancier ; « Image de partage » du site (nécessite un champ de plus, à valider).
- 29/10/2026 — « Mon site » : tableau de bord harmonisé (en-tête d'onglet et cartes communs, largeur 1100 px alignée sur les onglets, statistiques vides expliquées, formulaire en lignes compactes, Domaine et publication en cartes, en-tête sans débordement sur mobile) et nouvel onglet **Suivi et publicité** (balise Google : Analytics 4, Google Ads, Tag Manager ; pixel Meta ; événements « demande envoyée » → generate_lead / Lead / conversion Ads et « clic téléphone » → contact / Contact).
  - **Signalé (données, sécurité, légal)** : champ `sites/{id}.suivi` (identifiants seulement, validés par `entreeSuivi`, jamais de code collé ; écrit par le serveur avec `site.gerer`, nouvelle route `/api/pro/site/suivi`, test émulateur) ; **CSP des sites** élargie aux domaines Google (googletagmanager, google-analytics, doubleclick) et Meta (connect.facebook.net, facebook.com) + empreinte du script de suivi ; **SITE-07 nuancé** : sans balise ni pixel le site reste sans cookie (test inchangé), avec eux un **bandeau de consentement** s'affiche et rien ne se charge avant « Tout accepter » (refus aussi simple, choix gardé 6 mois, « Gestion des cookies » en pied de page ; vérifié en navigateur et en e2e).
  - Restes : la page Mentions légales générée ne parle pas encore des cookies Google/Meta (texte légal à fournir, [à compléter]) ; Tag Manager fonctionne pour les balises standard, pas pour les balises « HTML personnalisé » (bloquées par la CSP, volontairement) ; accès réservé ou non à Site Pro : non tranché, ouvert à tous pour l'instant.
- 29/10/2026 — **Achat de domaine en un clic** (DOMAINES §3), onglet Domaine › « Votre propre domaine » › « Acheter un domaine » (« J’ai déjà un domaine » garde la connexion d'un domaine existant) :
  - Recherche avec disponibilité (saisie de l'artisan, ou idées tirées du nom commercial : `.fr`, `.com`, `.eu`, `nom-ville.fr` ; cache 10 min ; un domaine déjà relié chez nous est « pris »).
  - « Choisir » → confirmation. **Avec Site Pro** : commande immédiate. **Sans Site Pro** : le domaine est mis de côté et la fenêtre d'offre s'ouvre ; **aucune commande avant le paiement** (DOM-02) : le webhook Stripe (`synchroniserOffreSite`) lance la commande.
  - Commande **au nom de l'entreprise** (contact titulaire : raison sociale, SIREN, siège, email et téléphone de la fiche ; fiche incomplète → refus avec la liste de ce qui manque), puis zone DNS écrite automatiquement (A + CNAME lus chez l'hébergeur, anciennes cibles A/AAAA/CNAME retirées, **MX et TXT jamais touchés**), domaine ajouté chez l'hébergeur, HTTPS, statut « Actif » et email. Suivi en 4 étapes à l'écran ; non livré en 48 h ou refusé → « Non vérifié » avec message.
  - Résiliation de Site Pro : le domaine reste à l'artisan, **code de transfert envoyé une fois par email**, jamais écrit en base (canal `secrets` des envois).
  - Tâche planifiée `verifierDomaines` : fait avancer les achats (`avancerDomaine`) en plus des vérifications. Tests : 10 unitaires (OVH simulé : signature, panier, contact, zone, code), 7 sur émulateur, e2e de bout en bout avec le bureau local.
  - **Signalé (données, sécurité, argent)** : nouveaux champs `sites/{id}.domaineVoulu { nom, choisiLe }` et `domaine.mode` / `domaine.registrar { fournisseur, etape, commandeId, commandeLe, authCodeEnvoyeLe }`, sous-collection `sites/{id}/journalDomaine` (écrite par le serveur seulement, lisible par les membres comme le reste du site ; ni code de transfert ni donnée personnelle) ; routes `/api/pro/site/domaine/recherche` et `/acheter` (`site.gerer`) ; pas de rappel « ajoutez vos enregistrements » pour un domaine acheté.
  - **Pour passer en réel** : compte revendeur OVHcloud et ses trois clés en secrets (`OVH_APP_KEY`, `OVH_APP_SECRET`, `OVH_CONSUMER_KEY`, droits `/order/*`, `/me/*`, `/domain/*`) côté Vercel et Functions, moyen de paiement par défaut sur le compte OVH. Sans clés en production : achat affiché « ouvre très bientôt », rien n'est commandé. Hors production : bureau local (tout est libre sauf « pris », livré aussitôt). **Aucun achat réel n'a été fait** ; DOM-03 (titulaire réel) ne se vérifie qu'avec OVH.
  - À valider : DOM-02 lu comme « aucune commande avant paiement » (la recherche interroge OVH avant) ; éligibilité AFNIC du `.fr` laissée à OVH ; échec de commande : journal et message à l'écran, pas d'alerte admin dédiée.
- 29/10/2026 — **Chargeur commun** dans `@ph/ui` (4 thèmes, immobile avec `prefers-reduced-motion`, stories et tests axe) :
  - `Chargeur` : la maison du logo dont le toit se trace en boucle (porte qui s'allume), anneau aux petites tailles ; tons accent, couleur du texte, fond foncé ; message visible ou lu seulement par les lecteurs d'écran.
  - `Button chargement` : chargeur devant le libellé, bouton occupé (`aria-busy`) et désactivé sans être délavé ; branché sur une soixantaine de boutons d'envoi, d'enregistrement et de paiement (libellés « Envoi… », « Un instant… » conservés).
  - `ZoneChargement` : chargement d'un composant précis (voile léger flouté, opaque ou aucun), contenu inerte et en place, apparition différée pour éviter les clignotements.
  - `ChargementPage` : page en cours ou plein écran, opaque ou transparent (actions qui bloquent l'écran, stories).
  - **Changement de page** : chargeur sur le lien cliqué du menu (barre latérale, menu « Plus », onglets Mon compte, back-office) via `useLinkStatus`. **Pas de `loading.tsx`** : essayé puis retiré, car le streaming figeait le code HTTP à 200 avant un 403 ou une redirection (ADM-01) et remontait la page à chaque rafraîchissement (messages « Enregistré » perdus).
  - Aussi : envoi d'images, de vidéo, de logo et de bannière, aperçu de l'éditeur tant que la page n'est pas affichée, « Mes zones ».
  - `BoutonAction` (le bouton dont l'action renvoie une promesse montre son propre chargeur, même quand plusieurs boutons partagent un état « en cours ») : actions d'un devis, d'une facture, d'une demande, d'un appel d'offres, de l'équipe, du blog, de la résiliation, du back-office (43 boutons). `BoutonEnvoi` (formulaires sans JavaScript d'envoi : GET natif ou Server Action) : recherche d'artisans, page introuvable, préférences, confirmation du téléphone, filtres et notes du back-office.
  - Aussi : menus « ⋮ » des listes de devis et factures (chargeur à la place des points), statut d'un devis dans la liste, rôle d'un membre, cartes de réalisations (voile sur la carte), interrupteur Menu d'une page du site, changement d'entreprise (**plein écran transparent**), attente de confirmation du paiement, chargement des artisans (avis), filtres de l'annuaire (« Mise à jour des résultats… »).
  - Volontairement sans chargeur : formulaire de l'accueil (sans JavaScript, budget de performance), export CSV des finances (téléchargement : aucune page suivante), préférences de notifications (enregistrement instantané à l'écran, annulé en cas d'erreur).
- 29/10/2026 — **Éditeur de site : six fonctions de plus** (demande du propriétaire ; glisser-déposer sur la page et vérification avant publication écartés) :
  - **Formats de texte** : barré, exposant, surligné, couleurs du thème (accent, principale, sombre, blanc ; pas de couleur libre), listes à puces et numérotées (textes ; un titre n'en a pas). Format partagé dans `@ph/core/sites/texteRiche.ts` (rendu, éditeur, SEO et structure lisent les mêmes balises ; tout le reste reste échappé).
  - **Marges par contenu** (haut, bas, gauche, droite) **par appareil** : un réglage sur ordinateur descend vers la tablette et le mobile tant qu'ils n'ont pas leur propre valeur (`reglerMarge`, testé) ; les anciens sites gardent leur marge du bas.
  - **Animations à l'apparition** (fondu, monter, descendre, côtés, zoom ; délai 0 à 0,6 s) sur les zones et les contenus : visibles dans l'Aperçu et en ligne, jamais dans l'éditeur ; aucune si le visiteur réduit les animations ou si le JavaScript est coupé (contenu toujours lisible).
  - **Historique des versions** (rail « Versions ») : les 20 dernières publications, « Remettre en ligne » (instantané) ou « Reprendre » dans le brouillon (Ctrl Z annule ; les pages jamais publiées restent). Nouvelle route `/api/pro/site/version` (`site.gerer`, test émulateur).
  - **Fenêtres pop-up** : une zone passe en pop-up (onglet Avancé) ; ouverture par un bouton (nouvelle action « Pop-up », validée comme les autres liens à la publication), après un délai ou quand la souris quitte la page ; petite, moyenne ou grande ; feuille du bas sur mobile ; fermeture Échap, croix ou clic dehors.
  - **Zones globales** : « Rendre cette zone globale », puis Ajouter › Zones › Zones globales sur d'autres pages ; modifier une copie modifie toutes les autres en une étape d'historique ; « Détacher » rend une copie indépendante. Chaque page garde sa copie (rendu et publication inchangés).
  - **Signalé (données)** : champs facultatifs, sans migration — contenus : `marges`, `anim` ; zones : `anim`, `popup { ouverture, delai, largeur }`, `globale` ; action : type `popup` (ancre de la zone). Scripts du site et de l'Aperçu complétés (empreintes CSP recalculées automatiquement).
- 29/10/2026 — **Retours du propriétaire sur l'éditeur** :
  - Corrigé : choisir une section sur une page blanche (boutons désactivés sans zone sélectionnée) ; images invisibles dans le panneau de droite et en fond de zone ou de bloc (adresse Firebase encodée deux fois, `urlCss` partagé) ; vidéos YouTube (toutes les formes de lien : youtu.be, shorts, live, mobile ; miniature dans l'éditeur et l'Aperçu, lecteur sur le site) ; note des avis de 1 à 5 étoiles.
  - **Tailles de texte libres** : curseur, valeur saisie et unité (px, em, rem, vw, %) par appareil ; changer d'unité convertit au même rendu (`convertirTaille`, testé).
  - **Menu du site** : « Retirer le menu du site » dans la barre d'actions du menu, « + Ajouter le menu du site » en haut de la page quand il est retiré ; enregistré aussitôt.
  - **Carte** : l'adresse est placée par le géocodage public de l'IGN (`data.geopf.fr`, côté serveur, nouvelle route `/api/pro/site/geocoder`) puis affichée sur un fond OpenStreetMap (tuiles fixes, sans script ni cookie, attribution affichée), repère, zoom réglable et lien « Itinéraire ». CSP des sites : tuiles OpenStreetMap autorisées ; espace pro : miniatures YouTube.
  - **Domaines** : sans clés OVH, la disponibilité vient du DNS public (un domaine qui existe est « pris », panne = « pris », jamais un faux « disponible »).
  - **Signalé (données)** : titres, surtitres, textes et chiffres acceptent une taille décimale et `unite` ; carte : `geo { latitude, longitude }`, `zoom`. Sans migration.
  - **À vérifier par le propriétaire** : `portailtravaux.fr` apparaît **non enregistré** dans le DNS public (domaine des sous-domaines gratuits, `DOMAINE_SITES`).
- 30/10/2026 — **Images, vidéo de la fiche et offres payantes** (retours du propriétaire) :
  - **Envois de fichiers** (bannière, logo, photos, attestations, images du site) : délai maximum de 2 min avec annulation, et la vraie raison de l'échec s'affiche (droits, taille, réseau, quota, délai dépassé) au lieu d'un échec silencieux (`deposerFichier`, `EnvoiImpossible`).
  - **Vidéo de présentation** : lien YouTube au lieu d'un fichier importé (plus léger, aucun stockage). Lecture en `youtube-nocookie.com` (aucun cookie avant la lecture) ; YouTube n'affiche pas de publicité sur une vidéo d'une chaîne non monétisée (indiqué à l'artisan). Changer, retirer. Les anciennes vidéos importées restent lues. **Signalé (données)** : `videoUrl` reçoit désormais un lien YouTube canonique ; route `/api/pro/video` (POST lien, DELETE). CSP espace pro : `youtube-nocookie.com` en cadre, `i.ytimg.com` en image.
  - **Offres payantes retravaillées** : textes orientés bénéfice (promesse, accroche, avantages concrets, uniquement des faits du catalogue, aucun chiffre inventé) dans `@ph/core/paiements/offres.ts` ; bandeau d'offre commun (`BandeauOffre` : badge couronne, promesse, prix HT/mois « sans engagement ») dans la fenêtre d'offre, la fenêtre de paiement et « Votre formule » ; encart premium (`EncartPremium`) dans l'IA, les statistiques, le blog, le formulaire, l'aperçu de création par l'IA, le domaine personnel et les appels d'offres réservés ; packs de crédits avec « Le plus avantageux » et crédits offerts mis en avant ; fenêtre de l'option Blog ; couronne sur les boutons d'offre par défaut.
- 30/10/2026 — **Modèles de site fiables** (retour du propriétaire : « appliquer un modèle ne met pas à jour le site ») : chaque modèle fixe lui-même le bandeau, les avis et les boutons pleins, au lieu de dépendre de l'état laissé par le modèle précédent. Avant, après un rechargement de l'éditeur, « Artisan classique » ou « Chaleureux » ne défaisaient pas un modèle sombre ou photo déjà enregistré. La photo d'un bandeau « photo plein écran » est masquée et non plus supprimée, pour qu'un autre modèle la remette avec son texte alternatif. Un bandeau renommé est reconnu (première zone avec un h1 et un bouton). Le message rappelle de cliquer sur « Publier » : appliquer un modèle change le brouillon, pas le site en ligne. Limite : « Minimal » blanchit toutes les zones, et un autre modèle ne retrouve pas leurs fonds d'origine. Testé : tout enchaînement de deux modèles donne le même résultat que le second seul ; l'e2e vérifie que l'aperçu change.
- 31/10/2026 — **Modèles : « Appliquer à tout le site » refait vraiment la mise en page** (retour du propriétaire : « aucun modèle ne s'applique ») :
  - Conformément à SITE_INTERNET §4.7, l'accueil, le contact et les mentions sont reconstruits à partir de la fiche (comme le site de départ), puis mis au style du modèle. Les autres pages gardent leurs zones, mises au style du modèle. Le nom, l'adresse et le référencement des pages sont gardés. Nouvelle route `/api/pro/site/fiche` (lecture, `site.gerer`), appelée à l'ouverture des modèles.
  - Chaque modèle suit sa vignette, même sans photo de chantier : « Premium photo » et « Bleu franc » donnent un grand bandeau centré (photo assombrie, ou couleur principale s'il n'y a pas de photo) ; « Minimal » donne un bandeau blanc centré ; « Dépannage 24/7 » un bandeau sombre ; « Classique » et « Chaleureux » un bandeau clair avec la photo à droite. Avant, sans photo, ces modèles ne changeaient que les couleurs.
  - En mode centré, les boutons du bandeau passent l'un sous l'autre, comme dans la zone « Bandeau sur photo ».
- 31/10/2026 — **Retours du propriétaire (paiement, offre complète, éditeur, IA)** :
  - **Paiement bloqué sur « Confirmation du paiement… » en local** : Stripe ne peut pas joindre l'ordinateur sans `stripe listen`. Nouveau script `pnpm stripe:webhooks` ; en développement, la page l'explique après 10 s (clé `whsec_…` à mettre dans `STRIPE_WEBHOOK_SECRET`). Les droits viennent toujours du seul webhook (règle 4).
  - **Offre complète proposée avant Stripe** : la fenêtre d'offre et la fenêtre de paiement présentent « Tout inclus » (« Recommandé », écart de prix mensuel) à côté de la formule demandée, qui reste cochée par défaut. Pas proposé avec un code promo ni à qui a déjà Tout inclus.
  - **Éditeur** : changer de page ne recrée plus l'aperçu (il passait par l'écran de chargement puis rétrécissait de 100 % à l'échelle de l'écran) ; la nouvelle page s'affiche sur place, en haut.
  - **IA** : `.env.local` à la racine (comme le dit le README) est maintenant lu par Next.js, qui ne lisait que celui de `apps/web` : c'est pour ça que la clé `ANTHROPIC_API_KEY` semblait sans effet. En développement, le message dit quelle clé manque.
- 31/10/2026 — **Accueil orienté conversion** (demande du propriétaire ; ordre fixe, les modèles changent seulement le style) :
  - Ordre de l'accueil : bandeau avec le **formulaire de devis** à droite (titre, accroche, note Portail Travaux, téléphone à gauche), puis **4 avis**, une **présentation avec photo**, les **prestations** (une carte par métier de l'entreprise), les **réalisations** (si des photos sont publiées) et le pied de page. La zone « Contact et devis » de l'accueil disparaît (le formulaire est dans le bandeau ; la page Contact reste).
  - **Avis** : les derniers vrais avis publiés sur Portail Travaux d'abord. Il en faut 4 : les places manquantes sont des cartes « [à compléter] », qui bloquent la publication tant qu'elles ne sont pas remplacées par un vrai avis ou retirées. Le propriétaire avait demandé des avis fictifs, mais publier de faux avis est une pratique commerciale trompeuse, interdite. Nouvelle lecture `lireAvisPublies`.
  - **Modèles** : un bandeau avec formulaire garde ses deux colonnes. Les modèles photo y posent la photo de la fiche en fond (gardée dans `fondImage`, inactive pour les autres modèles), sinon la couleur principale.
  - **Signalé (données)** : `FicheSite` gagne `avis` et `prestations` (lus côté serveur, jamais du client). Aucun champ ajouté au site.
- 31/10/2026 — **Accueil plus complet, fonds par modèle, aperçu rechargé** :
  - **Contenu ajouté** : dans le bandeau, une liste de garanties (devis gratuit et sans engagement, assurance décennale si renseignée, intervention à la ville et alentours) ; après les réalisations, une zone « Appel à l’action » (« Un projet à {ville} ? », bouton vers le formulaire) avant le pied de page. L'ordre demandé reste le même.
  - **Fonds propres à chaque modèle**, zone par zone (avis, présentation, prestations, réalisations, appel à l'action), avec des cartes blanches sur fond coloré ou claires sur fond blanc (à plat en « Minimal »). Les modèles photo mettent la photo de la fiche en fond de l'appel à l'action. Les boutons pleins deviennent sombres sur un fond accent, pour rester visibles.
  - **Aperçu** : appliquer ou restaurer un modèle recharge entièrement l'aperçu (le propriétaire devait recharger la page pour voir le modèle ; je n'ai pas reproduit le cas, en version compilée comme en `pnpm dev`).
- 31/10/2026 — **Tests de paiement en local, fiche remplie par l'IA, mention des sites, pied de page** :
  - **Paiement en local sans Stripe CLI** : en développement uniquement (`NODE_ENV=development`), la page de confirmation appelle `/api/pro/abonnement/relais-local`. Cette route relit chez Stripe (API, clé secrète de test) les événements de la dernière heure et les passe au même traitement idempotent que le webhook. Les droits viennent donc toujours d'événements Stripe authentiques (règle 4). La route renvoie 404 en production. `pnpm stripe:webhooks` reste possible. **Signalé** : nouvelle route, réservée au développement.
  - **« Remplir ma fiche avec l'IA »** (gratuit, sans abonnement) sur Ma fiche : à partir du nom, des métiers, de la ville et de l'année de création (SIRET, `dateCreationEntreprise`), plus deux réponses facultatives (spécialités, atouts) et un ton, l'IA propose l'accroche et la présentation. Tout reste modifiable ; rien n'est enregistré sans « Enregistrer sur ma fiche ». Même quota que l'assistant de rédaction (20 par jour), mêmes garde-fous (aucune certification inventée). Nouveau type de rédaction `accroche` (280 caractères) ; consignes « générer » propres à chaque type.
  - **Sites artisans** : la mention devient « Propulsé par Portail Travaux », sur une petite ligne en bas des sites gratuits (Site Pro la retire toujours, comme le promet l'offre).
  - **Pages publiques** : le pied de page reste en bas de l'écran quand la page est courte (annuaire avec peu de résultats).
- 31/10/2026 — **Retouches (propriétaire)** :
  - **Pied de page des sites** refait : nom de l'entreprise, accroche et téléphone à gauche ; « Contact » et « Informations » (avec le lien « Mentions légales », obligatoire) sur la moitié droite. Sous le pied, il ne reste que « Propulsé par Portail Travaux » (sites gratuits) : le lien vers les mentions n'y est plus répété quand la page y mène déjà.
  - **Annuaire** : plus d'espace blanc sous le pied de page sans résultat (les filtres collants dépassaient : `overflow-clip` sur le contenu).
  - **Éditeur** : avant la première mesure, l'aperçu prend la largeur de sa colonne (il occupait 1200 px et élargissait la page le temps du chargement).
  - **Ma fiche** : le bouton « Remplir / Réécrire ma fiche avec l'IA » est à gauche de la barre de progression (seul s'il n'y a plus de barre).
- 01/11/2026 — **Choix de l'offre et label Premium** :
  - Fenêtre d'offre et fenêtre de paiement : la formule demandée et « Tout inclus » **côte à côte** (l'une sous l'autre sur mobile), chacune avec ses avantages détaillés en colonne. **Aucune n'est cochée d'avance** (le propriétaire laissait le choix entre « la plus haute » et « aucune » : pré-cocher la plus chère serait un piège) ; le récapitulatif HT, TVA et TTC et « Continuer vers le paiement » suivent le choix.
  - Avantages réécrits : mise en avant sur Portail Travaux, label Premium, site optimisé pour Google par l'IA, appels d'offres 12 h avant les autres… Le « 10 fois plus d'opportunités » demandé n'est pas affiché : aucun chiffre non sourcé en production.
  - **Label « Premium Portail Travaux »** (`LABEL_PREMIUM`), à la place de « Artisan recommandé », sur la fiche publique et les cartes de l'annuaire. Même droit qu'avant : `badgeRecommande`, écrit seulement par le webhook (formules avec Fiche Pro).
- 01/11/2026 — **Fiche, fichiers, logo, assurance (propriétaire)** :
  - **« Envoi refusé » alors qu'on est connecté** : au premier refus des règles de stockage, les droits de la session sont recalculés côté serveur (`/api/pro/compte/droits`, `synchroniserClaims`, ne donne aucun droit nouveau), la session est renouvelée puis l'envoi est retenté une fois. Si la connexion aux fichiers manque, le message demande de se reconnecter.
  - **Choisir un fichier** : bouton « Choisir une image sur mon ordinateur » sous « glissez une image ici » (bannière) et « Parcourir mes fichiers » dans l'éditeur du site.
  - **Logo** : sans logo choisi dans l'éditeur, le menu du site affiche le logo de la fiche (`fiche:logo`, résolu par l'éditeur et le site publié ; sans changement du modèle de données).
  - **Assurance facultative** (décision du propriétaire : tous les métiers n'ont pas de décennale) : la fiche est en ligne dès que l'entreprise est identifiée (SIREN vérifié à l'inscription, ou Kbis). L'échéance d'une assurance retire seulement son label. Sans décennale ni RC Pro vérifiée, la fiche et l'annuaire affichent « Assurance non vérifiée ». **Signalé (données)** : label `rc_pro` ajouté (ouvert par la validation d'une RC Pro) ; à l'inscription, `enLigne` vaut `true`. ONB-06b à mettre à jour dans ACCEPTANCE.
- 01/11/2026 — **Éditeur sans animations saccadées** : les colonnes ne glissent plus quand on ouvre ou ferme un panneau, et l'aperçu ne s'anime plus quand il change de taille. Avant, à chaque image du glissement des colonnes (300 ms), l'aperçu mis à l'échelle recalculait sa taille avec sa propre animation par-dessus. Le redimensionnement est maintenant instantané, et la page reste masquée jusqu'à sa première mesure. Sur la fiche et dans l'éditeur, « choisir une image » est un lien souligné dans la phrase.
- 01/11/2026 — **Envoi des images fiable, éditeur enregistré à la demande** :
  - **« Envoi refusé » sur la bannière** : la cause probable est la règle Storage croisée avec Firestore (`membreActif`, `firestore.get`). Si Firestore ne lui répond pas (émulateur derrière un proxy, droit IAM absent en production), Storage refuse même au propriétaire. Après le refus et le nouvel essai avec les droits recalculés, l'envoi passe maintenant **par le serveur** : `POST /api/pro/fichiers`, enveloppe `action()`, limite de débit `medias`.
    - Le serveur applique les mêmes chemins, types et tailles que `storage.rules` (`regleDepot()` dans `@ph/core/espace-pro`, avec ses tests).
    - Il relit le droit du membre en base (`peut()`) et vérifie le vrai type du fichier par sa signature (`typeReel()`).
    - Il n'écrase jamais un fichier en création seule.
    - Il sert aussi quand la session Firebase du navigateur manque.
    - **Signalé (sécurité)** : nouvelle route d'écriture Storage par l'Admin SDK. Les règles Storage ne changent pas. Sur Vercel, un corps de plus de 4,5 Mo est refusé (413) : le secours couvre les images courantes, pas une bannière de 5 Mo.
  - **Éditeur du site** : plus d'enregistrement automatique (une écriture toutes les 2,5 s de saisie).
    - On enregistre avec le bouton « Enregistrer » (ou Ctrl S), et « Publier » enregistre avant de publier.
    - « Retour » avec des modifications non enregistrées ouvre une fenêtre : « Enregistrer et quitter » ou « Quitter sans enregistrer ». Fermer l'onglet garde l'alerte du navigateur.
    - Sur ordinateur, la fenêtre ne défile plus sous l'éditeur : l'éditeur est fixé à l'écran et la page bloquée.
- 01/11/2026 — **Cadrage de la bannière** : sur Ma fiche, en bas à droite de la bannière, choix « Haut · Centre · Bas » (centre par défaut). Il fixe la partie gardée visible quand l'image est rognée, sur la fiche pro et sur la fiche publique. **Signalé (données)** : champ `cadrageBanniere` facultatif sur `artisans`, recopié dans `artisansPublic` s'il y a des bannières. Il est écrit par le serveur (`PATCH /api/pro/banniere`, `fiche.modifier`). Les images de l'éditeur du site avaient déjà leur « Cadrage » (image et fond de zone).
- 01/11/2026 — **Bannière enregistrée mais image en 403** : l'adresse publique (`/o/…?alt=media`) était lue selon les règles Storage du projet. Le « 403 () » vu par le propriétaire semble venir d'un vrai projet Firebase dont les règles du dépôt ne sont pas déployées. Le logo, la bannière, les photos de réalisations et les images importées du site sont maintenant enregistrés avec un **jeton de téléchargement** (`urlPubliqueAvecJeton`, comme `getDownloadURL`) : ils se lisent sans dépendre des règles. Vérifié sur l'émulateur : 403 sans jeton, 200 avec. Seuls des fichiers publics sont concernés. Les images déjà enregistrées sans jeton sont à renvoyer. **À faire par le propriétaire** sur son projet Firebase : `firebase deploy --only storage,firestore:rules`, en acceptant le droit demandé pour les règles croisées Storage → Firestore.
- 01/11/2026 — **Fiche complète, mise en ligne, projets modifiables, lien d'avis direct (propriétaire)** :
  - **Complétude = logo (30) + description (35, 20 caractères au moins) + bannière (35)** (décision du propriétaire). Avant, la bannière ne comptait pas : c'est pour cela que la barre « ne bougeait pas ». La barre affiche ce qui manque. À 100 %, elle disparaît : si la fiche est hors ligne, un bandeau propose **« Mettre ma fiche en ligne »** (`POST /api/pro/fiche/en-ligne`, `fiche.modifier`). Le serveur recalcule la complétude et refuse une entreprise suspendue ou fermée. **Signalé** : le poids de la complétude dans le classement et l'appariement est inchangé, mais sa valeur change. Téléphone, photos et certifications ne comptent plus : les projets ne recalculent plus la complétude, et le tableau de bord ne lit plus les réalisations.
  - **Modifier un projet** : bouton « Modifier » sur chaque carte. Le formulaire est prérempli (titre, ville, description) : on garde ou retire chaque photo, on peut en ajouter. L'accord du propriétaire du chantier n'est redemandé que pour de nouvelles photos. Les photos retirées sont supprimées de Storage (`PATCH /api/pro/realisations`, `entreeModifierRealisation`, `modifierRealisation` ; les photos gardées sont revérifiées parmi celles du projet).
  - **Demander un avis** : le lien mène directement au formulaire de l'entreprise (`/avis?entreprise=<slug>`, fiche en ligne seulement ; sinon, choix de l'artisan comme avant). La fenêtre a un bouton **Copier** à côté du lien et **« Envoyer par email »**. Celui-ci ouvre la messagerie de l'artisan avec un message prérempli (`mailto:`) : rien n'est envoyé ni conservé par Portail Travaux. Un envoi par nos serveurs (`notifier()`, email `demande-avis`) reste possible plus tard.
- 01/11/2026 — **Mise en ligne automatique, interrupteur, annuaire à jour sans Functions, encart lisible** :
  - **Mise en ligne automatique** (décision du propriétaire) : la fiche passe en ligne d'elle-même dès que logo, description et bannière sont faits (`doitPasserEnLigne` réécrit, `completudeEtMiseEnLigne` appelé par la description, le logo et la bannière). À l'inscription, elle est donc hors ligne (`enLigne: false`). L'envoi d'un document ne la met plus en ligne. Retirer une bannière ne la retire pas de l'annuaire.
  - **Interrupteur « Fiche en ligne »** en haut à droite de l'espace pro, à la place de la pastille et du bandeau « Mettre ma fiche en ligne ». Sur mobile, seule la bascule s'affiche. Éteindre écrit `horsLigneVolontaire: true` (**signalé, données**) : plus de mise en ligne automatique jusqu'à ce que l'artisan rallume. Rallumer exige la fiche complète (sinon le clic mène à Ma fiche) (`POST /api/pro/fiche/en-ligne { enLigne }`, `changerMiseEnLigne`). Sans le droit `fiche.modifier`, c'est une simple pastille.
  - **« J'ai publié la fiche mais l'artisan n'apparaît pas »** : la fiche publique (`artisansPublic`) n'était écrite que par le déclencheur `projeterArtisan` (Cloud Function). Sans les Functions (développement sans leur émulateur, Functions pas déployées), rien n'arrivait dans l'annuaire. Les routes de Ma fiche (fiche, en ligne, logo, bannière, vidéo) recalculent maintenant aussitôt la fiche publique avec la même règle (`ecrireFiche` → `publierFiche`, idempotent, avec le déclencheur qui reste en place) et rafraîchissent la page de la fiche. Une fiche privée invalide est signalée dans les journaux du serveur, jamais publiée partiellement.
  - **Encart d'offre dans la colonne étroite** : la mise en page suit la largeur de l'encart (requêtes de conteneur). Icône au-dessus du titre et avantages l'un sous l'autre quand c'est étroit, sur 3 colonnes quand il y a la place.
- 01/11/2026 — **« Voir ma fiche publique » en 404** : la fiche était en ligne mais sa fiche publique (`artisansPublic`) manquait (déclencheur absent, ou fiche privée refusée par le schéma). À l'ouverture de Ma fiche en ligne, `assurerFichePublique` vérifie qu'elle existe ; sinon il la recalcule aussitôt. Si c'est impossible, Ma fiche affiche « Votre fiche n'apparaît pas encore dans l'annuaire » avec la raison (champ refusé, par exemple « siteWeb » : adresse invalide, ou entreprise inactive). `publierFiche` indique désormais le champ en cause.
- 01/11/2026 — **Fiche publique refaite, contact direct, Premium en vidéo, bloc de référencement, annuaire en développement** :
  - **Annuaire et fiches publiques vides alors que l'espace pro fonctionne** : `lire()` ne lisait Firestore que si une configuration était reconnue (émulateur, clés de service, Google Cloud). Il accepte maintenant aussi `GOOGLE_APPLICATION_CREDENTIALS` et, en développement, essaie toujours (lecture bornée à 2,5 s, erreur affichée dans le terminal).
  - **Fiche publique = même contenu et même mise en page que Ma fiche** : en-tête avec bannière et logo, métiers, label Premium et note, puis À propos, Réalisations, Zone d'intervention sur la **carte**, Avis, Certifications, Devis moyen, Vidéo. Les couleurs sont plus neutres (fonds gris clair et blancs).
  - **« Demander un devis » à droite** : le particulier laisse ses coordonnées directement à l'artisan (`POST /api/fiche/contact`, `entreeContactFiche`, accord de mise en relation obligatoire, limite de 5 par heure, idempotence). La demande est **attribuée directement** (`source: 'fiche_artisan'`, coordonnées visibles, hors appariement, gratuite : PAIEMENTS « demandes reçues depuis la fiche »). Le code est commun avec le formulaire du site (`creerDemandeDirecte`). Restent dans la colonne « Voir le numéro » (si public) et un lien vers le simulateur. **Signalé (règle métier)** : MATCHING §5 prévoyait la fiche comme demande appariée avec l'artisan en rang 1 ; c'est maintenant une attribution directe, à la demande du propriétaire.
  - **Fiche Premium** (`misEnAvant`) : la vidéo YouTube est en bannière (lecture automatique sans son, en boucle, sans commandes), puis les images défilent toutes seules (5 s, 12 s pour la vidéo ; pause au survol ou au focus ; jamais si le visiteur réduit les animations). Dans l'annuaire, les cartes Premium montrent la vidéo : miniature d'abord, la vidéo n'est chargée qu'au clic.
  - **Mini-menu des sections** sous « À propos », collé en haut pendant le défilement (tablette et ordinateur seulement) : défilement doux vers la section, section visible soulignée.
  - **Bloc de référencement en bas de chaque fiche** (`seoFiche`, rédaction automatique dans `@ph/core`, sans IA ni chiffre inventé) :
    - trois paragraphes propres à l'artisan : trouver, lire les avis (avec ses vrais avis vérifiés s'il en a), contacter ;
    - « Métier près de la ville » : communes de sa zone, les plus peuplées d'abord (API Découpage administratif, mise en cache 1 jour) ;
    - « Autres artisans à la ville » ;
    - « Travaux souvent demandés » : prestations du simulateur de sa famille de métiers.
    - Les liens sont des pastilles de 44 px.
- 01/11/2026 — **Villes : suggestions et latitude / longitude partout** :
  - Côté artisan, c'était déjà fait (inscription, « Modifier ma zone » : `/api/lieux` puis `Combobox`, centre de la commune enregistré).
  - **Côté particulier**, la recherche de l'annuaire propose maintenant les communes pendant la saisie (`ChampVille`, API Découpage administratif). La commune choisie envoie sa position (`lat`, `lon` dans l'adresse, `filtresAnnuaireUrl`). Elle est gardée par les filtres et « Tout effacer », et l'annuaire calcule les distances depuis ce point exact plutôt que de géocoder le nom (homonymes). Sans choix dans la liste, la ville saisie est géocodée comme avant.
  - Le champ « Ville » des projets propose aussi les communes.
  - Le simulateur demande un code postal, déjà converti en coordonnées par le serveur.
- 01/11/2026 — **Annuaire toujours vide (zone centrée ailleurs), villes, articles des liens, avis** :
  - **Cause de l'annuaire vide chez le propriétaire** : le centre de sa zone d'intervention (choisi à l'inscription) est près de Toulouse, alors que son siège est à Carignan-de-Bordeaux. Les « communes voisines » du bas de fiche l'ont révélé. Ma fiche affichait la ville du siège à côté du rayon, ce qui masquait l'erreur.
    - Ma fiche affiche désormais « Centrée sur <commune réelle du centre> » (retrouvée par la position, API Découpage administratif, mise en cache 1 jour).
    - Une alerte apparaît si la zone ne couvre pas le siège, avec la distance et « Modifier ma zone » (`communeDuPoint`, `centreCommune`).
    - La fiche publique parle de la zone réelle : « autour de … », liens « près de … ».
  - **Villes en capitales du SIRET** : `casseVille` (« CARIGNAN-DE-BORDEAUX » → « Carignan-de-Bordeaux ») dans la projection publique, l'en-tête de la fiche et les cartes de l'annuaire.
  - **Les 3 blocs du bas de fiche** deviennent des cartes, chacune avec une icône et une action : « Comparer les artisans », « Lire les avis », « Demander un devis ».
  - **Un vrai texte pour chaque lien du bas de fiche** (`articleAnnuaire`, `@ph/core`, sans IA ni chiffre inventé), affiché sous la liste des artisans :
    - pages « métier à une ville » : nombre d'artisans trouvés, travaux du métier (prestations du simulateur), conseils ;
    - pages « travaux à une ville » (les liens « Travaux souvent demandés » mènent maintenant à la recherche de l'annuaire) : présentation, prix repère du simulateur présenté comme estimation indicative, bouton « Estimer mon projet ».
    - Ces pages travaux × ville sont indexables, avec leur propre titre et leur canonique ; les autres recherches restent en noindex.
  - **Avis publiés absents** : leur lecture exige l'index composé `avis (artisanId, statut, publieLe desc)` de `firestore.indexes.json`. Il est à déployer sur le projet du propriétaire (`firebase deploy --only firestore:indexes`). La modération (publier, refuser, suspendre) recalcule aussi tout de suite la fiche publique (note, nombre d'avis) sans attendre le déclencheur.
- 01/11/2026 — **Annuaire jamais vide, partenaires, nom cliquable, avis en attente** :
  - **Partenaire = formule Tout inclus** (décision du propriétaire) : `partenaire` dans `artisansPublic` (**signalé, données**), en tête des « Artisans à la une », avant les autres premium.
  - **Aucun artisan dans le secteur** : la page montre quand même « Les artisans les plus proches de … » (`plusProches`, `artisansAlentour`). Recherche jusqu'à 150 km puis 500 km, sans exiger que le lieu soit dans la zone de l'artisan, et lue seulement dans ce cas. Ordre : partenaires, premium, puis les autres, chacun du plus proche au plus loin. Même métier ou même texte d'abord, sinon tous métiers.
  - **Le nom de l'artisan ouvre sa fiche** dans les cartes de l'annuaire (zone de clic de 44 px).
  - **Avis laissés par les clients** : ils restent « en attente » jusqu'à leur validation dans `/admin/avis` (règle : vérifiés avant publication). Ma fiche et Mes avis indiquent maintenant « N avis en cours de vérification » (`compterAvisEnAttente`).
- 01/11/2026 — **Polices locales, argumentaire « contact gratuit »** :
  - **Erreur `Can't resolve '@vercel/turbopack-next/internal/font/google/font'`** en développement : la police était téléchargée depuis Google Fonts au démarrage, ce qui échoue sur un poste sans accès à fonts.gstatic.com. Source Sans 3 (variable) et Source Serif 4 (600 italique) sont maintenant **auto-hébergées** (`next/font/local`, `apps/web/app/polices/`, sous-ensemble latin, licence OFL). Aucun appel à Google Fonts, préchargement et `display: swap` conservés.
  - **Argumentaire** (décision du propriétaire) : le formulaire de la fiche est gratuit, et le marketing repose sur le fait que l'artisan peut être contacté directement sans payer. Tous les textes qui laissaient entendre l'inverse sont corrigés :
    - Fiche Pro : « votre numéro s'affiche en plus du formulaire de demande, qui reste gratuit pour tous » ; « on peut aussi vous appeler » ;
    - encart du numéro masqué : « Les particuliers vous contactent déjà gratuitement par le formulaire de votre fiche » ;
    - carte « Fiche pro » des landings ;
    - aperçu côté particulier dans Ma fiche.
- 01/11/2026 — **Pages SEO permanentes métier × ville et travaux × ville** :
  - Nouvelles adresses : `/metiers` (tous les métiers), `/metiers/[metier]` (communes desservies, générées au build), `/metiers/[metier]/[ville]` (« Plombier à Bordeaux ») et `/travaux/[prestation]/[ville]` (« Douche à l'italienne à Bordeaux »).
  - Chaque page est rendue côté serveur à la première visite puis mise en cache (ISR, une heure). Elle a son titre, sa description, sa canonique et son Open Graph, et un H1 suivi d'un texte rédigé depuis les données (aucune IA, aucun chiffre inventé ; seul le prix repère du simulateur est cité, présenté comme estimation).
  - Elle montre les artisans du secteur (20 km), ou à défaut les plus proches (partenaires puis premium d'abord), une FAQ visible et des liens vers les communes voisines, les travaux similaires et les autres métiers.
  - Données structurées : fil d'Ariane, FAQPage, ItemList des artisans.
  - Un métier, une prestation ou une commune inconnus donnent une vraie 404. En cas de panne de l'API des communes, la page renvoie une erreur et non une 404, pour qu'aucune 404 ne soit mise en cache par erreur.
  - Les liens du bas de chaque fiche (communes voisines, autres métiers, travaux, « Comparer les artisans ») mènent à ces pages au lieu de la recherche. Le lien « Métiers » de l'en-tête mène à `/metiers`.
  - Plan du site : index, 60 métiers, 8 métiers courants × Bordeaux et la rive droite, toutes les prestations × Bordeaux. Les autres combinaisons sont découvertes par le maillage interne.
  - Tests : `e2e/pagesLocales.spec.ts`, sitemap, `faqAnnuaire`.
- 02/11/2026 — **Interrupteur « Fiche en ligne » et devis → facture** :
  - L'interrupteur « Fiche en ligne » n'apparaît plus que sur Ma fiche (décision du propriétaire).
  - **Transformer un devis en facture**, sans changer les règles serveur :
    - dans le menu ⋮ de chaque devis de la liste, et plus seulement sur la page du devis ;
    - dès que le devis est envoyé : un clic le marque accepté puis émet la facture (numéro sans trou, mentions vérifiées) ;
    - « Voir la facture » apparaît ensuite dans le menu.
  - Test e2e ajouté.
- 02/11/2026 — **« Uncaught (in promise) AbortError: signal is aborted without reason » (webchannel_blob)** dans l'espace pro :
  - Cause : la connexion temps réel de Firestore (Mes demandes, journal admin) est coupée volontairement quand on quitte la page ou qu'une écoute se ferme. Le transport en flux `fetch` du SDK ne rattrapait pas cette coupure.
  - Correctif :
    - Firestore est initialisé en « long polling » (requêtes XHR, sans `AbortController`) ;
    - un filet de sécurité ignore uniquement les AbortError venues du transport du SDK (toute autre erreur reste visible).
  - Test e2e : aucune erreur non rattrapée en quittant Mes demandes.
- 02/11/2026 — **CI : DEV-06 (100 factures simultanées) dépassait 15 minutes** :
  - Cause : les 100 transactions se bloquaient mutuellement sur le compteur unique de numéros (verrous de l'émulateur), et leurs reprises s'allongeaient.
  - Correctif : `avecReprise(cle, …)` fait passer l'une après l'autre, dans un même serveur, les transactions d'un même compteur (`artisan:factures`, `artisan:devis`). Entre serveurs, la transaction garantit toujours numéros sans trou ni doublon.
  - Résultat : le fichier `devis.test.ts` passe en 12 s au lieu de plus de 15 minutes. Le test DEV-06 reste identique (100 appels simultanés, numéros 1 à 100) ; seule sa limite de temps passe de 15 à 2 minutes.
- 02/11/2026 — **Allègement des pages (budget EXPLOITATION §1), sans changer le design ni le contenu** :
  - Mesures sur mobile ralenti (JavaScript transféré, avant → après) :
    - accueil 167 → 155 Ko ;
    - `/pro` 275 → 177 Ko ;
    - landing chantiers 335 → 190 Ko ;
    - simulateur 299 → 260 Ko ;
    - fiche artisan 286 → 188 Ko ;
    - métier × ville 172 → 160 Ko.
  - Décalage de mise en page de `/pro` : 0,33 → 0. Affichage du simulateur : 3,3 s → 1,4 à 1,8 s.
  - **Zod** : il embarquait ses ~50 langues dans chaque page qui valide un formulaire, via les espaces de noms `z.locales` et `z.core.locales`.
    - `patches/zod@4.6.5.patch` (pnpm patch) retire ces deux exports, inutilisés.
    - La langue française est importée seule (`zod/v4/locales/fr.js`).
    - **Signalé : dépendance patchée.**
  - **Validation à l'envoi** (inscription pro, contact de la fiche, coordonnées du simulateur) :
    - les schémas sont chargés au premier focus dans le formulaire (`prechargerValidation`), puis utilisés à l'envoi ;
    - la validation côté navigateur et côté serveur est inchangée (règle n° 2).
  - **Landings** :
    - GSAP n'est chargé que sur ordinateur, pour les étapes animées ;
    - l'apparition des titres (y 28 → 0, 0,8 s, `power3.out`) passe en animation native ;
    - `@gsap/react` est retiré (**signalé : dépendance retirée**).
  - **Police serif** (mot en italique des titres) préchargée seulement sur les pages dont le titre principal l'utilise (accueil, `/pro`, landings, parcours ; `features/vitrine/serifTitres.ts`, `--font-serif` redéfini sur `<main>`). Arrivée tard, elle redessinait le titre : affichage retardé sur l'accueil, décalage de 0,33 sur `/pro`. Préchargée partout, elle retardait `/maintenance` (2,50 s en CI). Lighthouse local : tous les critères passent.
  - **Simulateur** rendu par le serveur à chaque visite (aucune lecture en base) : l'étape demandée par l'adresse est dans le HTML. Les tests attendent le marqueur `data-simulateur-pret` avant d'interagir.
  - **Page 404**, préchargée par Next sur toutes les pages : bouton « Rechercher » natif, même style, sans tailwind-merge. `cn()` crée tailwind-merge au premier appel.
  - Lighthouse local : le budget de taille du JavaScript passe. Le temps de blocage (TBT) dépend de la machine : il dépasse ici même sur `/maintenance`, alors qu'il passait en CI.
- 02/11/2026 — **Adresse du siège modifiable dans Ma fiche › Informations** :
  - Champs Adresse (numéro et rue), Code postal et Ville, en plus du téléphone, de l'email et du site.
  - `entreeModifierFiche.adresse` remplace l'adresse d'un bloc : pays conservé, ligne 2 et position de l'ancienne adresse retirées.
  - Seule la ville est publique (fiche republiée) ; la rue reste privée.
  - Tests : schéma, `fichePro.test.ts`, e2e `fiche.spec.ts`.
- 02/11/2026 — **AbortError Firestore (suite)** : le filet posé dans `firebaseClient` ne suffisait pas. L'écouteur `unhandledrejection` de Next.js (fenêtre rouge en développement) est posé avant le nôtre et ignore `preventDefault()`.
  - Correctif : script en ligne `SCRIPT_COUPURES_FIRESTORE` dans `<head>` (avant le code de Next), autorisé dans la CSP par son empreinte. Il arrête seulement `AbortError: signal is aborted without reason` (notre code n'interrompt jamais une requête sans raison ; délais = `TimeoutError`).
  - Vérifié sous `next dev` : la coupure n'affiche plus d'erreur, une autre erreur reste affichée, aucune violation CSP.
- 02/11/2026 — **Adresse du siège : rue facultative** (demande du propriétaire). Ville et code postal suffisent ; rue vide = retirée.
  - **Signalé, modèle de données** : `adresseSiege.ligne1` devient facultatif (schéma `artisans`). Les autres adresses (facturation, clients) restent inchangées.
- 02/11/2026 — **Mes demandes : tous les détails de la demande**.
  - Les réponses du formulaire (`reponsesLisibles` : réponses du simulateur, description laissée sur la fiche) s'affichent dans un encadré « Détails du projet ». Avant acceptation, les numéros et emails y sont masqués, comme dans les précisions.
  - Demande laissée sur la fiche ou le site : badge « Via votre fiche » ou « Via votre site » et titre explicite, sans estimation fictive (« 0 € – 0 € » retiré).
  - Recherche : elle porte aussi sur ces détails.
  - Tests : `demandesPro.test.ts` ; e2e `contactFiche.spec.ts` (la description apparaît côté artisan).
- 02/11/2026 — **Mes demandes façon CRM** (demande du propriétaire) :
  - **Étape de suivi** choisie sur chaque demande acceptée : À appeler, Appelé, Rendez-vous, Devis à faire, Devis envoyé, Gagné, Perdu. Le choix est enregistré tout de suite.
  - **Note privée** (visible de l'équipe seulement) et **date de relance**.
  - **Filtres** par étape, avec le nombre de demandes, plus un filtre « À relancer » (relance du jour ou passée). Les étapes vides sont masquées. Ils remplacent le menu « État » ; les 4 compteurs restent.
  - **Étape par défaut** déduite du statut : acceptée → À appeler, devis envoyé → Devis envoyé, devis accepté → Gagné, refusée ou expirée → Perdu, non acceptée → Nouvelle.
  - Couche privée : sans effet sur le statut de la mise en relation, la facturation ou les statistiques.
  - **Signalé, modèle de données** : champ `suivi` sur `attributions` (DATABASE §4), écrit par le serveur seulement (`majSuiviDemande`, transaction, droit `demandes.repondre`). Route `/api/pro/demandes/suivi`. Aucune règle de sécurité modifiée.
  - Tests : `suivi.test.ts` (core), `demandesPro.test.ts`, e2e `demandes.spec.ts`.
- 02/11/2026 — **Devis → facture : relue et modifiable avant émission** (demande du propriétaire) :
  - « Transformer en facture » (page du devis ou menu ⋮) prépare un **brouillon de facture pré-rempli** depuis le devis : client, lignes, remise, options, adresse, date de prestation du jour.
  - Le brouillon s'ouvre dans l'éditeur A4 (« Facture du devis D-… »). Tout y est modifiable (lignes, remise, travaux en plus ou en moins), puis « Émettre la facture » en un clic, après confirmation.
  - **Légal** : un brouillon n'a pas de numéro ; le numéro F-aaaa-nnnn (sans trou) n'est pris qu'à l'émission, et la facture émise est figée (correction = avoir). Une facture peut différer du devis accepté (travaux réellement réalisés). Elle garde la référence du devis.
  - **À l'émission** : devis revérifié (pas déjà facturé), acomptes émis déduits du reste à payer, `devis.factureId` posé.
  - Second clic sur « Transformer en facture » : rouvre le même brouillon.
  - **Signalé, modèle de données** : `devis.factureBrouillonId?` ; `devisId` et `devisNumero` posés dès le brouillon (DATABASE §8 bis).
  - Tests : `devis.test.ts` (brouillon, modification, émission avec acompte déduit, refus si non accepté) ; e2e `devis.spec.ts`.
- 03/11/2026 — **Tour de l'admin** (demande du propriétaire) :
  - Les 27 pages admin ont été chargées avec le compte admin du jeu de test, en production (`next start`) et en développement (`next dev`) : statut 200, titre affiché, aucune erreur console ni React, aucune erreur réseau.
  - Les tests e2e admin passent en CI.
  - Audit des requêtes Firestore (les émulateurs n'exigent pas d'index, la vraie base si) : toutes les requêtes admin ont leur index composite.
  - Deux index manquaient ailleurs, sur `invitations` (`artisanId, statut, expireLe` et `statut, expireLe`) : places d'équipe et expiration des invitations. Ils sont ajoutés à `firestore.indexes.json` et restent à déployer sur le projet.
- 03/11/2026 — **Landings comparées à la maquette `Landing Outil`** (rendu de la maquette et du site, 1280 et 390 px) :
  - Repris de la maquette : étapes sur fond teinté qui change à chaque étape (halos, grille de points, grand numéro), pastilles « Inclus / Automatique / Ensuite » autour de la capture, points en cartes ; vitrine centrée (téléphone posé devant l'ordinateur) ; « Comment ça marche » en cartes reliées par un fil ; « Un seul compte » avec la carte « Sur cette page » ; cartes d'avis (note, guillemet, auteur) ; bloc final bleu nuit (jeton `nuit`) avec 6 tuiles décrites ; points du hero à coche ronde.
  - Site uniquement : démo « Regardez votre site se construire tout seul » (4 étapes : fiche reprise, génération, mobile, publication ; textes alignés sur le vrai parcours, sans recherche SIRET ni avis Google) et « Pas une fiche annuaire. Un vrai site, à votre nom. ».
  - Écarts gardés volontairement : nom Portail Travaux (la maquette dit « Portail Habitat ») ; bandeau du haut foncé (blanc sur orange en 14 px échoue au contraste AA) ; « Gratuit pour commencer » au lieu de « 0 € » et phrases non prouvées retirées (LANDINGS §7) ; photo du hero et exemples de sites par métier absents tant qu'il n'y a pas de vraies images ; section « Application mobile » absente (pas de badge App Store / Google Play, D49) ; champ email du formulaire (nécessaire au compte).
- 03/11/2026 — **Captures réelles des outils Site internet et Devis & factures** pour les landings : `apps/web/e2e-pro/captures-landings.spec.ts` (lancement manuel, `CAPTURES=1`) crée sur le compte de démo du jeu de test un site publié et trois devis à des stades différents (accepté puis facturé, envoyé, brouillon), puis capture 9 écrans (`site-creation`, `site-editeur`, `site-formulaire`, `site-publie` ordinateur et téléphone, `devis-liste` ordinateur et téléphone, `devis-editeur`, `devis-factures`). L'adresse de test `*.localhost` est affichée comme en production. Les cadres vides des landings site et devis montrent maintenant ces écrans.
- 04/11/2026 — **VSL sur `/pro` (démonstration)** : vidéo de présentation de 38 s dans le hero (à la place de la photo, colonne de gauche, à côté du formulaire) : affiche WebP, rien de téléchargé avant le clic (`preload="none"`), lecture avec le son, sous-titres WebVTT, événement `vsl_play`. Affichée seulement avec les preuves marketing (dev, aperçus, flag `preuvesMarketing`) : elle cite « jusqu'à 10 demandes par mois », chiffre à prouver avant la production (LANDINGS §7) ; sinon la photo reste. Voix de synthèse provisoire, à remplacer par la voix du propriétaire. Fichiers : `public/landing/videos/vsl-pro.{mp4,webp,vtt}` (3 Mo), `features/pro/VslPro.tsx`.
- 05/11/2026 — **Publication du site jamais bloquée** (décision du propriétaire : l'artisan est responsable de son contenu). « Publier » met le site en ligne même s'il reste des textes « [à compléter] » ou des liens incomplets ; ces points (20 au plus) sont renvoyés par `publierSite` (`aVerifier`) et affichés après la publication, sur « Mon site internet » et dans l'éditeur. Sécurité inchangée : au rendu, un lien invalide n'est pas cliquable (seules les adresses `https://` et les cibles connues deviennent des liens). `versions/{n}.liensVerifies` passe à `false` dans ce cas. SITE-09 et SITE-IA-05 mis à jour.
- 05/11/2026 — **Studio vidéo** dans l'admin (demande du propriétaire, STUDIO.md) :
  - **Pages** : `/admin/studio`.
  - **Sujet** : sujets et scripts par Claude Opus 5.5, à partir des Shorts YouTube qui marchent.
  - **Enregistrement** : écran + voix (micro au choix) + caméra facultative, prompteur.
  - **Robot** : transcription Whisper en local, montage par Claude (plan validé, retouches), captures de 10 écrans sur une copie isolée avec l'artisan d'exemple, rendu ffmpeg + calques 2D dessinés comme l'aperçu.
  - **Sortie** : MP4, SRT, miniature, légende. Prises brutes supprimées à 30 jours.
  - **Signalé** :
    - nouvelles collections `studioProjets` (+ `versions`) et `studioTendances` ;
    - règles Firestore et Storage (avec leurs tests) ;
    - permission `studio.utiliser` ;
    - nouvelle app `apps/studio` (aucune nouvelle dépendance npm) ;
    - faster-whisper dans l'image Docker ;
    - API YouTube.
  - **Tests** : `packages/core/src/studio/*.test.ts` (36 + 6), `packages/firebase/tests/studio.test.ts` (18), règles, e2e `adminStudio.spec.ts`. Essais réels du rendu (vertical et horizontal) et des 10 captures sur émulateurs.
  - **Reste** :
    - déployer le robot (`scripts/deployerStudio.sh`, par le propriétaire) ;
    - créer les clés `YOUTUBE_API_KEY` et `STUDIO_RENDU_CLE` ;
    - Whisper n'a pas pu être essayé ici (installation refusée dans cette session) ; il sera vérifié au premier passage dans l'image Docker.
- 06/11/2026 — Studio : voix seule (fichier audio ou enregistrement sans écran ni caméra), voix de synthèse ElevenLabs (facultative, `ELEVENLABS_API_KEY`), idées gardées réutilisables sans IA. Tests : studio (firebase 26), règles (3 088), core (4 308, couverture 95,1 %), e2e adminStudio (3).
- 06/11/2026 — Studio « maximum de vues » (STUDIO.md §10 à §14) : réseaux connectés, publication programmée (`studioPublier`), calendrier, résultats et rétention (`studioStats`) réinjectés dans Claude, rythme du montage, variantes d'accroche A/B, séries, idées depuis les commentaires, Reels Instagram. Correction : la miniature n'était pas dans le schéma JSON envoyé à Claude. Tests : core 4 337 (branches 95,2 %), firebase studio 36 + réseaux 7, règles. **Reste (propriétaire)** : créer les applications Google, Meta et TikTok et leurs clés ; `STUDIO_CHIFFREMENT_CLE` ; déployer les Functions et l'index avec son go ; faire valider TikTok (sinon vidéos privées) et « Instagram Public Content Access » pour les tendances.
- 06/11/2026 — Studio : saisie à la main d'une vidéo publiée et de ses chiffres (sans compte connecté), cartes d'idées repensées (un seul choix). Espace pro — Statistiques ouvertes à tous les artisans (décision du propriétaire), barres de conversion remplacées par 3 graphiques (vues, appels, demandes) par jour ou par mois.
- 07/11/2026 — Studio : éditeur de montage façon logiciel de montage (frise : plans à glisser et raccourcir, animations à décaler ; « + Ajouter » texte, chiffre, notification, liste, barre, flèche, surlignage, carton, capture ; couper ; annuler/rétablir ; panneau de l'élément choisi). « Claude fait tout (rien à tourner) » : voix au choix (aucune ou voix IA ElevenLabs) et case Sous-titres ; la voix IA arrive avec ses mots horodatés (`with-timestamps`), plus besoin de transcription. Tests : core 4 355 (branches 95,2 %), firebase studio 31, e2e adminStudio + STUDIO-EDIT.
- 07/11/2026 — Studio : suivi de la fabrication (étape expliquée, temps écoulé, durée habituelle, relecture auto, « Relancer cette étape » si bloquée, refus serveur d'une relance trop tôt), montage par Claude en arrière-plan (`after()`), pastille « Vidéo en création » sur tout le back-office. Correction : relancer un projet sans voix lançait une transcription. Tests : core 4 358, firebase studio 33, e2e STUDIO-SUIVI.
- 07/11/2026 — Studio : une page par étape (Idée et script, Tournage, Montage, Publication) avec barre d'étapes ; éditeur de montage plein écran organisé comme un logiciel de montage (bibliothèque, aperçu, réglages, frise pleine largeur redimensionnable, pistes nommées, aimant, zoom molette, raccourcis), ambiance sombre ajoutée à @ph/ui (palette `montage`, `ambiance.css` générés). Tests : core 4 363 (branches 95,27 %), ui tokens, e2e STUDIO-EDIT (plein écran sans défilement, bibliothèque, glisser, annuler, S, fermer), adminStudio.
- 07/11/2026 — Studio : captures avant le montage : page « Captures » entre l'idée et le tournage ; Claude prépare l'artisan d'exemple et les écrans depuis le script (modifiables), le robot les filme, chaque vidéo se regarde et se refait ; le montage réutilise ces captures et l'artisan (`alignerCaptures`), « Monter sans captures » en recours. Nouveau champ `studioProjets.preparation`. Tests : core 4 369 (branches 95,28 %), firebase studio 36, e2e STUDIO-CAPTURES + adminStudio.
- 08/11/2026 — Studio libre — éditeur multipistes sans génération (STUDIO.md §5 bis) : « Monter moi-même », import de vidéos, sons et images (glisser-déposer), pistes avec masquer / muet, solo, verrou et volume, clips à glisser entre pistes, rogner, couper, dupliquer, fondus, vitesse, cadre et opacité, filtres image et son, automations de volume et d'opacité, aperçu mixé en direct (WebAudio), suppression d'un projet et de ses médias. Correction robot : le jeu de test de la copie de démo se lance en `development` (garde du seed). Tests : core (frise, opérations, conversion, image), firebase studio 37, règles Storage, e2e STUDIO-LIBRE et STUDIO-LIBRE-FILTRES + adminStudio. **Reste** : onglet IA (lot D), rendu de la frise par le robot (lot E), CORS du bucket pour les filtres son en production.
- 08/11/2026 (suite) — Studio : rendu de la frise par le robot (`rendreFrise`, essai réel ffmpeg + Chromium sur émulateurs) ; toutes les vidéos dans l'éditeur multipistes (ancien éditeur retiré) ; écrans de Portail Travaux, onglet IA, miniature ; 10 transitions, 10 effets vidéo (clip ou piste), glisser qui pousse les clips suivants (animé), automations dessinées sur le clip, déplacer cadre / effets / sous-titres sur l'aperçu, sous-titres modifiables, onglet Mixage. Robot : `-movflags +faststart` sur les captures. Tests : core (branches 95,3 %), firebase studio 37, e2e STUDIO-EDIT, STUDIO-LIBRE ×3, adminStudio. **Reste** : redéployer le robot (Cloud Shell) ; CORS du bucket pour les filtres son de l'aperçu.
- 08/11/2026 (fin) — Studio : vidéos du Studio servies par notre serveur (`/api/studio/fichier`, plus de 403 des règles Storage) ; parcours Idée › Studio › Publication avec onglets Tournage et Écrans dans l'éditeur (« Filmer maintenant », artisan d'exemple, enregistrer sur les pistes) ; écrans filmés plein cadre (robot : agrandissement ffmpeg) ; chevauchements séparés en pistes ; jamais « exemple fictif » à l'image ; refonte des pages du Studio (en-tête, onglets, grille de miniatures, fenêtre Nouvelle vidéo, bouton Studio, page Idée). Tests : core 153 (branches 95,3 %), firebase studio 37, e2e adminStudio ×11. **Reste** : redéployer le robot (écrans plein cadre).
- 08/11/2026 (Studio tout-en-un) — un seul bouton « Studio » qui ouvre directement l'éditeur (vidéo neuve vide reprise) ; corbeille sur chaque carte vidéo ; panneau IA à gauche (idée, me filmer / ma voix / voix IA / vidéo ou audio déjà tournés / sans rien, avancement avec chargeur, monter soi-même, revoir avec Claude) ; largeurs des panneaux réglables et gardées ; fenêtre « Nouvelle vidéo » et page « Studio de montage » retirées. Tests : firebase studio 39, e2e adminStudio. **Reste** : redéployer le robot (écrans plein cadre).
- 08/11/2026 (frise et captures) — Studio : ciseaux et ajout de pistes à côté des loupes ; transitions en bande bleutée réglable à la souris ; vidéo prête : on reste dans le Studio, instructions à Claude répétables ; montages de Claude limités à 3 écrans de 4 s minimum ; robot plus calme pour filmer ; panneau IA visible sur mobile. Tests : core (verifierPlan), e2e adminStudio ×12. **Reste** : redéployer le robot (plein cadre + gestes calmes).
- 08/11/2026 (motion design) — Studio : écran dans un ordinateur ou un téléphone sur fond animé (dessous dessiné par le robot), 5 scènes animées (demandes, outils, tampon, avant/après, fin), entrées animées, style Posé / Dynamique suivi par Claude ; le robot rend toujours la frise (aperçu = vidéo). Essai réel robot (Chromium + ffmpeg) : 16,5 s rendues en 33 s. Tests : core (branches > 95 %), firebase studio 40, e2e adminStudio ×12. **Reste** : redéployer le robot.
- 08/11/2026 (soir) — Studio : style « Écran filmé » par défaut, sans musique ; écrans filmés corrigés (fiche d'exemple complète, cache vidé, plus d'attente filmée) ; coins du téléphone arrondis ; frise pleine largeur ; outils grisés pendant que Claude travaille ; **Session de tournage** (idées en lot, tournage à la suite, montage automatique). Tests : firebase studio 41, e2e STUDIO-SESSION. **Reste** : redéployer le robot.
- 08/11/2026 (nuit) — Studio : **tournage d'une traite** : une seule vidéo au téléphone pour toute la session, découpée automatiquement script par script (`decouperSession`), une transcription, puis Claude monte chaque vidéo sur son passage. Tests : core 4429 (branches 95,38 %), firebase studio 42, e2e STUDIO-SESSION. **Reste** : redéployer le robot.
- 09/11/2026 — Studio : scripts percutants (`REGLES_SCRIPT`, mots interdits comme « série ») ; prompteur allégé, vitesse fine et gardée ; scripts modifiables avant tournage ; thèmes enregistrés (`studioReglages`, règle par défaut testée) ; correctif : la prise partagée utilise `priseDe` (le champ `sessionDe` marquait déjà l'origine d'une idée). Tests : firebase studio 44, règles Studio, e2e Studio 12.
- 09/11/2026 (suite) — Studio : idées supprimables dans la session ; scripts francs et sans pub, « Ma façon de parler » + scripts réécrits donnés à Claude ; chaque sujet calqué sur une vidéo qui a marché (modèle affiché) ; code de double authentification admin sélectionné dès l'arrivée.
- 09/11/2026 (soir) — Factures présentées comme les devis (pastilles de statut, objet, page détail) ; site artisan : confirmation de publication sans erreurs techniques, maintenance / retrait / remise en ligne confirmés (`etatLigne`), « Voir le site » local en `sous-domaine.localhost`.
- 10/11/2026 — Registrar **Gandi** à la place d'OVHcloud revendeur (D42, API gratuite, `.fr`) : disponibilité, commande au nom de l'entreprise (SIREN), suivi `createstatus` + renouvellement automatique, zone LiveDNS, code de transfert ; bac à sable `GANDI_BAC_A_SABLE=1`. Tests : registrar + domaines 28. Puis, le même jour : OVH remis comme bureau prioritaire avec un **compte client ordinaire** (pas de programme revendeur, `.fr` moins cher au renouvellement que Gandi, à environ 24 € par an) ; Gandi gardé en secours. Tests : registrar 19. Tests : firebase sites 17, e2e site 23, e2e devis 13. Tests : core 4432 (branches 95,38 %), firebase studio 45, e2e STUDIO-SESSION.
- 10/11/2026 (soir) — Simulateur « L'élément demandé est introuvable » sur un vrai projet Firebase : le catalogue des prestations n'y était créé que par `pnpm seed` (émulateur ou -staging seulement). Nouveau `pnpm referentiel:importer <id-du-projet> [--ecraser]` : prestations, prix privés, recherche et communes, sans aucune donnée de test, sans rien remplacer par défaut. Domaines : renouvellement automatique sur les seuls domaines achetés pour un artisan, arrêté à sa résiliation. Tests : seed 22, registrar + achat 28.
- 15/11/2026 — Page `/pro` retravaillée pour l'artisan qui cherche des chantiers (accord du propriétaire) : titre « Des clients près de chez vous vous contactent. Gratuitement. », 10 demandes gratuites et exclusives par mois (bandeau, texte, étapes) ; les cartes d'exemples deviennent `FilDemandes` (téléphone où les demandes d'exemple arrivent au défilement, compteur, message final « ce serait dommage de les laisser passer », repli empilé en mouvement réduit) ; nouveau bloc « Le calcul est vite fait » (0 €, rien à risquer, des chantiers ; aucun chiffre inventé) ; vraie capture de fiche à la place de l'illustration ; le bloc final devient le bloc des 6 outils avec vidéos (`AppelFinal`, ancien `AppelFinalPro` retiré). Tests : e2e pro, mobile, transverse, comportement, landings 102.
- 15/11/2026 (suite) — `/pro` sans appels d'offres (on y parle des demandes gratuites reçues depuis la fiche) ; téléphone réaliste (barre d'état, île, notification système rejouée, boutons) où chaque demande se déplie en douceur et pousse les autres ; « Comment ça marche » remplacé par la version à captures téléphone des landings (liste défilante focalisable au clavier) ; « Votre espace artisan » refait (vrai tableau de bord + téléphone « Mes demandes », 4 cartes : demandes, secteurs, devis et factures, avis). Tests : e2e 104.
- 15/11/2026 (soir) — `/pro`, « Le calcul est vite fait » refait sur fond nuit en équation (0 € + 0 % + 0 engagement = des clients) et « Votre fiche » refaite (vraie fiche publique, notification de demande, encart « Pour vous seul », 3 points, espacements) dans `features/pro/CalculPro.tsx` et `FichePro.tsx`. Tests : e2e 104.
- 16/11/2026 — Parcours d'inscription des artisans (décisions du propriétaire du 15/11/2026) : fiche en ligne dès le SIREN reconnu (`ficheDoitEtreEnLigne`, `sirenReconnu`, inscription, interrupteur, modération, suspension, migration 002), étape 2 (ville d'office, curseur 10–100 km, phrase des demandes récentes, `/api/lieux` à 5 s), étape 3 (« Créez votre compte », Google ou mot de passe, sans case des conditions, recherche par département, sélection d'office, « Je ne trouve pas mon entreprise »), accueil de l'espace neuf (« Rédiger ma fiche avec l'IA »), « Assurance non vérifiée » sur le tableau de bord, « Aller plus loin » et crédits selon le flag dans Mon abonnement, emails corrigés. Tests : core 4 460, Firebase (comptes, espace pro, fiche, admin, règles) 2 467, emails 225, e2e pro (voir le dernier passage).
- 16/11/2026 (soir) — Landings sur téléphone : animations au défilement remplacées par une version empilée (écran étroit ou téléphone à l'horizontale) ; ordinateurs à écran bas gardent l'animation ; `/pro` reprend le film de vente de la landing chantiers ; en-tête sans débordement sur iPhone SE. **17/11/2026** : film de la landing chantiers sans choix de durée (gardé sur `/pro`).
- 17/11/2026 — Modèles de site revus (demande du propriétaire : « simples et complets », typographie simple, couleurs bleu, vert, orange ou noir, ni rouge ni beige). Palettes des sites : Bleu marine, Noir et orange, Vert nature, Anthracite et bleu, Orange énergie, Bleu franc ; fonds clairs gris froid ou teintés. Modèles : Essentiel (bleu marine), Premium photo (anthracite), Dépannage 24/7 (noir et orange, Barlow), Minimal (orange), Nature (vert), Bleu franc ; Archivo + Source Sans partout ailleurs (DM Serif retiré des modèles, toujours au choix dans Styles). Identifiants inchangés : les sites existants gardent leurs couleurs tant que l'artisan ne réapplique pas un modèle. Tests : contraste AA du texte blanc sur la couleur principale et familles de couleurs autorisées (`tokens.test.ts`).
- 17/11/2026 (suite) — Illustrations des sites (demande du propriétaire : « images façon Canva » en dessin SVG) : 10 scènes à plat par famille de métier, dans le style de la référence du propriétaire (artisans en salopette, maison en coupe, grands outils, soleil, nuages, feuillages ; `illustrations.ts` + `illustrationsDessins.ts`, teintes des personnages dans `teintesIllustrations` de `@ph/ui/tokens`), tracés avec les 4 couleurs de la palette du site au moment du rendu (ils suivent un changement de palette). Nouveau média `ill:{dessin}` (schéma `media`). Site de départ sans photo : bandeau sur le dessin du métier assombri, image de « Qui sommes-nous », et « Nos réalisations » en trois dessins portant la mention « Photo d'illustration » (choix du propriétaire ; jamais présentés comme des chantiers). Modèles : dessin assombri (photo plein écran, dépannage) ou très éclairci (classique, nature) derrière le formulaire. Dès qu'une vraie photo existe, elle passe devant. Tests : familles de métiers, couleurs du SVG limitées à la palette, rendu de départ et modèles.
- 17/11/2026 — Conversion des pages d'entrée : objectif du propriétaire « doubler le taux visite → premier formulaire envoyé », mobile d'abord. Sur les 4 pages d'entrée (/pro et les 3 landings) : formulaire court (métier principal, code postal, email ; nom et téléphone retirés, case des conditions remplacée par la phrase « En continuant, vous acceptez… », version enregistrée côté serveur dans le brouillon) ; chantiers tous acceptés et repliés derrière « Modifier mes chantiers » (le formulaire ne s'allonge plus) ; « Gratuit · sans carte bancaire · 2 minutes » sous le bouton ; sur téléphone, titre de 2 lignes au plus, une phrase, puis le formulaire (premier champ et bouton visibles sans défiler à 375 × 667 et 390 × 844, bandeau cookies affiché) ; barre « Voir les demandes près de chez moi » (cachée quand le formulaire est à l'écran ou le clavier ouvert, ramène au premier champ vide) ; bandeau cookies compact, « Tout refuser » aussi grand que « Tout accepter ». Décisions du propriétaire (propositions retenues) : nom demandé à l'étape compte pour l'inscription par email seulement ; téléphone demandé dans « Votre numéro » avant la première demande acceptée. Tests : schéma (core), brouillon (émulateur), e2e ACQ-05 à ACQ-08, ONB-01c, ONB-01d, parcours complet jusqu'à l'espace sans nom ni téléphone à l'étape 1. Test A/B abandonné (décision du propriétaire du 17/11/2026 : le nouveau formulaire seul, pour tout le monde).
- 17/11/2026 (nuit) — Éditeur de site : poubelle au survol des images importées de la médiathèque, seulement si le site ne les utilise nulle part (vérifié aussi côté serveur, brouillon et version en ligne ; fichier Storage supprimé) ; « Appliquer à tout le site » met les dessins du thème, plus les photos de l'artisan.
- 17/11/2026 (soir) — Modèles de site (demande du propriétaire : « des couleurs plus travaillées, liées au bâtiment, pas le noir le plus basique ») : palettes Ardoise et cuivre (Essentiel), Graphite et orange chantier (Dépannage 24/7), Sapin et ambre (Nature), Bleu nuit et ocre (Premium photo), Pétrole et orange doux (Minimal), Indigo et safran (« Signature », ex-Bleu franc). Plus de noir pur ni de bleu marine standard ; contrastes AA vérifiés par les tests. Bandeau avec formulaire : photo de la fiche ou dessin du métier visible dans tous les modèles (voile sombre), y compris le site de départ.
- 18/11/2026 — Lot 15a : cadrage de Dessin (éditeur de plans 2D/3D). Décisions D84 à D91 tranchées. Plan du lot 15b en attente de validation : §31.
- 18/11/2026 — Lot 15b fait (cœur de Dessin, nouveaux fichiers uniquement, 47 tests). Export `@ph/core/dessin` ajouté, toutes les vérifications vertes : §31.
- 18/11/2026 — Lot 15c fait (données, règles et tests, serveur, purge, RGPD de Dessin). 16 échecs préexistants de storage.test.ts signalés : §31.
- 18/11/2026 — Lot 15d fait (écrans Mes plans / Dessin, éditeur 2D, sauvegarde automatique et hors ligne, mobile), e2e vert iPhone et ordinateur : §31.
- 18/11/2026 — Retours du propriétaire sur le 15d : outil renommé « Plans », éditeur plein écran, rails verticaux et panneaux repliables : §31.
- 18/11/2026 — Lot 15e fait (portes et fenêtres, escaliers, niveaux et trémies, plan importé en calque), e2e vert iPhone et ordinateur : §31.
- 18/11/2026 — Lot 15f fait (équiper, finitions, motifs, zones au sol, métré des équipements), e2e vert iPhone et ordinateur : §31.
- 18/11/2026 — Lot 15g fait (3D, visite, photo et galerie, placement automatique, rotation libre sur 3 axes ; `objet.inclinaison` ajoutée ; 5 dépendances D86) : §31, DATABASE §8 quater.
- 18/11/2026 — Lot 15h fait (menuiseries complètes, toiture en L, T, U, H, terrasse, terrain, piscine, implantation IGN sans MapLibre, façades et coupes ; D87 modifiée) : §31.
- 18/11/2026 — Lot 15i fait (exports PDF, PNG, CSV, lien de partage `/plan/[jeton]`, « Demander des devis » avec plan joint et réponses écrites ; DES-45 retiré à la demande du propriétaire) : §31.
- 18/11/2026 — Lot 15j fait (page publique `/dessin`, essai sans compte `/dessin/essai`, téléphone, accessibilité, performance) : §31.
- 18/11/2026 et 19/11/2026 — Lot 15k, recette en cours (sécurité et coûts de l'API des plans, D92 à D94, fonctions manquantes DES-01, 02, 04, 12, 25, 29 à 32, vrais meubles et textures CC0, maison de démonstration) : §31.
- 19/11/2026 — Lot 15 fusionné dans la branche de développement (commit `a5524a8d`) ; aucune mise en production.
- 19/11/2026 — Documents de pilotage remis à jour (PROGRESSION, AVANCEMENT, DECISIONS, PLAN_DEV, README, ACCEPTANCE, CLAUDE et prompts du dossier docs) ; journal remis à plat (les entrées du 06/11 au 17/11 étaient rangées par erreur sous celle du Studio du 05/11), sous-sections du lot 15 remises dans l'ordre.
- 22/11/2026 — Plans mis en avant sur les pages d'acquisition (accueil, en-tête et pied particuliers, métiers, pages locales, simulateur ; /pro et les 3 landings : section et 7e tuile), visibles seulement quand les flags de Plans sont allumés ; e2e `plans-acquisition.spec.ts` (DESSIN §11).
- 23/11/2026 — Curseur 2D / 3D (`Curseur2D3D`) sur l'accueil, /pro, les landings et /dessin : vraies captures de la maison de démonstration (`e2e-pro/captures-plans.spec.ts`, lancement manuel), glisser au doigt ou à la souris, clavier, démonstration du geste à l'arrivée (sauf mouvement réduit) ; ancien dessin `IllustrationPlan` retiré.
- 23/11/2026 — Landing SEO `/plan-maison-gratuit` + 6 guides (`/plan-maison-gratuit/{plain-pied,etage,maison-en-l,appartement,extension,plan-3d}`) : textes dans `features/planMaison/contenu.ts` (testés : title ≤ 65 signes, description 120–165, pas de doublon, pas d'avis ni de pourcentage), JSON-LD WebApplication + FAQPage + BreadcrumbList, sommaire, maillage entre guides, curseur 2D / 3D, ouverts avec la page publique Plans (`exigerDessinPublic`). Sitemap : landing et guides à la place de `/dessin`, dont la canonique pointe désormais vers la landing. En-tête « Plan 3D », pied de page et blocs Plans de l'accueil mènent à la landing. Mots-clés choisis sans outil de volume ni de difficulté (aucun export fourni) : à confirmer avec Semrush / Keyword Planner.
- 23/11/2026 — Landing Plans étendue à 17 guides (11 ajoutés : plan de masse, cuisine, salle de bains, jardin et terrasse, façades et coupes, combles, maison en U, toit plat, rénovation, plan à imprimer, garage), rangés en 4 familles (`FAMILLES_GUIDES`) : landing groupée par famille ; chaque guide montre ses voisins de famille en cartes et tous les autres en liens courts (maillage complet testé en e2e). Seules des fonctions existantes de l'éditeur sont citées (vérifiées dans le catalogue : douches, porte de garage, carports, pergolas, PDF 1/50 et 1/100 en A4 / A3, implantation IGN avec compte). PLAN_DEV mis à jour (routes, liste de contrôle).
- 24/11/2026 — **Pages de secteur métier × commune (SEO local)**, plan validé par le propriétaire (sa commune + grandes voisines, texte IA publié automatiquement après contrôles, page sans artisan consultable en noindex) :
  - registre `pagesSecteur` (DATABASE), règle lecture publique / écriture serveur (testée), 5 index ;
  - cœur `@ph/core/pages-secteur` : communes publiées (siège + 5 000 habitants et plus, 20 au plus), compte et indexation, `pageIndexee`, contrôle du texte IA (chiffres sourcés, ville et métier, superlatifs, notes inventées, sources https), similarité entre pages, prompts de recherche et de rédaction (tests d'abord, 33 tests) ;
  - serveur : `suivreArtisan`, `recompterPages`, `rattraperPagesSecteur`, `redigerTextePage` (recherche web Sonnet 5.5 + `web_search`, faits gardés seulement si leur page a été trouvée, sortie structurée, verrou, budget 20 €/mois, 3 essais), admin journalisé (11 tests sur émulateur) ;
  - Functions `suivrePagesSecteur`, `textePageSecteur`, `pagesSecteurNuit` (4 h 10) ; script `pnpm pages-secteur:rattraper` ;
  - page `/metiers/[metier]/[ville]` : indexée seulement au registre + indexable + au moins un artisan affiché, annuaire complet (filtres, tri, résultats), texte IA avec sources, liens vers des pages indexées seulement ; page du métier et sitemap lus dans le registre (fin des listes figées) ;
  - admin › Référentiels › « Pages de secteur (SEO) » ; e2e `pagesSecteur.spec.ts` (indexée, noindex, admin) ;
  - reste : déployer les index et les Functions, poser `ANTHROPIC_API_KEY`, lancer le rattrapage une fois ; vérifier la qualité des premiers textes IA réels ; DataForSEO (D68) pour choisir les métiers et communes selon les volumes de recherche.
- 29/11/2026 — **Limite des projets réalisés du compte gratuit** (décision du propriétaire) : 5 projets sans `photosIllimitees` (`realisationsMax`, `peutAjouterRealisation`, tests d'abord), vérifiée dans la transaction de `enregistrerRealisation` (émulateur) ; Ma fiche à 5 : plus d'ajout, message et encart Fiche Pro (e2e `encarts.spec.ts`). Lighthouse mobile : 5 mesures au lieu de 3 (l'accueil oscille entre 0,94 et 0,96 sans changement de code).
- 07/12/2026 — **Films « Plans 2D et 3D » branchés** (accord du propriétaire) : côté artisans, la 7e tuile du bloc final (flag `dessin`) a son bouton lecture et ouvre `vsl/plans` dans la fenêtre des outils (`VSL_OUTILS.plans`) ; côté particuliers, section « Votre plan en 2D et en 3D, en vidéo » (`FilmPlans`, `VSL_PLANS_PARTICULIERS`) sur `/dessin` et `/plan-maison-gratuit`, visibles seulement avec les flags `dessin` / `dessinPublic`. Modèle « Maison en L meublée » : escalier retiré (il passait devant deux portes), images 2D/3D et films refaits. Rien en production.
- 09/12/2026 — **Codes promo gérés depuis l'admin** (demande du propriétaire) : Finances › Codes promo, création (Stripe puis miroir et audit) et désactivation, permission `promos.gerer` ; page de paiement sans carte quand il n'y a rien à payer (code à 100 %) ; utilisations comptées par le webhook. Tests : core (schéma, paramètres Stripe), émulateur (`codesPromoAdmin.test.ts`), e2e `adminFinances.spec.ts`. Reste : créer `TEST100` en production depuis l'admin (100 %, toujours, 20 utilisations).
- 11/12/2026 — Projets refaits (D104, remplace D95) en 4 étapes : données, règles et logique des candidatures (5 fiches par lot, message contrôlé, partenaires d'abord) ; pages publiques (liste compacte avec filtres dans l'URL, pages département, page projet avec compteurs par lot, bouton fixe, titres SEO) ; espace pro (« Projets près de chez moi », présenter sa fiche, « Mes candidatures ») ; admin (suivi 7/30 jours, candidatures par lot, validation, modération, envoi et relance du client, prolongation). « Confier un projet » et les propositions de devis supprimés (anciennes propositions en lecture seule) ; plus aucun « 5 % » (emails, prospection, admin). Tests : core 5 030, émulateur (candidatures, projets, prospection, règles), e2e `projets.spec` (18 sur ordinateur et iPhone). À déployer à part : règles Firestore et index `candidatures`.
- 15/12/2026 — Santé de la vérification des navigateurs (App Check) : test en direct sur le tableau de bord de l'admin et compteur des refus « navigateur non vérifié » par jour et par action (`compteurs/appCheck-{jour}`, serveur seulement, aucune donnée personnelle ; écritures regroupées toutes les 30 s par instance). Ajout au modèle de données signalé ici. Constat : le jeton est refusé à un navigateur automatique hébergé en centre de données (« App attestation failed »), mais les actions de l'admin, soumises au même contrôle, passent chez le propriétaire.
- 21/12/2026 — **Fiche pré-remplie et 7 jours pour la vérification (D105)**, demande du propriétaire. Fin d'inscription : présentation composée côté serveur avec les seuls faits connus (`presentationAutomatique`, sans IA ni promesse), téléphone, site et RGE repris de `entreprisesProspect`. Depuis un projet : écran « Voici votre fiche, telle que le client la verra » (`ValiderFiche`), « Oui, présenter ma fiche » ou « Modifier ma fiche d'abord » (Ma fiche avec le projet en bandeau `?projet=N`) ; l'ancien « Passer » disparaît. Modèle de données (signalé) : `verification.limiteLe`, `verification.rappelLe`, `masqueeVerification`, `presentationAuto`. Tâche `verificationNuit` (6 h 15) : rappel J+5 (`verification-rappel`), fiche masquée J+7 (`fiche-masquee`) sauf document en attente ; `verifierArtisanAdmin` lève le masque ; la règle de mise en ligne refuse une fiche masquée (aucune remise en ligne par une modification ou par l'interrupteur). Rappel du délai sur le tableau de bord et Ma fiche. Seulement pour les nouvelles inscriptions. Tests : core (règle, délai, présentation), émulateur (`delaiVerification.test.ts`, onboarding), e2e `projets.spec` (validation, bandeau).
- 22/12/2026 — **Parcours de candidature après l'inscription simplifié** (retour du propriétaire, D105) : la fin d'inscription depuis un projet mène à Ma fiche (`/pro/fiche?projet=N`) avec un bandeau fixe (projet, « complétez au maximum votre fiche », progression, « Soumettre ma candidature ») ; l'écran de soumission montre la fiche telle que le client la verra avec un seul bouton. Métier de l'artisan absent du projet : plus de blocage, « Ajouter « métier » et soumettre » ajoute le métier du lot principal à la fiche dans la même transaction que la candidature (`presenterFiche`, option `ajouterMetiers`, métiers du projet seulement, 10 au plus, droit `fiche.modifier` exigé en plus). Tests : émulateur (`candidatures.test.ts`), e2e `projets.spec` (bandeau, soumission, métier ajouté).
- 27/12/2026 — **Pile « À faire » sur Ma fiche** (demande du propriétaire) : en faisant défiler, cartes fixes en bas à droite (au-dessus des onglets sur mobile), réductibles d'un clic, réduites d'office sur téléphone : candidature au projet d'origine, vérification de l'entreprise (cachée quand le bloc Documents est à l'écran), prochaine étape de la fiche (`PileActionsFiche`). e2e `projets.spec`.
- 28/12/2026 — **Étapes des parcours refaites** (composant `Stepper` de `@ph/ui`, utilisé par le simulateur, le diagnostic, l'avis et le suivi d'achat) : barre compacte en pilule, étapes reliées par un trait, étape courante mise en valeur, étapes faites cochées ; mobile inchangé. **Vignette orange « Devenir artisan partenaire »** (vers `/pro`) dans l'en-tête de `/artisans` (demande du propriétaire).
- 28/12/2026 — **Peinture par face (D106)**, demande du propriétaire : clic sur une face de mur ou un pignon en 3D (Finitions s'ouvre sur ce côté et ce pan) et clic sur le côté d'un mur en 2D quand Finitions est ouvert (`faceSousLePoint`) ; « Murs de la pièce » pan par pan (`facesDeLaPiece` avec `s`, `revetirMursDeLaPiece` coupe aux cloisons) ; pignons rattachés à leur mur (`toit3D().originesMurs`), couleur de la façade ou la leur (`mur.pignon`, champ facultatif signalé, sans migration ; cible `{ genre: 'pignon' }`). Tests core (pans, pièces partagées, face sous un point, pignons), e2e `dessin-3d.spec` (clic 3D, clic 2D).
- 29/12/2026 — **Page publique Plans (`/dessin`) retravaillée** (retour du propriétaire : trop vide, sections collées) : marge sous la vidéo et sous la FAQ ; nouvelle section « Meubles et équipements » (`CatalogueApercu` : 12 miniatures du vrai catalogue, nombre d'objets et catégories lus dans `CATALOGUE_OBJETS`) ; « Comment ça marche » en cartes reliées sur fond gris ; encart orange « Vous êtes artisan ? » vers `/pro` (`EncartArtisan`) ; appel final avec l'image de l'éditeur. La vidéo de la landing « plan de maison gratuit » profite aussi de la marge.
- 29/12/2026 — **Meubles générés d'abord, et nouveaux meubles générés** (demande du propriétaire) : `generesDabord` / `estImporte` (modeles3d.ts) placent nos meubles dessinés devant les modèles importés (Poly Haven) dans le menu Équiper (univers et recherche) ; vignettes des univers et vitrine de la page Plans en meubles générés seulement. Nouveaux : 4 tables de chevet (`formes3dChambre.ts` : à tiroir, scandinave, ronde sur pied, à niche), 4 tables basses (ovale, bois massif, ronde trois pieds, tulipe), divan (lit de jour) et méridienne contemporaine ; miniatures générées (`pnpm dessin:miniatures [id…]`, filtre ajouté). Tests core (`mobilierGenere.test.ts`), e2e éditeur et pages publiques.
- 29/12/2026 — **« Artisans » mis en avant en orange** dans la barre de navigation des particuliers (pastille couleur pro, sans point, survol orange foncé ; aussi dans le menu mobile), demande du propriétaire (`enAvant` sur `LienNav`).
- 29/12/2026 — **Catégorie « Sport et bien-être »** dans le menu Équiper (demande du propriétaire), meubles générés (`formes3dSport.ts`, `catalogueSport.ts`) : simulateur de golf léger (écran et filets sur cadre, tapis de frappe) et complet (cabine sombre, écran d'impact, gazon, projecteur, borne, protections), tapis de course, vélo d'appartement, rameur, banc et cage de musculation, rack d'haltères, sauna 2 à 3 places (porte vitrée, banquettes, poêle) ; miniatures générées. Tests core (`mobilierGenere.test.ts`), e2e éditeur.
- 29/12/2026 — Lien « Artisans » de la navigation des particuliers : texte orange seul (orange des textes de l'espace artisan, `pro-700`, contraste AA), sans pastille.
- 29/12/2026 — **Bardage : sens et joint debout ; pignons ; pergolas en visite** (demandes du propriétaire). Menu Finitions, famille Bardage : Sens (horizontal / vertical, `orientation` 900) et Joint debout (sans / avec, champ facultatif `revetement.jointDebout`, sans migration ; `reglerBardage`, `reglagesBardage`) appliqués tout de suite au bardage posé ; nouveaux matériaux bardage bois clair, zinc, acier anthracite ; rendu joint debout en 3D (panneaux de 430 mm, nervure ombre et reflet) et en façade 2D. Pignons : coordonnées de texture alignées sur celles des murs (u absolu le long du mur, v en hauteur réelle), le bardage continue du mur au pignon. Visite : sous une pergola, un carport ou un parasol, seuls les poteaux bloquent (déduits de la forme 3D). Tests core (`bardage.test.ts`, `visite.test.ts`), e2e `dessin-3d.spec`.
- 29/12/2026 — **Pergolas en bois avec toile** (demande du propriétaire) : pergola bois à toile tendue (toile en pente au-dessus des chevrons) et pergola bois à toile ondulée (toile coulissante en vagues sous les chevrons), générées, miniatures incluses ; on passe dessous en visite.
- 31/12/2026 — **Admin : plus de motif obligatoire, sauf actions très importantes** (demande du propriétaire). `ConfirmationAdmin` : par défaut un simple bouton « Confirmer », motif automatique « Confirmé depuis l'admin : … » dans le journal d'audit (le serveur exige toujours un motif). Motif saisi + case gardés (`motifObligatoire`) pour : voir en tant que, suspendre / lever, créditer, transférer, supprimer une entreprise, refuser un document (motif envoyé à l'artisan), rembourser une contestation, prix / promo / déblocages, barème, prix des prestations, RGPD, lancer la prospection, rôles et désactivation des membres, activer la maintenance.
- 31/12/2026 — **Fiche masquée au délai de vérification : page publique rafraîchie** (demande du propriétaire). La tâche de nuit masquait bien la fiche (`enLigne: false`), mais la page `/artisans/{slug}` restait en cache jusqu'à un mois. Le déclencheur `projeterArtisan` appelle maintenant `POST /api/interne/revalider` dès que la visibilité change (en ligne, masquée, suspendue, retirée) : fiche + listes métier/ville du siège. Appel authentifié par jeton d'identité Google du compte de service des Functions (aucun secret ; signature, destinataire, compte et expiration vérifiés, `server/jetonGoogle.ts`). Nécessite le déploiement des Functions.
- 01/01/2027 — **Sécurité : Next.js 16.3.6 → 16.4.6** (failles critiques publiées d'exécution de code à distance sans connexion, GHSA-2464-fhr4-w9xw et GHSA-673q-mjm6-r5xr, plus SSRF et déni de service). Version bloquée sur 16.4.x (~) ; eslint-config-next aligné.
- 01/01/2027 — **Functions : correctif de démarrage et rafraîchissement vérifié en production**. Les déploiements installent la dernière version de firebase-functions, qui crée sa propre application nommée « __admin__ » : `appAdmin()` la prenait pour l'application par défaut (`getApps().length`) et `projeterArtisan` échouait (« default Firebase app does not exist », 3 évènements de test seulement, aucune fiche réelle touchée). `appAdmin()` ne réutilise plus que l'application `[DEFAULT]` (test `tests/appAdmin.test.ts`). Jeton d'identité demandé avec `format=full` (email du compte de service), projet lu aussi dans `FIREBASE_CONFIG`, erreur Typesense sans bloquer la suite, journal « Pages publiques rafraîchies ». Vérifié en production : la fiche masquée du compte test passe en 404 juste après. Compte test `+test1` supprimé. `projeterArtisan` déployée.
- 01/01/2027 — **Facture électronique Factur-X (D62 ✅ Super PDP)** (demande du propriétaire : « la solution la moins chère »). `core/devis/factureElectronique.ts` : facture → XML CII EN16931 aux règles françaises (SIREN 0002, adresse électronique 0225 ou email du particulier, note B2C, cadre S1/B1/M1, franchise VATEX-FR-FRANCHISE avec SIREN comme identifiant fiscal, acompte 386, avoir 381 avec numéro et date d'origine, remise par taux, acomptes déduits, exigibilité 5/72) et `manquesFactureElectronique` ; 8 cas validés par le validateur officiel (EN16931 + BR-FR Flux 2) et 8 tests unitaires. Route `/api/pro/factures/[id]/facturx` : PDF émis + XML → PDF Factur-X par le convertisseur public de Super PDP (sans compte, gratuit ; Factur-X obtenu validé) ; données manquantes : message 422. Bouton « Télécharger en Factur-X » (page facture et menu de la liste) ; option grisée « Bientôt » remplacée par une explication. Reste : raccordement OAuth de chaque entreprise à Super PDP (envoi, statuts, e-reporting B2C) — compte et application OAuth à créer par le propriétaire.
- 01/01/2027 — **Raccordement Super PDP (D62)**. Chaque entreprise relie SON compte Super PDP depuis « Paramètres de facturation » (OAuth 2.1 + PKCE, état et vérificateur dans un cookie httpOnly de 10 min lié à l'entreprise de la session). Jetons chiffrés dans `plateformeFacturation/{artisanId}` (nouvelle collection, aucune règle = refus, test ajouté), verrou de renouvellement (rotation). Transmission automatique de chaque facture, acompte ou avoir émis (Factur-X, sinon XML), après la réponse (`after`), une seule fois par facture ; statuts relus (« Actualiser le statut »), erreurs affichées sur la facture ; encaissement déclaré (fr:212, montant TTC par taux) au paiement complet. `core/devis/plateforme.ts` (état lisible, encaissement) testé. **Inactif tant que `SUPERPDP_CLIENT_ID` / `SUPERPDP_CLIENT_SECRET` ne sont pas dans Vercel** (« Bientôt disponible »). À faire par le propriétaire : compte Super PDP, application OAuth avec l'adresse de retour `https://www.portailtravaux.fr/api/pro/superpdp/retour`, variables Vercel.
- 01/01/2027 — **Super PDP actif en production** : `IBAN_CLE_CHIFFREMENT` acceptée aussi en hexadécimal ou en phrase secrète (≥ 32 caractères) ; `/api/health?facturation=1` et `?domaines=1` (booléens seulement). Facture électronique mise en avant : landings devis/factures et /pro (« conforme à la facture électronique 2027 »), bandeau dans Devis & factures et sur le tableau de bord tant que le compte n'est pas relié, encadré sur chaque facture non transmise.
- 01/01/2027 — **Domaines : tâches exécutées par le site**. `verifierDomaines` et `controlerDomaines` (Functions, redéployées) appellent en production `POST /api/interne/domaines` avec un jeton d'identité Google du compte de service : les clés OVH et Vercel restent dans Vercel seulement. Clés OVH, `VERCEL_API_TOKEN`, `VERCEL_PROJET_SITES`, `VERCEL_EQUIPE` présentes dans Vercel. Reste : premier achat réel par le propriétaire (DOM-03).
