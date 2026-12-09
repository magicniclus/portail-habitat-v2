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
4. **Contacter** (interrupteur allumé seulement) : un email, une relance à 5 jours, une dernière 7 jours plus tard, puis plus rien. **Vrai projet d'abord** (demande du propriétaire, 07/12/2026) : si un projet à chiffrer (PROJETS.md, canal D95) est ouvert dans le département de l'entreprise et pour l'un de ses métiers, l'email s'ouvre sur ce projet (titre, lieu, budget du client, délai, lien vers sa page publique), puis rappelle la fiche. Jamais de projet inventé, jamais deux fois le même projet à la même entreprise (`sequence.projets`), aucune donnée du client, rien tant que le flag `projetsGratuits` est coupé (les pages de projet ne sont alors pas en ligne). Sans projet réel, l'email parle de la fiche seule. « Gratuit » est toujours suivi de « 5 % seulement si le client signe » (D101).
5. **Alerter** (interrupteur allumé seulement ; demande du propriétaire, 07/12/2026) : à chaque projet à chiffrer publié, les entreprises non inscrites du même métier à moins de 50 km à vol d'oiseau reçoivent l'email `prospection-demande` (fonction `prospectionAlerter`). Les plus proches d'abord, 300 au plus par projet, une alerte par entreprise et par jour au plus, jamais deux fois le même projet, et cela continue après la séquence tant que l'entreprise ne s'est pas désabonnée, opposée, inscrite ou n'a pas fait supprimer sa fiche. Les alertes comptent dans le plafond du jour et passent par la même porte au départ. Champ `alerte {dernierLe, nombre, projets}`, compteur `alertes`, index `contact + geohash`. Ne concerne que les projets à chiffrer (page publique sans donnée du client) ; les demandes de particuliers du simulateur ne déclenchent rien (D102).
6. **Rattacher** : quand l'entreprise s'inscrit, ses fiches à revendiquer renvoient vers sa vraie fiche et elle compte dans l'objectif.
7. **Mesurer** : tableau de bord dans l'admin.

## 3. Sources (toutes gratuites, Licence Ouverte 2.0)
| Source | Apporte | Script |
|---|---|---|
| Répertoire Sirene (Insee, fichier complet) | existence, nom, adresse, activité ; 1 144 514 établissements actifs et diffusibles du bâtiment et des métiers voisins (architectes, bureaux d'études, diagnostic) | `prospection:sirene` |
| Liste des entreprises RGE (ADEME) | email, téléphone, site, qualifications ; 58 248 entreprises | `prospection:rge` |
| Historique RGE (ADEME) | coordonnées des anciennes entreprises RGE (jamais présentées comme RGE) | `prospection:rge-historique`, puis `prospection:rge --historique` |
| Annuaire public des diagnostiqueurs immobiliers certifiés (ministère chargé du logement) | email et téléphone de 12 931 diagnostiqueurs, sans SIRET : rapprochés par nom et code postal (puis département si le nom y est unique), 3 167 retrouvés ; les autres portent un nom trop différent de celui du répertoire. Conditions de réutilisation de l'annuaire à vérifier (D96) | `prospection:diagnostiqueurs` |
| API Recherche d'entreprises | fermeture et **opposition à la prospection** | `prospection:oppositions` |
| Site internet de l'entreprise (outil maison) | email des sociétés qui n'en ont dans aucune liste : le site est deviné d'après le nom, et rien n'est retenu si le SIREN ne figure pas dans ses pages. robots.txt respecté, 4 pages au plus par site, aucun moteur de recherche interrogé. Essai en Gironde sur des sociétés récentes : 5 % ; sur les 55 000 premières sociétés France entière : 1 % (estimation à terme : environ 5 000 adresses). Entrepreneurs individuels laissés de côté tant que D96 n'est pas tranchée (`--avec-ei`) | `prospection:emails-sites` |

`prospection:fusion` réunit le tout par SIRET : Sirene fait foi pour l'existence et l'identité, le RGE apporte les contacts, le site de l'entreprise complète (source `site`, dite dans l'email).

`prospection:export` écrit des tableaux lisibles avec Excel dans `.prospection/export/` (`contactables.csv` et un fichier par département). Fichiers locaux, jamais dans le dépôt.

État au 07/12/2026 : 1 144 514 établissements, 83 701 avec un email (liste RGE en cours, historique RGE, diagnostiqueurs, sites), dont 39 207 déjà vérifiés contactables ; le reste attend la fin de la vérification des oppositions.

