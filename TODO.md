# TODO — 100 000 Médecins

Liste des idées et fonctionnalités à implémenter, mise à jour au fil des sessions.

---

## URGENT

_(rien en cours)_

---

## En cours

### Annuaire mutualisé — tranches 1, 2a et 2b faites (éteint en prod) ; essais de David et 2b-bis en attente (posé le 2026-10-06)

**Contexte** : chantier préparé dans le dépôt messagerie (`docs/annuaire-mutualise.md`, `annuaire-surspecialites.md`, `annuaire-cgu-confidentialite.md`). Plan de la tranche 1 validé par David le 06/10 : fiche dans Mon compte, invisible des autres ; administration des intitulés proposés ; suppression de compte étendue.

**Décisions** :
- Tables : `identites_psc` (preuve PSC écrite seulement par le callback, avec `code_profession`), `fiches_annuaire`, `fiches_annuaire_portables` (portable à part, jamais lisible directement par les autres), `intitules`, `fiches_intitules` ; GRANT explicites + RLS sur chacune.
- `psc-callback` et `merge.ts` modifiés, en plus de `account.ts` et `admin-users.ts`.
- Annuaire derrière un **interrupteur** plutôt qu'une branche longue (accord du 06/10) : travail directement sur `dev`. Interrupteur `annuaire_actif` dans `app_settings`, piloté depuis l'admin (ligne absente = éteint) ; pour les essais, `ANNUAIRE_FORCER_ACTIF=true` dans `.env.local` de chaque poste (jamais chez Vercel en Production).
- Sur le site : **médecins seulement**. Les autres professions pourront plus tard remplir leur fiche par l'application, stockée chez nous, sans accès par le site → adapter le jour J les CGU et la charte, qui disent « tous les professionnels connectés par PSC ».
- Catalogue, question 1 : pas de pratiques non conventionnelles **sauf « Hypnose médicale »**. Retirés : acupuncture, homéopathie, mésothérapie, médecine manuelle-ostéopathie (à rajouter si des médecins le demandent).
- Catalogue, question 2 : la rubrique s'appelle **« Compétences »** (pas « Surspécialités »), sans case « diplôme obtenu » ; mention « déclarées par le médecin, non vérifiées ». En base : `intitules.type = 'competence'`. Le jour J, remplacer « surspécialités » par « compétences » dans les CGU et la charte préparées.
- Catalogue, question 3 : niveau de détail **tel quel** (titres officiels + pratiques courantes déjà listées) ; les spécialistes compléteront par des propositions. **Combler** les 4 spécialités chirurgicales presque vides (neurochirurgie, chirurgie plastique, vasculaire, cardiaque et thoracique) : une dizaine d'intitulés.
- Catalogue, question 4 : ordre **alphabétique**, plafond de sécurité **20** compétences par médecin, nature (FST, capacité…) **ni affichée ni stockée**. Pas de redite avec la spécialité RPPS : un intitulé équivalent à la spécialité RPPS du médecin (DES ou option de DES) lui est **masqué** (colonne `intitules.specialites_sm`) ; la recherche du confrère porte sur la spécialité **et** les compétences.
- **Compétences et pathologies fusionnées** (06/10) : une seule liste « Compétences » (techniques, domaines, pathologies), `type = 'competence'` ; les « conditions d'exercice » (domicile, téléconsultation, secteur, langues…) viendront plus tard, `type = 'condition'`. Saisie et recherche par **champ de recherche** (libellé + synonymes, sans accents), pas de liste déroulante ; champ vide → compétences de la rubrique du médecin. Catalogue de départ : les 10 pathologies d'exemple, en synonymes quand une compétence les couvre déjà.
- Catalogue, question 5 : **David valide seul** dans `/admin/intitules` — Accepter, Reformuler, Fusionner comme synonyme, Refuser (refus = proposition supprimée). Chaque proposition apparaît dans le flux Activité et le résumé hebdomadaire. Côté médecin : badge « en attente » ; refusée → la pastille disparaît ; fusionnée → devient la compétence existante.

**Fait (tranche 1, en production mais éteinte)** : 5 tables + RLS ; catalogue (212 compétences, retouches dans `/admin/intitules?onglet=catalogue`) ; interrupteur (admin › Paramètres) ; preuve PSC écrite par le callback ; page « Ma fiche annuaire » ; administration des propositions ; suppression et fusion de compte ; étanchéité vérifiée ; essai réel de David (PSC BAS). Référence : `docs/2026-10-07-annuaire-tranche-1.md`.

**Tranche 2 — décisions du 08/10** : champs déclarés ville / code postal, adresse MSSanté, téléphone du cabinet ; portable 10 / jour / lecteur ; page `/annuaire` depuis Mon compte ; lecteurs = médecins avec preuve PSC, sans réciprocité ; recherche par localisation comme dans l'application ; **une seule chaîne de données ANS** pour l'application et le site. Proposition de synchronisation : `docs/2026-10-08-annuaire-tranche-2.md` — validée le 08/10 (localisation : ville saisie ou celle de sa fiche, sinon géolocalisation proposée ; script commun dans le dépôt messagerie ; ordre 2a puis 2b). Le jour J, ajouter à la charte : la ville saisie dans la recherche est envoyée au géocodeur de l'IGN.

