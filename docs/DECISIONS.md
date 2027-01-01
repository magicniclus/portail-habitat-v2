# Décisions à trancher avant le développement

Chaque ligne a une **proposition par défaut**. Si vous ne changez rien, c'est elle qui s'applique. Claude Code doit lire ce fichier et **ne jamais décider seul** une question marquée « À confirmer ».

Légende : ✅ décidé · ⏳ à confirmer (la proposition s'applique en attendant) · 🔒 bloquant avant la mise en ligne

Une décision remplacée par une plus récente reste dans le tableau, barrée, avec le numéro qui la remplace. Les lignes de chaque tableau sont rangées par numéro (mise en ordre du 19/11/2026, après la fusion des branches ; aucun contenu changé sauf les mentions « remplacé » et « écart »).

**Encore ouvertes au 19/11/2026** : ⏳ D32d, D72, D96, D98, D101, D102 · 🔒 D13, D18, D20, D22.

## 1. Outils et fournisseurs
| # | Question | Proposition | Statut |
|---|---|---|---|
| D1 | Emails transactionnels | **Resend** + React Email (région UE) (validé en bloc le 17/10/2026) | ✅ |
| D2 | SMS | **Brevo SMS** (société française, données UE) (validé en bloc le 17/10/2026) | ✅ |
| D3 | Newsletters et marketing | **Brevo** (même compte que les SMS) (validé en bloc le 17/10/2026) | ✅ |
| D4 | Recherche plein texte de l'annuaire | **Typesense Cloud** (région UE, moins cher qu'Algolia à ce volume) (validé en bloc le 17/10/2026) | ✅ |
| D5 | Hébergement du site | **Vercel**, région `cdg1` (Paris) pour les fonctions (validé en bloc le 17/10/2026) | ✅ |
| D6 | Suivi des erreurs | **Sentry** (région UE) (validé en bloc le 17/10/2026) | ✅ |
| D7 | Analytics | **Plausible** ou Matomo auto-hébergé (sans cookie, pas de consentement requis) (validé en bloc le 17/10/2026) | ✅ |
| D8 | Feature flags | **Firebase Remote Config** + surcharge par artisan dans Firestore (voir EXPLOITATION.md §4) (validé en bloc le 17/10/2026) | ✅ |
| D9 | Antivirus des documents | extension Firebase « Scan files » (ClamAV sur Cloud Run) (validé en bloc le 17/10/2026) | ✅ |
| D10 | Vérification SIREN | API Recherche d'entreprises (gratuite) + API Sirene INSEE (clé gratuite) | ✅ |
| D11 | Paiement | Stripe Checkout + Billing + Tax | ✅ |
| D12 | Catalogue de composants | Storybook | ✅ |

## 2. Domaines et comptes
| # | Question | Proposition | Statut |
|---|---|---|---|
| D13 | Nom de domaine principal | `portailtravaux.fr` (à vérifier et réserver, avec `.com` en redirection) | 🔒 |
| D14 | Sous-domaines | `pro.` non : tout sur le même domaine (`/pro`), meilleur pour le SEO. Emails : `notifications.portailtravaux.fr` (validé en bloc le 17/10/2026) | ✅ |
| D15 | Projets Firebase | `portail-travaux-dev`, `-staging`, `-prod` (plan Blaze, alertes de budget à 50 €, 200 €, 500 €) (validé en bloc le 17/10/2026) | ✅ |
| D16 | Compte Stripe | un compte, mode test pour dev et staging | ✅ |
| D17 | Dépôt Git | GitHub privé, branche `main` protégée (PR + CI verte obligatoires) (validé en bloc le 17/10/2026) | ✅ |

## 3. Fiscal et légal
| # | Question | Proposition | Statut |
|---|---|---|---|
| D18 | Raison sociale, SIREN, adresse, capital | champs `[…]` des pages légales et des emails | 🔒 |
| D19 | TVA sur les abonnements et leads | 20 % (B2B France) ; autoliquidation si numéro de TVA UE hors France (Stripe Tax) (validé en bloc le 17/10/2026) | ✅ |
| D20 | Médiateur de la consommation | à choisir (ex. CM2C, Medicys) | 🔒 |
| D21 | Hébergeur à citer dans les mentions | Vercel Inc. + Google Cloud EMEA (validé en bloc le 17/10/2026) | ✅ |
| D22 | Relecture juridique des CGU, CGV et politique d'avis | par un avocat avant la mise en ligne | 🔒 |
| D23 | DPO | pas obligatoire à ce stade ; contact RGPD : `[email]` (validé en bloc le 17/10/2026) | ✅ |