Écartées d'office : entreprises fermées, diffusion partielle, introuvables au répertoire (pas de fiche du tout, et retrait de la fiche si l'état change après la mise en ligne), SIRET invalide.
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
- **Expéditeur à part** (voir §6 bis : serveur d'envoi maison `PROSPECTION_ENVOI_URL` et `PROSPECTION_ENVOI_JETON`, expéditeur pris sur le domaine d'envoi choisi ; `PROSPECTION_EMAIL_FROM` ne sert plus qu'en simulation), sur un domaine d'envoi distinct. Sans ces deux réglages, rien ne part.
- Désabonnement en un clic dans chaque email ; chaque email dit d'où vient l'adresse.
- Suppression de la fiche par l'entreprise depuis la page (effet immédiat, plus jamais contactée, pas recréée).

## 6. Fiches publiques et moteurs de recherche
- Fermé par défaut. Réglages : fiches par jour (5 000 au plus, quel que soit le réglage), départements ouverts, niveau proposé aux moteurs (0 aucune, 1 RGE, 2 + sociétés, 3 toutes).
- Ordre : RGE en cours de validité, puis sociétés, puis entrepreneurs individuels.
- Une fiche hors de son niveau est visible mais marquée « ne pas indexer » et absente des plans de site.
- Serveurs : page gardée en cache une semaine, plans de site une heure ; une lecture de la base par fiche et par semaine au plus.
- **Listes dans l'annuaire** : sous les artisans vérifiés, les entreprises en ligne du même métier à moins de 50 km (60 au plus, les plus proches d'abord, RGE signalé, un lien vers chaque fiche, données structurées `ItemList`), avec la mention qu'elles ne sont ni inscrites ni vérifiées. Liste complète sur `/metiers/{metier}/{ville}`. Dans l'annuaire `/artisans` (un métier + une ville), seulement pour combler une page presque vide : les 12 plus proches quand le secteur compte moins de 6 artisans inscrits, avec un lien vers la liste complète ; rien au-delà (décision du propriétaire, 07/12/2026). Pages reliées depuis `/metiers/{metier}` (« dans les grandes villes », 50 villes). Sans fiche en ligne, rien ne s'affiche.
- Une page « métier à une grande ville » sans artisan inscrit est proposée aux moteurs dès 5 entreprises listées (D103 ✅) ; ailleurs la règle d'avant reste.
- **Plan de site** : les pages « métier dans une grande ville » y entrent quand le département de la ville compte au moins 10 fiches en ligne du métier. Ce nombre vient d'un compteur tenu à la mise en ligne et au retrait (`prospectionStats/secteur-{département}`, champ `enLigne`) : une quarantaine de lectures par heure au plus, aucune relecture des fiches. Le compteur est une approximation (il ne bouge pas quand une entreprise ferme ou s'inscrit) ; c'est la page elle-même qui décide de son indexation.
- Pas de pagination : la liste montre les 60 entreprises les plus proches. Des pages 2, 3… presque identiques coûteraient des lectures et seraient vues comme du contenu dupliqué ; les communes voisines ont leur propre page.
- Coût : liste gardée un jour en cache par métier et par zone d'environ 5 km ; index `metiers + publication.etat + geohash`.
- Vérifié à l'écran le 07/12/2026 sur une base de test séparée (4 000 entreprises de Gironde) : annuaire, page métier × ville, page métier, fiche.