**Tranche 2a (08/10)** : migration en base + code faits (`/annuaire`, fiche d'un confrère, portable plafonné, carte, coordonnées déclarées, Analytics exclu, purge du journal). Fusionnée dans `main` (éteinte) le 08/10 avec `b5c7764`. **Reste : essai réel par David** (deux identités PSC pour le plafond et le journal).

**Tranche 2b (08/10)** : tables `ans_*` + `annuaire_oppositions`, premier import (199 293 médecins, extraction du 04/10), recherche et fiches sur l'ANS, marqueur au cabinet, propositions dans Ma fiche, onglet Oppositions, recherche accélérée (2b-bis, mesurée). Fusionnée dans `main` (éteinte) le 08/10 avec `6002f31`.
- [ ] **David** : essai sur dev.100000medecins.org — recherche par nom, spécialité, compétence ; « Autour de moi » et rayons ; carte (marqueurs aux cabinets) ; fiche d'un confrère sans fiche (carte ANS seule) ; Ma fiche → « Utiliser » un lieu et une MSSanté ; onglet Oppositions (ajouter puis retirer un RPPS de test).
- [ ] **Messagerie** : exclure `annuaire_oppositions` de `annuaire.db` (base de l'application) ; import mensuel côté site : `npx tsx scripts/annuaire-import-ans.ts --execute` après reconstruction de la base (dernier import : 10/10, extraction ANS du 09/10).

**Tranche 3 — raccordement de l'application (10/10)** : décisions de David (identification par jeton PSC vérifié par le site, fiches téléchargées à chaque connexion, modification de sa fiche dans l'application, médecins seulement). Étapes 1 à 3 faites le 10/10 (annuaire rangé par RPPS, module serveur commun, adresses `/api/annuaire/app/…`, anciennes colonnes retirées ; essais 27/27 et 14/14), en production (éteint). Doc et contrat d'échange : `docs/2026-10-10-annuaire-tranche-3.md`.
- [ ] **David** : essai sur dev — Ma fiche (enregistrer, proposer une compétence), `/annuaire` (sa fiche visible, portable), admin Annuaire.
- [x] ~~Essai avec un vrai jeton PSC de l'application sur `POST /api/annuaire/app/session` (dev)~~ ✅ 10/10 : refusé à 14:36 (client PSC du relais distinct de celui du site en production), corrigé, session ouverte à 17:15 ; `userinfo` rend RPPS, profession et spécialité (lu dans `identites_psc`).
- [ ] **À décider (David), avant l'ouverture** : refuser l'annuaire quand PSC ne rend pas la profession. Aujourd'hui seule une profession présente et différente de `10` est refusée, et c'est un choix voulu, identique à trois endroits : connexion PSC au site (`psc-callback`, « ne bloquer que si PSC fournit explicitement un code différent »), annuaire du site (fonction SQL `annuaire_lecteur_autorise`, `coalesce(code_profession, '10')`), application (`app-session.ts`). **Ne pas durcir l'application seule** : le faire pour l'annuaire entier (application + fonction SQL, donc une migration), sans toucher à la connexion au site. Fréquence d'une profession absente inconnue (la profession n'est gardée que dans `identites_psc`, 1 ligne).
- [x] ~~Vérifier `GET /api/annuaire/app/ma-fiche` avec un vrai jeton : champ `specialite_code` ajouté le 10/10 (demande de l'application)~~ ✅ lu par l'application sur dev (`SM53`), rapporté le 11/10.
- [ ] **David** : sur dev, `/annuaire` → spécialité « Psychiatrie option enfant et adolescent » : une seule entrée dans la liste, 419 médecins France entière (SM43 + SM92). À emporter dans `main` avec le prochain report (annuaire éteint en production).
- [ ] **Messagerie** : session au site après chaque validation PSC, téléchargement des fiches, fiche d'un confrère (badge, contact préféré, compétences, portable), recherche par compétence, écran « Ma fiche » — selon le contrat d'échange.

**« Accepte de nouveaux patients » — généralistes (demande du 15/10)** : question dans Ma fiche (comme médecin traitant ; oui / non / non renseigné ; date remise au jour à chaque enregistrement qui contient la réponse), mention sur la fiche d'un confrère (« oui » et « non », avec la date), filtre dans la recherche, deux champs de plus dans le contrat de l'application (ajout rétrocompatible). Généralistes = spécialité PSC SM26, SM53, SM54. Voir CHANGELOG du 15/10.
- [x] ~~Étape 1 : colonnes `fiches_annuaire.nouveaux_patients` / `nouveaux_patients_le`~~ ✅ 15/10 (migration lancée par David, constat fait, types régénérés).
- [x] ~~**David** : `PUT /ma-fiche` d'un non-généraliste qui envoie la réponse → ignoré ou refusé ?~~ ✅ 15/10 : ignoré.
- [x] ~~Étape 2 : serveur commun et adresses de l'application, contrat dans `docs/2026-10-10-annuaire-tranche-3.md`~~ ✅ 15/10 (essai local 28 / 28).
- [x] ~~Étape 3 : la question dans Ma fiche (site)~~ ✅ 15/10 (navigateur 17 / 17).
- [x] ~~Étape 4 : migration des fonctions `annuaire_filtres` / `rechercher` / `compter` / `fiche`~~ ✅ 16/10 (lancée par David, constat fait, essai 27 / 27, types régénérés).
- [x] ~~Étape 5 : mention sur la fiche d'un confrère et filtre dans la recherche (site)~~ ✅ 16/10 (navigateur 18 / 18).
- [x] ~~**David** : essai sur dev.100000medecins.org — Ma fiche annuaire, `/annuaire` (case, fiche d'un confrère)~~ ✅ 16/10 (« c'est bon »).
- [x] ~~À emporter dans `main` au prochain report de l'annuaire~~ ✅ 13/11 avec `2c9abe0` (éteint en production).
- [ ] **Jour J, CGU et charte** (textes préparés dans le dépôt messagerie) : remplacer « vos disponibilités » (champ qui n'existe pas) par la réponse sur les nouveaux patients dans CGU art. 4 bis « Votre fiche », charte « Données traitées » et « Ce qui est visible » ; l'ajouter aux déclarations non vérifiées (CGU art. 5).
- [x] ~~**Messagerie** : poser la question dans « Ma fiche » si `nouveaux_patients_possible`, l'afficher sur la fiche d'un confrère, filtre — selon le contrat~~ ✅ 16/10 : fait et essayé par David contre dev (rapporté par la session messagerie) ; en base, la vraie fiche enregistrée par l'application à 15 h 18, réponse finale « non renseigné ».

**Application ouverte à toutes les professions de santé (17/11)** : décisions de David (fiches vues de tous les professionnels connectés, « Ma fiche » depuis l'application, site toujours réservé aux médecins, fiches déjà publiées gardées, catalogue par profession). Migration, code `6c0211b` sur `dev`, catalogue versé (330 compétences). Voir CHANGELOG du 17/11 et l'« Ajout du 17/11 » de `docs/2026-10-10-annuaire-tranche-3.md`.
- [ ] **Messagerie** : essai de l'application contre `dev` (infirmière, kiné… : session, « Ma fiche » limitée à sa profession, fiches avec `code_profession`) ; signaler toute différence avec le faux site (`lot8/faux_site.py`).
- [ ] **David** : relire le catalogue versé dans `/admin/intitules?onglet=catalogue` (filtre par profession). Points à regarder : les 37 compétences partagées gardent leur rubrique de médecin (ex. « Suivi de grossesse » dans « Médecine générale » pour les sages-femmes) ; 24 synonymes en double entre compétences des médecins, antérieurs au 17/11 (liste dans la sortie du script).
- [x] ~~À emporter dans `main` au prochain report de l'annuaire, sur le « go » de David~~ ✅ 19/11 : `a85e7a0` (annuaire toujours éteint en production).
- [ ] **CGU et charte** (avec David, puis relecture de la juriste, sans réponse au 19/11) : version revue le 19/11, `docs/annuaire-textes/` (remplace les brouillons du 05/10 du dépôt messagerie) ; note `docs/2026-11-19-annuaire-cgu-charte.md`. **David** : 4 points à trancher (identité PSC 36 mois, carte sans masquage, sauvegardes 12 mois, règles d'usage dans l'application). Avant de coller : programmer masquage 24 / effacement 36 mois et sauvegardes 12 mois. Aucun texte de l'annuaire n'est encore publié sur le site.
- Note : une identité sans profession chez PSC compte comme médecin (catalogue des médecins dans « Ma fiche ») ; l'item « refuser quand PSC ne rend pas la profession » ci-dessus ne porte plus que sur ce cas.

**Suite (à décider avec David)** :
- **Avant l'ouverture** : sauvegardes limitées à 12 mois ; CGU et charte (item ci-dessous, avec « médecins seulement » et « compétences ») ; la preuve PSC n'est écrite qu'annuaire allumé → chaque médecin devra se reconnecter une fois par PSC (ou backfill à étudier) ; fiche masquée à 24 mois sans connexion, effacée à 36 (`identites_psc.derniere_connexion_psc` est là pour ça).

### Relire les pages légales (posé le 2026-09-30)

**Contexte** : mentions légales créées, charte de confidentialité réécrite, charte de transparence remise sur sa version à jour (Next.js, code sur GitHub), qui avait été enregistrée par erreur dans `/rgpd` le 31/03. Rédaction Claude à partir du code et de la base, **pas un avis juridique**.

**À faire (David)** : relire en ligne `/mentions-legales`, `/rgpd` (Charte de confidentialité et cookies), `/cgu` et `/transparence`, et corriger via `/admin/pages` si besoin. Points repérés au passage :
- `/transparence` : « La première version **de 2001 à 2025** » (2021 ?) ; la liste annonce 5 axes dont « Déclarations publiques d'intérêts des représentants », sans section correspondante ; « aucune société tierce n'y a eu accès » à nuancer (Supabase héberge la base) ;
- `/cgu` art. 4 : « l'authentification s'effectue via Pro Santé Connect » alors que la connexion email / mot de passe existe aussi.

### ⏰ Le 2026-10-05 — Vérifier le premier lot automatique de sujets d'articles (posé le 2026-10-01)

**Contexte** : la génération de sujets passe en sorties structurées depuis le 2026-10-01 (fin du « JSON invalide »). Le cron hebdo `proposer-sujets-articles` n'a encore jamais tourné en prod ; premier passage lundi 5/10 à 9h15. La branche « actu » (avec recherche Tavily) n'a pas été testée en réel.

**À vérifier** : un lot de 3 sujets apparaît dans `/admin/blog`, l'email de notification est arrivé à `contact@`, et les sujets « actu » ont **des sources** (elles étaient toutes vides avant le fix). En cas d'échec, les logs Vercel `[ai:propositions-sujets]` donnent `stop_reason`, tokens, début et fin de la réponse. On peut aussi tester avant lundi via « Regénérer ».

### ⏰ Le 2026-10-07 — Lire l'entonnoir `/completer-profil` (posé le 2026-09-23)

**Contexte** : ~2/3 des inscrits PSC ne laissent jamais leur email (PSC ne le fournit pas → compte en `psc-{rpps}@psc.sante.fr`, et sans email on ne peut pas les relancer). Taux de complétion : ~12 % avant la refonte du 17/06, ~55 % juste après, redescendu à ~20-35 % depuis août. Pour 97 % d'entre eux l'écran n'a **déjà qu'un seul champ** (l'email, obligatoire) → ce n'est pas un problème de formulaire trop long.

**Livré le 2026-09-23** : mesure étape par étape dans `psc_session_events` (`completer_view` → `completer_email_input` → `completer_submit` → `completer_success`/`fusion`/`error`, reliées par `correlation_id` = une visite) + les 4 choix de notifications affichés sur l'écran pour donner une raison de laisser l'email.

**À faire** : demander à Claude la requête d'entonnoir, puis décider :
- beaucoup de `view` sans `email_input` → ils partent sans rien toucher : travailler l'accroche (bénéfice), pas la contrainte ;
- des `email_input` sans `submit` → friction à la saisie ;
- des `completer_error` → bug à corriger ;
- comparer le taux de complétion avant/après l'ajout des choix de notifications, et lire les choix faits (détail de `completer_success`).

### Réseaux sociaux et accès de la community manager — opérationnel ; reste la programmation (posé le 2026-10-08)

**Contexte** : accès « contenus » à l'admin, posts réseaux en base, panneau sur les articles et les vidéos (CHANGELOG des 08 et 09/10). **Validé de bout en bout le 10/10** sur LinkedIn, Facebook et Instagram.

**À faire (David)** :
- ~~**Make, branche LinkedIn** : « Create a Company Image Post » en Upload by link~~ ✅ fait par David le 09/10 : post LinkedIn arrivé **avec sa photo** (article Pro Santé Connect, `posts_reseaux` « envoye », sans lien localhost).
- ~~**Supprimer sur LinkedIn le post d'essai du 08/10**~~ ✅ supprimé par David le 09/10.
- ~~**Facebook et Instagram** : premier envoi avec le nouveau panneau~~ ✅ « fonctionne parfaitement » (David, 10/10).
- ~~**Vercel** : variable `ADMIN_CONTENU_PASSWORD`~~ ✅ fait et testé par David le 09/10.

**Programmation des posts — ✅ active et validée (2026-10-10)** : `pg_cron` + `pg_net` activées par David, tâche `envoyer-posts-reseaux` (toutes les 5 min, secret `cron_secret` dans Vault), variable Vercel `POSTS_PROGRAMMATION_ACTIVE=true`. Premier post programmé (Facebook, 13 h 10) transmis à Make à 13:10:03. La tâche ne touche que `posts_reseaux`, aucun email. **Arrêt** : `select cron.unschedule('envoyer-posts-reseaux');` + retirer la variable.

### Vidéo native sur les réseaux — en production depuis le 2026-10-12 ; reste l'essai d'un post programmé (posé le 2026-10-08)

**Fait (CHANGELOG du 10/10)** : Supabase Pro, bucket privé `videos-reseaux`, table `videos_fichiers`, colonne `posts_reseaux.media`, dépôt des deux fichiers dans le panneau « Publier sur les réseaux » d'une vidéo, choix image / vidéo par post, envoi de `media` et `video_url` à Make, effacement automatique des fichiers. **En production depuis le 12/10** (`c1308f1`, code vidéo seul reporté sur `main`).

**Décisions de David (10/10)** :
- **Aucun fichier ne passe par Make** (pas de formule Make payante : Free limite un fichier à 5 Mo, Core à 100 Mo, et les vidéos font 2-3 min, soit ~100-200 Mo).
- **Instagram** : Reel avec le fichier **vertical** ; **Facebook** : vidéo avec le fichier **horizontal**. Les deux réseaux téléchargent eux-mêmes le fichier à l'adresse transmise : Make ne transmet que l'adresse.
- **YouTube** : dépôt **à la main** dans YouTube Studio, en **public**, puis lien collé dans l'admin (existant). Pas d'envoi automatique (une vidéo envoyée par un projet Google non audité reste privée).
- **LinkedIn** : post avec lien YouTube + vignette (existant) ; vidéo déposée à la main pour les plus importantes.
- **Hébergement du fichier le temps de la publication : Supabase Pro** (25 $/mois ; apporte aussi les sauvegardes quotidiennes). La lecture sur le site reste YouTube.
- **n8n sur le Synology écarté** : en auto-hébergé, il faut ses propres applications développeur, chacune soumise à validation (LinkedIn Community Management, App Review Meta, audit Google), plus un NAS exposé à internet.

**Essai réel du 12/10 (David, depuis `dev`)** : vidéo « Introduction », fichiers de 141 Mo (vertical) et 152 Mo (horizontal) ; Reel Instagram et vidéo Facebook publiés, « fonctionne parfaitement ». Facebook affiche « Publié par Make » : mention d'attribution que seuls les gestionnaires de la page voient d'après les éditeurs d'outils de publication (pas de source Meta), non retirable ; David l'accepte.

**Reste (David)** : programmer un post en vidéo depuis la production et vérifier qu'il part à l'heure en vidéo ; ouvrir le panneau avec l'accès « contenus » de la community manager ; relire le tutoriel (ajouter une ligne sur « Publié par Make » si souhaité).

**Make — état au 2026-10-11** (captures de David) : champs `media` et `video_url` détectés par le webhook (« Detect new values », nouveau nom de « Redetermine data structure », avec un envoi neutre de Claude) ; branche « Instagram reel » créée (« Create a reel post ») ; branche « Facebook Video » créée (« Upload a Video » en « download a video from URL », « Video caption » vide, puis « Update a Video » avec le « Video ID » du module précédent). **Confirmé par David le 11/10** : `text` dans « Video caption » de « Update a Video », filtre « Facebook Video » placé avant « Upload a Video », règle « `media` différent de `video` » sur les deux branches d'origine. **Reste l'essai réel, prévu par David le 12/10.**

**Tutoriel pour la community manager** (Claude Docs, 11/10, deux captures du panneau) : https://claude.ai/code/artifact/802932ef-93f1-4bdf-8f50-15908eb08078 — il décrit le parcours une fois en production ; à relire après l'essai réel.

**À faire (David, pas-à-pas donné par Claude le 10/10)** :
1. ~~**Make, branches existantes Instagram et Facebook** : ajouter au filtre la condition « `media` différent de `video` » (un envoi sans champ `media`, comme ceux de la production actuelle, continue de passer).~~ ✅ fait par David le 11/10
2. ~~**Make, branche Reel Instagram** : filtre `network` = `instagram` et `media` = `video` ; module « Create a Reel Post », adresse de la vidéo = `video_url`, légende = `text`.~~ ✅ fait par David le 11/10
3. ~~**Make, branche vidéo Facebook** : filtre `network` = `facebook` et `media` = `video` ; module « Upload a Video » en mode « Download a video from URL » (adresse = `video_url`), **description laissée vide**, suivi du module « Update a Video » (description = `text`). Raison : la documentation de Make prévient qu'une description contenant des chiffres au moment de l'envoi fait masquer la vidéo par Facebook (« Your post goes against our community standards so only you can see it »), et nos textes en contiennent (nom de l'association, lien). Repli si le module télécharge lui-même le fichier (limite de 5 Mo) : « Make an API Call » (`POST /{id de la page}/videos`, `file_url` = `video_url`). Libellés relevés dans la documentation et des tutoriels, pas à l'écran : à confirmer à la mise en place.~~ ✅ fait par David le 11/10
   - ~~Au préalable, pour que `media` et `video_url` apparaissent dans Make : « Redetermine data structure » sur le webhook, puis un envoi neutre fait par Claude (réseau fictif, aucune branche ne publie).~~ ✅ fait par David le 11/10
4. ~~**Essai par réseau** depuis `dev` (ouvrir une vidéo existante par le crayon, ou en créer une : on arrive désormais sur sa page, panneau ouvert) avec une vidéo courte, par **« Envoyer maintenant »** (pas « Programmer » : la tâche planifiée appelle la production, qui n'a pas encore ce code et enverrait le post en image).~~ ✅ fait par David le 12/10 (Instagram et Facebook)
5. ~~**Mise en production**~~ ✅ faite le 12/10 (`c1308f1`) ; **reste l'essai d'un post programmé**.

**À savoir pour l'export des vidéos** : MP4 ou MOV, H.264 ou HEVC, option « démarrage rapide » (fast start) cochée, sinon Meta refuse le Reel ; Reel de 3 s à 15 min, 300 Mo au plus (référence de Meta) ; au-delà de ~90 s un Reel peut ne pas apparaître dans l'onglet Reels (non confirmé par Meta).

### Studio des visuels Instagram — en production depuis le 13/11 (`2c9abe0`) (posé le 2026-11-12)

**Contexte** : préparé dans le dépôt messagerie (`docs/studio-instagram/` : spécification, prompt, code de la maquette validée https://claude.ai/artifact/8onB9d4Q2ZhHR2Tv9hhDUq). Depuis la page d'un article de l'admin, recadrer la couverture en post 4:5 et story 9:16 avec l'habillage de la charte, choisir la tonalité, enregistrer ; le post Instagram de l'article part avec le visuel 4:5 (Make inchangé) ; la story se télécharge seulement.

- [x] ~~Étape 1 : gabarit et studio sans enregistrement~~ ✅ 12/11 (`4ec6abb`) : identique à la maquette au pixel sur 34 cas.
- [x] ~~**David** : comparer à l'œil sur dev avec la maquette~~ ✅ 12/11 : étapes 1 et 2 essayées et validées.
- [x] ~~Étape 2 : couverture en grand~~ ✅ 12/11 (`8187c11`) : Unsplash et Pexels en 3 840 px, sans route relais (CORS ouvert, vérifié).
- [x] ~~Étape 3 : enregistrement~~ ✅ 12/11 (`0cc1806`) : SQL lancé par David (contraintes uniques simples au lieu d'index partiels), dépôt signé, contrôle sharp, réglages retrouvés à la réouverture, fichiers effacés avec l'article.
- [x] ~~Étape 4 : branchement de l'envoi~~ ✅ 12/11 (`5192d7d`) : Instagram reçoit le visuel 4:5 (vérifié avec un faux Make local), vignette et bouton du studio dans la carte Instagram.
- [ ] **David** (à la fin du chantier, pas prioritaire : la community manager publie avec son propre outil) : essai réel depuis dev.100000medecins.org — sur un article à publier vraiment sur Instagram, créer le visuel (carte Instagram du panneau « Publier sur les réseaux »), puis « Envoyer maintenant » (pas « Programmer » : la tâche planifiée appelle la production) ; vérifier sur Instagram que le post porte le visuel 4:5. Base partagée : le visuel et le post « envoyé » restent sur l'article en production.
- [x] ~~Étape 5 : accroche proposée par Claude~~ ✅ 12/11 (`982d390`) : 3 accroches (Opus 5.5) quand le titre ne tient pas, 7 à 11 s, la meilleure remplace le titre.
- [x] ~~Studio hors d'un article~~ ✅ 13/11 (`6360872`) : Admin → Blog → « Studio Instagram », photo importée + texte libre, téléchargement, rien d'enregistré.
- [x] ~~Étape 6 : tutoriel de la community manager~~ ✅ 13/11 : https://claude.ai/artifact/4AFMFGPNq9189TUcGstamg (privé).
- [x] ~~Mise en production~~ ✅ 13/11 (`2c9abe0`, `dev` fusionné dans `main`) : vérifiée en production, annuaire toujours éteint (`404 annuaire_ferme`). Tonalités « Orange plein » et « Vert plein » ajoutées avant (`d6c73ae`).
- [ ] **David** : essai en production (studio d'un article, studio libre, sur ordinateur et sur téléphone) ; puis partager le tutoriel avec la community manager (menu Partager de la page).
- [x] ~~Non essayé : Firefox~~ ✅ 13/11 : chemin des logos propre à Firefox simulé dans Chrome, JPEG identique à 3 pixels près ; pas besoin d'installer Firefox.

---

## En attente / Idées

### Annuaire mutualisé — coller les CGU et la charte le jour du passage en prod (posé le 2026-10-05)

**Contexte** : l'annuaire mutualisé (fiche annuaire de chaque médecin dans Mon compte, lecture par les confrères connectés par Pro Santé Connect, puis l'application mobile) reste hors production jusqu'à la sortie de l'application (décision de David du 05/10). Les CGU et la charte (`/rgpd`) **complètes, propositions intégrées**, sont prêtes dans le dépôt messagerie : `C:\Users\david\Documents\100000Medecins_messagerie\docs\site-textes\` (`cgu-annuaire.html`, `rgpd-annuaire.html`, mode d'emploi `LISEZMOI.md`), établies à partir des textes en base le 05/10 (`cgu` du 28/03, `rgpd` du 30/09).

**À faire le jour du passage en prod** : vérifier que le code remplit les six conditions du `LISEZMOI.md` (sauvegardes limitées à 12 mois — `scripts/backup-supabase.ps1` garde aujourd'hui une archive par mois sans fin ; suppression de compte étendue aux tables de l'annuaire ; journal des affichages de portables purgé à 12 mois ; pas de Vercel Analytics sur l'annuaire ; mention « Informations déclarées par le médecin, non vérifiées » ; source ANS affichée), puis coller les deux textes via `/admin/pages` → « </> HTML ». Si `/cgu` ou `/rgpd` ont changé depuis le 05/10 : redemander une version à Claude (dépôt messagerie). Décidé le 05/10 : un médecin ne peut pas savoir qui a affiché son portable (rien à ajouter au texte).

### Contenu des questionnaires

#### Durée d'utilisation non déclarée sur les évaluations anciennes (2026-09-02)
- Depuis le fix du 2026-09-02, la fiche solution n'affiche la durée d'utilisation que si le médecin l'a **réellement déclarée**. **665 évaluations** (Firebase d'avant l'ajout de la question) n'ont rien de déclaré → plus aucune mention sous leur nom, ce qui est honnête mais appauvrit ces témoignages.
- **À étudier** : faire reposer la question par le flux de **reconfirmation d'évaluation** (relance « votre avis est-il toujours d'actualité ? »), qui est déjà le seul moment où ces médecins repassent sur leur éval. Rien à migrer en base : la donnée n'existe nulle part, elle ne peut que venir d'eux.

### Sécurité

#### Droits d'écriture des tables exposées à l'API — 2ᵉ passage (posé le 2026-10-06)
- **Contexte** : correctif `users` / `evaluations` du 06/10 (CHANGELOG) — les droits Supabase par défaut donnent tout à `anon`/`authenticated`, et une règle « sa propre ligne » sans restriction de colonne laisse modifier des colonnes sensibles.
- **À revoir** : `questionnaires_these` (une insertion directe peut-elle poser un statut publié et contourner la modération ?), `editeur_claims` et `propositions_utilisateurs` (statut libre), `solutions_utilisees`. Méthode : relever ce que le site écrit avec les droits de l'utilisateur, retirer le reste.
- **Vérifier (Claude)** qu'une évaluation a bien été enregistrée après le SQL (après le 2026-10-06 20:25 UTC) : 0 au 07/10 à 9 h, nuit comprise (~2 évaluations/jour en moyenne). Les écritures passent par `service_role`, intact.
- ~~Fusionner dans `main` les correctifs du 06/10 et du 07/10~~ ✅ fait le 2026-10-07 (`e6a3243`), vérifié en production.
- ~~Actions serveur — revue d'accès~~ ✅ faite le 2026-10-08 (17 actions admin protégées, cf. CHANGELOG). **Fusionner dans `main`**.
- ~~DMH : limiter à ses propres études~~ ✅ fait le 2026-10-08 (décision de David).
- **Formulaires publics — anti-abus** (vu le 08/10) : l'évaluation anonyme (`submitEvaluationAnonyme`) envoie un email à l'adresse saisie sans Turnstile ; `checkEmailExists` révèle si une adresse a un compte. Ajouter Turnstile (déjà utilisé à l'inscription) et voir si `checkEmailExists` est encore utile.
- ~~**`/api/upload` : un essai à faire avec un compte non admin**~~ ✅ fait par Claude le 2026-10-10 en production (compte de test temporaire) : `401` sans session, `200` avec la session d'un utilisateur non admin, image WebP lisible ; image et compte de test supprimés.
- ~~Fusionner dans `main` le correctif `admin-users.ts`~~ ✅ fait le 2026-10-08 (`bb41b77`), vérifié.
- **⏰ Vers le 2026-10-22 — Connexion PSC : décider le blocage CSRF** (contrôle posé le 08/10, en mesure). Demander à Claude la répartition des `state_check` (`ok` / `absent` / `different`) dans `psc_session_events` depuis la mise en production. Si `absent` et `different` sont nuls ou isolés → poser `PSC_ETAT_STRICT=true` dans Vercel (Production et Preview) et redéployer. Si `absent` est fréquent → les retours e-CPS changent de navigateur : chercher une autre preuve avant de bloquer.
- ~~**Connexion PSC — protection CSRF absente** (vu le 07/10)~~ → contrôle posé le 08/10, cf. ci-dessus. Détail d'origine : le cookie `psc_state` est posé par `connectWithPsc` / `psc-initier` mais jamais comparé au `state` au retour. Un tiers peut faire aboutir dans le navigateur d'un médecin une connexion PSC qu'il a lui-même lancée (connexion sur le compte du tiers). Ajouter la comparaison, en vérifiant que le cookie survit bien au passage par l'application e-CPS (cf. CLAUDE.md : cookies plutôt que sessionStorage pour cette raison).

### Sauvegardes de la base

#### Supervision + archivage mensuel — livré le 2026-08-05, branché le 2026-08-19, restes mineurs
- **Contexte de l'incident** : les dumps tournaient bien (tous les 3-4 jours, tâche `Backup Supabase 100KMed` sur le desktop `MSF-MG1`), mais leur **réplication Synology vers le portable s'est arrêtée du 28 juin au 5 août** sans qu'aucun signal ne le révèle. Découvert par hasard. Rappel : Supabase est en plan **Free** → aucune sauvegarde côté serveur, le dump local est le seul filet.
- **Livré (code)** : `scripts/backup-supabase.ps1` versionné dans le repo (source de vérité unique), archive mensuelle hors rotation, route `/api/backup-ping`, cron quotidien `/api/cron/verif-backup` (alerte email si le dernier dump dépasse 8 jours).
- ✅ **Fait (2026-08-06)** : migration SQL `backup_pings` jouée (table + index, RLS active **sans policy** = inaccessible hors `service_role`, comme `activity_log`), `src/types/database.ts` régénéré, `BACKUP_PING_SECRET` posé dans Vercel.
- 🔒 **Durcissement optionnel (non urgent)** — SQL à lancer par David dans le SQL Editor : `REVOKE ALL ON public.backup_pings FROM anon, authenticated;` (droits de table inutiles, la RLS sans policy bloque déjà toute ligne).
- ✅ Copie périmée du script hors repo : **absente du laptop (AzertyPC)** au 2026-09-24. Reste à vérifier sur le desktop (MSF-MG1).

### Communication

#### Informer l'ISNAR de la question e-CPF « médecins juniors » (2026-07-20)
- Envoyer un mail à l'**ISNAR** (syndicat des internes) pour les informer que 100 000 Médecins a **ajouté une question sur la gestion de la carte e-CPF** (Carte de Professionnel en Formation) dans les questionnaires, à destination des remplaçants/internes. Cf. question livrée le 2026-07-08 (`tt_ecpf_remplacant` / `detail_ecpf_junior`).

#### Contacter les créateurs de contenu pour la section tutos / articles / vidéos
- **Whydoc** — intégration vidéos/stories
- Objectif : associer ces créateurs à la section tutos, articles et vidéos stories de la plateforme

#### Peupler les prix et coordonnées des éditeurs (2026-06-04)
- **Contexte** : nouveau module tarification livré (cf CHANGELOG 2026-06-04) mais peu de prix renseignés en BDD pour le moment. Le toggle global « Afficher les prix sur le site » est OFF tant qu'une masse critique n'est pas atteinte.
- **Coordonnées éditeurs** : le bloc « Contacts commerciaux » est désormais masqué par défaut (toggle OFF dans `/admin/parametres`) car beaucoup de coordonnées en BDD sont incorrectes ou inappropriées. À nettoyer + compléter pour pouvoir réactiver le toggle.
- **À faire** : demander à Agathe si elle veut s'en charger (collecte auprès des éditeurs des prix officiels + coordonnées commerciales + support à jour). Une fois la base à jour, activer les 2 toggles dans `/admin/parametres`.
- **MAJ 2026-07-22** : les contacts sont désormais **multiples** (plusieurs commerciaux/support par solution, cf CHANGELOG). ✅ **Toggle commercial réactivé (global, 2026-07-23)** — l'item « Contacts multiples — suites » est clos (archivé le 2026-07-26). Reste ici la **collecte** des coordonnées/prix à jour (Agathe, cf. ci-dessus).

#### Vidéos par solution — étendre la découverte YouTube
- **Acquis (2026-05-24)** : plomberie complète livrée — table `video_solutions` (M-N) avec RLS, script `scripts/discover-videos-youtube.mjs` avec filtres (lang fr, durée ≥ 60s, vues ≥ 100, date < 5 ans, blacklist termes dev, bonus mots pro-santé), galerie publique des fiches solutions affiche automatiquement les vidéos validées, admin a panneaux symétriques côté vidéo (multi-select solutions) et côté solution (chips vidéos), badges 🎬 dans le panel propositions à modérer.
- **Smoke test 2026-05-24** : 8 vidéos importées sur Doctolib agenda, validation manuelle dans `/admin/videos` (panel propositions). Quelques vidéos hors-sujet identifiées (chaîne « Mediia » génère du contenu IA générique qui mentionne Doctolib sans en être le sujet).
- **Étape suivante — étendre aux autres solutions Agendas** : relancer le script sur Maiia, Keldoc, Clickdoc, Mondocteur et les autres solutions actives de la catégorie. Commande type :
  ```bash
  node scripts/discover-videos-youtube.mjs --solution-name=maiia --max=8 --dry-run
  # puis sans --dry-run + --yes une fois la sélection OK
  ```
- **Étape d'après — étendre aux autres catégories** : Logiciels métier, IA Scribes, Téléconsultation, etc. Adapter peut-être la requête pour ces catégories (`"<nom>" logiciel médical` plutôt que `"<nom>" agenda`).
- **Améliorations possibles du scoring** (à voir après plusieurs runs) :
  - Blacklist par chaîne YouTube (pas seulement par mot-clé) : `Mediia` semble produire des vidéos qui matchent mais ne sont pas sur la solution recherchée.
  - Bonus si la chaîne YouTube = chaîne officielle de la solution (ex. chaîne `Doctolib` officielle).
  - Détecter les comparatifs (`X vs Y`) et lier automatiquement aux deux solutions via `video_solutions` plutôt que de réimporter.
- **Cas du doublon** : une même URL YouTube partagée par plusieurs solutions (ex. comparatif). Le script saute aujourd'hui les URLs déjà en BDD (SELECT + `continue`), donc le rattachement à la 2e solution se fait manuellement via le panneau "Vidéos liées" de la fiche solution admin. Évolution possible : si l'URL existe déjà, ajouter juste un nouveau lien `video_solutions` au lieu de skip.

### Nettoyage

#### `publishArticle` revalide la mauvaise URL (vu le 2026-09-30)
- Le bouton « Publier » du panneau réseaux sociaux ([SocialPanel](src/components/admin/SocialPanel.tsx)) appelle `publishArticle`, qui revalide `/blog/${id}` (l'UUID) au lieu de `/blog/${slug}`, et pas l'accueil. Effet : la page de l'article et l'aperçu blog de l'accueil peuvent attendre jusqu'à 1 h (expiration ISR) avant de refléter la publication. Correctif de 2 lignes (relire le slug, revalider `/blog/${slug}` et `/`), comme `updateArticle` le fait depuis le 2026-09-30.

#### Nettoyage progressif des ~270 erreurs ESLint préexistantes — règle CLAUDE.md active
- **État 2026-05-25** : règle « migration au fil de l'eau » ajoutée dans [CLAUDE.md](CLAUDE.md) → les `as any` typables seront nettoyés automatiquement quand je touche les fichiers concernés pour d'autres raisons.
- **Pas un sujet de fiabilité** : `tsc --noEmit` passe, `next build` passe, le site tourne.
- **Cause principale** : schema drift (`actualites`, `documents` absentes des types Supabase auto-générés) → contournement légitime via `as any`. Le vrai remède = régénérer `src/types/database.ts` (`npx supabase gen types typescript --project-id qnspmlskzgqrqtuvsbuo --schema public > src/types/database.ts`), pas du typage manuel.
- **Pas de chantier dédié prévu** sauf si un jour on veut un lint propre en CI.

#### Couper définitivement le cordon Firebase — EN COURS (2026-07-26)
- ✅ **Fait (code, 2026-07-26)** : `firebase-admin` désinstallé (−160 packages) ; **16 scripts** important `firebase-admin` supprimés ; **0 import résiduel** dans `src/` ; `npm run build` vert.
- ✅ **Backup exporté avant coupure** : `evaluations_firebase_backup` (679 lignes) → `firebase-final-backup/…json` (1,26 Mo, gitignoré — **local à ce poste**, à copier vers une archive durable si besoin cross-machine).
- ⏳ **Reste (DDL, David)** : `DROP TABLE public.evaluations_firebase_backup;` puis régénérer `src/types/database.ts`.
- ⏳ **Côté Google (quand tu veux, sans urgence — coût nul)** : **résilier le projet Firebase** + révoquer le service-account `medecins-7a4ed-firebase-adminsdk-*.json`.

### UX / UI

#### Tooltip note globale — affiner après la livraison initiale (2026-05-30)

- **Livré (2026-05-30)** : tooltip cliquable à côté de la note globale sur chaque fiche solution (popover au survol + modale au clic), éditable depuis `/admin/pages` → « Tooltip — Note globale des solutions ».
- **À retravailler (2026-06-04)** : refaire le texte de la modale d'information (titre + corps) à côté de la note globale sur les pages solutions. Le texte actuel est à revoir avant éventuelle réactivation de la modale via le nouveau toggle `modale_active` dans l'admin (livré 2026-06-04). Pour rappel, la modale est désormais désactivable par défaut depuis `/admin/pages` → « Tooltip — Note globale des solutions ».

#### Extraire des composants UI partagés (mini design system pragmatique)
- **Constat** : 7 valeurs de `rounded-*` (348× xl, 279× lg, 168× card, 72× button, 69× 2xl…), 10 variations de padding pour des boutons « primaire » (42× `px-4 py-2`, 23× `px-7 py-3`…), 4 styles de badges concurrents, 10 fichiers qui redéclarent `inputClass` inline, 10 fichiers avec leur propre overlay `fixed inset-0 bg-black/`.
- **Phase 0 livrée (2026-05-24)** : dossier `src/components/ui/` créé, conventions tokens validées dans [src/components/ui/README.md](src/components/ui/README.md) (radius = `rounded-card` 16px et `rounded-button` 12px ; primaire = `bg-navy`, secondaire = `bg-accent-blue`).
- **Phase 1 livrée (2026-05-25)** : `<Button>` étendu (l'existant a été enrichi, pas remplacé — 14 usages publics conservés). Nouveaux props : `size` (sm/md/lg, défaut lg), `loading` (spinner + disabled), `leftIcon`/`rightIcon`, `fullWidth`, support de tous les attrs HTML. Nouveaux variants : `secondary` (bg-accent-blue), `danger` (bg-red-500). **15 fichiers migrés** : 5 formulaires admin (Video/Editeur/Categorie/Partenaire/Article) + AdminLoginForm + BlogForm + SolutionForm + PropositionForm + 5 pages admin (categories/editeurs/solutions/pages/pages-nouveau) + page mon-compte/proposer/video. Tous les boutons `px-7 py-3.5 rounded-button bg-navy` sont migrés.
- **Phase 2 livrée (2026-05-25)** : `<Badge>` créé (variants info/warning/success/danger/neutral/dark × sizes sm/md, avec `dot`, `leftIcon`/`rightIcon`, `onClick`). 3 fichiers migrés : `etudes-cliniques/_public.tsx`, `questionnaires-these/page.tsx`, `VideosPendingPanel.tsx`. **Reste à migrer au fil de l'eau** : ~30 occurrences de chips `bg-*-50 text-*-700 border border-*-200` dans d'autres composants.
- **Phase 3 livrée (2026-05-25)** : `<Input>`, `<Textarea>`, `<Select>`, `<Field>` créés dans `src/components/ui/`. `<Input>` et `<Textarea>` partagent une fonction `buildInputClasses()` exportée (cohérence du style). `<Select>` rend un `<select>` natif avec chevron SVG inline. `<Field>` = wrapper label + hint + error. 6 formulaires migrés : `PartenaireForm` (complet), `CategorieForm` (complet), `EditeurForm` (2 fields démo), `BlogForm` (complet, 6 fields), `ArticleForm` (4 fields principaux), `VideoForm` (complet).
- **Phase 4 livrée (2026-05-25)** : `<Modal>` composé créé (`<Modal>`, `<Modal.Header>`, `<Modal.Body>`, `<Modal.Footer>`). Gère pour toi : ESC pour fermer, clic backdrop (opt-out via `closeOnBackdropClick={false}`), scroll body bloqué, `aria-modal`. 4 tailles (sm/md/lg/xl). 3 modales migrées : `DeleteAccountModal` (pattern composé complet avec Footer), `ProposeCommunauteModal` (mode libre avec header custom), `PublishEmailModal` (juste l'overlay externe — contenu interne préservé). **Reste à migrer** : ~9 autres modales (`SolutionGallery` carousel/zoom, `ArticleForm`, `BlogForm`, `EmailTemplateEditor`, `LancementSyndicatsManager`, `AdminEmailsClient`, `NewslettersClient`, `etudes-cliniques/_public`, `questionnaires-these/page`).
- **Phase 5 livrée (2026-05-25)** : `<Card>` créé ([src/components/ui/Card.tsx](src/components/ui/Card.tsx)). Props : `padding` (none/sm/md/lg/xl), `hoverable` (cards cliquables), `overflow` (hidden/visible), forward de tous les attrs HTML standards. 4 fichiers migrés en démo. **Reste à migrer** : ~87 autres usages de `bg-white rounded-card shadow-card`.
- **Toutes les phases sont livrées** ✅ — règle « migration au fil de l'eau » active dans [CLAUDE.md](CLAUDE.md) (section « Design system — composants UI à utiliser »). Les ~87 cards, ~10 modales et ~11 inputs inline restants seront migrés automatiquement quand je touche les fichiers pour d'autres raisons. Pas de chantier dédié.
- **Primitives étendues (2026-09-02)** : `<Button size="icon">` (carré 32px rond, seule taille qui bascule le radius en `rounded-full`) et `<Select fullWidth={false}>` (largeur naturelle au lieu de `w-full`). Les deux existent parce qu'une classe passée en `className` **ne peut pas** l'emporter sur une classe de base — Tailwind arbitre par l'ordre dans la feuille générée. **À migrer au fil de l'eau** : les boutons ronds encore en Tailwind brut de `CitationCarousel` et `SolutionGallery`.
- **Méthode** : composant **extrait d'abord**, **remplacé ensuite** au fil de l'eau dans les fichiers qu'on touche pour d'autres raisons. Pas de big-bang.
- **Pas dans le scope** : Storybook, doc formelle — pas de valeur tant qu'on est seul à coder.

### Espace éditeur

_(rien en cours)_

### Performance

#### ⚠️ Passer Vercel Pro AVANT la campagne de rentrée (décidé le 2026-08-08)
- **Décision** : ne pas basculer maintenant (59 % projeté, marge confortable en régime normal), **mais basculer avant l'envoi aux syndicats**.
- **Pourquoi** : sur Hobby, dépassement = **mise en pause du site**, pas un throttle. Une campagne réussie multiplie les **conversions** (inscriptions + évaluations = le chemin CPU coûteux ; les lectures de pages sont absorbées par l'ISR) → ×1,7 de marge ne suffit plus sur un pic de quelques jours.
- **Coût** : 20 $/mois/siège. L'Active CPU on-demand `iad1` = 0,128 $/CPU-heure → ~0,40 $/mois de compute à ce volume, absorbé par le crédit d'usage Pro. **C'est une prime d'assurance anti-downtime, pas une facture de calcul.**
- Réversible : on peut redescendre en Hobby après la campagne si le trafic retombe.

### SEO / Référencement

#### Sitemap — statut GSC « Impossible de récupérer » collant (contournement déployé 2026-07-20)
- **Serveur 100 % sain** (vérifié en Googlebot le 2026-07-20) : `/sitemap.xml` **et** `/sitemap-main.xml` = HTTP 200, `application/xml`, **240 URLs**, ~0,5 s, ISR (helper partagé `getSitemapEntries`, repli try/catch → jamais de 5xx). `robots.txt` déclare les deux.
- **Problème = côté GSC, pas le site** : `/sitemap.xml` bloqué depuis > 2 mois sur « Impossible de récupérer » (« Dernière lecture » VIDE) = état collant hérité d'un échec initial (mi-juin). L'outil « Tester l'URL active » plante aussi chez GSC (« Un problème est survenu »). **Non bloquant** : les pages sont indexées par crawl direct.
- **Contournement déployé (2026-07-20, commit `cc38782`)** : nouvelle URL `/sitemap-main.xml` (même contenu, **entité GSC vierge** sans historique d'échec) + déclarée dans `robots.txt`.
- ✅ **`sitemap-main.xml` soumis dans GSC (2026-07-21)** → surveiller que l'entrée neuve passe « lu ». Optionnel : supprimer l'ancienne entrée `/sitemap.xml` bloquée. Patience (2-4 sem).
- 🆕 **6ᵉ tentative déployée (~2026-08-16/17, commit `7da3424`)** : le statut traîne depuis le **27/05** et a survécu à 5 tentatives. Diagnostic verrouillé — serveur, DNS et réseau **hors de cause** (65/65 réponses 200 en Googlebot, XML sans BOM, 240 URLs identiques entre les deux sitemaps, gzip/304 OK, ni DNSSEC ni AAAA, pare-feu Vercel sans Bot Protection). **Seul paramètre jamais modifié en 5 tentatives : le TYPE de document** → nouvelle route `/sitemap-index.xml` servant un `<sitemapindex>` (les deux autres sont des `<urlset>`), déclarée en 3ᵉ entrée de `robots.ts`. Détail : [docs/2026-08-16-diagnostic-sitemap-gsc.md](docs/2026-08-16-diagnostic-sitemap-gsc.md).
- 🔒 **Critère d'ARRÊT à appliquer à la prochaine lecture GSC** : index **lu** mais enfant en échec → le blocage vise le `<urlset>` ; index **en échec aussi** → blocage au niveau de la **propriété GSC**, plus rien à tenter côté code, **on clôt le sujet**. Élaguer les entrées `Sitemap` de `robots.ts` dès qu'une passe en « Réussite ».
- ⚠️ **Trou de doc** : cette session n'a **pas d'entrée au CHANGELOG** (seulement le commit et le doc dédié).
- ✅ **`dev.*` déréférencé (vérifié 2026-07-21)** : `site:dev.100000medecins.org` sur Google = « Aucun document ». Blocage durable en place (robots Disallow + noindex). Revérif passive occasionnelle.

### Mises à jour techniques

#### Réduire le cached egress Supabase sous 5 GB avant le 6 août 2026 (Fair Use Policy) [✅ SOUS CONTRÔLE — vérifié 20/07 : 17 %]
- **Contexte** : mail Supabase (org `100KMED` / `sdljuyadmxlyjtsrvvrq`) — le **cached egress** dépasse le quota Free (**5 GB/mois inclus**, tolérance ~5,5 GB). **Fair Use Policy applicable au 6 août 2026** ; au-delà, restrictions possibles. Ce n'est pas une fuite : **aucun pipeline d'images**. Détail complet + chiffres + arbitrage Pro : [docs/2026-07-08-optimisation-egress-supabase.md](docs/2026-07-08-optimisation-egress-supabase.md).
- **Cause (vérifiée)** : ~170 `<img src>` (84 fichiers) pointent en direct sur le Storage en **pleine résolution, non optimisé** ; seuls 4 fichiers utilisent `next/image` et `next.config.mjs` n'a pas de section `images`. L'endpoint d'upload stockait tel quel jusqu'à 5 Mo, sans compression ni `cacheControl`.
- **Audit BDD (2026-07-08) — ce que le Storage sert** : **132 captures galerie** (`solutions_galerie`, bucket `media`, PNG pleine réso — **1er poste**) + **79 avatars** + 70 logos solutions + 29 logos éditeurs + 7 images catégories (sur la home) + 7 logos partenaires. Buckets : `media`, `images`, `avatars`. (Les 113 logos solutions/éditeurs « externes » sont déjà hors Supabase.)
- ✅ **Fait (2026-07-08/09)** — code commité sur `dev` **+ recompression exécutée** : `media` −81 % (72,7→13,6 Mo), `images` −90 % (24→2,3 Mo), `avatars` déjà légers (rien à gagner). Originaux dans `storage-backups/` (gitignored). ⚠️ `cacheControl` ignoré par l'endpoint public (sert `no-cache`) — impact faible (ETag→304), cf. doc. Code :
  - **`scripts/optimize-storage-images.ts`** — recompresse en WebP l'existant d'un bucket, ré-uploadé **sous le même chemin** (⇒ **aucune URL à changer en base**). Dry-run par défaut, `--execute` requis, backup binaire des originaux + `manifest.json` avant écriture, GIF/SVG ignorés.
  - **`src/app/api/upload/route.ts`** patché — tout nouvel upload raster → resize ≤1600px + WebP q80 + `cacheControl` 1 an. GIF (logo animé email) / SVG conservés intacts. (`sharp` tourne en runtime Node, la route n'est pas `edge`.)
- **Reste à faire** (recompression images + **patch upload : FAITS & déployés** — merge `dev→main` `a8f255a` du 08/07, `sharp`/WebP confirmés dans `main:upload/route.ts`) : **(b) ✅ Vérifié le 2026-07-20** — nouveau cycle (12/07→12/08) à J+8 : **cached egress 0,857/5 Go = 17 %** (vs 131 % avant le fix), egress total 23 %. Projection plein cycle ~3,3 Go → confortablement sous 5 Go. Le fix a marché ; le bandeau « grace period jusqu'au 06/08 » concerne l'**ancien** cycle. *(Le 131 % au 11/07 = un mois d'images non optimisées cumulées AVANT le fix, qui franchit le seuil en fin de cycle ; ce n'est ni un bug de comptage ni notre travail — recompression + `getNbNotes` réduisent l'egress. **Grâce jusqu'au 06/08**, aucune restriction d'ici là. Vérifier aussi le détail journalier : régulier = trafic images / pic 08-09/07 = script de recompression one-shot.)* ; **(c) passer Pro UNIQUEMENT si** encore > 5 Go après un cycle complet post-optimisation (vrai signal de trafic). Le swap avatars→`public/` est **abandonné** (79 en base vs 48 fichiers ; les avatars sont déjà minuscules). Détail/historique des étapes ci-dessous :
  1. **Dry-run** (lecture seule, sans risque) pour les vrais Mo avant/après :
     ```bash
     npx tsx scripts/optimize-storage-images.ts             # bucket media
     npx tsx scripts/optimize-storage-images.ts --bucket images
     ```
     WebP sur des PNG = **−60 à −80 %** ; comme les captures dominent l'egress, ça seul devrait repasser sous 5 GB.
  2. Si gains OK → **`--execute`** sur `media` puis `images`. **Déployer** le patch upload (sinon la compression à l'upload ne prend pas effet).
  3. **Basculer les 48 avatars stock vers `public/`** (fichiers déjà dans `public/images/portraits/avatar-N.png`) — meilleur ratio (vus sur tous les avis). ⚠️ **AVANT** : vérifier qu'une URL locale s'affiche en prod (`https://<domaine>/images/portraits/avatar-1.png` — historiquement `/images/*` renvoyait un 404, raison de la bascule initiale vers Storage) **et** qu'aucun email ne rend d'avatar (chemin relatif = cassé hors site). SQL :
     ```sql
     -- Dry-run : contrôler la correspondance
     select url, '/images/portraits/' || regexp_replace(url, '^.*/', '') as nouvelle_url
     from avatars where user_id is null and url like '%/avatars/portraits/avatar-%';
     -- Bascule (après vérif)
     update avatars set url = '/images/portraits/' || regexp_replace(url, '^.*/', '')
     where user_id is null and url like '%/avatars/portraits/avatar-%';
     ```
  4. *(Optionnel, priorité basse)* logos syndicats du « mot du président » (`pages_statiques.metadata`, page `qui-sommes-nous`) → `/images/syndicats/*.png` (déjà dans `public/`). Le footer/home utilisent déjà les chemins locaux ([src/lib/data.ts](src/lib/data.ts)).
- **Arbitrage plan Pro** : passer Pro **juste pour l'egress = traiter le symptôme** (sans optimisation, ça remonte avec le trafic + surplus 0,09 $/GB sur images non optimisées). Free (5 GB) → Pro (~25 $/mois, **250 GB egress**, backups quotidiens auto, fin de la pause après inactivité, +DB/compute). **Reco : faire l'optimisation d'abord** (gratuit, utile même en Pro — perf/SEO/coûts), **puis** décider Pro sur ses bénéfices propres (surtout backups quotidiens vs notre backup **hebდo manuel** via `/backup`) et la trajectoire de trafic — pas sous la pression du mail. **Ce mail n'est donc PAS en soi « la raison qu'on attendait » pour Pro** ; il l'est seulement si les autres bénéfices Pro nous intéressaient déjà.
- **Optionnel plus tard** : brancher `next/image` (`remotePatterns` Supabase) → Vercel sert du WebP redimensionné depuis son CDN (egress Supabase ÷ nb visiteurs, mais consomme les quotas d'optimisation Vercel) ; vérifier les logs Storage (écarter bot/scraper/hotlinking).

#### Vulnérabilités npm restantes
- **État 2026-05-23 (post-`npm audit fix`)** : 12 vulnérabilités — 11 moderate, 1 high. `ws` + `protobufjs` + 1 transitive ont été résolus le 2026-05-23.
- **État 2026-06-06** : `xlsx` désinstallé (vulnérabilité high éliminée) + `xlsx-js-style` désinstallé en préventif. Audit npm : **12 moderate, 0 high**. Cf CHANGELOG 2026-06-06.
- **12 moderate restantes** : toute la chaîne `uuid` / `@google-cloud/storage` / `@google-cloud/firestore` / `gaxios` / `google-gax` / `teeny-request` / `retry-request` / `firebase-admin`. **Partira automatiquement** quand on désinstallera `firebase-admin` (cf. item Nettoyage « Couper le cordon Firebase », prévu ~2 mois post-prod).
- **✅ 2026-07-26 (coupure Firebase + `npm audit fix` NON-`--force` appliqué)** : chaîne firebase disparue ; fix appliqué → **critique `tar` + highs fixables (axios, ws, form-data, js-yaml, linkify-it, next patches) résolus**, **build vert, AUCUNE dép directe changée** (que des patches transitifs dans `package-lock`). **Reste 6 packages uniques** (le « 22 » du compte npm est par-chemin, gonflé) :
  - `esbuild` (low, dev-only) — correctif non-force théorique mais bloqué par un parent, négligeable.
  - **5 en `--force` UNIQUEMENT = BREAKING → NE PAS FAIRE** : `postcss` (→ downgrade **next@9.3.3** ⚠️ catastrophe), `uuid` (→ downgrade **exceljs@3.4.0**, annule la migration xlsx→exceljs), `sharp` (→0.35.3 ; **seul vrai enjeu prod** : parsing d'images uploadées libvips — upgrade dédié + test `/api/upload` un jour), `@anthropic-ai/sdk` (→0.115), `brace-expansion` (→eslint@10).
  - **Confirmation** : `--force` est bien destructeur (next 16→9). Rien de plus à faire sans chantier de MAJ dédié.
- ⚠️ **NE JAMAIS utiliser `npm audit fix --force`** — breaking changes silencieux (downgraderait Next 16 → 9).

### Supervision admin — notifications d'activité du site

_(rien en cours)_

### Déploiement final

#### Relance PSC — interrupteur séparé (en production ; une relance toutes les 2 semaines depuis le 2026-10-10, `24cdadc`)
- **Allumé par David le 2026-10-10 à 13 h 08** (`relance_psc_active = true` ; interrupteur général toujours `false`). Premier envoi : lundi 12/10 vers 11 h, 119 relances attendues (127 évaluations en attente au 10/10) ; suivants les 26/10, 09/11 et 23/11.
- **⏰ Lundi 12/10 après 11 h — contrôler le premier envoi** : demander à Claude le nombre d'évaluations avec `relance_psc_count = 1` (≈ 119 attendues) et les rebonds SendGrid du jour ; vérifier dans un mail reçu que le lien pointe vers `www.100000medecins.org`.
- Rappel du fonctionnement : première relance le lundi qui suit les 7 jours après le dépôt, puis une toutes les 2 semaines, 4 au plus. Les 34 évaluations MedGPT sont relancées comme les autres (décision de David). L'adresse des liens est tirée de l'appel de Vercel.
- ~~**Notes figées « défigées » (12/11, sur `dev`)** : à reporter sur `main` avec le correctif ci-dessous, puis recalculer les 7 fiches et relire leurs notes publiques.~~ ✅ 12/11 : `3b4aa13` en production, 7 fiches recalculées, notes publiques relues (CHANGELOG).
- ~~**⏰ Avant le lundi 23/11 — reporter sur `main` le correctif du 12/11** (rattachement à la validation PSC, pas de relance aux comptes vérifiés).~~ ✅ 12/11 : `e7c51f8` en production ; l'admin compte 125 évaluations relançables (130 moins les 5 comptes vérifiés).
- **⏰ Lundi 23/11 après 11 h — relire la relance PSC** : demander à Claude si Mercier, Francis, Sidorkiewicz, Longépé et Pineau ont été épargnés (`relance_psc_count` inchangé) et si la réponse de la tâche porte `comptesVerifiesIgnores`.
- Observation du 12/11, non traitée : `contact_email` se saisit sans vérification (`completeProfile`), et la validation PSC rattache les évaluations en attente déposées à cette adresse. Un médecin vérifié pourrait donc s'attribuer l'évaluation en attente d'un confrère dont il connaît l'adresse (existait avant le correctif).

#### Clé SendGrid du site à restreindre (David, dans SendGrid — vu le 2026-10-09)
- La clé `SENDGRID_API_KEY` du site (nommée **« 100KMed Production »** dans SendGrid) a tous les droits du compte (créer des clés, lire les destinataires, changer les réglages). Le site n'a besoin que d'envoyer.
- Le plus simple, sans toucher à Vercel ni aux `.env.local` : SendGrid → Settings → API Keys → ligne « 100KMed Production » → roue dentée → « Edit API Key » → « Restricted Access » → **Mail Send : Full Access** et **Stats : Read Access**, tout le reste sur « No Access » → Update. Puis envoyer un test d'un modèle depuis Admin → Emails.
- Si l'écran ne permet pas de modifier la clé : en créer une nouvelle avec ces mêmes droits, la mettre dans Vercel (Production et Preview) et dans les `.env.local` des deux postes, redéployer, tester, puis supprimer l'ancienne.
- Le compte contient 4 autres clés (« 100kMed » deux fois, « BonneAnneeBonneSante », « Site Portabilité-Conservation ») : à passer en revue par David.

#### ⚠️ Kill-switch emails routiniers — à activer maintenant que le site est en prod
- Dans **Admin → Emails** (sur https://www.100000medecins.org/admin/emails), activer le toggle "Emails routiniers"
- Le switch est actuellement OFF (vérifié en base le 2026-09-24 : `site_config.crons_routiniers_actifs = false`)
- **Tant qu'il est OFF** : aucune relance évaluation / newsletter ne partira (la relance PSC a son propre interrupteur depuis le 2026-10-09)
- **Avant de l'activer** (point du 2026-10-10) :
  - 497 destinataires, dont ~27 seulement se sont connectés au nouveau site : pour les autres, ce sera le premier mail du nouveau site. C'est le seul point qui reste à peser.
  - Fait le 10/10 : lien de confirmation qui n'écrit plus à l'ouverture (page `/confirmer-avis`, en production) ; objet et texte de `relance_1an` (« a plus d'un an ») ; « en 2 clics » dans `relance_1an`, `relance_3mois` et `lancement` ; compteurs de relance du 23/04 remis à zéro (267 évaluations : tout le monde reçoit le premier rappel, plus personne le « Rappel » d'abord).
- **Avant d'activer (2026-09-24)** :
  1. Déployer en prod le correctif « adresse d'envoi » (merge `dev` → `main`) ;
  2. Lancer `npx tsx scripts/fix-users-email-psc.ts --execute` (175 comptes : vrai email saisi mais `users.email` resté en `psc-…`) ;
  3. Supprimer le brouillon de newsletter d'**avril** dans `/admin/newsletters` (sinon rappel quotidien à `contact@`).
- **Volume attendu** (recompté le 2026-10-10, après remise à zéro) : 525 premiers rappels « a plus d'un an » (497 destinataires), aucun « Rappel » → **100/jour** grâce au plafond, donc ~6 jours ; le lundi +19 relances d'évals incomplètes. Ensuite 5 à 15 rappels par mois, et les ~500 reçoivent le « Rappel » 3 mois plus tard s'ils n'ont pas confirmé. Détail : [docs/2026-10-09-etude-inscriptions-connexions-emails.md](docs/2026-10-09-etude-inscriptions-connexions-emails.md).

#### ⚠️ Newsletter : l'envoi ne toucherait que 1 000 inscrits sur 6 545 (constaté le 2026-09-24)
- `send-newsletter`, `send-infos-mensuels` et le cron `envoyer-newsletter-programmee` lisent les opt-in sans pagination → Supabase plafonne à **1 000 lignes**. Puis `.in('id', …)` avec 1 000 uuid dans l'URL risque d'échouer, et 6 500 envois séquentiels dépasseraient la durée max d'une fonction Vercel.
- **Aucune newsletter n'est jamais partie** → aucun dégât. À corriger **avant la première** (pagination + envoi par lots, via l'API batch SendGrid ou un cron qui avance par tranches).

### Nouvelles catégories de solutions (en cours)

#### Logiciels « frontières » : une seule fiche dans plusieurs catégories (posé le 2026-11-26)
- **Contexte** : de plus en plus de logiciels sont à cheval entre deux catégories (Wysor : IA Scribes + IA Documentaires). **Solution d'attente en place** : fiche dupliquée par `scripts/dupliquer-solution.ts` (`wysor` dans IA Scribes, `wysor-documentaire` dans IA Documentaires, CHANGELOG du 26/11). Inconvénients : avis et notes séparés, double saisie à chaque modification, deux pages au même titre pour Google.
- **Constat technique** : les 5 grandes notes (interface, fonctionnalités, fiabilité, éditeur, qualité-prix) sont **communes à toutes les catégories** ; seules les questions de détail diffèrent (22 `scribe_…`, 18 `docai_…`), chacune rattachée à une grande note. Leurs clés ne se mélangent pas → les réponses aux deux questionnaires peuvent tenir dans **une seule évaluation** (contrainte « une évaluation par médecin et par logiciel » conservée) ; les résultats par critère coexistent déjà (critères propres à chaque catégorie).
- **Option recommandée — fiche « à plusieurs usages »** : une fiche, une catégorie principale (son adresse ; l'autre adresse redirige), visible aussi dans la liste de l'autre catégorie ; à l'évaluation, le médecin coche ses usages (scribe / documentaire / les deux) et ne reçoit que les parties correspondantes ; 5 grandes notes calculées sur tout ce qui est répondu ; sur la fiche, détail en blocs par usage (« Volet scribe (12 avis) », « Volet documentaire (4 avis) »).
- **Écartées** : catégorie secondaire en simple vitrine (évaluée avec le seul questionnaire principal → on perd le détail du 2ᵉ usage) ; copies reliées par un lien « Aussi référencé dans… » (avis toujours coupés en deux, double saisie).
- **Ampleur** : migration SQL (table de liaison fiche ↔ catégories, lancée par David) + une douzaine de fichiers (listes, recherche, plan du site, filtres/étiquettes, questionnaire, affichage de la fiche, admin). Vrai chantier.
- **À décider (David) avant un plan détaillé** :
  1. dans la liste de la catégorie secondaire, note de tous les avis ou seulement des avis portant sur cet usage ?
  2. deux catégories au plus par fiche, ou sans limite ?
  3. quand ? Fusionner les deux fiches Wysor est trivial tant qu'elles n'ont aucun avis ; plus on attend, plus il y aura d'avis à fusionner.
- **D'ici là** : un autre logiciel frontière → copie par le script (`--source <slug> --categorie <slug> --slug <nouveau>`, dry-run puis `--execute`). Sur `wysor-documentaire`, étiquettes à compléter dans l'admin si souhaité (Freemium, moteurs LLM…).

#### Affichage des prix — plomberie livrée, remplissage en cours
- **Plomberie livrée 2026-06-04** : helpers `src/lib/prix.ts`, table `app_settings` + toggle `/admin/parametres` (OFF par défaut), bloc Tarification fiche solution, indicateur €/€€/€€€/€€€€ + tri, colonne « Prix » + filtre admin, aperçu éditeur.
- **En cours** : remplissage des prix par les éditeurs — **mails envoyés**. 24 solutions ont déjà un vrai prix au 2026-06-20 (scraping abandonné : sources tierces contradictoires/périmées).
- **Reste** : une fois la masse critique atteinte, **activer le toggle** dans `/admin/parametres` + retirer le badge « Bientôt affiché sur le site » (`src/app/mon-compte/mon-espace-editeur/page.tsx`).

---

### Sauvegardes hors site — bucket européen
- Aujourd'hui les dumps ne vivent que sur les postes Windows + le NAS : un sinistre au domicile (incendie, vol, ransomware qui chiffre le NAS monté) emporte tout. Il manque une copie **hors site**.
- Cible : une GitHub Action planifiée qui `pg_dump` et pousse vers un bucket **européen** (Scaleway ou OVH object storage, hébergement français, quelques centimes/mois, rétention illimitée). L'Action supprime au passage la dépendance à un PC allumé.
- ⚠️ **Écarté : les artifacts GitHub comme destination** — le dump contient les nom, prénom, RPPS, email et évaluations nominatives de ~6 300 professionnels de santé. Les stocker chez GitHub (États-Unis) ajoute un transfert de données de santé vers un sous-traitant américain, dans un service qui n'est pas fait pour ça, avec une rétention plafonnée à 90 jours. Décision du 2026-08-05.
- À cadrer : fournisseur, chiffrement au repos (`age` / `gpg` avant upload), politique de rétention, où stocker la clé de déchiffrement.

### Thèmes alternatifs du site
- Implémenter un système de thème global switchable (CSS variables ou Tailwind config)
- Version "Pinky" : palette rose/violet
- Version "Dark" : mode sombre complet

### Obsolescence des notes (pondération temporelle)
- Les avis anciens devraient peser moins que les récents dans le calcul des notes globales
- Piste 1 — decay côté SQL : score pondéré = note × exp(-λ × ancienneté_en_jours), λ réglable (ex. 0.001 → demi-vie ~700 jours)
- Piste 2 — fenêtre glissante : ne compter que les avis des N derniers mois (ex. 24 mois), afficher l'avertissement « basé sur X avis récents »
- Piste 3 — badge "note ancienne" : si la dernière évaluation date de plus de 18 mois, afficher un indicateur visuel sur la fiche solution
- À décider : seuil de decay, affichage ou non du détail dans l'UI, impact sur le classement de la page comparatif

### ROR sur le site
- Intégrer le ROR (Répertoire Opérationnel des Ressources) sur le site
- À cadrer : périmètre, source de données, modalités d'affichage et de filtrage

### La météo de l'e-santé
- Concept d'indicateur synthétique de l'état du secteur e-santé (logiciels médicaux, adoption, satisfaction)
- À cadrer : indicateurs retenus, mode de calcul, fréquence de mise à jour, format d'affichage

### Favoriser l'entraide entre utilisateurs (« trucs et astuces »)
- Compléter le support éditeur officiel par un canal communautaire où les médecins partagent leurs astuces concrètes sur chaque solution
- Pistes à explorer :
  - Espace « trucs et astuces » par solution (commentaires courts, vote utile/pas utile)
  - Forum léger (Discourse / Discord) intégré au site
- À cadrer : modération, prévention spam, articulation avec les avis existants