## 4. Produit
| # | Question | Proposition | Statut |
|---|---|---|---|
| D24 | Prix Premium | ~~**79,90 € HT/mois payé en une fois à l'année** (958,80 € HT), **99,90 € HT/mois** sans engagement~~ **remplacé par D54** (handoff du 13/10/2026 : fin de Premium) | ✅ |
| D25 | Formule Visibilité | ~~**79,90 € HT/an payé en une fois**, **12,90 € HT/mois** sans engagement : tout le Gratuit + mise en avant dans l'annuaire du secteur, téléphone affiché, badge, statistiques de visibilité. Premium l'inclut~~ **remplacé par D54** (fin de Visibilité, abonnés migrés vers Fiche Pro : D60) | ✅ |
| D26 | Sièges Premium | 3 inclus, 9 € HT/mois par siège supplémentaire (validé en bloc le 17/10/2026). Depuis D54/D60 : 3 inclus en Tout inclus (ex-Premium), 1 sinon (AVANCEMENT §24) | ✅ |
| D26b | Garantie Premium | ~~4 **mises en relation exclusives** par mois (artisan seul contacté), sinon le 2e mois est offert. À ne pas confondre avec les appels d'offres (3 artisans max, payés à l'unité)~~ **remplacé par D54 et D31** (demandes garanties Premium supprimées) | ✅ |
| D26c | Prix sur la landing pro | ~~Affichés (transparence, qualification). Sélecteur Annuel / Mensuel, annuel par défaut~~ **remplacé par D55** (aucun prix avant l'inscription) | ✅ |
| D26d | Navigation mobile | Sous 760 px : bouton S'inscrire + menu burger ouvrant un panneau latéral (slide depuis la droite, voile, Échap, blocage du scroll). Règle pour toutes les pages publiques | ✅ |
| D26e | Étapes d'inscription | Réduites à l'essentiel (un seul sujet par étape). Barre fixe en bas : étape, statut, bouton « Étape suivante » actif seulement quand l'étape est complète | ✅ |
| D27 | Crédits inclus dans Premium | 5 par mois, non reportables (validé en bloc le 17/10/2026). **À vérifier** : Premium n'existe plus (D54) et ni D57 ni PAIEMENTS.md ne citent de crédits inclus dans Tout inclus | ✅ |
| D28 | Valeur d'un crédit | ~~10 € HT~~ (validé en bloc le 17/10/2026) **remplacé par D59** (PAIEMENTS.md : 1 crédit = 1 € HT) | ✅ |
| D29 | Packs de crédits | ~~10 crédits = 90 € HT, 25 = 200 € HT, 50 = 375 € HT~~ **remplacé par D59** (17/10/2026) | ✅ |
| D30 | Zone de lancement | Gironde (33), 11 communes de la rive droite en premier pour le diagnostic | ✅ |
| D31 | Nombre d'artisans par demande | Demandes depuis la fiche : à l'artisan seul. **Appels d'offres : 3 réponses maximum.** (Demandes garanties Premium supprimées avec D54) | ✅ |
| D31b | Demandes partenaires | Import en temps réel depuis le simulateur d'aides (~200 / jour, 7 € l'unité) : webhook, preuve de consentement obligatoire, qualification A/B/C, RGE requis pour les travaux éligibles aux aides (DATABASE §4 bis, MATCHING) | ✅ |
| D31c | Rayon de transmission | 10 à 100 km autour de l'établissement, choisi par l'artisan, sans remboursement « hors zone » dans ce rayon (CGV Pro §1 bis) | ✅ |
| D31d | Nature des demandes | Une demande est une opportunité, pas un chantier signé (CGV Pro §1 ter) ; argumentaire « un chantier signé rembourse l'année » | ✅ |
| D31e | Invendues | Offertes contre activation de Visibilité après 24 h, 1 fois par entreprise ; archivées après 72 h. Depuis D60, Visibilité = Fiche Pro (code de CONV-07) | ✅ |
| D31f | Groupe Facebook | « Trouver chantier » (7 000 artisans) : publication quotidienne manuelle générée par l'admin, lien suivi, 1re demande offerte | ✅ |
| D32 | Période d'essai Premium | aucune au lancement (codes promo à la place) (validé en bloc le 17/10/2026) | ✅ |
| D32b | Emails de conversion | Séquences par étape du cycle de vie, déclenchées d'abord par des signaux réels, score qui choisit l'offre cible (CONVERSION.md) | ✅ |
| D32c | Remises commerciales | Code personnel Stripe : −30 % max, 1 fois / 90 j, expiration réelle (72 h lancement, 7 j reconquête) ; −50 % 2 mois réservé à la rétention (validé en bloc le 17/10/2026) | ✅ |
| D32d | Catégorie `offres_pro` | Activée par défaut pour les pros (intérêt légitime B2B, opposition en un clic) — **validation juridique requise** | ⏳ |
| D32e | Relances humaines | Emails de dernière chance et de reconquête signés « Julie », réponses lues, tâches d'appel si score ≥ 70 (validé en bloc le 17/10/2026) | ✅ |
| D32f | Groupe témoin | 10 % des entreprises sans email commercial pour mesurer le gain réel | ✅ |
| D33 | Application mobile | **dans le périmètre** (espace pro : notifications, demandes, réponses). PWA installable avec notifications push (MOBILE.md §9) ; application native plus tard si besoin, en réutilisant packages/core | ✅ |
| D34 | Langue | français uniquement, mais textes centralisés pour permettre une traduction plus tard | ✅ |
| D34b | Vocabulaire | Jamais le mot « lead » dans l'interface ni le marketing : on parle de **demandes**, de **mise en relation** et d'**appels d'offres** | ✅ |
| D40 | Site artisan : offres | Gratuit (sous-domaine) et **Site Pro 9,90 € HT/mois** (domaine inclus) ; inclus dans Fiche + Site et Tout inclus | ✅ |
| D41 | Site artisan : génération IA | Toutes les pages d'un coup + pages locales par commune (validé en bloc le 17/10/2026) | ✅ |
| D42 | Registrar | **OVHcloud avec un compte client ordinaire** (API gratuite, sans programme revendeur, `.fr` parmi les moins chers au renouvellement) ; **Gandi** possible en secours (API gratuite mais `.fr` à environ 24 € par an au renouvellement) ; domaine au nom de l'artisan (10/11/2026, demande du propriétaire : sans abonnement, le moins cher) | ✅ |
| D43 | Stats des sites artisans | Mesure maison sans cookie, agrégée par jour + Search Console (validé en bloc le 17/10/2026) | ✅ |
| D44 | Formulaire des sites | Multi-champs, envois = demandes directes gratuites, hors matching (validé en bloc le 17/10/2026) | ✅ |
| D45 | Hébergement des sites artisans | **Cloudflare for SaaS** (Worker unique + R2 + KV) sur le compte Portail Travaux ; domaines nus redirigés vers `www.` par OVH ; plateforme et sites isolés (validé en bloc le 17/10/2026). **Écart non tranché** : le code sert les sites depuis l'application Next.js sur Vercel et lit les valeurs DNS dans l'API Vercel (AVANCEMENT §27, DOMAINES.md) ; à trancher par le propriétaire | ✅ |
| D46 | Anti-spam des formulaires de site | **Cloudflare Turnstile** invisible, vérifié côté API avant création de la demande (validé en bloc le 17/10/2026) | ✅ |
| D47 | Modèles de site | 6 modèles fournis + modèles et sections enregistrés par l'artisan (`sites/{id}/modeles`, `sites/{id}/sectionsEnregistrees`) (validé le 17/10/2026) | ✅ |
| D48 | IA du site : monétisation | IA complète réservée à **Site Pro 9,90 € HT/mois** (et Fiche + Site, Tout inclus) ; gratuit = questionnaire + aperçu de l'accueil (1 fois, non publiable) + 3 réécritures à vie (validé en bloc le 17/10/2026) | ✅ |
| D49 | IA du site : sortie | Uniquement des **opérations** validées (Zod) sur l'arbre du site, catalogue de 15 éléments / 12 sections ; jamais de HTML ; jamais de publication automatique | ✅ |
| D50 | IA du site : modèles | Claude **Sonnet** pour la création complète et les pages, **Haiku** pour textes, composants, routeur (validé en bloc le 17/10/2026) | ✅ |
| D51 | IA du site : quotas Site Pro | 5 créations, 60 composants/pages, 300 textes par mois (validé en bloc le 17/10/2026) | ✅ |
| D52 | IA du site : pack supplémentaire | +100 modifications à 2,90 € HT (paiement unique) (validé en bloc le 17/10/2026) | ✅ |
| D53 | IA du site : images | Pas d'images générées ; photos de la médiathèque et des réalisations, sinon emplacement vide | ✅ |
| D54 | Grille des offres | Gratuit · **Fiche Pro 29 €** · Site Pro 9,90 € · **Fiche + Site 34,90 €** · **Tout inclus 49 €** (HT/mois, sans engagement, pas d'annuel) ; fin de Visibilité et Premium (PAIEMENTS.md) | ✅ |
| D55 | Pas de prix avant inscription | aucune formule payante ni prix sur landing, onboarding, pages publiques | ✅ |
| D56 | Gratuits permanents | avis clients, devis et factures, demandes de la fiche, 0 % commission | ✅ |
| D57 | Contenu Tout inclus | Fiche + Site + IA quotas ×2 (pas illimités) + −15 % et 12 h d'avance sur les appels d'offres + support prioritaire (validé en bloc le 17/10/2026) | ✅ |
| D58 | Appels d'offres | prix fixé par l'admin (grille + surcharge), paiement carte **ou** crédits | ✅ |
| D59 | Packs de crédits | 50 € → 50 · 100 € → 110 · 250 € → 290 crédits, validité 24 mois (validé en bloc le 17/10/2026) | ✅ |
| D60 | Migration abonnés existants | Visibilité → Fiche Pro, Premium → Tout inclus, préavis 30 j (validé en bloc le 17/10/2026) | ✅ |
| D61 | Paiement en ligne des factures clients | **Pas en v1** : virement seulement (IBAN sur la facture) ; Stripe Connect plus tard (validé le 17/10/2026) | ✅ |
| D62 | Facturation électronique | export Factur-X dès le lancement **et raccordement à une plateforme agréée dès maintenant** (17/10/2026) ; **01/01/2027 (propriétaire : « la solution la moins chère »)** : plateforme agréée **Super PDP** (compte gratuit jusqu'à 1 000 factures/mois, API 0,01 € HT par facture, accès OAuth par entreprise). Export Factur-X EN16931 livré (XML généré par `core`, PDF Factur-X par le convertisseur public de Super PDP, validé par le validateur officiel) ; envoi par la plateforme et e-reporting B2C : raccordement OAuth de chaque entreprise, à faire avant le 01/09/2027 | ✅ |
| D63 | Navigation de l'espace artisan | barre latérale = outils ; **Mon compte** épinglé en bas, avec onglets Profil et sécurité · Équipe · Abonnement · Aide & contact ; sélecteur d'entreprise retiré de la barre latérale | ✅ |
| D64 | Blog : périmètre | un blog **par artisan**, dans « Mon site internet », visible uniquement sur son site ; mentions légales des articles = Paramètres de Devis & factures (lues en direct) | ✅ |
| D65 | Blog : accès | inclus dans Site Pro, Fiche + Site et Tout inclus ; pas d'achat séparé. **Complété par D71** (option Blog de +20 articles, 17/10/2026) | ✅ |
| D66 | Blog : quotas IA | **5 articles/mois** (Site Pro, Fiche + Site) · **15/mois** (Tout inclus) ; seule la rédaction complète compte, retouches illimitées ; pas de report | ✅ |
| D67 | Blog : commentaires | aucun en v1 (modération et spam à la charge de l'artisan) (validé en bloc le 17/10/2026) | ✅ |
| D68 | Blog : données de mots-clés | **DataForSEO**, cache 30 j par mot-clé et département (validé le 17/10/2026 ; compte à créer) | ✅ |
| D69 | Blog : réseaux sociaux | textes à copier en v1 ; publication automatique Facebook/Google plus tard (validé en bloc le 17/10/2026) | ✅ |
| D70 | Blog : mode autonome | un clic = mot-clé + rédaction + SEO + image + liens + réseaux ; fin au choix « Je relis » (brouillon) ou « Planifier seul » (le clic de l'artisan vaut validation) ; pilote automatique **toujours « Je valide d'abord »** (email 48 h avant, sans clic rien n'est publié) ; « Publier seul » et « Publier sans moi » retirés (validé le 17/10/2026) | ✅ |
| D71 | Blog : prix | **Option Blog 9,90 € HT/mois : +20 articles IA par mois (5 + 20 = 25)**, ajoutable à Site Pro et Fiche + Site, pas à Tout inclus (validé le 17/10/2026) | ✅ |
| D72 | Landings : preuves marketing | « Premier réseau d'artisans de France », « 300+ demandes/jour », avis du bandeau : **le propriétaire fournit les sources et les vrais avis** (17/10/2026) ; masqués en production tant qu'ils ne sont pas reçus. **25/10/2026** : le propriétaire confirme comme réels les chiffres du hero de `/pro` (« 4,8/5 sur 2 000+ avis », « 3 200 artisans ») ; modifiables dans `config/preuveSociale` ; pastilles d'initiales JB, SM, MD affichées telles quelles à sa demande ; avis et preuves de la maquette affichés d'office en développement et sur les aperçus Vercel (démonstrations), jamais en production sans le flag `preuvesMarketing` ; à remplacer par les avis Google (GMB) | ⏳ |

## 5. Technique
| # | Question | Proposition | Statut |
|---|---|---|---|
| D35 | Gestionnaire de paquets | pnpm + Turborepo | ✅ |
| D36 | Node | 22 LTS partout (site, Functions, CI) | ✅ |
| D37 | Style | Tailwind 4 + preset généré depuis les tokens (précisé par D75 : configuration en CSS `@theme`, pas de preset JS) | ✅ |
| D38 | Requêtes côté client | TanStack Query. **Écart non tranché** : la bibliothèque n'est pas installée (aucun `package.json` du dépôt ne la cite au 19/11/2026) | ✅ |
| D39 | Navigateurs supportés | 2 dernières versions de Chrome, Safari, Firefox, Edge ; Safari iOS 16.4+ (requis pour les notifications push web) ; Android Chrome | ✅ |

## 6. Décisions prises pendant le développement (lots 0 à 14)

Ces décisions figuraient sous les numéros D40 à D50 avant la mise à jour du handoff du 13/10/2026, qui a réutilisé ces numéros. Elles sont reprises **sans changement de contenu**, renumérotées (D40 → D73, D41 → D74, D42 → D75, D43 → D76, D44 → D77, D45 → D78, D46 → D79, D47 → D80, D48 → D81, D49 → D82, D50 → D83). Elles décrivent ce que fait le code actuel ; en cas de contradiction avec une ligne plus haut, la signaler au propriétaire plutôt que trancher. **Dans AVANCEMENT.md, les sections écrites avant le 13/10/2026 citent encore les anciens numéros.**

| # | Question | Proposition | Statut |
|---|---|---|---|
| D73 | Routes | Diagnostic sous `/diagnostic-immobilier/…` ; `/connexion` unique (`/pro/connexion` redirige) ; `/avis?jeton=` ; paiement `/pro/abonnement/[offre]?facturation=&code=` ; admin `/admin/appels-d-offres` | ✅ |
| D74 | Aiguillage des demandes du site | ~~Demande garantie Premium si un Premium a du quota, sinon appel d'offres automatique (MATCHING)~~ **remplacé par D31 et D54** (14/10/2026 : demande envoyée depuis une fiche → l'artisan seul ; sinon appel d'offres ; plus de demandes garanties) | ✅ |
| D75 | Emplacement du code | `packages/core/*` (ARCHITECTURE fait foi ; les anciennes mentions `lib/…` y renvoient) ; Tailwind 4 configuré en CSS (`@theme` généré depuis les tokens, pas de `tailwind.config.js`) | ✅ |
| D76 | Suivi | `docs/AVANCEMENT.md` seul (PROGRESSION.md fusionné) ; lot 1 découpé en 1a (socle) et 1b (design system). **Depuis le handoff du 13/10/2026** : `PROGRESSION.md` existe de nouveau comme résumé ; AVANCEMENT.md reste le suivi détaillé (CLAUDE.md racine, « Règles locales ») | ✅ |
| D77 | Versions du socle | **Next.js 16** (la 15 n'est plus qu'en maintenance), React 19, **TypeScript 6** (la 7 n'est pas encore prise en charge par typescript-eslint), ESLint 9, Vitest 5, Zod 4 (`@ph/core/zod`, messages en français), Sentry 11, Functions esbuild → `lib/` | ✅ |
| D78 | Contraste des boutons | L'orange pro de marque `#e05a10` n'atteint que 3,7 : 1 avec du texte blanc (AA exige 4,5). **Proposition** : les boutons principaux pro prennent `#c94f0a` (palier 600 de la maquette, 4,6 : 1) ; le texte ambre passe à `#7a5206` et le texte or Premium à `#8a6420`. L'orange reste la couleur de marque (logo, bordures, grands titres). Token `actions` dans `packages/ui/tokens` (validé en bloc le 17/10/2026) | ✅ |
| D79 | Budget JavaScript initial | EXPLOITATION §1 fixe 90 Ko (accueil) ; le socle Next.js 16 + React 19 pèse déjà ~140 Ko compressés sur une page vide. **Proposition** : accueil, landings, communes ≤ 160 Ko ; annuaire, fiche ≤ 210 Ko ; simulateur, diagnostic ≤ 230 Ko ; espace pro, admin ≤ 320 Ko. LCP de l'accueil : ≤ 2,5 s (seuil « bon » des Core Web Vitals) au lieu de 2,0 s ; sur une page presque vide, la simulation Lighthouse mesure déjà 1,9 à 2,1 s à cause du socle JavaScript. Les autres critères (performance ≥ 95, CLS ≤ 0,05, TBT) sont inchangés et respectés. Appliqué en CI en attendant (validé en bloc le 17/10/2026) | ✅ |
| D80 | Barème des appels d'offres (compléments à DATABASE §5) | La formule ne précise pas tout. **Proposition** : (1) prix de base cherché par métier, puis par **famille de travaux**, puis `prixBaseDefaut` = 15 € ; (2) concurrence : ≤ 2 artisans éligibles = faible, ≥ 8 = forte ; (3) tranche de budget sur le **milieu** de la fourchette estimée ; (4) promo appliquée au prix payé (base ou Premium) et aux crédits (arrondi supérieur), **sans plancher** (une promo de −50 % sur 5 € donne 2,50 € arrondi à 3 €) ; (5) prix bruts arrondis au centime avant l'arrondi à l'euro. Valeurs dans `docs/data/bareme-appels-offres.json` (validé en bloc le 17/10/2026) | ✅ |
| D81 | Matching : points non précisés par MATCHING.md | **Proposition** : (1) budget de l'artisan ou de la demande inconnu → adéquation neutre 0,5 ; délai souhaité inconnu (« je me renseigne ») → disponibilité 1 ; (2) décennale absente = exclusion `assurance` ; (3) sous-score qualité borné à 1 après l'ajout de `tauxRecommandation × 0,2` ; score arrondi au centième ; (4) à égalité complète, identifiant de l'artisan (déterminisme) ; (5) demande venant de la fiche d'un artisan **gratuit** : aiguillage normal (garantie au meilleur Premium s'il y en a un), l'artisan ciblé étant en tête de l'appel d'offres sinon ; ciblé Premium avec quota → la demande garantie lui revient ; (6) « plus de `seuilDemandes7j` » et « dépasse `tauxSeuil` » compris au sens strict (validé en bloc le 17/10/2026). **Point (5) remplacé par D31** (demande envoyée depuis une fiche → l'artisan seul, quelle que soit sa formule) | ✅ |
| D82 | Accueil : contenus de la maquette sans source réelle | La maquette montre des artisans, témoignages et « inspirations » fictifs et des badges App Store / Google Play, alors que D33 retient une PWA. Afficher de faux avis est une pratique commerciale trompeuse. **Proposition** : (1) artisans mis en avant = 3 fiches `artisansPublic` en ligne (Premium puis `scoreClassement`) ; (2) témoignages = 3 derniers avis publiés notés 4 ou 5 avec un texte d'au moins 40 caractères (prénom + initiale, type de travaux) ; (3) inspirations = avis publiés avec photo (titre = type de travaux, ville de l'artisan, **sans budget**) ; (4) section application : bouton « Ouvrir mon espace » et mention « installable depuis votre navigateur » ; badges App Store / Google Play seulement en « Bientôt sur », sans lien, tant qu'aucune application native n'est publiée (choix du propriétaire, 14/11/2026) ; (5) chaque section est masquée s'il n'y a pas assez de données réelles (3 artisans, 3 avis, 4 photos) ; (6) landing pro : témoignages d'artisans masqués tant qu'aucun témoignage réel et consenti n'est fourni, exemples de demandes présentés « à titre d'illustration ». Appliqué en attendant (validé en bloc le 17/10/2026) | ✅ |
| D83 | Avance Premium sur les appels d'offres | ~~**60 minutes** (`acces: 'premium_prioritaire'`, `fenetrePremiumMin = 60`), réglable par l'admin. Remplace les « 24 h d'avance » de MATCHING et de la maquette Appels d'Offres (décision du propriétaire, 30/09/2026)~~ **remplacé par D57** : 12 h d'avance pour Tout inclus (`fenetrePremiumMin = 720`, lu dans les droits de Tout inclus par le serveur) | ✅ |

## 6 bis. Décisions datées du propriétaire (sans numéro)

**25/10/2026 (propriétaire)** : formulaire d'inscription `/pro` limité au **métier principal** (autres métiers ajoutés ensuite dans l'espace pro) ; bloc « Pas encore prêt ? Recevez cette estimation par email » retiré (séquence prospect S1 sans point d'entrée sur `/pro`). Étapes 2 et 3 : même colonne « L'activité de votre secteur » (code postal de la ville choisie gardé dans le brouillon). *(Estimation chiffrée des étapes 2 et 3 retirée le 15/11/2026, voir plus bas.)*

**25/10/2026 (propriétaire)** : Ma fiche — plus de liste « ce qu'il reste à compléter », seulement une barre de progression fixée en haut tant que la fiche n'est pas à 100 % ; bloc « Derniers avis · 0 avis » quand il n'y a aucun avis ; logo et bannière en glisser-déposer. **Bannières : jusqu'à 5 avec la visibilité payante** (Fiche Pro, Fiche + Site, Tout inclus), 1 sinon (remplacée à chaque envoi, « Plus de bannières » ouvre la fenêtre d'offre). Modèle de données : `artisans.banniereUrl` devient `bannieres: string[]` (≤ 5), projeté dans `artisansPublic` limité au nombre permis (après une résiliation, seules les premières restent visibles) ; carrousel sans défilement automatique sur la fiche publique.

**25/10/2026 (propriétaire)** : Devis et factures en « feuille A4 » (captures du propriétaire, à nos couleurs) : la feuille se saisit directement, panneau Options à droite (feuille du bas sur mobile). Langue : français seulement. Type de document : Rapide (désignation, TVA, montant) ou Complet ; « Format électronique » (Factur-X) : téléchargement sur chaque facture émise depuis le 01/01/2027 (D62). Mention de TVA lue dans Paramètres (jamais choisie devis par devis). Lignes de texte (hors totaux), nature prestation/fourniture, « Enregistrer comme ligne type » depuis l'éditeur. « Nouvelle facture » sans devis : même écran, émise d'un coup après confirmation (numéro sans trou, figée). *(27/10/2026 : brouillons de facture sans numéro ajoutés à la demande du propriétaire, AVANCEMENT §26.)*

**05/11/2026 (propriétaire)** : **Studio vidéo** dans l'admin (STUDIO.md).
- Format paramétrable, vertical par défaut.
- Caméra enregistrée mais facultative au montage.
- Transcription par **Whisper en local** dans le robot de rendu.
- Accès décidé par le propriétaire dans l'admin (permission `studio.utiliser`).
- Prises brutes gardées 30 jours.
- Robot de rendu sur **Cloud Run** du projet Google (déploiement par le propriétaire uniquement).

**06/11/2026 (propriétaire)** : Studio — voix seule (fichier audio ou enregistrement sans écran ni caméra) et **voix de synthèse ElevenLabs** au besoin (nouveau service externe demandé par le propriétaire, clé `ELEVENLABS_API_KEY`, facultative). Idées de vidéos enregistrables et supprimables, réutilisables sans rappeler l'IA.

**06/11/2026 (propriétaire, « fais tout ça »)** : Studio pour un maximum de vues — connexion de YouTube, Instagram et TikTok (OAuth, jetons chiffrés), publication programmée par une Function toutes les 10 min, calendrier, statistiques réelles réinjectées dans Claude, variantes d'accroche A/B, séries, idées tirées des commentaires, tendances Reels Instagram. Nouveaux services externes : API YouTube Data/Analytics, Instagram Graph, TikTok Content Posting/Display. Publication automatique à l'heure choisie (l'auteur programme lui-même chaque vidéo). Aucune nouvelle dépendance.

Outils ajoutés : API YouTube Data v3 (clé gratuite), faster-whisper (dans l'image du robot), Claude Opus 5.5 pour les scripts et le montage. Aucune nouvelle dépendance npm : les calques sont dessinés dans le Chromium de Playwright, déjà présent.

**06/11/2026 (propriétaire)** : les statistiques de la fiche (vues, appels, demandes de devis) sont accessibles à tous les artisans, même sans abonnement. Elles ne sont plus un argument de vente de Fiche Pro ni de Fiche + Site (`statsDetaillees` toujours vrai). Les barres de conversion (qui dépassaient 100 %) sont remplacées par des graphiques sur la période choisie.

**15/11/2026 (propriétaire)** : parcours d'inscription des artisans.
- **Mise en ligne** : la fiche est en ligne dès que le SIREN est reconnu (répertoire à l'inscription, ou modérateur), sans téléphone vérifié, sans décennale, sans complétude ; jamais si le SIREN n'est pas contrôlé, refusé ou expiré, si l'entreprise est suspendue ou si l'artisan l'a éteinte. « Assurance non vérifiée » affichée tant que la décennale n'est pas validée (fiche, annuaire, tableau de bord). Nouveau champ `artisans.sirenReconnu` (serveur uniquement, test de règle) et migration `002-siren-reconnu` (essai d'abord, production avec le « go » du propriétaire).
- **Étape 2** : ville proposée d'après le code postal de l'étape 1, curseur de 10 à 100 km, plus d'estimation chiffrée ; phrase fixe « Au moins 3 demandes… » (3 = engagement du propriétaire, constante `DEMANDES_RECENTES_MIN`). `/api/lieux` attend 5 s au lieu de 2. *(Le 17/11/2026, le nombre de la phrase suit le rayon, jamais sous 3 : ONB-08.)*
- **Étape 3** : « Créez votre compte » ; Google ou email + mot de passe (pas de lien magique) ; conditions acceptées une seule fois à l'étape 1 ; recherche par département puis toute la France ; un seul résultat → sélectionné d'office. *(Le 17/11/2026, la case des conditions de l'étape 1 devient une phrase « En continuant, vous acceptez… », voir plus bas.)*
- **« Je ne trouve pas mon entreprise »** (laissé au choix de Claude, « au plus sérieux ») : SIRET, nom et adresse du siège saisis à la main ; si le SIREN est finalement au répertoire, il est reconnu ; sinon fiche hors ligne, tâche de modération prioritaire, en ligne dès la vérification.
- **Google** : l'email Google devient l'identifiant ; l'email de l'étape 1, s'il est différent, devient l'email de contact de la fiche.
- **Premier écran** : espace neuf (ni présentation, ni demande, ni avis) → « Bienvenue {prénom}, votre espace est prêt » et un seul bouton « Rédiger ma fiche avec l'IA » ; prénom et nom de l'étape 1 (ou de Google) écrits dans le profil. *(Le 17/11/2026, nom et téléphone ne sont plus demandés à l'étape 1, voir plus bas.)*
- **Mon abonnement** : bloc « Aller plus loin » (Site Pro d'abord) ; packs de crédits seulement si `appelsOffresPayants` est ouvert.
- **Emails** : `bienvenue-pro` annonce la fiche en ligne (ou la vérification en cours) au lieu des « 3 étapes » ; `fiche-incomplete` ne parle plus d'un seuil de 60 % ; l'email de résiliation ne parle plus de « demandes garanties ».

**17/11/2026 (propriétaire, conversion des pages d'entrée ; repris d'AVANCEMENT, journal du 17/11/2026)** : objectif « doubler le taux visite → premier formulaire envoyé », mobile d'abord. Sur `/pro` et les 3 landings : formulaire court (métier principal, code postal, email ; nom et téléphone retirés ; case des conditions remplacée par la phrase « En continuant, vous acceptez… », version enregistrée côté serveur) ; nom demandé à l'étape compte pour l'inscription par email seulement ; téléphone demandé dans « Votre numéro » avant la première demande acceptée ; test A/B abandonné (le nouveau formulaire seul, pour tout le monde). Critères ACQ-05 à ACQ-08, ONB-01c, ONB-01d, ONB-08.

## 7. Dessin — éditeur de plans 2D / 3D (lot 15, voir `docs/DESSIN.md`)
| # | Question | Proposition | Statut |
|---|---|---|---|
| D84 | Gratuité et quotas de Dessin | **Gratuit** pour tous (validé le 18/11/2026) ; garde-fous techniques : particulier 5 plans actifs, artisan illimité, scène ≤ 5 Mo | ✅ |
| D85 | Rendu photoréaliste côté serveur | **Non** : option la moins chère, rendu amélioré côté client uniquement, coût nul (validé le 18/11/2026) | ✅ |
| D86 | Pile technique de l'éditeur | 2D en SVG React ; 3D `three` + `@react-three/fiber` + `drei` chargés à la demande ; store `zustand` + `immer` ; worker `comlink` ; `idb-keyval` ; `clipper2-ts` ; MapLibre GL pour l'implantation ; PDF avec `pdfkit` (DESSIN.md §5 bis) (validé le 18/11/2026). **État réel au 19/11/2026** : installés `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`, `pdfkit` (déjà présent), `pdfjs-dist` (D91) ; **non utilisés** `zustand`, `immer`, `comlink`, `idb-keyval`, `clipper2-ts` (pas nécessaires, AVANCEMENT §31 lot 15d) ; MapLibre retiré (D87 modifiée) | ✅ |
| D87 | Fond de la vue d'implantation | **Données publiques gratuites** : IGN Géoplateforme (orthophotos, plan IGN), API Carto cadastre, API Adresse ; affichage MapLibre GL (validé le 18/11/2026). **Modifié le 18/11/2026 (propriétaire)** : pas de MapLibre ; services appelés par le serveur, photo aérienne enregistrée dans le dossier du plan, CSP inchangée | ✅ |
| D88 | Catalogue 3D et textures | **CC0 au démarrage** (Poly Haven, ambientCG, Kenney), **catalogue réalisé en interne ensuite** ; aucun fichier issu d'un éditeur concurrent (validé le 18/11/2026) | ✅ |
| D89 | Collaboration en temps réel | **Non en v1** : verrou optimiste par version, résolution de conflit proposée à l'utilisateur (validé le 18/11/2026) | ✅ |
| D90 | Plan joint à une demande de devis | **Au choix du client** : il décide de joindre son plan et peut demander à **recevoir des devis par écrit sans être appelé** (`contactSouhaite: 'ecrit_uniquement'`) ; dans ce cas **le téléphone n'est jamais montré aux artisans**, qui répondent par la messagerie ou par devis (validé le 18/11/2026) | ✅ |
| D91 | Import de plans existants | **v1 : PDF (première page, converti en image dans le navigateur par `pdfjs-dist` 6.4.299, chargé à la demande) et images** en calque mis à l'échelle ; DXF/DWG plus tard (validé le 18/11/2026, PDF ajouté le 18/11/2026) | ✅ |
| D92 | Plans d'une entreprise fermée | À la fermeture, les plans passent à la corbeille et sont **supprimés 30 jours plus tard** (fichiers et liens de partage compris) par la purge de nuit (validé le 18/11/2026) | ✅ |
| D93 | Plan joint retiré par le client | Le plan reste au client : s'il le met à la corbeille ou le supprime, l'artisan voit « Le client a retiré son plan » ; **aucune copie** gardée avec la demande. L'artisan lit le plan joint par une page authentifiée, sans jeton (validé le 18/11/2026) | ✅ |
| D94 | Historique d'annulation de l'éditeur | **300 étapes** par session (et non illimité), pour la mémoire des téléphones ; DES-38 mis à jour (validé le 18/11/2026) | ✅ |

**18/11/2026 (propriétaire)** : « Créer un devis depuis ce plan » (DES-45) retiré (« j'aime pas cette fonctionnalité ») ; l'artisan garde le lien de partage et le plan joint par le client (AVANCEMENT §31, lot 15i).


## 8. Projets à chiffrer (canal « projets », voir `docs/PROJETS.md`)
| # | Question | Proposition | Statut |
|---|---|---|---|
| D95 | ~~Projets publiés par l'équipe, sur lesquels les artisans proposent un devis~~ **Remplacée par D104 le 10/12/2026** | **Canal distinct des appels d'offres** : projets créés par l'équipe (outil de plans, artisans partenaires, saisie), **numérotés à partir de 1750**, publiés sur `/pro/projets` (pages indexées par Google, aucune donnée du client), **réponse gratuite** pour l'artisan, **sans limite** de propositions (tri par l'équipe selon la fiche et la correspondance) ; **l'équipe transmet** les propositions au client, toujours ; coordonnées du client données à l'artisan **retenu** seulement ; **5 % du montant HT signé**, que l'artisan verse à la plateforme **au premier versement du client** ; affiché dès la landing des projets (exception à PAIEMENTS §1 limitée à ce canal) ; **le reste du site garde « 0 % de commission »** (D56 inchangée hors de ce canal) ; sans réponse 7 jours après l'envoi, « non retenue » (validé le 29/11/2026) | ✅ |


## 9. Prospection des entreprises (voir `docs/PROSPECTION.md`)
| # | Question | Proposition | Statut |
|---|---|---|---|
| D96 | Cadre légal de la prospection par email des entreprises des listes publiques | Intérêt légitime entre professionnels, opposition en un clic, origine de l'adresse dite dans chaque email, entreprises opposées à la prospection jamais contactées. **À valider par un juriste**, en particulier pour les adresses personnelles (gmail, orange), les entrepreneurs individuels les adresses relevées sur le site internet des entreprises (source `site`, sociétés seulement pour l'instant) et celles de l'annuaire public des diagnostiqueurs certifiés (source `diagnostiqueurs`, conditions de réutilisation à vérifier) | ⏳ |
| D97 | Envoi des emails de prospection | **Outil d'envoi maison** (décision du propriétaire, rappelée le 08/12/2026) : pas de Resend ni d'autre service payant pour la prospection. À construire : domaine d'envoi à part (pour ne pas abîmer celui des emails du site), signatures SPF, DKIM et DMARC, serveur d'envoi, lecture des retours en erreur et des plaintes, montée progressive du volume. Resend reste pour les emails du site (comptes, demandes) | ✅ |
| D98 | SMS « une demande près de chez vous » aux entreprises non inscrites | Non construit. Coût par SMS et cadre légal à valider avant de le faire | ⏳ |
| D99 | Ordre d'ouverture (mise en ligne des fiches, puis envois) | **France entière dès le départ**, pas département par département (décision du propriétaire, 08/12/2026). La montée progressive se fait sur le volume par jour, pas sur la géographie ; le réglage par département reste dans l'admin, vide par défaut (= partout) | ✅ |
| D101 | Emails de prospection ouverts sur un vrai projet à chiffrer | L'email montre un projet réel et ouvert du département et du métier de l'entreprise, et dit « Envoyer votre devis est gratuit : 5 % seulement si le client signe ». Cela étend aux emails de prospection l'exception de D95 (PAIEMENTS §1 la limitait à la landing `/pro/projets`). Construit ainsi pour ne jamais écrire « gratuit » sans la commission ; **à confirmer par le propriétaire** | ⏳ |
| D102 | Alerte email « une demande près de chez vous » aux entreprises non inscrites | À chaque projet à chiffrer publié : même métier, 50 km, une par jour au plus, jusqu'au désabonnement (demande du propriétaire, 07/12/2026). **Reste à décider** : faut-il aussi alerter pour les demandes de particuliers (simulateur, annuaire) ? Elles n'ont pas de page publique et la réponse passe par un appel d'offres payant à l'unité : que verrait et que pourrait faire gratuitement l'entreprise qui clique ? Cadre légal des emails répétés à des non-inscrits : à joindre à D96 | ⏳ |
| D103 | Pages « métier à une grande ville » proposées aux moteurs sans artisan inscrit | Livré ainsi le 07/12/2026 (demande du propriétaire : listes d'entreprises pour tous les métiers et les grandes villes) : une page des 50 grandes villes est indexable dès 5 entreprises non inscrites listées à moins de 50 km, avec la mention « non vérifiées ». Avant, une page sans artisan inscrit n'était pas indexée. Confirmé par le propriétaire le 07/12/2026 (seuil de 5, 50 grandes villes). L'extension aux autres communes n'est pas décidée | ✅ |
| D104 | Projets : l'artisan présente sa fiche, gratuit, 0 % (remplace D95) | Décision du propriétaire du 10/12/2026 : plus de devis ni de commission sur les projets ; l'artisan présente sa fiche avec un mot facultatif (300 caractères, sans coordonnées) ; 5 fiches au plus par lot (lot = métier) ; aucune distinction entre abonnés gratuits et payants, fiches par ordre d'arrivée (précisé le 11/12/2026) ; fermeture à 7 jours ou lots complets ; candidature possible avant la vérification SIREN / décennale, mais l'équipe valide et décide seule quand et à qui envoyer les fiches ; aucun email ni SMS automatique au client (le propriétaire gère les clients) ; « Confier un projet » supprimé ; anciennes propositions gardées en lecture seule. D101 devient sans objet (les emails de prospection disent « gratuit, 0 % de commission ») | ✅ |
| D100 | Fiche publique des entreprises non inscrites | Fiche sans coordonnées (nom, métiers, commune, qualifications RGE), source affichée, suppression en un clic par l'entreprise ; mise en ligne par vagues, fermée par défaut (demande du propriétaire, 07/12/2026) | ✅ |
| D105 | Fiche pré-remplie à l'inscription, en ligne tout de suite, 7 jours pour la vérification | Décision du propriétaire du 21/12/2026 : à la fin de l'inscription, la fiche est remplie automatiquement avec les seuls faits connus (nom, métiers, ville, rayon, année de création, téléphone, site et RGE des listes publiques `entreprisesProspect`) ; depuis un projet, l'artisan voit sa fiche « telle que le client la verra » et choisit « Oui, présenter ma fiche » ou « Modifier ma fiche d'abord » (Ma fiche garde le projet en bandeau) ; fiche en ligne dès l'inscription si le SIREN est reconnu (D du 15/11 inchangée) ; **nouveau : 7 jours pour faire vérifier l'entreprise** (Kbis + attestation décennale), rappel à J+5 (`verification-rappel`), fiche masquée à J+7 (`fiche-masquee`, `masqueeVerification`) sauf document en attente de contrôle ; la vérification par l'équipe la remet en ligne. Ne s'applique qu'aux inscriptions à partir du 21/12/2026 (champ `verification.limiteLe`) | ✅ |
| D106 | Peinture du plan par face, clic en 3D et en 2D | Décision du propriétaire du 28/12/2026 (remplace « la 3D ne sert qu'à voir », 21/11/2026) : on peint une **face** de mur (un côté), coupée aux cloisons (un mur partagé entre salon et chambre ne se peint que du côté et sur la longueur de la pièce visée) ; la face se choisit **en 3D** (clic sur le mur ou sur un pignon) **et en 2D** (clic près du côté voulu, menu Finitions ouvert) ; « Murs de la pièce » travaille pan par pan ; les pignons suivent la façade en dessous ou se peignent à part (champ facultatif `pignon` sur le mur, sans migration) | ✅ |

---

Quand vous tranchez une question : changez le statut en ✅, corrigez la proposition si besoin, et demandez à Claude Code de mettre à jour les documents concernés.