## 6 bis. Domaines d'envoi (outil maison, D97)
- Le propriétaire ajoute autant de **noms de domaine d'envoi** qu'il veut (collection `domainesEnvoi`). Chacun a son expéditeur, son plafond, ses signatures (SPF, DKIM, DMARC) et sa propre réputation. Un domaine déjà utilisé par les emails du site est refusé.
- **Mise en réputation par domaine** : 50 emails le premier jour, puis 100, 150, 250, 400, 600, 800, 1 000, 1 500, 2 000, sans dépasser le plafond réglé. Aucun envoi tant que les trois signatures ne sont pas vérifiées et que le domaine n'est pas démarré ; redémarrer ne remet pas la montée à zéro.
- **Répartition** : chaque email part du domaine qui a le plus de marge aujourd'hui (`reserverEnvoiDomaine`, en transaction).
- **Pause automatique d'un seul domaine** : mêmes seuils que l'arrêt général (rebonds, plaintes sur 7 jours, en absolu sur un petit volume). Les autres domaines continuent ; le propriétaire lève la pause.
- Logique pure : `packages/core/src/prospection/domainesEnvoi.ts` ; base : `packages/firebase/src/serveur/prospection/domaines.ts`.
- **Branché à l'envoi** : à chaque départ, une place est réservée sur le domaine choisi (avant le plafond général), l'email part de l'expéditeur de ce domaine, et le domaine est noté sur l'email (`domaineEnvoi`) pour que ses rebonds et plaintes comptent pour lui. Aucun domaine prêt = l'email est annulé et l'étape remise dans la file.
- **Serveur d'envoi maison** : `serveurEnvoi` appelle `POST {PROSPECTION_ENVOI_URL}/envoyer` avec le jeton `PROSPECTION_ENVOI_JETON` (remplace `PROSPECTION_RESEND_API_KEY`). En simulation (émulateur), la boîte de capture locale sert et rien ne part. Le vrai serveur n'est pas construit.
- **Écran d'administration** (`/admin/prospection`, section « Domaines d'envoi ») : un domaine par carte avec son état (DNS à vérifier, prêt à démarrer, en montée, actif, en pause, pause automatique), ses signatures SPF/DKIM/DMARC, ses compteurs du jour et des 7 derniers jours, et les trois enregistrements TXT à copier chez le registraire. Gestes : ajouter, **vérifier le DNS** (lecture réelle du DNS public, aucun envoi), démarrer, mettre en pause ou reprendre, changer le plafond, lever une pause automatique. Chaque geste est audité avec son motif.
- **Permissions** : ajouter, vérifier et régler le plafond = `conversion.configurer` ; mettre en pause ou reprendre = `conversion.piloter` ; **démarrer la mise en réputation et lever une pause automatique = `prospection.lancer` (propriétaire seulement)**. Chaque action ne garde que son propre champ.
- Vérifié à l'écran le 08/12/2026 sur une base de test séparée : ajout d'un domaine fictif, affichage des enregistrements, vérification du DNS, trace d'audit.
- **Serveur d'envoi construit (09/12/2026)** : `apps/envoi` (Node 22, `nodemailer` pour la signature DKIM, Postfix pour la remise et les nouvelles tentatives, Caddy pour le HTTPS). `POST /envoyer` (jeton) : refuse un domaine sans clé DKIM (jamais d'email non signé), adresse de retour `rebond+{id}@domaine`, en-têtes `Message-ID` et `X-Envoi-Id` portant l'identifiant, au plus 2 connexions et 1 email par seconde vers un même destinataire. Retours : Postfix remet les avis de non-remise et les rapports de signalement à `dist/retours.js`, qui transmet au site un rebond définitif (`Action: failed`) ou une plainte (`Feedback-Type: abuse`) ; retards et réponses automatiques ignorés. Côté site : `POST /api/prospection/retours` (même jeton `PROSPECTION_ENVOI_JETON`, fermée sans lui) → `appliquerEvenement` (séquence arrêtée, compteur du domaine, liste de blocage).
- **Installation** : louer une machine Ubuntu 24.04 qui autorise le port 25 sortant (Hetzner après demande, OVH ; jamais Google Cloud), créer l'enregistrement A `envoi.<domaine>`, copier `apps/envoi/dist` dans `/opt/envoi/dist` (`pnpm --filter @ph/envoi build`), puis `installation/installer.sh envoi.<domaine> https://www.portailtravaux.fr <email du propriétaire>` et `installation/ajouter-domaine.sh <domaine>` par domaine d'envoi : il affiche les enregistrements A, MX, SPF, DKIM et DMARC à créer et le DNS inverse à régler chez l'hébergeur. Variables à poser : `PROSPECTION_ENVOI_URL` (Functions) et `PROSPECTION_ENVOI_JETON` (Functions et Vercel).
- **Montée progressive et ordre des premiers contacts** : la montée par domaine reste celle ci-dessus ; pour commencer par les entreprises les moins intéressantes (demande du propriétaire, 09/12/2026), régler la **cible des premiers contacts** (départements et métiers secondaires d'abord), puis l'élargir une fois la réputation établie.

## 7. Points ouverts (à trancher par le propriétaire, voir DECISIONS §9)
- D96 : validation juridique de la prospection par email (adresses personnelles du type gmail, entrepreneurs individuels, mentions).
- D97 ✅ : outil d'envoi maison (pas de Resend pour la prospection) ; reste à construire : domaine d'envoi à part, SPF/DKIM/DMARC, serveur d'envoi, retours en erreur.
- D98 : SMS « une demande près de chez vous » aux entreprises non inscrites (coût et cadre légal).
- D99 ✅ : France entière dès le départ ; la montée progressive porte sur le volume par jour.
- Relecture sécurité du 07/12/2026, à décider : la permission `conversion.configurer` suffit pour monter le plafond du jour (jusqu'à 20 000), couper la montée progressive et ouvrir la mise en ligne des fiches ; faut-il réserver ces réglages au propriétaire ? Le nom d'un entrepreneur individuel apparaît dans l'adresse de sa fiche (D96).

## 8. Reste à faire
- Charger la liste complète en base de test et mesurer le coût réel.
- Oppositions à la prospection : seules les entreprises avec un email sont vérifiées (`prospection:fusion` écrit `entreprises-emails.jsonl`, puis `prospection:verifier .prospection/entreprises-emails.jsonl` → `verification-emails.jsonl`) ; le passage sur toutes les entreprises (`--tous`, une trentaine d'heures) est abandonné : l'opposition ne sert qu'à décider d'un envoi.
- Recherche d'emails sur les sites, France entière : en cours (`prospection:emails-sites`, une trentaine d'heures, reprise possible) ; puis `prospection:fusion`.
- Architectes : 2 503 emails seulement sur 38 836 (aucune liste publique avec email trouvée ; la recherche sur les sites en apportera une partie).
- Parcours Playwright de la fiche à revendiquer.
- Compteur des alertes dans le tableau de bord ; parcours Playwright des listes de l'annuaire.

## 6 ter. Séquence éditable (admin › Prospection › Séquence)

- La séquence (un email, puis relances) n'est plus figée : 1 à 6 étapes, un modèle d'email par étape, un délai de 2 à 60 jours entre deux étapes (aucun après la dernière). Réglée par `conversion.configurer`, avec motif et audit (`adminSequenceProspection`).
- Stockée dans le champ optionnel `sequence` de `config/prospection` (ajout au modèle de données, voir DATABASE). Absente ou abîmée : la séquence du code s'applique (`ETAPES_PROSPECTION`).
- Les entreprises en cours passent aux nouvelles étapes au prochain passage. L'interrupteur des envois n'est jamais touché par cet écran.
## 6 quater. Éditeur d'emails (admin › Prospection › Emails)

- Les trois emails de la séquence se modifient par **blocs** (titre, sous-titre, texte, bouton, image, encadré, petit texte, séparateur), avec **couleurs** (liseré et bouton, contraste AA vérifié), objet, texte d'aperçu et **aperçu en direct** (ordinateur, mobile). Jamais de HTML saisi.
- **Variables** : {{nom}}, {{metier}}, {{ville}}, {{lien}}. Un bouton vers {{lien}} est obligatoire (reprise et suppression de la fiche).
- **Règles contrôlées avant enregistrement** (`controlerModeleEmail`) : pas de « lead », pas d'« abonnement », pas de prix, « gratuit » à côté de « devis » toujours avec « 5 % seulement si le client signe » (D95), images en https avec texte alternatif.
- **Mentions légales non modifiables** : l'origine de l'adresse, le désabonnement en un clic et l'éditeur sont ajoutés à l'envoi.
- Stockés dans `modelesEmailProspection/{nom}` (ajout au modèle de données). Absent ou invalide : le modèle du code s'applique. Un email modifié ne parle jamais d'un projet réel (non vérifiable) : le bloc « projet ouvert » reste réservé aux modèles du code.
- **IA** (Haiku 5.5, `conversion.configurer`) : propose une version à partir d'une consigne ; la proposition passe les mêmes contrôles, n'est jamais enregistrée ni envoyée. Limite quotidienne propre à l'IA : à ajouter (voir COUTS).
- Images : adresse https saisie à la main pour l'instant ; l'envoi d'images vers le stockage reste à faire.
- Reste : créer de nouveaux emails (au-delà des trois étapes), qui demande d'ajouter des modèles au catalogue de notifications.

## 6 quinquies. Séquence « un produit par mois » (proposée, jamais activée seule)

- Deux emails « produit » s'ajoutent aux trois de la séquence : `prospection-site` (site internet gratuit : adresse en portailtravaux.fr, pages, éditeur, modèles) et `prospection-devis` (devis et factures gratuits, mentions obligatoires vérifiées, PDF). Textes limités à ce que DATABASE §8 bis et SITE_INTERNET §1 décrivent ; aucun prix.
- Bouton « Charger un produit par mois » dans l'onglet Séquence : fiche (J0) → relance (J7) → site (J37) → devis et factures (J67) → dernier message (J88). À relire puis enregistrer ; les envois restent sur arrêt.
- **But : l'inscription gratuite.** Les offres payantes ne sont jamais vendues avant l'inscription (aucun prix) : elles restent dans les séquences des inscrits (CONVERSION S4 à S6).
- **À valider par le propriétaire** : cinq emails sur trois mois à une entreprise qui n'a pas répondu dépassent le rythme prévu à l'origine (un email, deux relances) ; D96 (avis du juriste sur la prospection) reste ⏳.

## 6 sexies. Statistiques par email et essai (admin › Prospection › Emails)

- **Par email** : `prospectionStats/total.parModele.{modèle}` cumule partis, délivrés, ouverts, clics, erreurs et spam. Un email est compté une seule fois au départ (`reserveProspection`) et une seule fois par type de retour. Affiché sur chaque carte de l'onglet Emails (ouvertures indicatives, erreurs et spam avec pastille de santé). Aucun chiffre avant le premier envoi.
- **« M'envoyer un essai »** : envoie l'email tel qu'il est à l'écran (couleurs, blocs, mention d'origine) **à l'adresse de la personne connectée, jamais à une entreprise**, par `notifier()` avec le modèle `prospection-essai` (catégorie transactionnelle : indépendant de l'interrupteur des envois, hors statistiques et hors séquence). Objet préfixé « [Essai] ». Contrôles de contenu identiques à l'enregistrement ; 20 essais par heure au plus ; audit `adminEssaiEmailProspection`.
- Avant le serveur d'envoi maison, un essai reste en file tant qu'aucun fournisseur n'est configuré.

## 6 septies. Conditions entre étapes et test A/B de l’objet

- **Condition d’une étape** (à partir de la 2ᵉ) : « toujours », ou selon que l’email précédent a été ouvert / cliqué. Si la condition n’est pas remplie, l’étape est sautée et son délai s’écoule quand même. Les clics sont fiables ; les ouvertures sont indicatives (protection de confidentialité d’Apple).
- **Test A/B** : un objet B facultatif par email ; la moitié des entreprises (répartition stable par fiche) le reçoit. Les chiffres de B sont comptés à part (`parModele.{modèle}:B`), A = total − B. Pas de conclusion avant 100 envois par version ; comparer les clics.
- Aucun envoi réel : tout reste derrière l’interrupteur, livré sur arrêt.

## 6 octies. Segments : cibler par département et par métier

- Réglage dans admin › Prospection › Séquence, « Qui contacter en premier ? » : numéros de départements (séparés par des virgules) et métiers cochés. Vide = toute la France, tous les métiers (D99). Département ET métier doivent correspondre ; un seul métier commun suffit.
- Stocké dans `config/prospection.cible` (`{ departements, metiers }`), écrit avec la séquence, motif obligatoire, audité.
- La cible ne vise que les **nouveaux premiers contacts** : une entreprise déjà contactée finit sa séquence. Le filtre se fait à la lecture de la file (pages de 400, 10 pages au plus par passage), sans nouvel index.
- Logique pure : `packages/core/src/prospection/segment.ts` (`dansCible`, `lireDepartements`).

## 6 nonies. Images des emails (envoi depuis l’ordinateur)

- Bloc « Image » de l’éditeur : bouton d’envoi de fichier (JPEG ou PNG) en plus de l’adresse https. Le navigateur réduit l’image (1 200 px de large, JPEG, 600 Ko au plus) avant l’envoi.
- Le serveur (action `adminImageEmailProspection`, permission `conversion.configurer`, audit) relit les octets : seuls JPEG et PNG passent, jamais de SVG ; le type annoncé n’est pas cru. Nom tiré du contenu : `prospection/images/{empreinte}.jpg|png`.
- Règle Storage : lecture publique (les boîtes mail doivent afficher l’image), écriture refusée depuis les navigateurs (serveur seulement) ; couverte par `storage.test.ts`.

## 6 decies. Écrans façon Lemlist : campagne, entreprises, rapports

- **Séquence** : « Début de la séquence » (cible), cartes d’étapes reliées par des « + », réglages de l’étape et éditeur d’email à droite.
- **Entreprises** : liste filtrable (département, métier, état) avec l’état (à contacter, en séquence, terminée, fiche reprise, retirée, non contactable), l’étape atteinte et le prochain email. Jamais d’email ni de téléphone dans cette liste. `lireEtat`, `etatEntreprise` : `packages/core/src/prospection/etatEntreprise.ts`.
- **Rapports** : période de 7, 14, 30 ou 90 jours, tuiles (envoyés, délivrés, ouverts, clics, erreurs, spam), barres par jour, détail par email avec objets A et B.
- **Réponses** : grisé tant que le serveur d’envoi maison (D97) n’existe pas : la détection des réponses en dépend.
