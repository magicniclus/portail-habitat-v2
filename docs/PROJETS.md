# Projets à chiffrer (canal « projets », décision D95)

> **Fonctionnement en vigueur depuis le 10/12/2026 (D104, livré le 11/12/2026)** : l'artisan **présente sa fiche** sur un projet, avec un mot facultatif (300 caractères, sans téléphone, email ni lien) ; plus de devis à ce stade ; **gratuit, 0 % de commission**. 5 fiches au plus par lot (un lot = un métier du projet), aucune distinction entre formules gratuite et payantes : fiches montrées par ordre d'arrivée (11/12/2026). Le projet se ferme 7 jours après sa publication ou quand tous ses lots sont complets ; un retrait libère la place. L'artisan peut présenter sa fiche avant la vérification de son SIREN et de sa décennale ; l'équipe valide puis décide quand et à qui les fiches sont envoyées (`valideeLe`, `envoyeeLe`). Pas d'email ni de SMS automatique au client pour l'instant : le propriétaire gère les clients. « Confier un projet » est supprimé. Données : `projets/{id}/candidatures/{artisanId}` (lots, message, statut `presentee · vue · contacte · retiree`, partenaire, dates), `projets/{id}.fichesParLot` et `complet` ; règle : l'entreprise ne lit que sa candidature, l'équipe lit tout, écritures par le serveur. Logique : `packages/core/src/projets/candidatures.ts` ; serveur : `packages/firebase/src/serveur/projets/candidatures.ts`. Écrans : liste `/pro/projets` (filtres métier et département dans l'URL), pages département `/pro/projets/departement/{code}`, page projet (compteurs par lot, bouton fixe au téléphone, projet fermé laissé en ligne), espace pro « Projets près de chez moi » avec « Mes candidatures » (modifier son mot ou se retirer tant que la fiche n'est pas envoyée au client). Admin `/admin/projets` : suivi 7 et 30 jours (part des projets où le client a contacté mise en avant), colonnes fiches par lot, état et envoi au client, filtres métier et département ; fiche projet : candidatures par lot (ordre d'arrivée), valider, modérer le message, marquer envoyée, vue, client a contacté, retirer ; « Fiches envoyées au client » et « Client relancé » (`projets/{id}.envoiClient.envoyeLe|relanceLe`), clôturer, rouvrir, prolonger de 7 jours. Mesure (avec le consentement « audience » seulement, `utm_source` repris) : `projets_liste_vue`, `projets_carte_clic`, `projet_vue`, `projet_bouton_fixe_clic`, `projet_formulaire_envoi`, `projet_fiche_creee`, `projet_candidature`. **Les sections ci-dessous décrivent l'ancien fonctionnement (propositions de devis, 5 %) : les anciennes propositions restent consultables, repliées, dans la fiche admin, en lecture seule.**

> Fait foi pour ce canal. Décision D95 (DECISIONS §8), exception à PAIEMENTS §1 limitée à ce canal. Derrière le flag `projetsGratuits` (coupé par défaut).

## 1. Principe
- L'équipe publie des **projets de travaux** venus de l'outil de plans, d'artisans partenaires ou de sa propre saisie.
- Les artisans y **proposent un devis gratuitement**. **L'équipe transmet** les propositions au client, toujours.
- À la signature, l'artisan doit **5 % du montant HT signé**, qu'il verse à la plateforme **au premier versement du client**.
- Ce canal seul : le reste du site garde « 0 % de commission ».
- L'objectif de la page, pour la plateforme : que l'artisan **s'inscrive et remplisse sa fiche**.

## 2. Données (DATABASE §5 bis)
| Chemin | Contenu | Lecture | Écriture |
|---|---|---|---|
| `projets/{id}` | numéro (≥ 1750), statut `brouillon · ouvert · cloture`, origine `plan · partenaire · equipe`, titre, description, métier (+ secondaires), points clés, ville, code postal, centre de la commune, geohash, budget min/max (centimes), délai, surface, `nbPropositions`, `datePrevue` (brouillon : date de publication choisie, reprise dans `publieLe` à la publication si elle est passée), `publieLe`, `clotureLe` | équipe (`prj`) ; page publique par le serveur, liste blanche `vuePubliqueProjet` | serveur |
| `projets/{id}/prive/client` | nom, email, téléphone (E.164), adresse, notes | équipe seulement | serveur |
| `projets/{id}/propositions/{artisanId}` | mode `devis · fichier`, `devisId`, PDF stocké, montant HT (centimes), message, statut `envoyee · transmise · retenue · non_retenue · retiree`, correspondance 0–100, signature et commission (`a_venir · due · versee`) | l'entreprise (`isOperationnel`) et l'équipe | serveur |
| `compteurs/projets` | dernier numéro attribué | personne | serveur (transaction) |
| Storage `projets/{id}/propositions/{artisanId}/devis.pdf` | PDF de la proposition | serveur (téléchargé par l'équipe) | serveur |

**Numéros.** Le premier projet porte le n° 1750, puis +1, dans une transaction sur `compteurs/projets` (`numeroSuivant`).

**Aucune donnée du client** dans `projets/{id}`. La vue publique est une liste blanche (`CHAMPS_PUBLICS_PROJET`).

## 3. Écrans
1. **Landing `/pro/projets`** (indexée).
   - Accroche : projets gratuits, à chiffrer près de chez vous ; d'où viennent les projets ; « 5 % à la signature, au premier versement du client ».
   - Liste des projets ouverts puis clôturés, filtres métier et département.
   - Boutons : « Proposer un devis » ; « Recevoir les nouveaux projets de mon secteur » (inscription sans projet).
2. **Page projet `/pro/projets/{numero}`** (indexée tant qu'il est ouvert) : fiche complète du projet, sans donnée du client, avec le bouton « Proposer mon devis ».
3. **Inscription guidée** (`/pro/inscription/zone?projet={numero}`, source `projets`).
   - Le projet est rappelé à chaque étape, avec la progression « Plus que N étapes avant d'envoyer votre proposition ».
   - Étapes : métier, code postal, email → zone → compte et entreprise (SIREN) → fiche préremplie, logo facultatif → écran de proposition.
4. **Espace pro « Projets à chiffrer »** (`/pro/projets-a-chiffrer`).
   - Projets ouverts de son secteur d'abord, et ses propositions avec leur état.
   - Proposer : un devis du module devis (rattaché au projet) ou un PDF déposé, avec un message.
   - Phrase obligatoire : « Un rendez-vous est toujours pris avec le client : votre devis n'est pas définitif tant que le chantier n'a pas été vu. »
5. **Admin `/admin/projets`**.
   - Créer et modifier un projet (coordonnées du client à part), publier, clôturer.
   - **Importer** (`/admin/projets/importer`) : lignes collées depuis un tableur, séparées par des tabulations (nom · email · téléphone · code postal · maison/appartement · surface · chauffage · statut · travaux parmi `pac, renovation-ampleur, isolation, chauffage, ventilation, solaire`). Un brouillon par ligne valide, avec un aperçu et les erreurs ligne par ligne. Origine « équipe », sans choix à faire. Le titre (`renovation-ampleur` → « Électricité, placo, peinture, sols, couverture, charpente et maçonnerie », métiers électricien, plaquiste, peintre, solier, couvreur, charpentier et maçon ; sans couverture ni charpente pour un appartement ; « Chauffage »…), la description et les métiers sont déduits des travaux (`analyserImportProjets`, `packages/core/src/projets/import.ts`). La description détaille chaque lot avec ses postes (électricité : tableau, réfection complète, mise aux normes ; placo : doublage, faux plafonds, cloisons ; peinture ; sols ; couverture ; charpente ; maçonnerie ; pompe à chaleur ; chauffage ; isolation ; solaire ; ventilation) et des surfaces **estimées** depuis la surface du logement (100 m² pour une maison, 60 m² pour un appartement si elle manque), arrondies à 5 m², avec la mention « Quantités estimées : une visite sur place est prévue ». La commune est celle du code postal, la plus peuplée. Le délai est « à définir ». Nom, email et téléphone vont seulement dans `prive/client`.
   - **Brouillons** (filtre « Brouillons ») : cases à cocher, « Appliquer la date » pour toute la sélection (aujourd'hui ou passé, un an au plus), puis « Publier la sélection » ou « Supprimer la sélection » (brouillons, projets ouverts ou clôturés, avec coordonnées client, réponses des artisans et leurs PDF ; refusé pour un projet dont une signature est suivie, à cause de la commission ; audit `adminSupprimerProjet`). Les cases et « Tout sélectionner » sont sur tous les filtres (Tous, Brouillons, Ouverts, Clôturés) ; rien n’est coché au départ. Chaque projet est audité (`adminDaterProjet`, `adminPublierProjet`) et les artisans sont prévenus à la première publication.
   - Propositions triées par correspondance ; télécharger le PDF ; « Présenter au client », « Retenue », « Non retenue ».
   - Signature (montant HT signé, commission de 5 %), premier versement (commission due), commission versée.

## 4. Règles
- **Correspondance fiche ↔ projet** (`correspondanceProjet`, 0–100) : métier 40 (secondaire 20), secteur 30, fiche complète 20, avis 10. Elle sert au tri de l'équipe, jamais à refuser une proposition.
- **Sans réponse de l'équipe 7 jours après l'envoi** (`DELAI_SANS_REPONSE_MS`) :
  - la proposition est affichée « Non retenue », avec le conseil de compléter sa fiche et de répondre aux autres projets ;
  - un email part une fois (tâche planifiée).
- **Une proposition par entreprise et par projet** : elle peut être remplacée tant qu'elle n'a pas été présentée au client.
- **Projet clôturé** : il reste affiché comme référence et ne reçoit plus de proposition.
- **Coordonnées du client** : données à l'artisan **retenu** seulement.

## 5. Emails (`notifier`)
- `projet-nouveau-secteur` : nouveau projet de son métier dans sa zone, à la publication. Préférence « Nouveaux projets à chiffrer », désactivable.
- `projet-proposition-recue` : accusé d'envoi à l'artisan.
- `projet-proposition-retenue` : l'artisan est retenu, coordonnées du client dans l'espace.
- `projet-sans-reponse` : à J+7, une seule fois.

## 6. Critères (préfixe PRJ-)
| # | Critère |
|---|---|
| PRJ-01 | La landing `/pro/projets` liste les projets publiés (ouverts d'abord, clôturés marqués « Clôturé »), sans aucune donnée du client, et annonce « 5 % à la signature » |
| PRJ-02 | La page d'un projet `/pro/projets/{numero}` montre numéro, type de travaux, secteur, budget, délai et le bouton « Proposer mon devis » ; un projet en brouillon ou inexistant répond 404 |
| PRJ-03 | « Recevoir les nouveaux projets de mon secteur » mène à l'inscription sans projet, avec le message des alertes par email |
| PRJ-04 | Inscription avec un projet : le projet est rappelé à chaque étape ; à la fin, l'artisan arrive sur l'écran de proposition de ce projet |
| PRJ-05 | Proposer avec un devis du module ou un PDF ; la phrase du rendez-vous obligatoire est visible ; un projet clôturé refuse la proposition |
| PRJ-06 | Admin : créer (numéro 1750 pour le premier), publier, clôturer ; propositions triées par correspondance ; décisions auditées |
| PRJ-07 | Sans réponse 7 jours après l'envoi : « Non retenue » dans l'espace avec les conseils de fiche ; email envoyé une fois |
| PRJ-08 | Retenue : les coordonnées du client deviennent visibles pour cet artisan seulement |
| PRJ-10 | Import : lignes collées → brouillons (données du client privées), date groupée puis publication groupée ; `publieLe` = date choisie |
| PRJ-11 | Projet confié par une entreprise : brouillon relu par l'équipe ; elle ne voit que les réponses présentées par l'équipe et choisit son partenaire (retenu, autres non retenues, projet clôturé) ; elle ne peut pas répondre à son propre projet |
| PRJ-09 | Signature : commission = 5 % du HT signé (centimes entiers), « due » au premier versement, puis « versée » |

## 7. Projets confiés par une entreprise (29/11/2026, demande du propriétaire)
- **Principe** : une entreprise inscrite confie, depuis son espace, un projet de son client hors de son métier, pour qu'on lui propose un partenaire. **Gratuit pour elle** ; seul le partenaire retenu verse 5 % du HT signé, comme tout projet du canal.
- **Dépôt** (`/pro/projets-a-chiffrer/confier`) : titre, description publiée, métier, code postal, ville, budget, surface, délai et coordonnées du client (privées). Le projet est créé en **brouillon**, origine `partenaire`, avec `deposePar` (entreprise) et `nomDeposant`. Audit `proConfierProjet`.
- **Équipe** (`/admin/projets`) : badge « Confié ». Relecture, modification et publication comme les autres projets (page publique indexée). Les réponses arrivent comme d'habitude. L'équipe filtre : « Présenter à [entreprise] » (statut `transmise`, email `projet-confie-reponse`) ou « Non retenue ». Le bouton « Retenue » n'est pas proposé : **c'est l'entreprise qui décide**.
- **Entreprise** (`/pro/projets-a-chiffrer/confies`) : état de ses projets ; seules les réponses **présentées par l'équipe** sont visibles (nom, montant HT, message, PDF par `/api/pro/projets/confies/{id}/{aid}/pdf`). « Choisir ce partenaire » : la réponse est retenue (coordonnées du client données au partenaire, email `projet-proposition-retenue`), les autres non retenues, le projet clôturé. Audit `proChoisirPartenaire`. Un seul choix par projet.
- Elle ne voit pas ses propres projets dans « Projets à chiffrer » et ne peut pas y répondre.
- Lectures sans index composé : `where('deposePar', '==', id)` puis une lecture des réponses par projet.
- Métiers secondaires : 10 au plus par projet. Le filtre « Type de travaux » de la landing propose chaque métier principal **et secondaire** des projets publiés (champ public `metiersIds`).
- Pages publiques : aucun chiffre sur les propositions reçues (ni « Soyez le premier… », ni « N propositions ») ; la carte indique « Ouvert aux devis » ou « Projet attribué ». La page d'un projet se termine par le bloc des outils gratuits compris à l'inscription (`OutilsGratuits`, sans la pastille « Sans commission »).
- **Admin** (`/admin/projets`, 30/11/2026) : onglets Brouillons · Ouverts · Clôturés · Tous avec leur nombre (Brouillons par défaut s'il y en a), recherche (n°, titre, ville), une ligne par projet ; la barre d'actions groupées (date, publier, supprimer) n'apparaît qu'avec une sélection. La fiche s'ouvre à côté avec la « prochaine étape » (relire et publier, réponses à étudier, signature à suivre), la description par lots, le client et les réponses (« Présenter », « Retenir », « Écarter »).
- **Page projet** (`/pro/projets/{numero}`, 30/11/2026) : en-tête façon plan de chantier (fond nuit quadrillé), titre propre au projet (« Maison de 120 m² à Brando · 8 corps de métier recherchés », `enteteProjet`), métiers recherchés, informations clés ; « Le chantier, lot par lot » (une tuile par lot : métier, quantité estimée, postes) ; parcours propre au projet (devis pour ce numéro, rendez-vous dans sa ville, 5 % à la signature) ; autres projets proches (même département, métier commun) ; bloc final des outils. Textes d'action : « Soumettre mon devis au client ». L'origine « Projet qualifié par notre équipe » n'est plus affichée.
- **Fourchettes de prix** (30/11/2026) : chaque lot importé porte sa fourchette HT (« Électricité · 2 400 – 4 500 € HT »), calculée avec la grille du simulateur (`docs/data/prestations-catalogue.json`, `prestations-prix-detaillees.json`) et la surface du logement ; le budget du projet est la somme des lots (`budgetImport`). Aucune mention « environ » ni « estimation » : la phrase finale rappelle la visite avant le devis définitif.
- **Clôture automatique** (30/11/2026) : à la publication (ou réouverture), `clotureAutoLe` = maintenant + 7 jours (`DUREE_PROJET_JOURS`). La page publique ferme le projet dès l'échéance ; la tâche `projetsEcheance` (toutes les heures, requête sur le seul statut) passe le statut à `cloture` avec `clotureLe` = l'échéance. Admin : « Prolonger de 7 jours » dans la barre de sélection (audit `adminProlongerProjet`), fin des réponses affichée dans la liste et la fiche.
- **Compte à rebours** : vrai (le projet se ferme à zéro) ; en grand dans l'en-tête de la page projet (« Offre ouverte aux artisans jusqu'au … », jours · heures · min · s), pas de compte à rebours sur les cartes (seulement en ouvrant le projet). Champ public `fin` ; sans échéance enregistrée (projets publiés plus tôt), l'échéance est la publication + 7 jours (`finProjet`).
- **Maison en coupe** (SVG animé, sous l'en-tête) : chaque partie concernée (toiture, charpente, murs et isolation, cloisons, peinture, sols, soubassement, tableau électrique, radiateur ; panneaux, VMC et pompe à chaleur seulement s'ils font partie du projet) passe en couleur avec un repère numéroté comme les lots ; animations coupées avec `prefers-reduced-motion`.
- **Sous le bloc final** : « Vous êtes un particulier et vous cherchez un artisan ? Faites vos plans pour recevoir des propositions » (si l'outil de plans est ouvert), puis, plus discret, « Je suis un artisan qui recherche un artisan » vers « Confier un projet ».
- **Libellés élargis et doublons (09/12/2026)** : l'import reconnaît aussi fenêtres / menuiserie (lot Fenêtres, environ une fenêtre pour 12 m², prix de la grille menuiserie avec dépose), chauffage/poêle (lot Poêle), VMC double flux, chauffe-eau solaire (CESI), pompe à chaleur en toutes lettres ; logement « immeuble » = appartement ; chauffage « feu » = bois ; accents et majuscules indifférents. Une ligne avec le même email ou le même téléphone qu'une ligne précédente est écartée (« Doublon de la ligne N »), à l'écran comme sur le serveur.
- **Recalculer les prix** (admin, barre de sélection) : regénère description et budget des projets importés plus tôt, à partir de leurs lots (`recalculerImport`) ; numéros, dates et statuts inchangés ; un projet saisi à la main est laissé tel quel (audit `adminRecalculerProjet`).
- **Page projet, 30/11/2026 (suite)** : « Le chantier, lot par lot » réunit la maison en coupe (fixe à gauche sur ordinateur) et les lots repliables à droite (numéro, métier, fourchette HT, surface, postes) ; l'ancienne section des tuiles est supprimée. Isolant dessiné dans les murs, sur le plancher des combles et sous les rampants seulement si l'isolation est au projet ; câbles seulement avec l'électricité ; rouleau de peinture seulement avec la peinture ; radiateur à colonnes. Formulaire de la page projet sans la ligne « Chantiers : tous · Modifier mes chantiers » (tous les chantiers du métier restent acceptés).
- **Maison, 30/11/2026 (fin)** : cuisine équipée, salle de bain sous les combles, chauffe-eau et réseau d'eau (plomberie), fenêtres (menuiseries), enduit de façade et climatisation, en plus des lots de l'import ; chaque partie en couleur seulement si un lot ou un métier du projet la concerne (correspondances dans `SectionMaison`). Isolant dans les murs et sous les rampants.
- **Bulles de la maison** : au survol, au focus clavier ou au toucher d'un numéro, une bulle donne le lot, son métier et sa fourchette HT (`ReperesMaison`) ; plus d'infobulle native du navigateur sur tout le dessin.
- **Compte à rebours** : un seul rappel sobre au-dessus du formulaire (« Fin de l'offre dans 03 j 05 h 59 min 30 s », date en dessous) ; plus de compte à rebours dans la partie gauche de l'en-tête. **Clôture immédiate** : toute lecture de la page projet, de la liste publique ou de l'admin clôture en base les projets échus (`cloturerSiEchus`), en plus de la tâche horaire.
- **Catalogue `/pro/projets`** (30/11/2026) : plus de landing ; en-tête court (titre, nombre de projets ouverts, trois garanties), puis les projets tout de suite avec filtres (type de travaux avec leur nombre, département, budget, tri par date ou budget). Cartes : lieu, numéro, badge « Nouveau » (moins de 48 h), titre, budget du client en avant, métiers, bouton « Soumettre mon devis ». En bas : clôturés, alertes du secteur, FAQ. Champs publics `budgetMax` et `publieMs`.
- Catalogue : la colonne des filtres défile seule au survol (hauteur de l'écran), même quand la page n'est pas en bas.
- **Espace pro « Projets à chiffrer »** (01/12/2026) : bandeau d'accueil (nombre de projets ouverts dans le secteur, garanties, accès direct), deux encarts côte à côte : « Demandes clients » (appels d'offres, 3 artisans au plus, vers `/pro/appels-d-offres`) et « Confier un projet » ; progression de la fiche (pourcentage, barre, étapes restantes) au lieu de la simple liste de conseils. Côté artisan, « appels d'offres » se dit désormais « Demandes clients ».

