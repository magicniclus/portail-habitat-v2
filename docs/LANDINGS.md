# Landings d'acquisition par outil

Maquettes : `designs/Landing Outil.dc.html` (gabarit unique, prop `outil` = `chantiers` · `site` · `devis`), pages `Landing Trouver des chantiers`, `Landing Site internet artisan`, `Landing Logiciel devis factures`. Base visuelle : `Acquisition Artisans v2` (même hero). Le formulaire à 4 champs de la maquette `Formulaire Espace.dc.html` est **remplacé** depuis le 17/11/2026 par le formulaire court commun aux 4 pages d'entrée (`/pro` et les 3 landings) : métier principal, code postal, email (COMPTES §3.1).

État au 19/11/2026 : les 3 landings sont en ligne (`landingSite` et `landingDevis` ouvertes le 12/11/2026, refermables depuis l'admin, `config/flags`). Gabarit unique `features/landings/PageLanding`, contenu dans `@ph/core/landings` (`contenuLanding`).

## 1. Routes et source
| Route | outil | source (URL du formulaire, enregistrée sur le compte) |
|---|---|---|
| `/pro/trouver-des-chantiers` | chantiers | `trouver-chantier` |
| `/pro/site-internet-artisan` | site | `site-internet-artisan` |
| `/pro/logiciel-devis-factures` | devis | `logiciel-devis-facture` |
- Le formulaire envoie `?source=` vers `/pro/inscription/zone` ; la valeur est écrite dans `artisans/{id}.acquisition {source, utm_*, landingAt}` à la création du compte et ne change plus.
- L'onboarding lit `source` pour choisir la première action (§4).

Source `projets` : landing des projets à chiffrer `/pro/projets` (D95, voir PROJETS.md), page à part hors du gabarit `Landing Outil`.

## 2. Ce qui change d'une page à l'autre
Seuls varient : surtitre, H1, sous-titre (gras via `**…**`), bénéfices + captures réelles, étapes, vitrine, FAQ, titre du CTA. Contenu dans `contenuLanding` (`@ph/core/landings`) — à migrer dans le CMS (pas encore fait).

## 3. Sections (ordre)
1. Bandeau propre à chaque landing (`bandeau`) : « Jusqu’à 10 demandes gratuites et exclusives par mois » (chantiers, devis) ; « Votre site internet d’artisan, en ligne gratuitement » (site, sans le mot IA). Demandé par le propriétaire le 15/11/2026 (orange clair) · header avec « Espace pro » en pastille claire
2. Hero : surtitre, H1, sous-titre, points (site : 4 points ; plus de rangée de pastilles depuis le 14/11/2026, elle répétait la gratuité des outils), formulaire court commun aux 4 pages d'entrée (métier, code postal, email ; décision du 17/11/2026, ACQ-06 à ACQ-08 ; sur téléphone : surtitre masqué, titre, une phrase `phraseMobile`, puis le formulaire, le reste en dessous) (CTA site : « Créer mon espace et mon site ») ; sous le texte, la vidéo de présentation (VSL : sur chantiers, le film de vente avec voix produit par `scripts/vsl`, en 16:9 sur ordinateur et en 9:16 sur téléphone, version complète seule sur la landing (choix de durée retiré le 17/11/2026, sur la landing comme sur /pro) — fichiers `public/landing/videos/vsl/` ; sur site, son propre film de vente avec voix, 1 min 54, dans les deux formats, `vsl/site*` ; sur devis, son film de vente aussi, 1 min 40, `vsl/devis*`) tant que les preuves marketing sont actives (elle cite un chiffre à sourcer)
2 bis. Chiffres du réseau (section à part, sous le hero) : 3 colonnes animées (comptage de 0 à la valeur, une fois, `prefers-reduced-motion` = valeurs directes) — « Plus de 6 000 demandes de travaux par mois », « Plus de 7 000 artisans connectés au réseau », « 100 % des outils accessibles gratuitement » ; affichés **seulement avec les preuves marketing** (`CHIFFRES_RESEAU`, chiffres annoncés par le propriétaire le 11/11/2026, à dater avant la production)
3. Site uniquement : « Regardez votre site se construire tout seul » (`DemoSiteVideos`) : 4 vraies vidéos filmées dans l'éditeur (`public/landing/videos/site/{ia,modifier,en-ligne,clients}.mp4`, sans son, en boucle) : l'IA crée le site, vous modifiez, le site est en ligne, les demandes arrivent. Panneau collant, l'étape et sa vidéo changent au fil du défilement dans les deux sens, étapes cliquables ; sur téléphone, le texte de l'étape au-dessus de la vidéo ; avec `prefers-reduced-motion`, les 4 étapes empilées, vidéos lancées à la demande (LAND-09). Tournage du 14/11/2026 sur les émulateurs : textes du site écrits par Claude à partir de la fiche du jeu de test, rejoués par un faux serveur local (pas de clé API dans l'environnement de tournage)
4. Chantiers et devis seulement (site : déroulé déjà raconté par les 4 vidéos) — Trois étapes « scrollytelling » : panneau `position:sticky` ; **GSAP 3.12 + ScrollTrigger** : un trigger sur la zone, animation liée au défilement (`scrub` 0,35), dans les deux sens, défilement libre sans aimantation ; opacité et transformations seulement, décor fixe, sortie libre après la 3e / avant la 1re. `html { scroll-behavior: auto }` obligatoire (le smooth CSS se bat avec ScrollTrigger). Titres de section : apparition `y:28 → 0` une fois, en animation native (plus GSAP depuis le 02/11/2026), désactivée si `prefers-reduced-motion`. GSAP (`gsap` 3.12.5) n'est chargé que sur ordinateur pour ces étapes ; `@gsap/react` a été retiré (02/11/2026). Sur téléphone, écran étroit ou téléphone à l'horizontale : version **empilée**, sans animation au défilement (16/11/2026) ; les ordinateurs à écran bas gardent l'animation.
5. Vitrine (site publié ordinateur + téléphone) ; site : les atouts « Pas une fiche annuaire. Un vrai site, à votre nom. » sont dans la même section (`AtoutsSite`) · Chantiers : « De votre fiche à vos premiers clients » (`HistoireFiche`, LAND-11) à la place de « Comment ça marche » : panneau collant au défilement, 3 temps sur de vraies captures (fiche complète à 100 %, annuaire puis fiche publique, formulaire rempli par un client) avec encarts animés (fiche complétée, visible près de chez vos clients, nouvelle demande, compteur « 1 / 10 demandes gratuites ce mois » — chiffre confirmé par le propriétaire le 14/11/2026). Devis : Comment ça marche (3 étapes) : en-tête centré, chaque étape avec la vraie capture téléphone de l'écran (`etapes[].ecran` : inscription, appels d'offres, répondre / inscription, devis, envoi ; défilement horizontal sur téléphone)
7. L'app : section « Application mobile » (`features/pro/SectionApplication.tsx`, aussi sur `/pro` et dans l'espace pro) : texte, 3 points, badges App Store et Google Play **« Bientôt sur »** sans lien (pas encore publiée dans les stores, choix du propriétaire le 14/11/2026), « s'installe déjà depuis votre navigateur », et deux vraies captures téléphone (Mes demandes, Devis & factures) avec une notification ; une seule fois par page, à la place de la section des 6 outils gratuits. `OutilsGratuits` reste dans le code, hors landings
8. Preuve sociale : masquée tant que `nbInscrits` / `nbSites` / `note` / `temoignages` ne sont pas renseignés
9. FAQ (site : 11 questions dont gratuité, Site Pro optionnel, domaine à l'artisan, « J'ai déjà un nom de domaine » (intégré avec Site Pro, 3 réglages, vérification automatique), sans commission). Site : sous la vitrine, « Votre site, à votre nom » (plus de mention d'annuaire : il y en a un) et un encadré nom de domaine personnalisé / domaine existant
10. Bandeau d'avis défilants : 2 lignes × 20 cartes, sens opposés, bords flous, pause au survol, `prefers-reduced-motion` = arrêt
11. Bloc final Portail Travaux : tous les outils (6 tuiles : demandes, visibilité portail, site, avis, devis/factures, suivi clients), chacune avec un bouton lecture en haut à droite qui ouvre le film de l'outil dans une fenêtre (`TuilesOutils` + `FenetreVideoOutil`, `outil_video_played`, outil suivant) · footer Visibilité portail, avis et suivi clients ont chacun un film de vente court avec voix (30 s environ, `vsl/fiche*`, `vsl/avis*`, `vsl/suivi*`, 16:9 et 9:16 sur téléphone) ; les trois autres tuiles ouvrent le film de vente de leur outil (chantiers : version de 30 s ; site et devis : le film de leur landing). Les six films se jouent avec le son dans la fenêtre.
- Liens vers une ancre (toutes les pages) : défilement doux en JavaScript (`AncresDouces`, dans le layout racine ; immédiat avec `prefers-reduced-motion` ; attend la fermeture d'une fenêtre), pas de `scroll-behavior: smooth` (conflit ScrollTrigger)
- Mobile ≤ 768 px : barre fixe (`BarreMobile`, aussi sur /pro avec « Voir les demandes près de chez moi ») : masquée si un formulaire est visible ou si le clavier est ouvert ; elle ramène au formulaire avec le curseur dans le premier champ vide (17/11/2026).

## 4. Onboarding selon la source
> **Pas encore fait.** La source est enregistrée sur le compte (`artisans.acquisition`), mais l'espace ne s'en sert pas encore. Depuis le 15/11/2026, le premier écran est le même pour tous : « Bienvenue {prénom}, votre espace est prêt » et un seul bouton « Rédiger ma fiche avec l'IA » (COMPTES §3.3). Prévu :

- chantiers : zone + compteur de demandes réelles → carte des demandes proches → « Voir les demandes près de chez moi »
- site : « Créer mon site avec l'IA » → aperçu → « Publier »
- devis : « Créer mon premier devis » depuis un modèle pré-rempli du métier
- Aucune offre payante avant la première action réussie ; ensuite fenêtre d'offre → `/pro/abonnement?offre=` (fait : aucun encart d'offre tant que la fiche n'est pas en ligne).

## 5. Analytics (dataLayer, paramètre `landing`)
`landing_site_view`, `hero_form_started`, `hero_form_submitted`, `demo_played`, `outil_video_played` (avec `outil`), `pricing_section_viewed`, `site_example_clicked`, `faq_opened`, `sticky_cta_clicked`, `final_cta_clicked`.
- **Pas encore émis** : `demo_played` et `site_example_clicked` (les exemples de sites par métier n'existent pas encore). `pricing_section_viewed` part quand la section « Un seul compte / gratuit » est vue (aucune section prix : PAIEMENTS §1).
- Aucun gestionnaire de balises n'est chargé pour l'instant : les événements restent dans `dataLayer` (`lib/dataLayer.ts`). Les pages sont aussi suivies par le traceur de comportement (admin › Comportement).

## 6. Performances et accessibilité
Captures produit chargées à l'approche (lazy), dimensions fixées (pas de CLS), images WebP/AVIF, vidéo compressée avec poster. Labels de formulaire, focus visible, cibles ≥ 44 px, étoiles avec `aria-label`.

## 7. À valider avant mise en ligne (bloquant)
D72 est ⏳ : ne rien trancher ici. En attendant, tout ce qui suit ne s'affiche qu'avec le flag `preuvesMarketing` (coupé par défaut ; affiché d'office en développement et sur les aperçus Vercel).
- **Avis du bandeau défilant : fictifs** → remplacer par de vrais avis (nom, métier, ville, photo, accord écrit) ou retirer. Faux avis = pratique commerciale trompeuse.
- « Premier réseau d'artisans de France » et « Plus de 200 demandes de travaux chaque jour sur le réseau » (200 par jour, 6 000 par mois : chiffres du propriétaire du 12/11/2026) : preuve chiffrée datée requise, sinon retirer.
- Chiffres du réseau (« Plus de 6 000 demandes… », « Plus de 7 000 artisans… ») et films de vente (« jusqu'à 10 demandes par mois », « en moyenne 10 par mois ») : à sourcer et dater avant la production.
- **À signaler au propriétaire** : le bandeau « Jusqu'à 10 demandes gratuites et exclusives par mois » (landings chantiers et devis) et la page `/pro` (« Jusqu'à 10 demandes gratuites et exclusives par mois », jauge sur 10, 15/11/2026) s'affichent **sans** le flag `preuvesMarketing`. C'est une promesse chiffrée ; le code ne contient aucun plafond ni objectif de 10 demandes par mois pour les demandes de la fiche. Le « 1 / 10 demandes gratuites ce mois » est confirmé par le propriétaire (14/11/2026), mais sa source n'est pas documentée.
- Fait (14/10/2026, LANDINGS §7 appliqué) : « En ligne en 5 minutes » → « Textes rédigés par l'IA » ; « plusieurs centaines d'euros » → « Ce qu'une agence vous facturerait » ; « 0 € pour commencer » → « Gratuit pour commencer ».
- Facture électronique : « conforme à la facture électronique 2027 » (Factur-X + Super PDP, D62 ✅) ; rappel dans l’espace tant que le compte n’est pas relié.

## 8. Critères d'acceptation
- **LAND-01** chaque landing transmet sa `source` et elle est visible sur le compte créé
- **LAND-02** une seule action primaire orange par écran ; aucun prix dans le hero
- **LAND-03** étapes : l’animation suit le défilement dans les deux sens (pas d’aimantation), sortie libre après la 3e (et avant la 1re en remontant), aucun saut ni blocage, OK souris, pavé tactile, doigt, clavier
- **LAND-04** preuve sociale absente si aucune donnée réelle
- **LAND-05** barre mobile absente quand un formulaire est visible ; tous les CTA mènent au formulaire
- **LAND-06** les 10 événements analytics remontent avec `landing`
- **LAND-07** aucun avis fictif ni chiffre non sourcé en production
- **LAND-08** l'app (section « Application mobile ») une seule fois par landing ; son bouton ramène au formulaire (`#inscription`)
- **LAND-10** bloc final : 6 boutons « Voir la vidéo : … », chacun ouvre le film de son outil dans une fenêtre, `outil_video_played` avec `outil` ; « Voir : suivant » passe à l'outil suivant
