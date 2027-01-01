# CHANGELOG — 100 000 Médecins

> Plateforme de comparaison de logiciels médicaux pour médecins libéraux français.
> Stack : Next.js 14 (App Router), Supabase (PostgreSQL + Auth + Storage), Tailwind CSS, SendGrid, Pro Santé Connect (OIDC).

---

## [2027-01-01] — Profil : champ « Lieu d'exercice », facultatif, affiché à côté des avis (en production)

Suite du signalement « Bénévole » : un médecin en MSP n'avait aucun moyen de l'indiquer. L'ancien site rangeait ce lieu dans `mode_exercice` (SOLO, GROUPE, MSP, CENTRE), écrasé par « Libéral » ou « Salarié » à la première reconnexion Pro Santé Connect.

- **Nouvelle colonne `users.lieu_exercice`** (texte, sans droit public supplémentaire), SQL lancé par David et vérifié. Les 862 anciennes valeurs encore présentes y sont recopiées : Cabinet de groupe 309, Cabinet individuel 290, MSP 190, Centre de santé 73. `mode_exercice` n'est pas modifié. Les valeurs écrasées avant cette date sont perdues.
- **[Profil](src/app/mon-compte/profil/page.tsx)** : cinq choix (`LIEUX_EXERCICE` dans [profil.ts](src/lib/constants/profil.ts), avec « Hôpital ou clinique »), modifiables aussi par les comptes Pro Santé Connect, second clic pour retirer, masqué pour les éditeurs. `updateProfile` refuse une valeur hors liste. Champ volontairement absent de `/completer-profil`, pour ne pas allonger l'inscription.
- **Avis** ([ConfrereTestimonials](src/components/solutions/detail/ConfrereTestimonials.tsx)) : « Libéral · MSP · Médecin généraliste ». Les anciens codes ne sont plus traités comme des modes d'exercice (`modeExerciceReel`) : à l'ouverture du profil, le médecin choisit un vrai mode.
- [Statistiques](src/app/admin/statistiques/page.tsx) : répartition par lieu ; les anciens codes comptent comme mode « Non renseigné ». [Fusion de comptes](src/lib/actions/merge.ts) : lieu repris du compte supprimé si l'autre n'en a pas.
- Défaut plus ancien corrigé au passage : sur mobile et tablette, « + Ajouter un mode d'exercice secondaire » dépassait de son cadre ; il passe à la ligne (vérifié de 320 à 1280 px).
- **Mise en production** (feu vert de David) : fusion `dev` → `main` sans copie de travail (`35faba1`, arbre identique à `dev`), Vercel « Production » `success`.
- Vérif : `tsc`, `npm run build` (fiches `●`, profil `○`), types identiques à ceux générés depuis la base. Build local avec relais (aucune écriture dans la vraie base), Chrome, 33 contrôles sur 33 : enregistrement, rechargement, retrait, valeur falsifiée refusée, ancienne fiche, éditeur, mobile, avis, statistiques. **Non essayé** : la fusion de comptes et une vraie connexion PSC.

---

## [2026-12-31] — Pro Santé Connect : un médecin libéral affiché « Bénévole » (en production)

Signalement d'un médecin : profil « Bénévole », non modifiable, alors qu'il est libéral.

- Cause : le mode d'exercice venait de la **première** activité transmise par PSC. Ce médecin en a deux dans l'annuaire RPPS public, un mandat bénévole à l'URPS puis son cabinet libéral.
- [psc-specialites.ts](src/lib/auth/psc-specialites.ts) `extractModeExercice` : première activité libérale ou salariée, toutes activités parcourues ; « Bénévole » n'est plus jamais enregistré. Aucune des deux : champ vide, donc modifiable par le médecin. Inchangé pour les autres (l'ordre de PSC reste suivi). [psc-callback](src/app/api/auth/psc-callback/route.ts) utilise cette fonction au lieu de sa copie.
- Fiche corrigée en base (seule concernée, sauvegarde dans `backups/`).
- **Mise en production** (feu vert de David) : fusion `dev` → `main` sans copie de travail (`5cdb596`, arbre identique à `dev`), Vercel « Production » `success`. Sur `www` : accueil, blog et connexion en 200, retour PSC sans code renvoyé vers `/connexion` ; aucun « Bénévole » en base.
- Vérif : 10 cas sur 10 pour la fonction, `tsc`, lint, `npm run build`. **Non essayé** : une vraie connexion PSC.

---

## [2026-12-30] — Assistant : textes légaux et purge liés à l'interrupteur (en production, éteint)

Demande de David : préparer les textes pour la charte de confidentialité, et ne les publier qu'à l'ouverture de l'assistant.

- **Textes** ([textes-legaux.ts](src/lib/assistant/textes-legaux.ts)), validés par David : charte de confidentialité (données, finalités, section « Assistant sur les logiciels », Anthropic parmi les prestataires, durées, cookies), charte de transparence (la phrase « aucune personne ou société tierce n'y a eu […] accès » remplacée : essai avec Bayes Impact, données non identifiantes et effacées ; extraits d'avis transmis à Anthropic), CGU article 1.
- **Publication** : `setAssistantActif` les écrit dans `pages_statiques` à la **première** ouverture, avant d'allumer. Un passage introuvable (page modifiée entre-temps) ou une panne : l'assistant reste fermé, avec le motif. Fermer ne les retire pas (les conversations restent gardées) ; rouvrir ne les réécrit pas (`getAssistantDejaOuvert` : le réglage existe en base). Pages ensuite modifiables dans l'admin, ancienne version dans l'historique.
- **Purge hebdomadaire** ([purge-donnees](src/app/api/cron/purge-donnees/route.ts)) : `assistant_echanges` et `assistant_questions` à 12 mois, dès la première ouverture et même après fermeture. Jusque-là, les échanges n'étaient effacés qu'à l'ajout d'un nouveau, le décompte des questions jamais.
- **Mise en production, interrupteur éteint** (feu vert de David) : fusion `dev` → `main` (`eb703f5`, contenu identique à `dev`), Vercel « Production » `success` le 30/12. Sur `www` : `/assistant` en 404, aucun lien, chartes et CGU inchangées. Connexion Pro Santé Connect vérifiée au passage (modifiée par la fusion du 28/12) : 16 connexions abouties depuis. **Reste avant d'allumer** : `ANTHROPIC_API_KEY_ASSISTANT` dans Vercel « Production ».
- Engagements d'Anthropic relus le 30/12 sur ses pages (API commerciale) : suppression sous 30 jours sauf exceptions, pas d'entraînement par défaut, clauses contractuelles types.
- Vérif : `tsc`, lint, `npm run build` (`/rgpd`, `/cgu`, `/transparence`, `/assistant` `○`). Build local avec relais (écritures en mémoire), Chrome : refus si une page a changé, panne au milieu puis reprise sans doublon, ouverture, fermeture, réouverture ; purge essayée sur une base simulée. Vraie base inchangée.

---

## [2026-12-28] — Assistant : historique du médecin, exports PDF et texte, étiquettes du label MSP (en production, éteint)

Demandes de David : que le médecin retrouve ses anciennes questions et réponses, et puisse les exporter en texte ou en PDF au format de 100 000 Médecins.

- **Mise en production, interrupteur éteint** (feu vert de David) : fusion `dev` → `main` (`d607c05`, contenu identique à `dev`), Vercel « Production » `success`. Avant la fusion, build local avec `VERCEL_ENV=production` : assistant masqué. Sur `www` : `/assistant` et son API en 404, aucun lien dans le menu ni sur les 7 catégories, accueil, blog et connexion en 200, `/admin/assistant` demande le mot de passe ; `dev` l'affiche toujours. La fusion met aussi en ligne `f07995c` (journaux PSC sans données du médecin). **Avant d'allumer** : `ANTHROPIC_API_KEY_ASSISTANT` dans Vercel « Production » (sinon l'API refuse de répondre), charte de confidentialité (questions envoyées à Anthropic, historique de 12 mois).
- **Échanges rattachés au compte** : l'enregistrement sans lien avec le médecin (27/12) ne permettait pas de les lui remontrer. [echanges.ts](src/lib/assistant/echanges.ts) : `user_id` et `created_at` remplacent `jour` et `rang` ; gardés 12 mois ; effacés avec le compte (cascade), transférés en cas de fusion de comptes ([merge.ts](src/lib/actions/merge.ts)). L'admin voit les 100 derniers par conversation, sans lire `user_id`. ALTER TABLE lancé par David et vérifié (colonnes, index, cascade, aucun droit public, RLS active) ; première question réelle enregistrée sur dev.
- **« Mes conversations »** sous le formulaire de [/assistant](src/app/assistant/page.tsx) ([Historique](src/components/assistant/Historique.tsx)) : rouvrir et poursuivre, exporter, supprimer (confirmation). Route [/api/assistant/historique](src/app/api/assistant/historique/route.ts), limitée au compte connecté et indépendante de l'interrupteur. Supprimer ne rend pas la question du jour. Mention de la page mise à jour.
- **Exports** ([export.ts](src/lib/assistant/export.ts)), fabriqués dans le navigateur : texte seul, ou PDF repris du gabarit « courrier » (logo seul en haut, barre dégradée, Poppins, pied de page numéroté avec contact et site, mention IA). `pdfmake` chargé seulement au clic ; Poppins (licence OFL) dans `public/fonts`.
- **Réservé aux médecins qui partagent leur avis** (demande de David, l'assistant étant payant) : un avis publié, modifié ou reconfirmé depuis moins de 365 jours, sur n'importe quel logiciel, en plus du RPPS (`dernierAvis` dans [acces.ts](src/lib/assistant/acces.ts), contrôlé par l'API). Avis plus ancien : confirmation en un clic sur la page même (`reconfirmerEvaluation`), car « Mes évaluations » ne propose « Revalider » que pour les avis `finalisee` (408 des 494 médecins concernés n'ont pas ce bouton). Aucun avis : lien vers `/solution/noter`, question gardée 1 h ([question-gardee.ts](src/lib/assistant/question-gardee.ts)) et lien de retour dans « Mes évaluations ». Historique toujours accessible. Au 28/12, sur 7 006 comptes actifs avec RPPS : 280 ont accès, 494 après confirmation, 6 232 doivent d'abord évaluer. Vérif : 18 contrôles sur le build local (seuils 364 / 366 jours, avis non publié ou sans note refusés, refus non décompté, parcours complets dans Chrome).
- **Étiquettes corrigées en base** (accord de David, sauvegarde faite) : « Label ASIP-V2 » ajouté à Doctolib Médecin et Maiia Médecin, étiquettes du label retirées de Premiocare et XMED. Nom « ASIP-V2 » gardé (change à l'été 2027).
- Vérif : `tsc`, lint, `npm run build` (`/assistant` reste `○`). Build local avec relais (écritures en mémoire), Chrome : 401 / 400, historique limité au compte, suppression impossible sur celui d'un autre, réouverture, nouvelle question ajoutée, suppression, PDF de 2 pages et texte téléchargés et relus, mobile, liste de l'admin sans identifiant. **Non essayé** : la fusion de comptes.

---

## [2026-12-27] — Assistant sur les logiciels en langage naturel, version d'essai dans l'admin (en production, éteint)

Demande de David : reprendre sans Bayes Impact l'idée de poser des questions sur les logiciels en langage naturel. Ni consignes ni code récupérables chez eux : tout est écrit ici.

- Page [/admin/assistant](src/app/admin/assistant/page.tsx) (admin complet seulement, rien d'enregistré) : exemples de questions, questions de suivi, choix du modèle (Sonnet 5.6 par défaut, Opus 5.6, Haiku 5.5), et sous chaque réponse la durée, le coût estimé et les recherches faites. Route [/api/admin/assistant](src/app/api/admin/assistant/route.ts).
- [donnees.ts](src/lib/assistant/donnees.ts) : catalogue (logiciels, critères, étiquettes, articles publiés) placé dans les consignes, et quatre recherches que le modèle choisit (classer, lire des fiches, chercher dans les commentaires, lire des articles) ; il n'écrit jamais de SQL. Évaluations publiées seulement, sans nom, pseudo, email ni RPPS (spécialité et année gardées). Classement à partir de 5 avis par critère.
- **Critères `archived` et `nps` exclus** : leurs `moyenne_utilisateurs_base5` héritées de Firebase ne sont pas sur 5 (de -0,5 à 9,5). Ne pas les utiliser telles quelles ailleurs. Prix et mot de l'éditeur exclus aussi.
- [assistant.ts](src/lib/ai/assistant.ts) : consignes (champ limité au site, sources, chiffres avec nombre d'avis, neutralité, pas de médecin nommé) et boucle d'appels ; tout lien absent du catalogue est retiré de la réponse.
- Vérif : `tsc`, lint, `npm run build`. 38 réponses sur le build local (base de production, lecture seule) : hors sujet, conseil médical, prix et demande de noms de médecins refusés ; contrôle automatique de 9 réponses, 54 notes citées sur 54 retrouvées en base ; route sans session `401` ; page essayée dans Chrome, bureau et mobile. Haiku a donné quelques formulations inexactes. Coût moyen d'une question avec recherche : 13 centimes de dollar (Opus), 5 (Sonnet), 0,2 (Haiku).
- Retouches après le premier retour de David : Sonnet par défaut ; réponses courtes (39 à 122 mots sur 10 questions, 33 notes sur 33 retrouvées en base, environ 6 centimes de dollar par question sans cache) ; clé facultative `ANTHROPIC_API_KEY_ASSISTANT` pour plafonner et suivre la dépense à part, sinon clé commune.
- **Recherche web** (accord de David) : [assistant-web.ts](src/lib/ai/assistant-web.ts), deux recherches enfermées dans des sites fixés par le code — tarif (domaines du logiciel et de son éditeur, 2 par question) et règles du numérique en santé (esante.gouv.fr, ameli.fr, legifrance.gouv.fr, 1 par question). Présentées à part des avis, avec lien et date ; seules les pages réellement trouvées peuvent être citées. Essai de 10 questions : aucune recherche web sur les questions ordinaires ; environ 13 à 25 centimes de dollar par question qui en déclenche une. Tarifs Weda et Medistory relus à la source.
- **Version pour les médecins** (accord de David, sur `dev`) : page [/assistant](src/app/assistant/page.tsx) (statique), lien dans le menu « Comparatifs » et en haut des pages de catégorie. Un visiteur écrit sa question, se connecte, puis la retrouve (navigateur, 1 h). Pro Santé Connect ne transmettait pas la page de retour : cookie `retour_connexion` (15 min), lu par le callback PSC.
- **Interrupteur** dans [/admin/assistant](src/app/admin/assistant/page.tsx) : `app_settings.assistant_actif` (éteint par défaut) pilote le site en ligne ; toujours affiché sur les préversions Vercel (`VERCEL_ENV=preview`) et `npm run dev`, où l'interrupteur est bloqué (base commune, cache de production non rafraîchi depuis ailleurs). Éteint : page et API en 404, aucun lien. [ReglageInterrupteur](src/components/admin/ReglageInterrupteur.tsx) sorti de `ParametresClient`.
- **Limites** ([limites.ts](src/lib/assistant/limites.ts)) : compte avec RPPS, 5 questions par jour et 30 par mois (calendrier de Paris), échecs non décomptés ; table `assistant_questions` (médecin, date, coût, jamais le texte), SQL lancé par David et vérifié (serveur seul en écriture, aucun droit public, RLS active) ; types ajoutés à la main. En production, l'API refuse de répondre sans `ANTHROPIC_API_KEY_ASSISTANT` (sinon dépense non plafonnée).
- Vérif : `tsc`, lint (4 erreurs de `Navbar` antérieures), `npm run build` (`/assistant` `○`, catégories `●`). Build local avec un relais (vraie base en lecture, écritures de l'assistant en mémoire) : interrupteur allumé puis éteint, 401 / 403 / 400 / 429 / 503, 10 envois simultanés à la limite tous refusés, parcours visiteur → connexion → réponse dans Chrome, mobile. **Non essayés** : retour réel de Pro Santé Connect, message de plafond mensuel atteint, question d'un vrai médecin enregistrée dans la table.
- **Article DONUM corrigé en base** (accord de David) : « peut dépasser 4 000 € » → « peut atteindre 2 940 € par an » (corps et extrait), d'après ameli.fr du 15/09/2026. Puis deux passages alignés sur la même page : critères supplémentaires (messagerie de Mon espace santé et application carte Vitale, plus Pro Santé Connect) et seuils 2026 (moyenne DMP / ordonnances numériques à 30 %, un message par an à un patient). Anciennes versions dans l'historique de l'article.
- **Premier retour de David (question d'un médecin de MSP)** : l'assistant proposait Odaiji, sans label MSP, en se fiant à l'étiquette « En groupe ». Consignes : la situation du médecin passe avant les notes ; MSP = étiquettes « Label ASIP-V2 » ou « avancé » (label e-santé maisons et centres de santé) ; contradiction étiquette / rédaction signalée. `classer_logiciels` donne aussi étiquettes et points faibles, et accepte « une étiquette au choix ». « (37 avis) » partout, complété par le code si oublié. Rejoué : 4 réponses sur 4 ne proposent que des logiciels labellisés, Odaiji cité à part.
- **Informations à connaître** (admin, `app_settings.assistant_infos`, 4 000 caractères) : ce que le site ne dit pas (offre d'un éditeur, label en cours) ; relu à chaque question, présenté comme à confirmer s'il s'agit d'une offre.
- **Échanges gardés** (demande de David) : [echanges.ts](src/lib/assistant/echanges.ts), table `assistant_echanges` à part des limites — question, réponse, recherches, jour, numéro de conversation tiré au hasard, aucun lien avec le médecin ; effacés après 12 mois à chaque nouvel ajout ; liste des 100 derniers dans l'admin ; mention sur la page. SQL lancé par David (schéma repris le 28/12, voir plus haut). L'essai de l'admin n'enregistre toujours rien.
- **Étiquettes du label MSP en retard sur la liste de l'ANS** (constat ; Doctolib, Maiia, Premiocare et XMED corrigés le 28/12) : Doctolib Médecin et Maiia Médecin labellisés sans étiquette ; Premiocare et XMED étiquetés alors que leur fiche dit le contraire ; HelloDoc, AxiSanté, Crossway, Medimust, Medistory et DrSanté en « avancé » alors que l'ANS les donne en « standard » (lu par la recherche web, la page de l'ANS ne s'ouvre pas aux outils).
- Avant d'ouvrir : charte et CGU à relire (questions transmises à Anthropic ; en attente, décision de David), fusion vers `main`, clé dans Vercel Production.

---

## [2026-12-03] — Page d'une maison-mère : marques du groupe et solutions regroupées par marque (en production)

Demande de David : la page d'une maison-mère (Vidal, Olaqin…) n'affichait ni ses marques ni leurs solutions (« Solutions (0) » sur Vidal), alors que la page d'une marque renvoie bien vers sa maison-mère. Choix de David : libellé « Marques du groupe », communautés étendues au groupe.

- **Mise en production** (feu vert de David) : fusion `dev` → `main` sans copie de travail (`e102785`, arbre identique à `dev`), Vercel « Production » `success`. Sur `www` : Vidal, Olaqin, Equasens, Orisha, CompuGroup Medical affichent l'encadré et les solutions par marque (mêmes résultats que l'essai local) ; Weda, Affid et A.D.SION inchangés.

- [editeurs.ts](src/lib/db/editeurs.ts) `getEditeurWithSolutions` : renvoie aussi `marques` (éditeurs dont `parent_id` = cet éditeur, ordre alphabétique) et les solutions de l'éditeur **et** de ses marques (`.in('id_editeur', …)`), notes comprises. Type `EditeurParent` renommé `EditeurResume` ; requêtes typées (plus de `as any`).
- [page éditeur](src/app/editeur/[slug]/page.tsx), si l'éditeur a des marques :
  - encadré **« Marques du groupe »** à droite (logo, nom, nombre de solutions, lien vers la page de la marque), au même endroit que « Fait partie du groupe » sur la page d'une marque ;
  - **« Solutions du groupe (N) »** : d'abord les solutions propres de la maison-mère, puis un bloc par marque (logo, nom, « Voir la page de l'éditeur ») ; une marque sans solution visible n'a pas de bloc, elle n'apparaît que dans l'encadré (Affid, Amedulo, AxiaM, MEDEXT) ;
  - **communautés d'utilisateurs** de toutes les solutions du groupe, dans le même ordre, avec le nom de la marque à côté de la solution quand il diffère ([EditeurCommunautes](src/components/solutions/detail/EditeurCommunautes.tsx)).
  - Pages des marques et des éditeurs sans groupe : inchangées. Migration au fil de l'eau : `Card` (carte maison-mère, mot de l'éditeur, communautés).
- **Fraîcheur** : nouveau [revalidate-editeur.ts](src/lib/revalidate-editeur.ts) `revalidatePagesEditeurEtGroupe` — la page de la maison-mère est revalidée avec celle de la marque (solution enregistrée depuis l'espace éditeur, rattachement / détachement de solution dans l'admin, création d'éditeur) ; quand la fiche d'un éditeur change (admin, espace éditeur, suppression), aussi les pages de ses marques (son nom et son logo y figurent) et l'ancienne maison-mère si le rattachement change. La note « pas de cascade maison-mère » du 2026-08-19 n'est plus vraie. Chemins rares, jamais celui des évaluations.
- AxiaM : éditeur gardé volontairement (historique, absorbé par CGM) ; la solution AxiAM reste rattachée à CompuGroup Medical (décision de David).
- Vérif : `tsc`, lint des fichiers touchés (seuls avertissements `<img>`, comme le reste de la page), `npm run build` (`/editeur/[slug]` reste `●`). Build local (base de production, lecture seule) : Vidal (DrSanté 1, Weda 2 ; communautés Weda), Olaqin (Stellair Intégral, puis A10 Technologie → XMED ; Affid et Amedulo dans l'encadré seulement), Equasens (Calimed, ICT Solutions, Prokov 3), Orisha (5 + Follow), CompuGroup Medical (14 + Aatlantide) conformes ; Weda, DrSanté, Affid (encadré maison-mère, sans regroupement) et 2 éditeurs sans groupe inchangés ; captures bureau et mobile relues ; seule erreur console : `/_vercel/insights/script.js` en 404 (n'existe que sur Vercel).

---

## [2026-11-29] — Blog : ordre des catégories et interrupteur « Sur le blog » dans l'admin (en production)

Demande de David : pouvoir changer l'ordre des catégories du blog depuis l'admin, et masquer une catégorie prévue qui n'a pas encore d'articles.

- **Mise en production** (feu vert de David) : fusion `dev` → `main` sans copie de travail (`6f8c7b7`, arbre identique à `dev`), Vercel « Production » `success`. Sur `www` : `/blog` affiche les 4 filtres dans l'ordre ; `/admin/blog` sans jeton → formulaire de connexion seul ; connecté (lecture seule) : 4 lignes affichées, flèches extrêmes désactivées, aucune erreur JavaScript.

- **SQL lancé par David** : `articles_categories.visible boolean NOT NULL DEFAULT true` (les 4 catégories existantes restent affichées). Droits posés au niveau de la table : colonne lisible par `anon` et `claude_readonly` sans GRANT ; écriture toujours impossible par l'API (seule politique RLS : lecture). Types régénérés = retouche manuelle faite avant (3 lignes `visible`).
- [ArticleCategoriesManager](src/components/admin/ArticleCategoriesManager.tsx) : flèches monter / descendre en début de ligne (désactivées en haut et en bas de liste, et pendant un enregistrement) ; colonne « Sur le blog » avec interrupteur Affichée / Masquée. Mises à jour optimistes, retour à l'état précédent si l'enregistrement échoue. Migration au fil de l'eau : `Card`, `Input`.
- [admin.ts](src/lib/actions/admin.ts) : `reorderArticleCategories` (positions 0..n-1 ; refusé si la liste reçue n'est pas exactement celle de la base, ex. catégorie ajoutée ailleurs entre-temps), `setArticleCategorieVisible` ; `createArticleCategorie` place la nouvelle catégorie en fin de liste (sa position restait vide). Les trois revalident `/admin/blog` et `/blog`.
- [/blog](src/app/blog/page.tsx) : filtres limités aux catégories affichées (retrait du `as any`). Une catégorie masquée reste proposée dans le formulaire d'article (brouillons possibles) ; un article publié qui en fait partie reste listé avec le nom de sa catégorie.
- Vérif : `tsc`, lint des fichiers touchés, `npm run build` (`/blog` reste `○`). Chrome sur le build local (base de production), **20 / 20** : ordre affiché = base, flèches extrêmes désactivées, descendre / monter enregistrés et conservés au rechargement, `/blog` suit l'ordre, Trucs & Astuces masquée puis réaffichée (filtre retiré puis remis, article toujours listé), catégorie d'essai créée en position 4 puis supprimée. Seules erreurs console : `/_vercel/insights/script.js` en 404 (n'existe que sur Vercel). Effet en base : positions remises à 0, 1, 2, 3 (Dossiers thématiques était à 4, même ordre), tout le reste comme avant.

---

## [2026-11-28] — Images de la signature de courriel servies de nouveau (en production)

Demande de David : `https://www.100000medecins.org/images/Fontarabie/CSF-MG.gif` (image de sa signature de courriel) renvoyait 404 depuis le passage au nouveau site.

- [public/images/Fontarabie/](public/images/Fontarabie/) : les 4 GIF du dossier de l'ancien site (`CSF.gif`, `CSF-MG.gif`, `CSF-IDE.gif`, `CSF-SF.gif`), repris à l'identique de `Documents\backup-www-gandi\htdocs\images\Fontarabie` (les deux autres copies dans `Downloads` sont identiques). Fichiers servis tels quels, sans redirection. `CSF-Ortho.gif` (dossier `SISA Fontarabie\Visuels\Site`) n'était pas sur l'ancien site : pas ajouté.
- Commit `51c8dcb` sur `dev`, reporté sur `main` sans copie de travail (`256cf1e`, seules les 4 images ajoutées à `main`), Vercel « Production » `success`. Sur `www` : les 4 adresses répondent `200`, `image/gif`, aucune redirection, contenu identique aux originaux (SHA-256).

---

## [2026-11-28] — Blog : taille choisie avant « Rédiger maintenant », réécriture plus courte / plus longue (en production)

Demande de David : choisir la taille avant « Rédiger maintenant » (jusqu'ici seulement par « Ouvrir le formulaire ») et pouvoir réécrire un article déjà rédigé en plus long ou plus court.

- **Propositions de sujets** ([PropositionsArticlesPanel](src/components/admin/PropositionsArticlesPanel.tsx)) : sélecteur Brève / Article / Dossier sur chaque carte, taille proposée par l'IA présélectionnée (remplace le badge de taille). Transmise à [`redigerMaintenant`](src/lib/actions/propositions-articles.ts) (valeur contrôlée, repli sur la taille de l'IA) et au lien « Ouvrir le formulaire » (`?longueur=`, lu par [nouveau/page.tsx](src/app/admin/blog/nouveau/page.tsx)).
- **Réécriture** : boutons « Plus court » / « Plus long » au-dessus du contenu dans [ArticleForm](src/components/admin/ArticleForm.tsx), nombre de mots affiché. Route [/api/reecrire-article](src/app/api/reecrire-article/route.ts) (admin ou contenu, `maxDuration` 300) → `reecrireArticle` dans [article.ts](src/lib/ai/article.ts) : même modèle (`claude-sonnet-4-6`) et même prompt de style que la rédaction ; part du texte en place (retouches comprises) ; cible environ −40 % / +50 % (plus court à partir de 250 mots, plus long jusqu'à 3 000) ; aucun fait ajouté ; images, liens et tableaux à recopier, pertes signalées ; longueur inchangée signalée ; la note finale « données à vérifier » n'est pas remise si la rédaction l'a retirée (elle l'était dans le premier essai). Rien n'est enregistré : le texte du formulaire est remplacé, « Revenir à la version précédente » dépile ; à l'enregistrement, la fenêtre de comparaison habituelle s'affiche.
- Module neutre [longueurs-article.ts](src/lib/longueurs-article.ts) (tailles, compte de mots, cibles) importable côté navigateur sans le SDK. `/api/generer-article` contrôle aussi la taille reçue.
- Migration au fil de l'eau : panneau « Générer avec Claude » et meta description sur `Textarea` / `Button`.
- Vérif : `tsc`, lint (seule erreur restante d'ArticleForm antérieure : effet de restauration du brouillon), `npm run build`. Chrome sur le build local (base de production, rien enregistré) : sélecteur affiché (Article présélectionné), clic sur Dossier → `redigerMaintenant(id, "dossier")` (requête interceptée et annulée, proposition restée « proposée », 10 articles avant et après), lien `…&longueur=dossier` → Dossier enfoncé dans le formulaire ; brouillon MSSanté de 1 368 mots : plus court → 965 mots (41 s), plus long → 2 310 mots (96 s), « Revenir » rend le texte d'origine à l'identique, article en base inchangé. Après correction de la note finale : 1 368 → 968 mots, aucune note ajoutée.
- **Mise en production** : `dev` contient aussi `f228c48` (purge annuaire, pas encore en production) → seul `23c031b` reporté sur `main` sans copie de travail (`8963229`), Vercel « Production » `success`. Sur `www` : route sans connexion admin → `401` ; 16 cartes de sujets avec le sélecteur ; « Plus long » sur le brouillon MSSanté → 1 368 → 2 188 mots en 91 s (sous la limite de 300 s), article en base inchangé, aucune erreur JavaScript.

---

## [2026-11-28] — Annuaire : durées de conservation promises par la charte (fiche, identité PSC, sauvegardes) ; données de médecins dans le dépôt public

Décisions de David du 28/11 sur les 4 points de la revue des CGU et de la charte ([note](docs/2026-11-19-annuaire-cgu-charte.md)) : identité PSC sans compte ni fiche effacée à 36 mois ; promesse « masquer sa position sur la carte » retirée (déjà fait dans `charte.html`) ; archives de sauvegarde limitées à 12 mois ; règles d'usage acceptées dans l'application. Puis accord sur la proposition « fiche masquée à 24 mois, effacée à 36, avec e-mail préalable ».

### Fiche masquée à 24 mois sans connexion, effacée à 36 (en production le 29/11)
- **Mise en production** (feu vert de David) : fusion `dev` → `main` sans copie de travail (`10ef523`, arbre identique à `dev`), Vercel « Production » `success`. Sur `www` : route de purge `401` sans secret (non déclenchée à la main, premier passage au cron du dimanche) ; `/admin/emails` sans jeton → page de connexion, aucune donnée. Aucune fiche concernée avant octobre 2028 (2 fiches, enregistrées les 08/11 et 14/11/2026).
- **SQL lancé par David** : 3 colonnes sur `fiches_annuaire` (`inactivite_avis_masquage_le`, `inactivite_masquee_le`, `inactivite_avis_effacement_le`) ; déclencheur `annuaire_horodater_fiche` retouché : une mise à jour qui pose une de ces dates (écriture de la purge) garde `mise_a_jour`, sinon l'e-mail ou le masquage remettait le compteur à zéro. 3 colonnes et non 2 comme proposé : le masquage doit aussi être reconnu par le déclencheur. Constaté en base, types régénérés (seule différence : les 3 colonnes).
- [purge-fiches.ts](src/lib/annuaire/purge-fiches.ts) `purgerFichesInactives`, appelée par la purge hebdomadaire avant celle des identités ([purge-donnees](src/app/api/cron/purge-donnees/route.ts), clés `fiches_avis_masquage`, `fiches_masquees`, `fiches_avis_effacement`, `fiches_effacees`, `fiches_erreurs`) :
  - connexion = dernière connexion PSC (site ou application) ou dernier enregistrement de la fiche ;
  - e-mail 30 jours avant le masquage (fiche publiée) et 30 jours avant l'effacement, à l'adresse d'un compte lié si elle n'est ni fictive (`psc-…`) ni marquée non vérifiée ; un e-mail ne vaut que s'il est postérieur à la dernière connexion ; tant qu'il n'est pas parti, rien n'est masqué ni effacé ; sans adresse, l'étape a lieu à sa date ;
  - masquage = `publiee = false` (accord effacé par le déclencheur : republier vaut nouvel accord) ; effacement = fiche (portable, compétences en cascade) et propositions en attente, seulement une fois la fiche hors ligne ; conditions reprises à l'écriture (fiche enregistrée entre-temps : rien).
- E-mails : [avis-inactivite.ts](src/lib/annuaire/avis-inactivite.ts) (SendGrid, modèles `annuaire_inactivite_masquage` / `annuaire_inactivite_effacement`, variables `{{salutation}}`, `{{date}}`, `{{lien_fiche}}` → `/mon-compte/annuaire`), listés dans Admin → Emails (relecture, envoi de test). Modèles à verser par [verser-modeles-annuaire-inactivite.ts](scripts/verser-modeles-annuaire-inactivite.ts) (n'écrase jamais) — **versés le 29/11 avec l'accord de David** (`--execute`, relecture du script OK, relu en base : libellé « Annuaire des confrères », variables présentes, `master_layout` avec `{{contenu}}`). Sans modèle, l'e-mail échouerait, la fiche ne serait pas masquée et l'erreur sortirait dans la réponse du cron.
- Cron toujours non gaté par `crons_routiniers_actifs` : ses e-mails sont les préavis promis, les couper repousserait les effacements.
- **Essai** sur la base commune (7 fiches fictives `999000002xx`, comptes `example.com`, date simulée de 22 à 36 mois, envoi factice, passage limité aux RPPS fictifs), **30 / 30** : rien à 22 mois ; envoi en panne → rien d'enregistré ; e-mail de masquage aux 2 adresses vérifiées, date annoncée = envoi + 30 jours, `mise_a_jour` inchangée ; à 24 mois les 3 fiches sans adresse utilisable (sans compte, non vérifiée, fictive) masquées, accord effacé, la fiche prévenue attend ses 30 jours puis est masquée ; fiche reconnectée après l'e-mail : rien ; 2ᵉ passage : rien ; e-mails d'effacement ; à 36 mois les 4 sans adresse effacées, les 2 prévenues 30 jours après (portable, compétences, proposition effacés) ; un enregistrement ordinaire fait avancer `mise_a_jour` et garde l'accord ; 2 vraies fiches identiques avant / après. Tout effacé, relu (6 identités, 2 fiches, 330 compétences).
- `tsc`, lint des fichiers touchés, `npm run build` (routes inchangées).

### Identité PSC effacée 36 mois après la dernière connexion (en production le 28/11)
- **Mise en production** (feu vert de David) : fusion `dev` → `main` sans copie de travail (`fbb8d4f`, arbre identique à `dev`), Vercel « Production » `success` ; route de purge protégée (`401` sans secret), non déclenchée à la main : premier passage au cron hebdomadaire. Aucune identité concernée avant le 15/11/2029 (6 identités, 5 sans compte, 0 candidate).
- [purge-identites.ts](src/lib/annuaire/purge-identites.ts) `purgerIdentitesSansCompteNiFiche`, appelée par la purge hebdomadaire ([purge-donnees](src/app/api/cron/purge-donnees/route.ts), nouvelle clé `identites_psc_sans_compte_ni_fiche` dans la réponse) : identités sans compte (`user_id` vide) ni fiche, `derniere_connexion_psc` de plus de 36 mois ; conditions reprises dans la suppression (une identité rattachée ou reconnectée entre-temps reste) ; lots de 200, 1 000 au plus par passage. Cascade relevée en base : lignes du journal des affichages effacées, proposition en attente gardée sans auteur (`SET NULL`). Identités liées à un compte : suivent le compte (cascade existante) ; avec fiche : suivent la fiche.
- **Essai** sur la base commune (identités fictives `999000001xx` datées de 2020, compte `example.com` ; aucune vraie identité de plus de 36 mois, la plus ancienne date du 15/11/2026), **11 / 11** : sans compte ni fiche effacée ; avec fiche, avec compte, connectée le jour même gardées ; fiche intacte ; journal effacé ; proposition sans auteur ; 2ᵉ passage : 0 ; 6 vraies identités intactes. Tout effacé, relu (6 identités, 2 fiches, 330 compétences).
- `tsc`, lint des 2 fichiers, `npm run build` (route `ƒ /api/cron/purge-donnees`).

### Sauvegardes : archives mensuelles gardées 12 mois
- [backup-supabase.ps1](scripts/backup-supabase.ps1) : `$ARCHIVE_MOIS = 12` ; après la création de l'archive du mois, suppression des archives dont la date (lue dans le nom `supabase_backup_AAAA-MM-JJ_HH-mm.dump`) a plus de 12 mois moins 8 jours (backup hebdomadaire : aucune ne dépasse 12 mois) ; un nom hors modèle n'est pas touché ; chaque suppression journalisée. Essai du bloc sur un dossier fictif, **6 / 6** ; syntaxe vérifiée. Archives actuelles (août à novembre 2026) : rien à supprimer avant août 2027.
- Hors du script, d'autres copies restent sans limite (`backups/`, `firebase-final-backup/`, copies Firebase) : TODO.

### Règles d'usage dans l'application
- Consigne pour la session messagerie : [2026-11-28-prompt-messagerie-regles-annuaire.md](docs/2026-11-28-prompt-messagerie-regles-annuaire.md) (écran d'acceptation des articles 4 bis et 4 ter avant le premier accès à l'annuaire, version gardée sur l'appareil, durées pour sa politique de confidentialité).

### Trouvé en passant : données de médecins dans le dépôt GitHub public
- Le dépôt est **public** et suit 4 fichiers `docs/backup-fix-*.json` (28/05, `3519262`) : environ 500 lignes avec RPPS, logiciel, notes de l'évaluation, et nom du médecin dans deux d'entre eux. Rien modifié : décision de David attendue (TODO, URGENT).

---

## [2026-11-26] — Correctifs de sécurité et email redemandé après un avis (en production le 27/11)

**Mise en production (27/11, feu vert de David)** : fusion `dev` → `main` sans copie de travail (`9d4364e`, arbre identique à `dev`), Vercel « Production » `success`. Rejoué sur `www.100000medecins.org` : encart email (affichage, enregistrement, `email_non_verifie`, mesure, encart masqué ensuite), profil forgé sur un compte avec RPPS (rien d'écrit hors formulaire, nom intact), étape email de l'avis anonyme avec Turnstile chargé ; comptes de test supprimés, aucune ligne restante. Test d'envoi SendGrid depuis Admin → Emails fait par David : fonctionne.


Décisions de David du 26/11 : faire tous les correctifs de sécurité en attente ; redemander l'email après le dépôt d'un avis ; ne pas bloquer le contrôle CSRF PSC (sujet clos) ; sitemap clos ; projet Firebase à supprimer par David (copie complète déjà sur le NAS).

- **Actions serveur qui écrivaient tout l'objet reçu** (trouvé en relisant le code) : une action serveur s'appelle sans passer par le formulaire, et le type TypeScript ne filtre rien à l'exécution.
  - [user.ts](src/lib/actions/user.ts) `updateProfile` : `...userData` écrit par le service role → un compte pouvait s'écrire `rpps` (statut vérifié), `role`, `editeur_id`… Liste blanche des champs du profil ; `nom` / `prenom` verrouillés pour un compte PSC ; `contact_email` retiré (le changement d'adresse passe par le lien de confirmation).
  - [admin-users.ts](src/lib/actions/admin-users.ts) `updateEditeurByUser` / `updateSolutionByEditeur` : un éditeur pouvait écrire n'importe quelle colonne de son éditeur ou de ses fiches (avis de la rédaction, catégorie, `actif`…). Listes blanches des champs de l'espace éditeur.
  - [notifications.ts](src/lib/actions/notifications.ts) `updateNotificationPreferences` : l'objet reçu était étalé après `user_id` → préférences d'un autre compte modifiables. Seules les 4 cases booléennes passent, `user_id` en dernier.
- **Évaluation anonyme** ([evaluation.ts](src/lib/actions/evaluation.ts), [page noter](src/app/solution/noter/[...slug]/page.tsx)) : Turnstile (même widget que l'inscription) sur l'étape email, vérifié côté serveur ; contrôle de l'adresse, des notes et du logiciel (actif) avant toute écriture ; message d'erreur affiché et widget réarmé.
- **`checkEmailExists`** retirée (plus appelée nulle part). La fonction SQL `check_auth_email_exists` (SECURITY DEFINER, exécutable par `anon`) disait à n'importe quel visiteur si une adresse a un compte → supprimée par le SQL.
- **Adresse saisie sans preuve** (observation du 12/11) : nouvelle colonne `users.email_non_verifie`, posée par `completeProfile` et la nouvelle demande d'email quand l'adresse est nouvelle pour le compte. Une adresse non vérifiée ne sert plus à rattacher des évaluations en attente (route PSC, `rattacherEvalsAnonymes`, via `adressesProuvees` dans [en-attente-psc.ts](src/lib/evaluations/en-attente-psc.ts)) et le compte sort de la liste « comptes vérifiés » de la relance PSC (l'évaluation reste relancée avec son lien). La marque tombe au clic d'un lien reçu à cette adresse : changement d'email confirmé, `email_change` Supabase, lien de l'évaluation (`parJeton`). Pas de rattrapage des comptes existants.
- **Email redemandé après un avis** : encart [DemandeEmailApresAvis](src/components/mon-compte/DemandeEmailApresAvis.tsx) en tête de « Mes évaluations » pour un compte sans adresse réelle (« Merci pour votre avis ! » juste après un dépôt, `?evaluation=enregistree`), action `enregistrerEmailApresAvis` (même traitement que l'écran de complétion : fusion si l'adresse a déjà un compte, adresse de connexion alignée, profil complet si l'identité l'est). Mesure `apres_avis_view` / `apres_avis_success` dans `psc_session_events`. `/completer-profil` inchangé. Bandeau « Votre évaluation a bien été enregistrée » pour les autres comptes.
- **Droits des 4 tables** (2ᵉ passage du 06/10), relevé du 26/11 : `anon` et `authenticated` avaient tous les droits de table ; trous confirmés — questionnaire de thèse insérable en « publié », revendication éditeur et proposition à statut libre, « solutions utilisées » sans limite. SQL donné à David (dépôt en attente seulement, plus d'écriture directe des revendications et propositions, « solutions utilisées » limitées à ce que fait le site).
- SendGrid : clé du site restreinte par David ; vérifié (droits = envoi + statistiques, `403` sur contacts et clés, envoi bac à sable `200`) ; le site n'appelle que l'envoi.
- Vérif : `tsc` OK, lint des fichiers touchés sans nouvelle erreur (les erreurs restantes de la page noter et de « Mes évaluations » sont antérieures), `npm run build` vert, routes inchangées. `src/types/database.ts` complété à la main (colonne, fonction retirée) en attendant la régénération. **Ordre** : le SQL (au moins la colonne) avant toute mise en ligne de ce code, `dev` compris (base partagée).
- **27/11, après le SQL lancé par David** : colonne et politiques constatées en base, fonction absente ; types régénérés = fichier retouché (aucune différence). Compte de test temporaire (créé puis supprimé, rien ne reste) : 17 / 17 essais conformes par l'API publique (questionnaire « publié » refusé, dépôt en attente accepté, revendication et proposition directes refusées, « solution utilisée » limitée à « instanciée » / « ancienne », suppression directe refusée, fonction introuvable, RPPS et marque d'adresse non modifiables, lecture publique conservée). Sur `dev` (navigateur) : encart « Merci pour votre avis ! » → adresse enregistrée (`email`, `contact_email`, adresse de connexion), `email_non_verifie = true`, profil complet, mesure `apres_avis_view` / `apres_avis_success`, encart absent ensuite ; requête de profil forgée (`rpps`, `role`, `email_non_verifie`, `nom`) → seuls les champs du formulaire écrits, `nom` / `prenom` intacts pour un compte avec RPPS ; étape email de l'avis anonyme : widget Turnstile chargé, bouton bloqué sans jeton (un navigateur automatisé n'en obtient pas, comme l'inscription en production). Aucune erreur JavaScript.

---

## [2026-11-26] — « Publier » un article revalide la bonne adresse (en production) ; revue de la TODO

- [admin.ts](src/lib/actions/admin.ts) `publishArticle` (bouton « Publier » du panneau réseaux sociaux) : relit le slug au moment de la mise à jour et revalide `/blog/<slug>` et l'accueil, au lieu de `/blog/<id>` (adresse inexistante) ; la page de l'article et l'aperçu blog de l'accueil pouvaient attendre jusqu'à 1 h. Build vert, fusion `dev` → `main` sans copie de travail (`e5c2022`), Vercel « Production » `success`.
- Vérifications en base (lecture) :
  - Relance PSC du 23/11 : les 5 comptes vérifiés (Mercier, Francis, Sidorkiewicz, Longépé, Pineau) ont bien été épargnés (toujours 3 relances, la dernière le 09/11) ; 110 relances parties, dont 102 quatrièmes et dernières.
  - Contrôle CSRF de la connexion PSC (`state_check` depuis le 08/10) : `ok` 63, `absent` 420 (87 %), `different` 0 → bloquer refuserait près de 9 connexions sur 10 ; décision laissée à David (reco : ne pas bloquer).
  - Entonnoir `/completer-profil` : 117 emails laissés sur 408 médecins passés par l'écran (29 %), 0 erreur ; les choix de notifications du 23/09 n'ont pas changé le taux (27-35 % des nouveaux comptes PSC par mois).
  - 69 évaluations enregistrées depuis le SQL du 06/10 (vérification restée ouverte dans la TODO).
  - `evaluations_firebase_backup` n'existe plus en base ni dans les types : suppression faite à une date non notée. Export local présent sur AzertyPC. Avant de supprimer le projet Firebase : il ne contient pas que les évaluations, et aucun export complet de l'original n'existe (signalé à David).
- TODO : 9 éléments archivés dans [TODO-archive.md](TODO-archive.md) — faits (vidéo native, studio Instagram, Vercel Pro, `publishArticle`), abandonnés par David (ISNAR, Whydoc, prix et coordonnées des éditeurs, affichage des prix, info-bulle de la note globale).

---

## [2026-11-26] — Wysor dupliqué dans IA Documentaires (logiciel « frontière »)

Demande de David : Wysor, saisi dans IA Scribes, est aussi une IA documentaire. En attendant qu'une fiche puisse appartenir à deux catégories (réflexion en cours), copie de la fiche.

- Script générique [dupliquer-solution.ts](scripts/dupliquer-solution.ts) (`--source <slug> --categorie <slug> --slug <nouveau>`, dry-run par défaut, `--execute`, backup, relecture, relançable) : copie la ligne `solutions` (nouveau slug, catégorie cible), les étiquettes de même libellé dans la catégorie cible, galerie, vidéos, communautés approuvées, solutions liées. Pas les avis, notes, favoris, critères actifs, revendication éditeur.
- Exécuté : fiche `wysor-documentaire` (`1aad5145-…`) dans IA Documentaires ; backup `backups/dupliquer-solution-wysor-2026-11-26T13-56-18-222Z.json`. Étiquettes reprises : RGPD, HDS, Serveurs UE ; **sans équivalent** (à cocher dans l'admin si besoin) : « Essai gratuit », « Non (copier/coller) ». Relance : « Rien à faire ».
- Vérifié : description, avis rédactionnel, logo, site, éditeur identiques (requête indépendante) ; en production `/solutions/ia-documentaires/wysor-documentaire` → `200`, présente dans la liste IA Documentaires. L'évaluation de la copie passe par le questionnaire IA documentaires (catégorie prise dans l'adresse de `/solution/noter`).
- Limites connues : deux pages au même `<title>` (« Les avis de vos confrères sur Wysor ») ; avis et notes séparés entre les deux fiches ; toute modification est à faire deux fois.

---

## [2026-11-19] — Recherche rapide pilotable au clavier (en production)

Remontée d'utilisateurs : impossible de parcourir les résultats de la recherche (loupe du menu) avec les flèches.

- [SearchOverlay.tsx](src/components/search/SearchOverlay.tsx) (`43c5612`) : flèches bas/haut parcourent tous les résultats dans l'ordre affiché (solutions, éditeurs, comparatifs, articles, glossaire, puis « Voir tous les résultats »), et reviennent au champ après le dernier ; flèche haut depuis le champ va sur « Voir tous ». Entrée ouvre le résultat surligné, ou `/recherche` si rien n'est surligné (comme avant). Le survol à la souris déplace le même surlignage (un seul élément en surbrillance). Surlignage remis à zéro à chaque frappe et à chaque nouvelle liste. Retrait du cast `handleSubmit as unknown as …` sur « Voir tous ».
- Vérif : `tsc`, lint du fichier, `npm run build` ; essai Chrome sur le serveur local (« chaman » : 3 éléments, « agenda » : 12 éléments sur 3 sections) — parcours bas/haut, retour au champ, souris puis flèche, remise à zéro à la frappe, Entrée sur un résultat → bonne fiche, Entrée sans surlignage et sur « Voir tous » → `/recherche?q=…`, aucune erreur JavaScript.
- Mise en production : fusion `dev` → `main` sans copie de travail (`merge-tree` + `commit-tree`), arbre identique à `dev` (`ba0d616`). Vercel « Production » `success` ; même essai Chrome rejoué sur `www.100000medecins.org` (« chaman ») : tout conforme, aucune erreur JavaScript.

---

## [2026-11-19] — Annuaire toutes professions en production

« Go » de David (19/11). Les CGU et la charte de l'annuaire seront revues avec lui, puis relues par la juriste (pas de réponse d'elle à ce jour).

### Mise en production — `dev` fusionné dans `main` (`a85e7a0`)
- Fusion calculée sans copie de travail (`git merge-tree`, puis `commit-tree`) : le dossier partagé reste sur `dev`. **Sans conflit, arbre fusionné identique à `dev`** (`8e44eac`, build vérifié le 17/11, Vercel `dev` `success`). Emporte `6c0211b` (toutes professions) et la doc du studio Instagram (`8e28041`).
- Base : rien à faire, déjà migrée et catalogue déjà versé le 17/11 (base commune à `dev` et à la production).
- Vercel « Production » `success`. **Vérifié en production** (lecture seule) : accueil `200` ; `/api/annuaire/app/fiches` et `/session` → `404 annuaire_ferme` (annuaire toujours éteint) ; `/annuaire` sans connexion → `307` vers la connexion ; `/admin/intitules` sans jeton → formulaire de connexion seul, aucune compétence dans la page.

### CGU et charte de l'annuaire — version revue (proposition, rien de publié)
- [docs/annuaire-textes/](docs/annuaire-textes/) (`cgu.html`, `charte.html`) : brouillons du 05/10 (dépôt messagerie) mis à jour d'après le code : médecins seuls sur le Site, toutes professions dans l'application, « compétences » par profession, « nouveaux patients » au lieu des « disponibilités », identité PSC enregistrée (y compris sans compte), données ANS limitées aux médecins, géocodage IGN et « Autour de moi », carte sans masquage, droits exercés aussi depuis l'application, date sur les CGU. `/cgu` et `/rgpd` inchangées en base depuis le 05/10.
- Note : [docs/2026-11-19-annuaire-cgu-charte.md](docs/2026-11-19-annuaire-cgu-charte.md) (changements, promesses vérifiées, 4 points à trancher, conditions techniques non remplies : masquage 24 / effacement 36 mois, sauvegardes 12 mois).

---

## [2026-11-17] — Annuaire : l'application ouverte à toutes les professions de santé, catalogue par profession (en production le 19/11)

Consigne de la session messagerie (`docs/prompt-site-2026-11-17-toutes-professions.md` du dépôt messagerie), décisions de David du 17/11 : « 100 000 Messages » ouvert aux infirmiers, kinés, pharmaciens, sages-femmes, dentistes… ; fiches vues de tous les professionnels connectés par PSC depuis l'application, « Ma fiche » remplie depuis l'application ; **le site reste réservé aux médecins** (connexion PSC du site non touchée) ; fiches déjà publiées gardées sans nouvel accord ; « nouveaux patients » toujours pour les seuls généralistes. Contrat : « Ajout du 17/11 » de [docs/2026-10-10-annuaire-tranche-3.md](docs/2026-10-10-annuaire-tranche-3.md).

### Base — migration en deux étapes lancée par David (vérifiée)
- **A** : `intitules.professions text[] not null default '{10}'` (contrôle : codes à deux chiffres) ; index unique du libellé limité aux compétences **validées** (une proposition d'une autre profession peut porter le libellé d'une compétence existante) ; `annuaire_portable_pour` accepte tout lecteur présent dans `identites_psc` (le site garde son contrôle « médecins » par `annuaire_lecteur_autorise`).
- **B** : `annuaire_filtres`, `annuaire_rechercher` et `annuaire_fiche` rendent `code_profession` (profession de l'auteur d'une fiche). SQL généré à partir des définitions relues en base, comparé ligne à ligne ; après passage, les 4 définitions en base sont **identiques** au SQL prévu, droits inchangés (`authenticated` + `service_role`, rien pour `anon`). Anciennes définitions archivées en fin du doc (retour arrière).
- Types régénérés : 5 lignes ajoutées, rien de retiré.

### Code (`6c0211b`, `dev`)
- **API de l'application** ([app-session.ts](src/lib/annuaire/app-session.ts), [fiche-serveur.ts](src/lib/annuaire/fiche-serveur.ts), `src/app/api/annuaire/app/*`) :
  - plus de refus des non-médecins (`profession_non_admise` reste au contrat) ; `authentifierApp` rend la profession (vide = médecin) ;
  - `GET /ma-fiche` : `code_profession`, catalogue = compétences validées **de sa profession** + ses propositions, chaque intitulé avec `professions` ;
  - `PUT /ma-fiche` : une compétence ajoutée hors de ce catalogue → `422` ; une compétence déjà cochée reste acceptée (profession retirée plus tard par l'association) ;
  - `POST /competences` : `existant` seulement dans son catalogue ; un libellé qui n'existe que pour d'autres professions devient une proposition, `professions` = celle du proposant ;
  - `GET /fiches` : `code_profession` sur chaque fiche, `professions` sur chaque compétence, catalogue entier ;
  - textes d'accord version **`2026-11-17`** (« professionnels de santé »).
- **Site** : « Ma fiche » ne propose que les compétences des médecins ; recherche, carte et fiche d'un confrère affichent la profession d'une fiche non médecin à la place de la spécialité ([affichage.ts](src/lib/annuaire/affichage.ts)), « Dr » pour médecins, pharmaciens et chirurgiens-dentistes seulement (décision de David) ; la recherche par compétence du site utilise le catalogue entier ; quatre phrases devenues fausses corrigées (intro de « Ma fiche », mentions « déclarées par… »).
- **Admin** ([/admin/intitules](src/app/admin/intitules/page.tsx)) : professions de chaque compétence (pastille, cases à cocher, filtre), choix des professions à l'ajout ; une proposition montre la profession de son auteur, et si une compétence validée porte le même nom, « Fusionner » est présélectionné : la fusion l'ouvre à cette profession (sans ajouter un synonyme identique au libellé). Message de refus d'« Accepter » sur un libellé déjà validé adapté.
- **Catalogue** : [annuaire-catalogue-professions.ts](scripts/annuaire-catalogue-professions.ts) (dry-run, contrôle des doublons contre la base, backup, relecture), source `scripts/data/annuaire-catalogue-professions.json` (copie du fichier de la messagerie) ; catalogue reporté dans `annuaire-catalogue-initial.json` (330 entrées, `professions` sur chacune) et pris en compte par `annuaire-catalogue-initial.ts`.

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build`.
- **Essai local** (build de production, faux PSC, infirmière, médecin et pharmacienne fictifs, compte d'essai `example.com`, intitulés d'essai), **64 / 64** : sessions des trois professions ; catalogues séparés (infirmière sans les compétences des médecins, médecin sans celles des infirmières) ; `422` sur une compétence d'une autre profession ; `409` sur l'ancienne version d'accord ; fiches publiées ; propositions (« ecg » par l'infirmière → proposition pour 60 ; intitulé de sa profession → existant) ; `/fiches` lu par l'infirmière avec `code_profession` et le catalogue entier ; portable affiché par l'infirmière et tracé ; fonctions du site avec `code_profession` (fiche, recherche avec et sans position, compteur inchangé) ; navigateur : infirmière sans « Dr » avec « Infirmier », pharmacienne « Dr … / Pharmacien », « Ma fiche » du médecin sans compétence d'infirmière et avec le nouveau texte d'accord ; admin : accepter un libellé déjà validé refusé, fusion qui ouvre aux médecins, refus, filtre, retrait d'une profession (la fiche garde la compétence, plus proposée), ajout pour les orthophonistes ; aucune erreur JavaScript. Tout effacé ; requête indépendante : base revenue à 5 identités, 212 intitulés, 2 fiches, 2 compétences cochées.
- **Non essayé** : le refus d'une infirmière par la connexion PSC du site (il faudrait un vrai échange avec PSC) ; fichier inchangé (`psc-callback`, refus des non-médecins).
- Vercel `dev` `success` ; `dev.100000medecins.org` répond (`/fiches` sans jeton → `401`).

### Catalogue versé (accord de David, après la mise en ligne sur `dev`)
- Dry-run sans anomalie, puis `--execute` : backup `backups/annuaire-intitules-2026-11-17T17-10-24-878Z.json` ; **118 créées, 37 ouvertes à d'autres professions**, relecture conforme ; relancé : « Rien à faire ».
- Requête indépendante : 330 compétences = 175 réservées aux médecins + 37 partagées + 118 des autres professions ; les médecins voient toujours 212 compétences ; par profession : infirmier 31, sage-femme 21, psychologue 25, kiné 23, pharmacien 18, orthophoniste 18, ergothérapeute 17, dentiste 15, diététicien 14, psychomotricien 12, podologue 10, orthoptiste 8.
- Signalé, non bloquant : 24 synonymes déjà en double entre compétences des médecins (antérieurs au 17/11).

### Reste
- Essai de l'application contre `dev` (session messagerie) ; relecture du catalogue par David ; report sur `main` sur son « go » ; CGU et charte de l'annuaire avec David (TODO).

---

## [2026-11-12] — Notes figées : un ancien avis re-noté remplace sa note de l'ancien site

Question de David (« les nouvelles notes ne défigeaient pas la note historique ? ») ; décision : option 1, remplacer l'ancienne note par la nouvelle.

### Constat (lecture seule)
- Le calcul des 24 logiciels à note figée n'ajoutait que les avis **créés** après la mise en ligne (12/04). Un avis de l'ancien site re-noté garde sa date de création : sa nouvelle note ne comptait nulle part, l'ancienne restait dans la note figée. Aucune décision écrite ne prévoyait ce cas (seule la mémoire du projet disait « figées jusqu'à ce qu'un médecin refasse le parcours »).
- 58 anciens avis portent une date de note postérieure au 12/04, mais **9 seulement ont changé de note** ; les 49 autres sont des confirmations « toujours d'actualité » (le lien ne change que la date ; 40 datent des 23-25/04, après la relance partie le 23/04).
- La note figée **n'est pas la somme des anciens avis** (90 lignes sur 143 s'en écartent, ex. Premiocare 4,34 figé contre 4,88 pour ses 6 avis) : on ne la recalcule pas, on y **remplace la note du médecin qui re-note**, avec le même poids que les autres votants.
- `firebase-final-backup/` contient l'état du 26/04 (format Supabase). Les notes Firebase des avis viennent des sauvegardes de la correction du 28/05 (`docs/backup-fix-firebase-20260528-*.json`, `nouveaux_scores` / `nouvelle_moyenne`).

### Base
- Table `evaluations_notes_figees` (SQL lancé par David, vérifié) : note de chaque ancien avis telle qu'elle compte dans la note figée ; serveur seul (`anon` / `authenticated` aucun droit, RLS sans règle), lecture pour `claude_readonly`. Types régénérés (+32 lignes).
- [scripts/remplir-notes-figees.ts](scripts/remplir-notes-figees.ts) (dry-run puis `--execute`, refus si la table n'est pas vide, lignes écrites sauvegardées dans `backups/`) : **644 lignes** ; 635 = note actuelle (jamais re-notés ou confirmés : aucun effet), **9 = note Firebase** (Medicab, AxiSanté, DrSanté, Weda ×2, Odaiji ×2, Medistory, HelloDoc). Relu : les 635 identiques aux avis, les 9 différentes.

### Code (`dev`, `40328ae` : code seul, à reporter sur `main`)
- [notes-figees.ts](src/lib/evaluations/notes-figees.ts) : `ecartAvisRenotes`, critère par critère (sous-critères compris) et note globale : nouvelle note − ancienne si le critère a une note figée valable ; nouvelle note ajoutée si l'ancienne ne comptait pas ; critère laissé vide ou note inchangée → rien. `DATE_MISE_EN_LIGNE` y est désormais (une seule définition).
- [recalcResultatsPourSolution](src/lib/actions/evaluation.ts) : en mode figé, lit les anciens avis publiés avec leur note figée et ajoute l'écart ; en cas d'erreur de lecture, n'écrit rien (calculer sans eux effacerait les re-notations). `as any` de la fonction retirés.
- Désormais automatique : re-noter un ancien avis (connecté, ou rattachement PSC du jour) déplace la note ; une confirmation ne change rien.

### Effet attendu (appliqué le 12/11 : voir « Déploiement »)
- 7 fiches, 156 lignes de résultats (38 globales ou critères, 118 sous-critères) ; les 17 autres logiciels ne bougent pas. Note globale : Odaiji 4,66 → 4,69, Medicab 3,90 → 3,88, AxiSanté 2,31 → 2,29, HelloDoc 2,42 → 2,43 ; DrSanté, Weda, Medistory inchangées. Plus gros écart : sous-critère « profil remplaçant » de HelloDoc 3,5 → 3,2 (note figée sur 1 seul avis).

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build`.
- Simulation sur les vraies données : sans le changement, elle retombe exactement sur les notes enregistrées ; avec, mêmes valeurs que la fonction du site.
- **Essai de bout en bout** (build local, vraie route `/api/admin/recalc-solution`, logiciel fictif inactif à note figée, 3 comptes `example.com`), **13 / 13** : comportement d'avant sans note figée ; avis re-noté (globale 3,4 → 3,8, critère 3,4 → 3,9) ; critère non noté sur l'ancien site (nouvelle note ajoutée) ; critère laissé vide (ancienne note gardée) ; avis confirmé sans effet ; avis dépublié. Tout effacé ; 644 notes figées réelles intactes.

### Déploiement (12/11, ordre de David)
- Report sur `main` dans un dossier de travail séparé, code seul : `e7c51f8` (relance PSC, entrée ci-dessous) puis **`3b4aa13`** ; fichier des types : seul le bloc `evaluations_notes_figees` ajouté à la version de `main`. `npm ci`, `tsc`, `npm run build` (pages publiques toujours statiques). Vercel « Production » `success`.
- Recalcul des 7 fiches par `/api/admin/recalc-solution` en production. Lignes de résultats des 24 fiches photographiées avant et après (2 124) : **142 changées**, toutes parmi les 156 qui ont un écart ; pour les 14 autres, l'écart (moins de 0,007) disparaît dans l'arrondi à 2 décimales (Weda, Medistory, DrSanté, un critère de HelloDoc). Aucune autre ligne touchée. Notes globales exactement celles prévues.
- Fiches publiques des 7 logiciels relues : les 5 critères principaux affichent les nouvelles valeurs, aucune page périmée. La note globale affichée est arrondie à 1 décimale (Odaiji 4,7, Medicab 3,9, AxiSanté 2,3, HelloDoc 2,4) : pas de changement à l'écran.
- Les re-notations de Rozand (HelloDoc) et Peltier (Weda), fusionnées plus tôt dans la journée (entrée « Relance PSC »), font partie des 9 et comptent désormais.

---

## [2026-11-12] — Mail de lancement : cause de la casse, nouveau modèle façon lettre du mois, éditeur protégé, envoi en masse corrigé

Signalé par David : mail de lancement cassé dans l'aperçu de l'admin et à la réception d'un test (contenu sur le fond sombre, texte noir, boutons devenus des liens, logo en double, serif).

### Cause
- Le modèle `lancement` avait été modifié le **23/05/2026** dans l'éditeur **visuel** de l'admin (TipTap) : à la première frappe, TipTap réécrit tout le HTML (tableaux à lui avec `<colgroup>`, styles en ligne retirés). Le contenu commençait alors par `<table>` au lieu de `<tr><td>` : injecté dans le tableau du `master_layout`, le navigateur et les messageries le sortent de la carte blanche. Le backup du 10/10 (`backups/modele-lancement-2026-10-10…`) le montrait déjà cassé.
- L'éditeur ouvrait **tous** les modèles en mode visuel par défaut, y compris le `master_layout` (document complet) : une frappe et un enregistrement suffisaient à casser n'importe quel mail.
- Au passage : « Bonjour Dr {{nom}} » alors que l'envoi fournit déjà « Dr. NOM » (→ « Dr Dr. DUPONT ») ; lien agendas vers `/solutions/agenda-medical` (le slug est `agendas-medicaux`) ; l'aperçu de l'admin ne remplaçait pas `{{label}}`.

### Nouveau modèle (en base)
- Source de vérité [scripts/save-lancement-template.ts](scripts/save-lancement-template.ts) (remplace `save-lancement-template.mjs`, version d'avril en document complet, supprimé) : fragment pour le `master_layout`, police posée sur chaque texte (le layout n'en fixe pas), dry-run par défaut, `--preview <fichier>` (rendu complet avec le vrai layout, données fictives), `--execute` avec backup. Articles et images des catégories relus en base ; arrêt si un article n'est plus publié.
- Contenu, façon lettre du mois : accueil (« Le nouveau 100 000 Médecins est là ✨ », « Bonjour {{nom}}, ») ; encadré « Votre avis sur {{solution_nom}} est toujours en ligne » (« Confirmer mon avis en 2 clics », « Le mettre à jour ») ; **À la une** : portabilité des données (cinq éditeurs, sans les nommer) → `/portabilite` ; **Nos derniers articles** : Pro Santé Connect (08/10) et « 46 heures par semaine » (31/08), miniatures recadrées ; **Nouveau sur la plateforme** : 7 catégories (vignettes agendas, IA scribes, IA documentaires ; liens vers les 4 autres), Prévisionnel maison de santé ; **À vous de jouer** : évaluer d'autres outils (`/solution/noter`, vidéo « Votre avis en 5 minutes » du 04/11), études cliniques (texte général, aucune étude nommée) ; transfert à un confrère ; signature « L'équipe 100 000 Médecins ». Pas de questionnaire de thèse (aucun réel en ligne). Sujet et étiquette (« Nouveau site ») inchangés.
- `--execute` le 12/11 : backup `backups/modele-lancement-2026-11-12T15-30-11-388Z.json`, relu identique, puis vérifié par requête indépendante (début `<tr><td`, plus de `colgroup`).
- Rendu vérifié (aperçu complet, Chrome) : 760 px et 375 px, 7 images chargées. ~~Le débordement mobile (17 px) vient de l'en-tête du `master_layout`~~ **Erreur de diagnostic, corrigée dans la suite ci-dessous** : il venait des 3 vignettes de catégories du mail lui-même.

### Éditeur de modèles ([EmailTemplateEditor](src/components/admin/EmailTemplateEditor.tsx))
- Un modèle mis en page (styles en ligne, tableaux, fragment `<tr>`, document complet) s'ouvre en **HTML brut** ; bandeau d'explication ; passer à l'éditeur visuel demande confirmation (« L'éditeur visuel réécrit le HTML… »).
- Aperçu : `{{label}}` remplacé par l'étiquette du modèle (prop `label`, passée par [AdminEmailsAccordion](src/components/admin/AdminEmailsAccordion.tsx)).
- Migration au fil de l'eau : boutons Enregistrer / Tester → `Button`, champs sujet / adresse de test → `Input`. **Non migré** : la fenêtre d'aperçu (`fixed inset-0…` → `Modal`), `Modal.tsx` étant en cours de modification dans une autre session.

### Envoi en masse ([send-lancement](src/app/api/admin/send-lancement/route.ts)) — corrigé avant tout envoi
- Il envoyait à `users.email` : **84** des 750 destinataires ont l'adresse fictive `psc-…@psc.sante.fr` (rebonds, réputation du domaine) et 97 ont saisi une autre adresse. → `adresseEnvoi()` (adresse saisie d'abord, jamais l'adresse fictive), comme la newsletter.
- Il ignorait les préférences : **12** médecins ont refusé les communications. → exclus (`marketing_emails = false`).
- Évaluation citée : la plus récente du médecin (avant : la première rendue par la base). Lecture par pages de 1 000 (851 évaluations aujourd'hui). Envoi par lots de 10, `maxDuration = 300`. La réponse donne les ignorés (désabonnés, sans adresse).
- Destinataires attendus aujourd'hui : **738**.

### Vérif
- `tsc` (src + script ; les erreurs de `.next/dev/types` viennent d'un serveur de développement en cours, hors sujet), lint des fichiers touchés, `npm run build`.
- Navigateur (build local, port 3107, `SENDGRID_API_KEY` et `MAKE_WEBHOOK_URL` neutralisés, lecture seule), **17 / 17** : connexion admin ; « Mail de lancement » ouvert en HTML brut avec le nouveau modèle, bandeau, pas d'éditeur visuel monté ; aperçu : « Nouveau site » à la place de `{{label}}`, « Bonjour Dr. DUPONT, », un seul `<body>`, titre dans la carte blanche, police sans empattement ; bascule vers l'éditeur visuel → avertissement, annulé → toujours en HTML brut ; `master_layout` ouvert en HTML brut ; aucun enregistrement (dates des 3 modèles relues inchangées), aucune erreur JavaScript.
- **Non vérifié** : la réception réelle (aucun mail envoyé par Claude) ; l'envoi en masse (il enverrait pour de vrai).

### Reste
- ~~Code non déployé~~ : **en production depuis le 12/11** (voir « Déploiement » ci-dessous). Envoyer depuis l'admin de production (les liens du mail prennent le domaine d'où part l'envoi).
- `master_layout` : voir la suite.

### Suite (même jour, demandes de David)
- **« Dr Dr. » corrigé partout** : 6 corrections ajoutées à [fix-phrases-modeles-emails.ts](scripts/fix-phrases-modeles-emails.ts) (« Bonjour Dr {{nom}}, » → « Bonjour {{nom}}, ») après vérification que tous les envois de ces modèles fournissent `nom` = « Dr. NOM » ou « Docteur » (relance-evaluations, relance-incomplets, send-etude, send-questionnaire, campagnes, send-infos-mensuels, test-relance-email). Dry-run puis `--execute` : `relance_1an`, `relance_3mois`, `relance_incomplet`, `etude_clinique`, `questionnaire_recherche`, `infos_mensuels` écrits et relus, backups dans `backups/`. Requête indépendante : 0 « Dr {{nom}} » restant dans les modèles, aucun dans les newsletters.
- **Questionnaire d'essai dépublié** : [scripts/depublier-questionnaire.ts](scripts/depublier-questionnaire.ts) (sur le modèle de `depublier-video.ts`), `439da311…` « corrélations… chips et violence » : « publie » → « refuse », comme le bouton « Refuser » de l'admin (déjà masqué du site depuis sa date de fin, le 26/04). Backup, relu. Plus aucun questionnaire publié.
- **Mail de lancement : section « Ces derniers mois »**, sur le modèle du bloc « l'association, c'est aussi » du mail des syndicats, à la place de « À la une » : frise mai–juin (prises de position Ségur vague 2 et IA, lien blog), début juillet (WONCA Europe, 56 évaluations sur le stand, jeu concours), 20 juillet (appel portabilité avec six syndicats), août (cadre d'usage de l'IA à la demande de la DNS), 19 octobre (encadré cinq éditeurs, bouton `/portabilite`) ; puis « Et toute l'année » : représentation DNS / ANS / Assurance maladie, Collège des Médecins Geeks, formations et congrès (textes du mail des syndicats). Faits relevés dans le CHANGELOG (21/07, 01/08, 20-21/10), la page Portabilité et le blog.
- **Débordement mobile** : c'étaient les 3 vignettes de catégories en colonnes fixes (« documentaires » ne tient pas à 375 px). Devenues des blocs de 150 px qui passent à la ligne (3 sur une ligne sur ordinateur, empilés sur téléphone ; Outlook Windows les empile). Mesuré : 375 px → 375, 320 px → 320, plus aucun débordement. L'en-tête du `master_layout` ne déborde qu'à 320 px avec une étiquette longue (« Confirmation d'inscription » → 365 px).
- Modèle réécrit deux fois (`--execute`), backups `modele-lancement-2026-11-12T16-04-58…` et `…T16-06-33…`, relu identique ; requête indépendante : frise et vignettes présentes, pas de balisage TipTap.
- **Constat pour l'en-tête** : aucun modèle, ni le `master_layout`, ne fixe de police (seul le nouveau mail de lancement le fait) : sans police par défaut du lecteur (Outlook pour Windows, aperçu de l'admin), tout s'affiche en Times. Le `master_layout` sert à 15 modèles (tous sauf `lancement_syndicat`, document complet ; la newsletter a son propre gabarit dans le code). Rien modifié, explication donnée à David.
- Au passage : [send-infos-mensuels](src/app/api/admin/send-infos-mensuels/route.ts) envoie le modèle `infos_mensuels` (fragment `<tr><td>`) sans le `master_layout` : il partirait cassé. Aucun bouton n'appelle cette route aujourd'hui.

### Déploiement (accord de David)
- Commits sur `dev` : `796c9e9` (code seul : éditeur, aperçu, envoi en masse) et `da4d8cc` (scripts, CHANGELOG).
- Report du code seul sur `main` : worktree séparé, cherry-pick de `796c9e9` → **`1969ad4`**, sans conflit (les 3 fichiers étaient identiques sur `main` et `dev` avant le changement ; dépendances présentes sur `main`). `npm ci`, `tsc`, build verts ; build `main` essayé en local (envois neutralisés) : 17 / 17, `send-lancement` sans session → 401. `.env.local` copié puis supprimé, worktree vidé et oublié. Scripts et CHANGELOG laissés à `dev`.
- Vercel « Production » `success`.
- **Vérifié en production** (lecture seule) : `send-lancement` et `test-email` sans session → 401 ; même essai de l'admin, **17 / 17** (mail de lancement ouvert en HTML brut avec le nouveau modèle, bandeau, aperçu avec « Nouveau site » et « Bonjour Dr. DUPONT, », avertissement avant l'éditeur visuel, `master_layout` en HTML brut, aucune erreur JavaScript) ; dates des modèles relues inchangées.
- **Non vérifié** : un envoi réel (test ou masse), laissé à David.

### Retouches de David (même soir)
- Étape « Août » (cadre d'usage de l'IA à la demande de la DNS) retirée de la frise.
- WONCA : « Merci à tous les collègues qui ont évalué leurs logiciels sur notre stand, et bravo aux trois gagnantes du jeu concours ! » (le chiffre de 56 n'apparaît plus).
- `--execute` : backup `modele-lancement-2026-11-12T18-57-07…`, relu identique ; requête indépendante : étape « Août » absente, nouvelle phrase présente. Rendu 760 / 375 px sans débordement.

---

## [2026-11-12] — Relance PSC : médecins déjà vérifiés relancés, rattachement à la validation PSC corrigé

David, inscrit et vérifié par PSC, a reçu des relances « validez votre évaluation avec Pro Santé Connect ».

### Constat (lecture seule)
- **David** : évaluation d'essai de Weda du 25/06 déposée sans compte avec `dr.azerad+essai46@…` (Gmail livre l'alias dans sa boîte), jamais validée, relancée les 12/10, 26/10 et 09/11. Son vrai avis Weda est publié depuis le 04/07.
- **7 médecins vérifiés** (RPPS) relancés à l'adresse de leur compte, la relance ne regardant pas si l'adresse appartient à un compte :
  - **avis déjà publié sur le même logiciel** (Rozand / HelloDoc, Peltier / Weda, Sidorkiewicz / Weda) : un avis par compte et par logiciel (`evaluations_user_id_solution_id_key`) ; à la validation PSC, la mise à jour échouait sans message, le site annonçait « évaluation publiée », l'évaluation restait en attente et relancée. Rozand a validé le 08/10 (2 min après le dépôt) et le 19/10 (4 min après la relance), Peltier le 31/10 et le 09/11 : en vain ;
  - **une seule piste suivie** (Longépé) : KelDoc puis Perplexity déposés à 5 min d'écart, validation par le lien de Perplexity ; la route s'arrêtait à la première piste fructueuse (jeton), KelDoc restait en attente ;
  - **jamais validée** (Mercier, Francis, Pineau) : déposée sans être connecté.
- 9 évaluations relancées ont été validées depuis le 12/10.

### Code (`dev`, `af724a3` : code seul, à reporter sur `main`)
- [en-attente-psc.ts](src/lib/evaluations/en-attente-psc.ts), commun : recherche des évaluations en attente par le jeton **et** les adresses ; rattachement une par une, erreurs vérifiées ; si le compte a déjà un avis sur le logiciel et que son identité est vérifiée, **la plus récente l'emporte** (décision de David) : ses notes, sa moyenne et sa date passent sur l'avis du compte, qui garde sa date de création (donc sa place dans le calcul des notes, comme une réévaluation faite connecté), l'évaluation en attente est supprimée ; sans identité vérifiée, rien n'est touché. Suivi « Mes évaluations » créé ou passé à « finalisée ». Adresses des comptes vérifiés (lecture par pages, insensible aux majuscules).
- [psc-callback](src/app/api/auth/psc-callback/route.ts) : s'en sert ; « évaluation publiée » annoncé seulement si une évaluation l'a été ; une erreur de recherche ne bloque plus la connexion.
- [rattacherEvalsAnonymes](src/lib/actions/user.ts) (chargement du profil) : même fonction (la mise à jour groupée échouait en entier au premier conflit), et cherche aussi `email` et `contact_email` du compte.
- [relance-psc](src/app/api/cron/relance-psc/route.ts) : **pas de relance à l'adresse d'un compte vérifié** (décision de David) ; compteur `comptesVerifiesIgnores` dans la réponse ; si la liste des comptes ne se lit pas, rien n'est envoyé. Admin → Emails : même règle pour le compteur, phrase ajoutée au bandeau.
- Inchangé : la confirmation d'inscription par email (compte neuf, pas de conflit possible) ; le mode « association » de la route PSC (le profil, chargé juste après, rattache).

### Données (accord de David)
- [scripts/supprimer-evaluation-en-attente.ts](scripts/supprimer-evaluation-en-attente.ts) : évaluation d'essai `226a3b2a…` supprimée (dry-run puis `--execute`, sauvegarde dans `backups/`).
- [scripts/remplacer-avis-par-evaluation-en-attente.ts](scripts/remplacer-avis-par-evaluation-en-attente.ts) (même fonction que le site ; refus sans connexion PSC réussie après le dépôt ou si un recalcul des notes était nécessaire) : **Rozand** HelloDoc 3,00 → 4,03, **Peltier** Weda 2,50 → 2,30, avec leurs commentaires ; évaluations en attente supprimées, suivis « finalisée » ; les deux lignes sauvegardées dans `backups/`. Notes des fiches inchangées : ces avis datent d'avant le lancement, sur des fiches à note historique figée (comme toute réévaluation d'un avis de l'ancien site). *Dépassé le même jour : voir « Notes figées », ces deux re-notations comptent depuis la mise en production.*
- Relu par requête indépendante : 3 lignes absentes, 1 avis par compte, 130 évaluations en attente sans compte.

### Vérif
- `tsc` (sans erreur hors fichiers générés par un serveur de développement en cours), lint des fichiers touchés (0 erreur), `npm run build`.
- **Essai sur données fictives** (deux comptes `example.com`, trois logiciels sans évaluation, pas de recalcul), **24 / 24** : jeton et adresses réunis, `contact_email` en majuscules retrouvé ; avis plus ancien remplacé, évaluation rattachée, évaluation plus ancienne écartée, avis plus récent intact ; suivis « à compléter » → « finalisée » et créé avec la date déclarée ; rejeu sans effet ; compte non vérifié : rien touché en cas d'avis existant, rattachement en attente sinon ; adresses des comptes vérifiés (7 001) ; sur les 134 évaluations relançables, les 7 relevées sont écartées. Tout effacé (comptes, évaluations, suivis, préférences).
- **Non essayé** : la route PSC et le chargement du profil de bout en bout (il faudrait une vraie identité PSC) ; la tâche de relance (elle enverrait).

### Déploiement (12/11, ordre de David)
- En production avec les notes figées : **`e7c51f8`** sur `main` (voir l'entrée « Notes figées » pour le build et Vercel).
- Admin → Emails en production : **125** évaluations relançables, soit les 130 en attente moins les 5 adresses de comptes vérifiés (Mercier, Francis, Sidorkiewicz, Longépé, Pineau) ; nouvelle phrase du bandeau présente. La relance du lundi 23/11 ne les vise plus.
- Non vérifié : la tâche de relance elle-même (la lancer enverrait). À relire après son passage du 23/11 : `comptesVerifiesIgnores` dans sa réponse.

---

## [2026-11-13] — Studio Instagram en production, tonalités « Orange plein » et « Vert plein »

Ordre de David (« possible d'ajouter les tonalités "orange plein" et "vert plein"… et passe le tout en prod en main »). Il essaiera lui-même en production.

### Tonalités (`d6c73ae`)
- [gabarit.ts](src/lib/reseaux/gabarit.ts) : **Orange plein** et **Vert plein** sur le modèle de « Violet plein » (brique de la couleur, voile de la même couleur, ombre noire) ; **texte noir sur l'orange** (l'orange clair de la charte rend le blanc illisible), blanc sur le vert. Essai préalable avec le vrai gabarit sur deux photos (voile de la couleur contre voile noir) : les deux se lisent, le voile noir fait ressortir l'orange davantage ; choix du modèle « Violet plein » demandé, l'autre reste possible.
- Huit vignettes en **4 colonnes** : briques claires (Tricolore, Orange, Vert, Lavande), puis briques pleines (Orange plein, Vert plein, Violet plein) et Noir et blanc. Identifiants existants inchangés (ils sont enregistrés avec les visuels).
- Tutoriel republié à la même adresse (huit tonalités, nouvelle capture).

### Firefox (question de David : faut-il l'installer ?)
- Non. Seul point propre à Firefox : il refuse de dessiner les logos SVG sans largeur ni hauteur, et le studio les recharge alors avec leurs dimensions. **Chemin simulé dans Chrome** (dessin des SVG d'origine refusé) : 4 refus, logos rechargés, JPEG à **3 pixels près sur 1,46 million** du téléchargement normal.

### Mise en production — `dev` fusionné dans `main` (`2c9abe0`)
- Fusion dans un worktree séparé. 4 conflits (`SocialPanel.tsx`, `admin.ts`, `posts-reseaux.ts`, `database.ts`), fichiers reçus par `main` en reports : aucune ligne propre à `main` hors anciennes versions (dans `database.ts`, d'anciennes colonnes de l'annuaire absentes de la base, types régénérés le 12/11) → version de `dev` partout ; **arbre fusionné identique à `dev`**, couvert par le build vérifié. Emporte aussi l'annuaire « nouveaux patients » (éteint) et l'espace Mon compte commun (extraction fidèle : même rendu tant que l'annuaire est éteint).
- Vercel « Production » `success`. **Vérifié en production** (lecture seule) : accueil `200` ; `/api/annuaire/app/fiches` → `404 annuaire_ferme` (donc `ANNUAIRE_FORCER_ACTIF` n'est pas posé en production) ; `/annuaire` sans connexion → `307` vers la connexion ; `/admin/blog/studio` sans jeton → formulaire de connexion seul ; connecté : bouton « Studio Instagram », studio libre avec 8 tonalités, logos « petite taille » servis, studio d'un article ouvert (photo chargée, accroche demandée à Claude) ; aucune erreur.

---

## [2026-11-13] — Studio Instagram hors article, tutoriel de la community manager (sur dev)

Ordre de David (« fais les deux à la suite maintenant ») : sa question du 12/11 (« accéder à l'outil d'incrustation en dehors d'un article… pour traiter juste une image ? ») puis l'étape 6 du chantier. Contexte donné par David : la community manager publie pour l'instant avec son propre outil ; ce dont elle a besoin, c'est de poser le gabarit sur une image.

### Studio hors article (`6360872`)
- Page **`/admin/blog/studio`** (rubrique Blog, donc ouverte au rôle contenu), bouton **« Studio Instagram »** à côté de « Nouvel article ». Le même [StudioVisuel](src/components/admin/StudioVisuel.tsx), affiché en page (`presentation="page"`, via [StudioLibre](src/components/admin/StudioLibre.tsx)) : photo importée de l'ordinateur ou du téléphone (invitation « Importer une photo » dans l'aperçu), texte libre, téléchargement du post et de la story (`visuel-instagram-post.jpg` / `-story.jpg`). **Rien n'est enregistré ni demandé à Claude** (sans article). Boutons du bas collés à l'écran ; sur téléphone, la note fixe est masquée (déjà dans l'en-tête de la page).
- `StudioVisuel` : `articleId`, `photoUrl`, `titre`, `open`, `onClose` deviennent facultatifs ; sans article, pas de lecture des visuels enregistrés, pas d'« Enregistrer », pas d'accroche ; sans `onClose`, pas de « Fermer ». Le studio d'un article est inchangé.
- [Liste du blog](src/app/admin/blog/page.tsx), au passage : boutons, pastilles de statut et carte passés aux composants du site ; requête typée (`as any` retiré, la relation vers `articles_categories` est dans les types).
- `9029936` : message « Photo nette : … pour 1 080 px » avec espaces insécables (« 1 » / « 080 px » se coupaient sur téléphone).

### Étape 6 — tutoriel de la community manager
- Page publiée (privée, à partager par David) : **https://claude.ai/artifact/4AFMFGPNq9189TUcGstamg** — les deux entrées (image seule, article), le pas à pas (format, cadrage et zones sûres, texte, logo, tonalité, téléchargement), la lecture des pastilles, l'accroche de Claude, l'enregistrement avec un article, le téléphone, les soucis courants. Captures prises en local avec le rôle contenu (rien enregistré, une accroche demandée à Claude).
- Le tutoriel décrit ce qui est sur `dev` : à partager une fois le studio en production.

### Vérif
- Build local, rôle contenu (mot de passe d'essai posé pour le serveur local seulement) : connexion → Admin → Blog → « Studio Instagram » → `/admin/blog/studio` ; invitation à importer, téléchargement grisé sans photo, ni « Enregistrer », ni accroche, ni « Fermer » ; photo importée (2 400 × 1 600) → « Photo nette », texte, tonalité, **2 JPEG 1080 × 1350 et 1080 × 1920** ; téléphone (390 px) sans défilement horizontal, « Télécharger le post » visible en faisant défiler ; **rien en base** (`visuels_reseaux` 0 → 0). Non-régression : studio d'un article en fenêtre (couverture, « Enregistrer », « Fermer ») ; essai complet de l'étape 3 rejoué (enregistrement, réouverture identique au pixel, réenregistrement, suppression de l'article par la liste du blog migrée) : tout bon. `tsc`, lint des fichiers touchés, `npm run build` (`/admin/blog/studio` en `ƒ`).

---

## [2026-11-12] — Studio des visuels Instagram, étapes 1 à 5 (sur dev)

Chantier préparé dans le dépôt messagerie (`docs/studio-instagram/`). Plan de l'étape 1 validé par David (« tu peux tout faire »), avec : travail sur `dev`, téléchargement des JPEG dès l'étape 1, taille de fenêtre plus large. Étapes 1 et 2 essayées et validées par David sur dev le 12/11.

### Étape 3 — enregistrement (`0cc1806`)
- **SQL lancé par David** (SQL Editor) : table `visuels_reseaux` (une ligne par article et par format, `video_id` prévu pour plus tard, `ON DELETE CASCADE`), droits pour `service_role` et `claude_readonly` seulement, RLS sans règle ; bucket **public** `visuels-reseaux` (JPEG seulement, 8 Mo au plus). Écart à la spécification : **contraintes `UNIQUE (article_id, format)` et `UNIQUE (video_id, format)`** au lieu d'index uniques partiels, que l'upsert de `supabase-js` (`onConflict`) ne sait pas viser ; les valeurs vides ne se comparant pas, une ligne d'article ne bloque rien côté vidéo. `database.ts` régénéré (seul ajout : la table).
- [visuels-reseaux.ts](src/lib/actions/visuels-reseaux.ts) (actions) : adresse de dépôt signée pour un nom neuf `{article}/{format}-{horodatage}.jpg` ; après le dépôt, le serveur relit le fichier (**sharp** : JPEG, 1080 × 1350 ou 1080 × 1920 exactement, 8 Mo au plus ; sinon effacé), écrit la ligne avec les réglages, puis efface les anciens fichiers du même format (version précédente, dépôts interrompus).
- [visuels.ts](src/lib/reseaux/visuels.ts) : réglages enregistrés (photo, cadrage, texte, position, tonalité, voile, taille du logo) relus et bornés côté serveur comme côté navigateur. **Cadrage en fractions de la photo** : il reste juste si la couverture se recharge un autre jour à une autre taille.
- Studio : « **Enregistrer pour Instagram** » (post puis story) ; à la réouverture, il repart des réglages enregistrés ; statut en pied de fenêtre (« Pas encore enregistré », « Enregistré le… », « Modifications non enregistrées »). Si la couverture a changé depuis, ou si le visuel utilisait une photo importée, une note le dit (une photo importée n'est pas conservée : la réimporter, même nom de fichier, retrouve son cadrage). Boutons de téléchargement raccourcis en « Télécharger le post / la story » (JPEG et dimensions en infobulle) pour tenir sur une ligne.
- [deleteArticle](src/lib/actions/admin.ts) : efface d'abord le dossier de l'article dans le bucket (les lignes partent en cascade, pas les fichiers).

### Étape 4 — branchement de l'envoi (`5192d7d`, ordre de David)
- [envoi.ts](src/lib/reseaux/envoi.ts) `lienEtImage` : pour **Instagram**, `image du post ?? visuel 4:5 de l'article ?? couverture`, lu au moment de l'envoi ; Facebook et LinkedIn gardent la couverture (posts avec lien). `imageDisponible` ([posts-reseaux.ts](src/lib/actions/posts-reseaux.ts)) suit le même ordre. **Make inchangé** (même champ `image_url`).
- [SocialPanel](src/components/admin/SocialPanel.tsx) : la carte Instagram d'un article montre la vignette du visuel (« Instagram recevra ce visuel 4:5 ») ou dit que la couverture part telle quelle, avec « Créer / Modifier le visuel » qui ouvre le studio. La vignette suit aussi un enregistrement fait depuis le studio du formulaire (événement de fenêtre `visuel-instagram-enregistre`). Un article sans couverture mais avec un visuel n'est plus bloqué pour Instagram.
- Page d'édition d'un article : vignette lue côté serveur ; carte du formulaire passée au composant `Card`.
- David, 12/11 : l'essai réel sur Instagram attendra la fin du chantier ; la community manager publie pour l'instant avec son propre outil, ce qui compte d'abord est de poser le gabarit sur une image (téléchargement).

### Étape 5 — accroche proposée par Claude (`982d390`)
- [accroche-visuel.ts](src/lib/ai/accroche-visuel.ts) : trois accroches, de la meilleure à la moins bonne, à partir du titre, du chapeau et du texte entier de l'article (HTML retiré). SDK Anthropic déjà installé (0.90), **Claude Opus 5.5**, sortie structurée (JSON garanti), effort `medium`. Règles du prompt : 50 caractères au plus, phrase complète jamais coupée, français, sans emoji / hashtag / guillemets / point final, fidèle à l'article, trois angles différents. Le schéma ne sait pas imposer de longueur : chaque accroche est **nettoyée et contrôlée côté serveur**, celles de plus de 50 caractères sont écartées. Pas de repli automatique sur un autre modèle en cas de refus (paramètre absent du SDK 0.90) : un refus garde le titre, avec un message.
- Action `proposerAccroches` ([visuels-reseaux.ts](src/lib/actions/visuels-reseaux.ts)), réservée à l'admin et au rôle contenu.
- Studio : à la **première ouverture** (aucun visuel enregistré) d'un article dont le titre ne tient pas — même règle que le badge vert : 3 lignes au plus en post, 4 en story —, la demande part seule ; pendant l'attente, le titre reste affiché et modifiable (« Claude prépare une accroche… ») ; la meilleure accroche remplace le titre **seulement s'il n'a pas été retouché entre-temps**. Ensuite : « Autre proposition » (passe aux deux autres, sans nouvel appel), « Proposer une accroche » / « Nouvelles propositions » (nouvel appel, aussi pour un titre court), « Revenir au titre complet ».

### Étape 1 — gabarit et studio sans enregistrement (`4ec6abb`)
- [gabarit.ts](src/lib/reseaux/gabarit.ts) : port en TypeScript de `dessiner()` de la maquette et de ses aides, sans changer les nombres (formats, zones sûres, six tonalités, briques, voile, logo « petite taille » jusqu'à 250 px). Code pur, partagé par l'aperçu, les vignettes et le JPEG.
- [StudioVisuel](src/components/admin/StudioVisuel.tsx) : post / story, recadrage à la souris ou au doigt, molette et curseur de zoom, zones sûres, texte (titre de l'article au départ), texte en haut / en bas, taille du logo, six vignettes, voile, import d'une autre photo, « Télécharger le post / la story (JPEG) ». Police Space Grotesk 700 par `next/font`, attendue avant le premier dessin. Chargé seulement à l'ouverture.
- [ArticleForm](src/components/admin/ArticleForm.tsx) : bouton « Visuel Instagram » sous la couverture (grisé, avec la raison, sans article enregistré ou sans couverture), studio rendu hors du formulaire. Au passage, bloc couverture passé aux composants du site (boutons, champ de recherche, fenêtre d'aperçu) et une apostrophe du panneau « Générer » (lint).
- [Modal](src/components/ui/Modal.tsx) : taille `2xl` (`max-w-6xl`).
- Logos « petite taille » du graphiste copiés dans `public/logos/` ; les versions normales du site sont déjà celles de la charte 2026 (identiques hors fins de ligne).
- Logos : leurs SVG n'ont pas de largeur ni de hauteur, ce que Firefox refuse sur un canvas → rechargés avec les dimensions du viewBox **seulement si** le navigateur ne sait pas les dessiner (ajouter la taille partout changeait légèrement le lissage des contours dans Chrome).

### Étape 2 — couverture en grand (`8187c11`)
- `adresseGrandFormat` : couverture Unsplash ou Pexels demandée en **3 840 px** de large (au lieu de 1 080 / 940) ; repli sur l'adresse enregistrée si elle ne se charge pas.
- **Pas de route relais** (prévue par la spécification) : Unsplash, Pexels et le stockage Supabase répondent avec `Access-Control-Allow-Origin: *`, le canvas reste exportable (vérifié par requête).
- 3 840 plutôt que les 2 400 de la spécification : la couverture IA (16:9) restait agrandie ×1,4 en story à 2 400 px ; à 3 840 elle est nette (fichiers de 0,6 à 2,4 Mo).

### Vérif
- **Au pixel** (Chrome sans fenêtre, script hors dépôt) : la fonction de la maquette et celle du site sur les mêmes entrées, **34 cas sur 34 identiques** (post et story × 6 tonalités × haut / bas, recadrages et zooms, logo de 160 à 360 px, voile 0 à 100 %, texte vide, retours à la ligne forcés, ponctuation).
- **Dans le site** (build local, connexion admin, rien d'enregistré) : studio ouvert sur l'article IA, police chargée, JPEG du post à **10 pixels près sur 1,46 million** de celui de la maquette (bord de quelques lettres : fichier de police servi par Next au lieu de Google Fonts) ; molette, glisser, noir et blanc, texte en haut, texte trop long signalé, « Fermer » sans envoyer le formulaire, téléphone sans défilement horizontal. Étape 2 : Unsplash et Pexels chargées en 3 840 px, photo nette en post et en story, 4 JPEG aux bonnes dimensions (205 à 288 Ko), aucune erreur.
- `tsc` (sur `src`), lint des fichiers touchés, `npm run build`.
- **Étape 3** (build local, base de production, article jetable en brouillon créé puis supprimé par l'essai) : table, droits et bucket conformes ; « Enregistrer » → 2 lignes, 2 fichiers, adresses publiques en `image/jpeg` aux bonnes dimensions (177 et 187 Ko), **post enregistré identique au pixel** au post téléchargé ; page rechargée et studio rouvert → texte, tonalité, voile, logo et zoom retrouvés pour chaque format, post redessiné identique au pixel à l'enregistré ; modifier → « Modifications non enregistrées », revenir au réglage → « Enregistré » ; réenregistrer → 2 fichiers neufs, anciens effacés, mêmes lignes (`created_at` gardé) ; suppression de l'article par Admin → Blog → dossier du bucket vide, lignes parties. Téléphone sans défilement horizontal, aucune erreur. Une adresse effacée reste servie un moment par le cache du CDN de Supabase (400 sans le cache). Bucket et table vides après l'essai.
- **Étape 4** (build local, `MAKE_WEBHOOK_URL` pointé sur un faux Make local : rien n'est parti ; article jetable et 3 brouillons créés puis supprimés) : carte Instagram sans visuel → message et « Créer le visuel » ; studio ouvert depuis le panneau, enregistré → vignette affichée sans recharger ; réenregistré depuis le studio du formulaire → vignette du panneau mise à jour ; page rechargée → vignette lue côté serveur ; « Envoyer maintenant » Instagram → **`image_url` = adresse du visuel 4:5** ; Facebook → `image_url` = couverture ; posts « envoye », aucune erreur. **Reste l'essai réel par David** depuis dev (« Envoyer maintenant », pas « Programmer »).
- **Étape 5** (build local, vrais appels à Claude, rien d'enregistré sur les vrais articles) : 9 articles sur 10 ont un titre trop long pour le visuel, y compris « IA dans les logiciels médicaux : on se trompe de cible » (54 caractères). Sur « 46 heures… », « Pro Santé Connect… » et « IA… » : accroche proposée seule en **7 à 11 s** (2 à 8 s en effort `low`, mais une proposition sortait coupée : « …pourquoi retaper ce que le LGC a » → règle « phrase complète » et effort `medium`), 44 à 49 caractères, badge vert en post et en story ; « Autre proposition » fait le tour des trois ; « Revenir au titre complet » rend le titre. Exemples : « Double saisie : on retape ce que le logiciel sait », « Pro Santé Connect enfin expliqué aux médecins », « La vraie économie s'appelle Mon espace santé ». Éléments vérifiés présents dans chaque article (5 questions, double saisie, PIN, secrétaire, Mon espace santé). Articles jetables : titre court → aucun appel ; accroche enregistrée puis studio rouvert → accroche reprise, pas de nouvel appel. Aucune erreur ; bucket vide après l'essai. Coût : une dizaine d'appels pour l'ensemble des essais (environ un centime chacun).
- **Non essayé** : Firefox (non installé sur le poste), glisser au doigt sur un vrai téléphone.
- Au passage : `.next/dev/types/routes.d.ts`, laissé abîmé par un `next dev` du 21/10, fait échouer `npx tsc --noEmit` ; sans effet sur le build, régénéré au prochain `next dev`.

---

## [2026-10-27] — Proposer : exemples sans Doctolib

Demande de David : exemples de titre « Correction » et « Vidéo » de `/mon-compte/proposer` sans Doctolib.

- `de4efe5` (`dev`) : « Faute de frappe sur la page de mon logiciel », « Comment configurer la téléconsultation sur mon logiciel ». Report du code seul sur `main` (worktree, cherry-pick) → `2ddba78`, poussé directement (accord de David) ; `dev` garde son avance (annuaire « nouveaux patients »).
- Recherche de « Doctolib » ailleurs, pour David : dans le code, plus que la page Portabilité (normal). En base (lecture seule, rien modifié) : fiches Doctolib (normal) ; avis de la rédaction et descriptions d'autres agendas (Callibri, ClicRdv, Cmondoc, Divomed, GPS Santé, MadeForMed, Resalib, Ubiclic) et de logiciels médicaux (Weda, Premiocare, easy-care, TAMM, Follow) qui le citent en comparaison ou pour une intégration ; Heidi Health (avis et description de l'éditeur) : « AWS… tout comme un certain Doctolib… » ; 4 vidéos publiées qui le citent, dont un tutoriel pour patients (« Doctolib : prenez vos rendez-vous médicaux… ») ; bandeau et page Portabilité ; article brouillon MSSanté ; modèle d'email « lancement Nouveau site » ; 7 avis de médecins sur d'autres logiciels (Weda 5, Odaiji, éO Médecin).
- Décisions de David : **tutoriel pour patients dépublié** ([scripts/depublier-video.ts](scripts/depublier-video.ts), dry-run puis `--execute`, ligne sauvegardée dans `backups/`) : `b3b8e144…` passe de « publie » à « brouillon », comme l'interrupteur d'Admin → Vidéos (republication d'un clic) ; Heidi Health : il verra ; article brouillon et modèle d'email : on n'y touche pas.

---

## [2026-10-21] — Mise en production de la page Portabilité, bandeau d'accueil

Ordre de David (« on peut enlever MonEcho et pousser tout ça en prod »).

### MonEcho retiré
- `dc1f360` : MonEcho (sans fiche sur le site) retiré de la liste ; 7 logiciels, tous avec un lien.

### Report sur `main`
- `dev` avait 47 commits d'avance (dont l'annuaire « nouveaux patients », pas prêt) : **pas de merge complet**. Report du **code seul** de `a81d7ba`, `588e80c` et `dc1f360` dans un worktree séparé (cherry-pick sans le CHANGELOG) → `4bfeeb7` sur `main`. 15 fichiers : les 7 fichiers de code identiques à `dev` ; `admin.ts` ne reçoit que des ajouts ; PDF et logos.
- Worktree : `npm ci`, `tsc` et build verts (page ○) ; essai du build `main` dans Chrome : page publique 30 / 30 (une réponse 304 du cache comptée en échec par l'essai) et formulaire dédié ouvert dans l'admin (lecture seule) ; `.env.local` copié puis supprimé ; worktree vidé et oublié.
- Base : rien à faire (ligne `portabilite` déjà créée).
- Vercel « Production » `success`. **Vérifié en production** : page 200, titre lu en base, canonical `www…/portabilite`, pas de `noindex`, 7 liens de fiches, pas de MonEcho, 2 PDF et logos 200, page dans `/sitemap.xml`.

### Bandeau d'accueil
- [scripts/annonce-portabilite.ts](scripts/annonce-portabilite.ts) (dry-run puis `--execute`) : annonce `56999842…`, style « Succès », du 21/10 au **18/11/2026 23 h 59**, bouton vers `/portabilite`. Annonce WONCA (expirée le 03/08) laissée telle quelle.
- Première version trop longue sur mobile (titre sur 5 lignes à côté du bouton) : textes raccourcis par le même script (mise à jour des textes seuls) → titre « Portabilité : 5 éditeurs s'engagent », texte (ordinateur seulement) « Export gratuit, sous 30 jours, complet et documenté : Doctolib, MadeForMed, Orisha Care, Semble et VIDAL Group répondent à notre appel. », bouton « Voir la liste ». Rendu vérifié (serveur de développement) : 2 lignes sur ordinateur, 2 sur mobile.
- En production, l'accueil s'est rafraîchi entre la création et la correction : il montre la première version jusqu'au prochain rafraîchissement (1 h au plus) ; « Mettre à jour » dans Admin → Annonces le force.

### Reste
- PDF des éditeurs avec le filigrane « SOUS EMBARGO 19/10 » (mis en ligne tel quel, embargo levé) : le remplacer quand ils fournissent une version sans.
- Page VIDAL Group « Solutions (0) » (marques rangées sous leurs propres éditeurs).

---

## [2026-10-21] — Portabilité : textes de la page modifiables dans Admin → Pages

Demande de David (option « admin » plutôt que « demander à Claude ») : modifier lui-même les textes libres de `/portabilite`.

### Ce qui change
- **Admin → Pages, ligne `portabilite`** : formulaire dédié ([PortabiliteTextesForm](src/components/admin/PortabiliteTextesForm.tsx)), sur le modèle de l'infobulle des notes : en-tête (pastille, titre, introduction, phrase en gras), « Pourquoi c'est important » (titre, texte), encadré éditeurs (titre, texte, bouton), description pour Google. Éditeur de texte allégé (gras, italique, listes, lien) pour l'introduction et « Pourquoi ». Bouton « Historique » (trigger d'audit existant, restauration). Pastille et phrase en gras : vides → masquées.
- Rangement : titre et description dans leurs colonnes, le reste en JSON dans `contenu` ; lecture, valeurs par défaut et contrôles dans [portabilite.ts](src/lib/data/portabilite.ts) ; action `updatePortabiliteTextes` ([admin.ts](src/lib/actions/admin.ts)) : admin vérifié, champs obligatoires et longueurs, revalide `/portabilite`.
- [Page](src/app/portabilite/page.tsx) : textes lus en base par le client public (toujours ○) ; HTML nettoyé par `sanitizeHtml` ; ligne absente ou base en erreur → textes de départ, la page ne tombe pas.
- Restent dans le code : liste des éditeurs et logiciels, trois engagements, frise, communiqués (dit dans le formulaire).
- Au passage, dans la page d'édition des pages : `page as any` remplacé par un type (lint).

### Base
- Ligne `portabilite` créée par [scripts/portabilite-page-admin.ts](scripts/portabilite-page-admin.ts) (dry-run puis `--execute`, insertion seule) avec les textes de la première version ; relue identique.

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build` (page ○).
- Navigateur (build local, Chrome piloté, connexion admin par le formulaire), **18 / 18** : ligne dans Admin → Pages, formulaire pré-rempli, 2 éditeurs de texte, bouton Historique ; introduction vidée refusée côté serveur, page inchangée ; modification (titre, phrase en gras vidée, bouton, description, texte « Pourquoi » avec du gras) → page publique à jour aussitôt (titre, phrase masquée, bouton, `<strong>`, balise description) ; 1 version archivée, restaurée → formulaire et page revenus au départ ; aucune erreur JavaScript. Page publique : **30 / 30** (même essai qu'au 20/10).
- Corrigé pendant l'essai : une espace disparaissait au rendu dans l'aide du formulaire (« données dès ») ; espace forcée.
- Données d'essai : la ligne est revenue aux textes de départ (contenu relu identique) ; les versions archivées pendant l'essai ont été supprimées (historique vide).

### Attention tant que ce n'est pas en production
- La base est commune : la ligne « Portabilité des données » apparaît aussi dans Admin → Pages en production, où le code actuel l'ouvre avec le formulaire générique, qui abîmerait le contenu. Modifier ces textes depuis l'admin de **dev** uniquement, jusqu'à la mise en production.

---

## [2026-10-20] — Page « Portabilité des données : les éditeurs engagés » (première proposition, sur dev)

Demande de David : célébrer la réponse des éditeurs à l'appel du 20/07 (communiqué commun du 19/10 de Doctolib, MadeForMed, Orisha Care, Semble et VIDAL Group : export gratuit, sous 30 jours, complet et documenté). Leur communiqué annonce que « la liste des éditeurs engagés est publiée par l'association sur son site » : c'est cette page.

### Décisions de David
- Logiciels affichés : ceux cités au communiqué (Doctolib Médecin, Odaiji, Desmos, Follow, Semble, Weda, DrSanté) ; MonEcho, sans fiche en base, en carte sans lien.
- Liste tenue dans le code ([portabilite.ts](src/lib/data/portabilite.ts)), pas d'écran d'admin ni de migration.
- Contenu : éditeurs, trois engagements avec un court historique, logiciels, les deux communiqués en PDF, encadré « Vous êtes éditeur ? » (courriel à contact@). Pas les logos des syndicats.
- DrSanté : rattachement de Calimaps à Vidal demandé, **déjà en place en base** (Calimaps a Vidal pour maison-mère, comme Weda) : rien écrit.

### Ce qui change
- [/portabilite](src/app/portabilite/page.tsx), statique (○, revalidation 1 h) : en-tête, 5 cartes éditeurs vers `/editeur/<slug>` (logos officiels tirés de l'en-tête du communiqué, [public/images/portabilite/](public/images/portabilite/), repli sur le logo en base), 3 engagements, 8 cartes logiciels vers leur fiche, « Pourquoi c'est important » et frise (juillet 2026 → février 2027), 2 PDF ([public/documents/portabilite/](public/documents/portabilite/)), encadré éditeurs.
- [db/portabilite.ts](src/lib/db/portabilite.ts) : logos, noms et liens lus par le client public (sans cookies) ; en cas d'erreur, la page s'affiche avec les noms de la liste.
- Page ajoutée au plan du site ([sitemap-entries.ts](src/lib/seo/sitemap-entries.ts)). Pas de lien dans le menu (non demandé).
- Bandeau d'accueil : l'annonce WONCA a expiré le 3 août (plus affichée). Rien créé en base : la base étant commune, une annonce active pointerait en production vers une page encore absente. Texte proposé à David, à créer dans Admin → Annonces le jour de la mise en production.

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build` (page ○).
- Navigateur (build local, Chrome piloté, lecture seule), **30 / 30** : page 200, titre ; 5 éditeurs avec logo ; 8 logiciels dont 7 cliquables avec logo, MonEcho sans lien ; les 12 liens (éditeurs, fiches, PDF) répondent 200, PDF servis en `application/pdf` ; bouton courriel ; clic éditeur → `/editeur/semble`, clic logiciel → fiche Odaiji ; 390 px sans défilement horizontal ; images toutes chargées ; aucune erreur JavaScript (hors script de statistiques Vercel, absent en local sur toutes les pages). Captures relues (ordinateur, mobile).

### Reste avant la production
- Le PDF des éditeurs porte le filigrane « SOUS EMBARGO 19/10 » : demander une version sans.
- La page de VIDAL Group affiche « Solutions (0) » : Weda et DrSanté sont rangés sous leurs propres éditeurs (filiales) et la page d'un groupe ne liste pas ses marques. Existant, non traité.

---

## [2026-10-16] — Annuaire : « accepte de nouveaux patients », étape 5 : fiche d'un confrère et filtre de la recherche

- [FicheConfrere](src/components/annuaire/FicheConfrere.tsx), bloc « Sa fiche », sous le moyen de contact préféré : « **Accepte** de nouveaux patients comme médecin traitant (déclaré le JJ/MM/AAAA) » ou « **N'accepte pas** … », rien si la question n'est pas renseignée. La mention « Informations déclarées par le médecin, non vérifiées par l'association » existante couvre la réponse.
- [AnnuaireRecherche](src/components/annuaire/AnnuaireRecherche.tsx) : case « Accepte de nouveaux patients comme médecin traitant » sous « Près de / Rayon », avec l'aide « Médecins généralistes qui l'ont déclaré sur leur fiche, sans vérification par l'association. » Elle relance la recherche comme les listes ; le filtre part avec la liste, le compteur et la carte ; résumé « N confrères acceptant de nouveaux patients à moins de … » ; gardée au retour d'une fiche, comme les autres critères. Pas de pastille dans la liste des résultats (non demandée).
- Comme pour le rayon, le résumé change dès le clic et le nombre suit à l'arrivée des résultats (fraction de seconde) : comportement existant de la page, non modifié.

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build` sans avertissement.
- **Navigateur** (build local, Chrome piloté), un médecin lecteur (compte d'essai `example.com`, fiche non publiée à Lyon : la recherche part de Lyon, 10 km) et quatre fiches fictives à Lyon 3e (généraliste « oui », « non », non renseignée, et « oui » non publiée), **18 / 18** : case présente et décochée ; cochée → « 1 confrère acceptant de nouveaux patients à moins de 10 km de Lyon 3e », liste réduite à la fiche « oui » ; carte : requête avec le filtre, une seule fiche ; fiche « oui » avec « (déclaré le 16/10/2026) » ; retour de la fiche : case toujours cochée, recherche filtrée retrouvée ; décochée → même résumé qu'au départ (7 952 confrères) ; fiche « non » : « N'accepte pas … (déclaré le …) » ; fiche non renseignée : aucune mention ; fiche non publiée : page « 404 » identique à celle d'un RPPS inconnu, rien de la fiche ; 400 px sans défilement horizontal ; aucune erreur JavaScript. Captures relues (formulaire, fiche, mobile).
- Au premier passage, 4 écarts venaient de l'essai lui-même (lecture du résumé avant l'arrivée des résultats ; attente d'un statut 404 alors qu'une fiche introuvable répond 200 avec la page « 404 », comme un RPPS inconnu, comportement existant) ; essai corrigé, second passage complet.
- Données d'essai effacées : 0 ligne restante dans les 49 tables liées à un compte, 0 fiche et 0 identité fictives, compte d'authentification supprimé, fiche réelle identique avant et après.

### Côté application (rapporté par la session messagerie, 16/10)
- Question dans « Ma fiche », mention sur la fiche d'un confrère et case de la recherche avancée faites dans l'application et **essayées par David contre dev** : « vert ».
- Constat en base (lecture seule) : la vraie fiche (SM53, publiée) a été enregistrée à 13:18 UTC, une minute après une ouverture de session de l'application ; réponse finale « non renseigné » (réponse et date vides, contrainte respectée). Les réponses intermédiaires de l'essai ne se voient pas : la base ne garde que la dernière.
- Reste : le report en production avec l'annuaire.

---

## [2026-10-16] — Annuaire : « accepte de nouveaux patients », étape 4 : fonctions de recherche et de fiche

### Base — migration B lancée par David (vérifiée)
- Écrite à partir des définitions relues en base (`pg_get_functiondef`), changements limités : `annuaire_filtres` prend `p_nouveaux_patients` et ajoute, s'il vaut `true`, le filtre « fiche publiée qui a répondu oui » (morceau de requête fixe, aucune valeur concaténée) ; `annuaire_compter` et `annuaire_rechercher` prennent le même paramètre (vide par défaut) et le transmettent ; `annuaire_fiche` rend `nouveaux_patients` et `nouveaux_patients_le`. Signatures changées, donc `drop` puis `create` dans une transaction ; aucune dépendance en base (vérifié avant).
- **Constat** : nouvelles signatures seules en place, `security definer`, `search_path` et `work_mem` inchangés ; droits identiques à avant (`annuaire_filtres` : `service_role` ; les trois autres : `authenticated` et `service_role` ; `anon` rien) ; corps des quatre fonctions relus en base, identiques au texte de la migration.
- Types régénérés (+6 lignes), `tsc` passe. Le code en production appelle ces fonctions sans le nouveau paramètre (et l'annuaire y est éteint) : rien à changer côté `main`.
- Retour arrière : définitions d'avant archivées en fin de [docs/2026-10-10-annuaire-tranche-3.md](docs/2026-10-10-annuaire-tranche-3.md).

### Vérif — fonctions appelées comme le site
- Session d'un médecin d'essai (compte `example.com`, clé publique), deux fiches fictives publiées à Lyon (généraliste « oui », psychiatre non renseigné), **27 / 27** : sans filtre, total identique à un comptage indépendant (199 580) et `p_nouveaux_patients` à `false` ou vide sans effet ; recherche sans filtre (50 résultats) ; avec filtre : 1 en France, 1 à 10 km de Lyon (contre plus de 1 000 sans filtre), combiné à la spécialité (généraliste 1, psychiatrie 0) et au nom ; fiche « oui » avec sa date, fiche non renseignée vide, vraie fiche lue avec les deux champs ; fiche dépubliée ni trouvée ni lue ; visiteur non connecté refusé ; `annuaire_filtres` refusée à un médecin connecté.
- Une attente de l'essai était fausse au premier passage (« essai » trouve aussi 37 vrais médecins, Bessaï, Dessaint…, relevé par requête) ; corrigée, second passage complet.
- Données d'essai effacées (fiches, identités, comptes), fiche réelle identique avant et après.

---

## [2026-10-15] — Annuaire : « accepte de nouveaux patients », étape 3 : la question dans Ma fiche annuaire

- [MaFicheAnnuaireForm](src/components/annuaire/MaFicheAnnuaireForm.tsx) : bloc « Nouveaux patients » sous le moyen de contact, **pour les seuls généralistes** : « Acceptez-vous de nouveaux patients comme médecin traitant ? », Oui / Non / Non renseigné (coché par défaut), « Réponse du … » quand une réponse existe, mention « Déclaration de votre part, non vérifiée par l'association, visible des confrères si votre fiche est publiée. Elle est datée à chaque enregistrement de votre fiche : mettez-la à jour quand votre situation change. »
- [annuaire.ts](src/lib/actions/annuaire.ts) : la page lit la **spécialité PSC** de la preuve (`identites_psc.specialite_code`, lisible par le médecin pour sa seule ligne : règle existante « Voit sa preuve PSC », aucun droit ajouté) et non le libellé du profil ; `enregistrerMaFiche` envoie la réponse (seulement pour un généraliste, le serveur l'ignore sinon) et rend la réponse enregistrée et sa date.
- Rien à migrer vers le design system dans ce fichier (cases d'option sans composant commun, comme le bloc « Moyen de contact »).

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build` sans avertissement (`/mon-compte/annuaire` reste dynamique, page privée).
- **Navigateur** (build local, Chrome piloté), deux comptes d'essai (`example.com`, API d'administration, aucun e-mail) reliés à des identités PSC fictives, **17 / 17** : connexion par le formulaire ; généraliste (SM53) : question posée, « Non renseigné » par défaut, pas de date ; « Oui » enregistré et daté (page et base) ; relu après rechargement ; réenregistrement sans changement → date remise au jour ; « Non » ; « Non renseigné » efface réponse et date ; à 400 px, pas de défilement horizontal ; psychiatre (SM42) : question absente, fiche enregistrée, réponse vide en base ; aucune erreur JavaScript. Captures du bloc relues (ordinateur, mobile).
- Données d'essai effacées : 0 ligne restante dans les 49 tables liées à un compte, comptes d'authentification supprimés, fiche réelle identique avant et après.

---

## [2026-10-15] — Annuaire : « accepte de nouveaux patients », étape 2 : serveur commun et application

- Décision de David : une réponse envoyée pour un **non-généraliste est ignorée** (le reste de la fiche est enregistré), plutôt qu'un refus de tout l'enregistrement.
- [constants/annuaire.ts](src/lib/constants/annuaire.ts) : `SPECIALITES_MEDECINE_GENERALE` (SM26, SM53, SM54) et `nouveauxPatientsPossible`.
- [fiche-serveur.ts](src/lib/annuaire/fiche-serveur.ts), commun au site et à l'application : `lireFiche` rend la réponse et sa date ; `enregistrerFiche` accepte `nouveauxPatients` facultatif (absent = inchangé, `null` = non renseigné, oui / non datés du jour même si identiques), gardé seulement si la spécialité PSC relue dans `identites_psc` est de médecine générale ; il rend la réponse telle qu'enregistrée. « Ma fiche » du site n'envoie pas encore le champ : rien ne change pour lui.
- Application ([ma-fiche](src/app/api/annuaire/app/ma-fiche/route.ts), [fiches](src/app/api/annuaire/app/fiches/route.ts)) : `GET /ma-fiche` rend `nouveaux_patients_possible` et, dans `fiche`, `nouveaux_patients` / `nouveaux_patients_le` ; `PUT /ma-fiche` accepte le champ facultatif (autre type que booléen ou `null` → `400 corps_invalide`) et rend la réponse enregistrée ; `GET /fiches` rend les deux champs pour chaque fiche publiée. Ajouts seuls : l'application actuelle fonctionne sans changement.
- Contrat écrit dans [docs/2026-10-10-annuaire-tranche-3.md](docs/2026-10-10-annuaire-tranche-3.md) (section « Ajout du 15/10 » et mentions « ajouté le 15/10 » dans le contrat), pour la session messagerie.

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build` sans avertissement.
- **Essai local** (build de production, faux PSC, médecins fictifs A = 99900000001 en SM53 et B = 99900000002 en SM42), **28 / 28** : sessions ; `nouveaux_patients_possible` vrai pour A, faux pour B ; corps de l'application actuelle (sans le champ) accepté, réponse non renseignée puis **conservée** après un « oui » ; « oui » daté, confirmation qui remet la date au jour, « non », `null` qui efface la date ; texte et nombre refusés (`400`) ; B qui envoie « oui » : `200`, réponse ignorée, reste de la fiche enregistré ; `GET /fiches` avec les deux champs pour toutes les fiches ; fiche dépubliée absente de `/fiches` mais réponse gardée ; base relue directement ; contrainte « réponse sans date » refusée par la base ; suppression par l'application.
- Données d'essai effacées (0 fiche, 0 identité d'essai) ; la fiche réelle relue avant et après, identique.

---

## [2026-10-15] — Annuaire : « accepte de nouveaux patients » (généralistes), étape 1 : colonnes en base

Demande de David : sur la fiche d'un médecin généraliste, lui demander s'il accepte de nouveaux patients comme médecin traitant, le montrer aux confrères (fiche et filtre de l'annuaire) et à l'application. Travail sur `dev` (annuaire derrière l'interrupteur).

### Décisions de David
- Généralistes = spécialité PSC (`identites_psc.specialite_code`) **SM26** « Qualifié en Médecine générale », **SM53** « Spécialiste en Médecine générale », **SM54** « Médecine générale » : les trois seuls codes de médecine générale de la nomenclature des spécialités ordinales de l'ANS (TRE-R38, consultée le 15/10), tous en vigueur.
- Réponse à trois états (oui / non / non renseigné, par défaut) et date de la dernière réponse, **remise au jour à chaque enregistrement qui contient la réponse** (une confirmation date aussi).
- Question : « … comme médecin traitant ». Sur la fiche d'un confrère, le « non » est affiché aussi.

### Base — migration lancée par David (vérifiée)
- `fiches_annuaire.nouveaux_patients` (booléen, `null` = non renseigné) et `nouveaux_patients_le` (date et heure), contrainte : les deux vides ou les deux remplis.
- **Constat** (rôle de lecture, transaction en lecture seule ; serveur MCP Supabase hors ligne, même connexion utilisée par script) : colonnes et contrainte présentes ; droits inchangés, lus dans le catalogue : `service_role` tout, `claude_readonly` lecture, `anon` et `authenticated` rien, aucun droit par colonne ; RLS active sans règle (seul le serveur écrit les fiches) ; 1 fiche, publiée, non renseignée.
- Volumes : 18 985 (SM26), 59 967 (SM53) et 2 646 (SM54) médecins dans l'Annuaire Santé ; 2 identités PSC, toutes deux SM53.
- Types régénérés (+6 lignes, rien de retiré), `tsc` passe. Rien de visible.

---

## [2026-10-15] — Mise en production : outil Prévisionnel Maison de Santé et correctif de la redirection après connexion

Ordre de David (« on passe en prod »). Report du **code seul** de `b7275b5` à `5f31f2e` sur `main`, dans un worktree séparé, sans les autres travaux en cours sur `dev` ni CHANGELOG :
- `19396a9` fix(auth) (report de `5c9d356`) : `redirection.ts`, `/connexion`, `/api/auth/callback` ;
- `667b70d` feat(previsionnel) : 17 fichiers. Sur `main`, les fichiers modifiés (Navbar, sitemap, connexion, callback) étaient identiques à leur état sur `dev` avant le chantier, sauf `database.ts` : seul le bloc `previsionnels_msp` y est ajouté (+38 lignes, rien de retiré, version PostgREST de `main` gardée).
- Base : rien à faire (base commune ; table, règles et colonne de partage déjà en place).
- Worktree : `npm ci`, `tsc` et build verts (page ○), essai rapide du build `main` (API 401 / 404, onglets 7 / 7), `.env.local` copié puis supprimé, worktree vidé et oublié.
- Vercel « Production » `success`.
- **Vérifié en production** (lecture seule, aucun compte, rien écrit) : page `200`, titre, canonical `www…`, pas de `noindex`, contenu de l'outil dans le HTML, pas d'iframe, texte « David Azérad » ; `outil.js`, `export.js`, bibliothèques `200` ; ancienne page autonome `404` ; `/api/outils/previsionnels` `401`, code de partage inconnu `404` ; page dans `/sitemap.xml`. Navigateur : lien sous « Glossaire » dans le menu Communauté, outil monté et calculé, invitation à se connecter, étape en cours en pastille, onglets sans barre, aucune erreur JavaScript (6 / 6).
- **Non vérifié en production** : un enregistrement, un partage et les exports avec un vrai compte (aucun compte de production utilisé) ; le correctif de redirection en se connectant.

---

## [2026-10-15] — Prévisionnel : outil intégré dans la page (plus d'iframe), police Poppins

Demande de David (« niveau navigation c'est pas top ») : double défilement, bandeau de l'outil caché sous la barre du site, lien « plein écran ». Choix validé : intégration directe en gardant le code de l'outil, police du site.

### Ce qui change
- [page.tsx](src/app/outils/previsionnel-maison-de-sante/page.tsx) rend le balisage de l'outil ([outil-html.ts](src/app/outils/previsionnel-maison-de-sante/outil-html.ts)) dans `#msp` ; [OutilPrevisionnel](src/components/outils/OutilPrevisionnel.tsx) charge [outil.js](public/outils/previsionnel-msp/outil.js) et le monte / démonte. Page toujours **statique** (○), contenu de l'outil présent dans le HTML servi (référencement).
- [outil.css](src/app/outils/previsionnel-maison-de-sante/outil.css) : style d'origine limité à `.msp` (conversion par script, rien d'autre du site touché), Poppins (plus d'appel à Google Fonts), mode sombre retiré (le site n'en a pas), listes rétablies après la remise à zéro de Tailwind, onglets resserrés (Poppins plus large : les 6 tiennent dès 1 280 px ; ils défilaient déjà dans l'outil d'origine), boutons du bandeau plus compacts sur mobile.
- Bandeau de l'outil collé sous la barre du site (72 px), synthèse collée dessous ; à partir de 1 150 px, une fois collé, il laisse la place au logo du site qui déborde de sa barre (même décalage que le fil d'Ariane).
- [outil.js](public/outils/previsionnel-msp/outil.js) : code d'origine, calcul inchangé ; `monter()` remet le balisage d'origine et rend une fonction de démontage (écouteurs du document et de la page coupés) : pas de double exécution en mode développement (StrictMode) ni après une navigation sans rechargement.
- Partage : le code `#partage=` est lu dans l'adresse de la page ; un lien collé alors que la page est ouverte recharge la page en lecture seule. L'onglet ouvert s'inscrit dans l'adresse (`#equipe`, `#resultats`…), sauf en lecture seule.
- [export.js](public/outils/previsionnel-msp/export.js) : chemins absolus, état relu à chaque appel.
- Retirés : `public/outils/previsionnel-msp/index.html` (page autonome, 404 désormais ; jamais en production) et le lien « plein écran ».
- Retouches demandées par David (capture : barres de défilement sur les onglets, son écran rendant le texte plus large) : onglets sans aucune barre (ligne de séparation en ombre interne, plus de débordement d'un pixel ; resserrés ; à la ligne sur ordinateur s'ils ne tiennent pas ; au doigt sur mobile, barre masquée). Vérifié de 1 920 à 400 px et avec une police forcée plus large (7 / 7). Introduction : plus d'espace sous le titre, « que le jeune David Azérad avait conçu pour son propre projet de cabinet pluriprofessionnel sur Paris 20e ».
- Puis : même texte dans l'onglet « Méthode » de l'outil ; étape en cours en pastille bleu marine, texte blanc (numéro inversé), fond léger au survol des autres (vérifié : 7 / 7, onglets toujours sur une ligne dès 1 280 px).

### Vérif
- `tsc`, build (page ○). Lint : 0 erreur ; 21 avertissements dans `outil.js`, tous hérités du code d'origine (variables non utilisées, `catch(e)`), que le lint ne voyait pas tant que le code était dans un fichier HTML.
- Build local, deux comptes d'essai (créés puis supprimés, rien ne reste), essais adaptés à la page : non-régression **53 / 53** (dont : plus d'iframe, contenu dans le HTML servi, Poppins, aucune police Google, bandeau à 72 px, synthèse sans chevauchement), retouches **25 / 25** (dont ancienne page autonome en 404), partage **37 / 37** (dont lien collé page ouverte). Serveur de développement : ajout / retrait d'une profession et d'une ligne de charge exécutés une seule fois (6 / 6).

---

## [2026-10-15] — Prévisionnel : partage par lien en lecture seule (le partage par fichier ou texte est retiré)

Choix de David : lien en lecture seule (plutôt qu'un accès par compte désigné, qui exclut comptable et banque), PDF téléchargeable sans compte, nom du propriétaire affiché, partage par fichier JSON ou texte retiré.

### Base (SQL lancé par David)
- `previsionnels_msp.partage_jeton` : texte de 24 caractères (`[A-Za-z0-9_-]`, contrainte), index unique partiel. Aucun droit d'écriture pour `authenticated` : le code est tiré et écrit par le serveur.
- Déclencheur : « modifié le » n'avance plus si seuls le lien (ou rien) changent.
- Types régénérés (+3 lignes).

### API
- [`[id]/partage`](src/app/api/outils/previsionnels/%5Bid%5D/partage/route.ts) : POST crée le lien (remplace l'ancien), DELETE le coupe. Propriété vérifiée sous la RLS, code (`randomBytes(18)`, 144 bits) écrit en service_role.
- [`partages/[jeton]`](src/app/api/outils/partages/%5Bjeton%5D/route.ts) : lecture publique par le code (service_role), renvoie nom, contenu, date et nom du propriétaire (`prenom nom`), ni identifiant du prévisionnel ni du propriétaire ; jamais en cache.
- La liste renvoie `partage_jeton` au propriétaire.

### Outil
- Propriétaire : bloc « Partager ce prévisionnel » sur le prévisionnel ouvert (créer, copier, désactiver avec confirmation), étiquette « partagé » dans la liste.
- Lien `…/outils/previsionnel-maison-de-sante#partage=<code>` : le code est après « # », donc jamais transmis au serveur avec l'adresse de la page ni gardé dans les statistiques.
- Visiteur : bandeau (nom, propriétaire, « lecture seule », date de version), champs verrouillés, boutons d'édition masqués ; « Télécharger le PDF » (sans compte ; l'Excel reste réservé aux membres connectés), « Copier dans mon compte » (connecté ; confirmation si son scénario en cours n'est pas enregistré) ou « Se connecter pour le copier », « Revenir à mon scénario ». Le scénario du visiteur n'est jamais écrit pendant la consultation.
- Retiré : textarea, Copier, Charger le texte collé, Télécharger le scénario (.json), Charger un fichier.

### Vérif
- `tsc`, lint, build (page ○).
- Build local, deux comptes d'essai (créés puis supprimés, rien ne reste) : partage **37 / 37** (création, format, « modifié le » inchangé, bandeau et verrouillage, PDF anonyme, Excel refusé, retour, dernière version visible, copie par un autre membre, 404 pour un autre compte sur créer / couper, code non modifiable en direct avec la clé publique, lecture directe anonyme refusée, API publique sans identifiants, lien coupé puis nouveau code, plein écran, mobile après correction du bandeau) ; non-régression **50 / 50** ; retouches **25 / 25**.

---

## [2026-10-15] — Sécurité : retour après connexion limité au site ; Prévisionnel : lien dans le menu et retouches

### Fix sécurité — adresse de retour après connexion
- **Constat** (relevé pendant le chantier Prévisionnel) : [/connexion](src/app/connexion/page.tsx) envoyait l'utilisateur, une fois connecté, sur `?redirect=` sans contrôle : un lien piégé pouvait renvoyer vers un autre site, ou exécuter du code sur le site avec la session (`javascript:`). Même défaut dans [/api/auth/callback](src/app/api/auth/callback/route.ts) avec `?next=` (`next=.evil.example` donnait `https://www.100000medecins.org.evil.example`).
- **Fix** : [redirection.ts](src/lib/auth/redirection.ts) `cheminInterne` n'accepte qu'un chemin du site (analyse par `URL`, refus de tout changement d'origine : `//`, `/\`, tabulations, `javascript:`, `data:`, adresse complète) ; sinon repli (`/mon-compte/profil` pour la connexion, `/` pour le callback). Appliqué aux deux.
- Vérifié : 18 / 18 cas (piégés et légitimes) ; connexion réelle sur le build local avec `redirect=javascript:…`, `//autre-site`, `/\autre-site` → arrivée sur le profil, rien exécuté.
- Effet possible : un modèle d'e-mail Supabase (tableau de bord, non visible dans le code) qui mettrait une adresse complète dans `next` mènerait désormais à l'accueil.
- Non traité, signalé : `/confirmer-avis` et `/gerer-notifications` envoient vers `/connexion?next=…`, paramètre que `/connexion` ignore (retour sur le profil, comme avant).

### Prévisionnel — lien et retouches demandées par David
- Lien « 🧮 Prévisionnel maison de santé » dans le menu **Communauté**, sous « Glossaire e-Santé » (ordinateur et mobile, [Navbar.tsx](src/components/layout/Navbar.tsx)).
- Outil ([index.html](public/outils/previsionnel-msp/index.html)) :
  - le menu « Ajouter une profession » ne propose plus les professions déjà à l'écran (« Autre profession » toujours proposée) ;
  - dans le site, titre, sous-titre et logo de l'outil masqués (redite avec la page) ; conservés en plein écran, où ils sont le seul titre ;
  - le nom du scénario s'étire et les boutons restent sur sa ligne (vérifié à 1 280 et 1 050 px ; sur mobile, retour à la ligne) ;
  - bouton **« Changer »** à côté du nom, affiché s'il existe un autre prévisionnel dans le compte : menu des autres prévisionnels, ouverture directe si le scénario affiché est à jour, sinon confirmation par un second clic ; Échap et clic à côté ferment ; menu gardé dans l'écran sur mobile.
- Vérifié sur le build local avec deux comptes d'essai (créés puis supprimés, rien ne reste) : nouveautés **25 / 25**, non-régression **50 / 50**.
- Partage (fichier / texte) : inchangé en attendant le choix de David (proposition faite).

---

## [2026-10-15] — Outil « Prévisionnel Maison de Santé » : page, enregistrement dans le compte, exports Excel et PDF

Outil de business-plan pour cabinet de groupe / MSP (page HTML autonome fournie par David, transposition de l'Excel « business-plan pour les nuls »), publié dans le site. Sur `dev` seulement ; aucun lien dans la navigation (en attente de la décision de David).

### Feature — Page `/outils/previsionnel-maison-de-sante`
- [page.tsx](src/app/outils/previsionnel-maison-de-sante/page.tsx) : Navbar, H1, introduction, outil en iframe (`calc(100vh - 72px)`, 800 px mini, arrondi 16 px, `loading="lazy"`), lien « plein écran » et mention sur les données. Aucune lecture de session : page **statique** (○ au build). Metadata : titre, description, canonical, OpenGraph avec l'image racine redonnée.
- Ajoutée au [sitemap](src/lib/seo/sitemap-entries.ts) (au passage : `as any` du dédoublonnage des éditeurs typé, erreur de lint préexistante).
- [next.config.mjs](next.config.mjs) n'a ni CSP ni X-Frame-Options : rien à ajouter pour l'iframe.

### Outil — `public/outils/previsionnel-msp/`
- [index.html](public/outils/previsionnel-msp/index.html) : moteur de calcul et interface d'origine inchangés. Ajouts : squelette HTML (`noindex`), couleurs `--accent*` alignées sur le navy (clair et sombre), boutons Excel / PDF, téléchargement et chargement d'un fichier `.json` (logique de chargement regroupée dans `loadScenario`), bloc « Dans mon compte ».
- Encadré dans le site, l'outil s'affiche toujours en clair (le site n'a pas de mode sombre) ; en plein écran il suit le thème de l'appareil. Choix de Claude.
- Bloc « Dans mon compte » : nom du prévisionnel (lié au nom du scénario), Enregistrer (met à jour le prévisionnel ouvert), Enregistrer comme nouveau, liste Ouvrir / Supprimer (confirmation en deux clics), compteur sur 5, état « à jour / modifications non enregistrées ». Visiteur non connecté : invitation et lien `/connexion?redirect=…` (`target=_top`).
- [export.js](public/outils/previsionnel-msp/export.js), chargé au premier clic d'un membre connecté, tout dans le navigateur :
  - **Excel** (exceljs 4.4.0) : 6 onglets (Synthèse, Hypothèses, Matériel, Financement, Synthèse annuelle, Détail mensuel), formats €, %, en-têtes navy, détail mensuel figé. **Valeurs, pas de formules.**
  - **PDF** (jsPDF 4.2.1 + jspdf-autotable 5.0.9, choix de David contre l'impression navigateur) : logo, 8 chiffres clés, revenu net par profession, points d'attention, plan de financement, 3 graphiques vectoriels, synthèse annuelle, hypothèses, annexes (détail mensuel, matériel), pieds de page avec la mention « sans valeur contractuelle ».
- Exports **réservés aux membres connectés** (décision de David) : barrière d'usage dans l'outil, pas une protection (les données sont celles de l'utilisateur).
- Bibliothèques dans `vendor/` (copiées de npm, versions dans le nom) : aucun appel à un CDN.

### Base — table `previsionnels_msp` (SQL lancé par David)
- `id`, `user_id` (défaut `auth.uid()`, FK `users` en cascade), `nom` (1 à 120 car.), `donnees` jsonb (objet, 200 000 octets au plus), dates.
- Déclencheur `previsionnels_msp_avant_ecriture` : **5 au plus par compte** (verrou par utilisateur), `user_id` et `created_at` figés, `updated_at` tenu par la base.
- RLS « les siens » sur les 4 opérations ; `authenticated` : SELECT, DELETE, INSERT et UPDATE **sur `nom` et `donnees` seulement** ; `anon` : rien ; `claude_readonly` : SELECT. Types régénérés (+36 lignes ; la version PostgREST lue passe de 14.5 à 14.1).

### API — `/api/outils/previsionnels`
- [route.ts](src/app/api/outils/previsionnels/route.ts) (liste, création ; 401 sans session, ce qui renseigne l'outil), [`[id]/route.ts`](src/app/api/outils/previsionnels/%5Bid%5D/route.ts) (lecture, mise à jour, suppression ; 404 pour un prévisionnel d'un autre compte). Session de l'utilisateur et RLS (`createServerClient`), pas de service_role.
- [previsionnels.ts](src/lib/outils/previsionnels.ts) : écritures acceptées en JSON et depuis le site seulement (Origin), validation du scénario, 150 000 octets au plus.

### Vérif
- `tsc`, lint des fichiers touchés et `npm run build` sans avertissement (page ○, API ƒ).
- Outil seul dans Chrome : JSON téléchargé puis rechargé, fichier illisible refusé, pas de débordement à 400 px, mode sombre ; Excel relu (montants identiques à l'écran) ; PDF rendu page par page, y compris 8 professions sur 7 ans et aucune profession.
- **Build local, deux comptes d'essai temporaires** (`example.com`, créés par l'API d'administration, aucun e-mail), **50 / 50** : page (titre, canonical, OG, iframe), outil en clair, non connecté (401, invitation, aucun export), connexion par le formulaire et retour sur l'outil, enregistrement / mise à jour / 5 / 6e refusé (409) / ouverture / suppression, exports connectés, rechargement, refus de l'API (text/plain, autre origine, données invalides, nom vide), isolement entre comptes (404), **base en direct** avec la clé publique : 6e refusé par le déclencheur, changement de propriétaire et création pour un autre refusés, données trop grosses refusées, anonyme sans accès.
- Comptes d'essai supprimés : 0 compte, 0 prévisionnel, 0 préférence restants.
- **Non testé** : la connexion par Pro Santé Connect depuis l'outil (elle ignore `redirect` : retour sur le profil, pas sur l'outil), Safari / iPhone, la preview Vercel.

### Points relevés, non traités
- `/connexion` suit `?redirect=` sans contrôle (redirection vers un autre site, voire `javascript:`) : correctif proposé à David.
- Quand la page du site défile trop bas, le haut de l'iframe (bandeau de l'outil avec Excel / PDF) passe sous la barre fixe du site.

---

## [2026-10-12] — Vidéo native : essai réel validé sur Instagram et Facebook

- **Essai de David depuis `dev`** (vidéo « Introduction ») : fichiers réels de 141 Mo (vertical) et 152 Mo (horizontal), en MP4, déposés par le panneau ; Reel Instagram transmis à 23 h 13 et vidéo Facebook à 23 h 16 (heure de Paris). Retour de David : « ça fonctionne parfaitement sur Facebook et Instagram ». En base : les deux posts sont `envoye`, `media = video`, sans erreur ; le post LinkedIn est resté en brouillon (non envoyé).
- La branche Facebook en deux modules (« Upload a Video » sans texte, puis « Update a Video ») est donc celle qui a servi.
- **« Publié par Make » sur Facebook** : mention d'attribution de l'application qui a publié. D'après les éditeurs d'outils de publication (Publer, Ayrshare, Hopper HQ, ContentStudio), seuls les gestionnaires de la page la voient, pas les abonnés, et elle ne se retire pas ; pas de source Meta trouvée. David l'accepte.
### Mise en production (ordre de David, 12/10)
- Report du **code vidéo seul** sur `main` (`c1308f1`, worktree séparé) : les 12 fichiers de `b6f0fba` et `e224f26`, sans les travaux annuaire en cours sur `dev` ni CHANGELOG / TODO. Contrôle préalable : sur `main`, ces fichiers étaient identiques à leur état sur `dev` avant le chantier, sauf `database.ts` (seul l'ajout vidéo y est reporté : +47 lignes, rien de retiré).
- `tsc` et `npm run build` verts dans le worktree. Turbopack refuse un `node_modules` relié par lien (« points out of the filesystem root ») : dépendances installées dans le worktree (`npm ci`), puis worktree et copie de `.env.local` supprimés.
- Vercel « Production » `success`.
- **Vérifié en production** : accueil, `/stories-tutos` et `/videos` `200` ; `/api/cron/purge-videos-reseaux` `404` avant le déploiement, `401` sans secret après (nouveau code en ligne) ; `/api/cron/envoyer-posts-reseaux` `401` sans secret ; `/admin/videos` sans session → formulaire de connexion, aucun titre de vidéo dans la page.
- Tâche d'effacement lancée une fois en production avec le secret : `{ ok, effaces: 0, abandonnes: 0 }`, les deux fichiers de l'essai (moins de 7 jours) toujours présents, en base et au stockage. Elle tournera ensuite seule chaque jour à 4 h 30 UTC ; les fichiers de l'essai seront effacés le 20/10.
- **Reste** (David) : essai d'un post **programmé** en vidéo depuis la production, coup d'œil au panneau avec l'accès « contenus », relecture du tutoriel.

---

## [2026-10-11] — Vidéo native : arrivée sur la page de la vidéo après sa création, Make configuré, tutoriel

### Feature — Après « Créer la vidéo », on arrive sur la page de la vidéo, panneau des réseaux ouvert
- **Constat de David** (essai sur `dev`) : la page « Nouvelle vidéo » ne propose que le lien YouTube ; le dépôt des fichiers n'existe que sur la page d'une vidéo déjà enregistrée, et la création renvoyait à la liste.
- [admin.ts](src/lib/actions/admin.ts) `createVideo` redirige vers `/admin/videos/<id>/modifier?publier=1` ; la [page](src/app/admin/videos/[id]/modifier/page.tsx) lit le paramètre et le [panneau](src/components/admin/SocialPanel.tsx) s'ouvre et se place à l'écran (`ouvertAuDepart`). Une vidéo rouverte par le crayon garde le panneau fermé, comme avant. Le lien YouTube reste obligatoire (le site lit les vidéos sur YouTube).
- **Vérifié dans un vrai navigateur** (build local, vidéo temporaire en brouillon créée par le formulaire puis supprimée depuis la liste) : arrivée sur `…/modifier?publier=1`, panneau ouvert et entièrement visible (court, il se cale en bas de la fenêtre ; rempli, son haut vient à 24 px du bord) ; sans le paramètre, panneau fermé. `tsc`, lint des fichiers touchés et build passent. Base revenue à 19 vidéos, 0 fichier, 6 posts, bucket vide.

### Make — scénario complété par David (captures)
- Webhook : le bouton s'appelle « Detect new values » (ancien « Redetermine data structure »). Envoi neutre fait par Claude sur le signal de David (`network = essai-structure`, aucune branche ne le prend, Make a répondu `200 Accepted`) : `media` et `video_url` apparaissent dans les listes.
- Branche « Instagram reel » : filtre `network` = `instagram` et `media` = `video`, module « Create a reel post ».
- Branche « Facebook Video » : mêmes filtres pour `facebook` ; « Upload a Video » (type « download a video from URL », `video_url`, « Video caption » vide) puis « Update a Video » (« Video ID » du module précédent). Deux modules parce que la documentation de Make prévient qu'une description contenant des chiffres à l'envoi fait masquer la vidéo par Facebook.
- Confirmé par David le 11/10 : `text` dans « Video caption » de « Update a Video », filtre « Facebook Video » placé avant « Upload a Video », règle « `media` différent de `video` » sur les branches d'origine. **Aucun essai réel de publication à ce stade** (prévu par David le 12/10).

### Tutoriel pour la community manager
- « Publier une vidéo sur les réseaux : mode d'emploi » (Claude Docs, deux captures du panneau) : https://claude.ai/code/artifact/802932ef-93f1-4bdf-8f50-15908eb08078. Il décrit le parcours une fois le code en production ; à relire après l'essai réel (délais de publication, comportement de Facebook).

---

## [2026-10-10] — Annuaire : l'application ouvre sa session, import ANS du 09/10, pédopsychiatrie en une entrée

### Application — deuxième essai réussi (17:15, rapporté par la session messagerie)
- `POST /api/annuaire/app/session` sur `dev` avec un vrai jeton du relais de production (flux CIBA, scopes `openid scope_all`) : **session ouverte**, RPPS rendu égal à celui du compte, textes d'accord lus, `GET /fiches` (1 fiche, 212 compétences), réouverture après un `401 jeton_invalide` provoqué. Le correctif `acb8245` est donc validé par un vrai jeton.
- **`userinfo` de PSC rend bien l'identité pour ces jetons** (lu en base) : la ligne `identites_psc` du médecin de l'essai porte profession `10`, spécialité `SM53`, nom et prénom, dernière connexion à 18:17 (heure de Paris). Aucune connexion PSC au site à cette heure (`psc_session_events`, dernière à 17:33) : l'écriture vient d'une session de l'application, qui remplace ces champs par ce que PSC rend.
- **Reste une faiblesse du code, sans effet constaté** : une profession absente n'est pas refusée (TODO, à décider).

### Feature — `GET /api/annuaire/app/ma-fiche` rend la spécialité du médecin (demande de l'application)
- Champ `specialite_code` (code SM de l'identité PSC, `null` si absent) : l'application en a besoin pour masquer à la saisie les compétences qui font redite avec la spécialité, comme le site. [authentifierApp](src/lib/annuaire/app-session.ts) lit la spécialité avec la profession (même requête) ; contrat mis à jour.
- Vérifié en local (gestionnaire de la route appelé directement, lecture seule) : `200`, `specialite_code = "SM53"` ; identité inexistante → `401 identite_inconnue` ; jeton faux → `401 jeton_invalide`.

### Données — import mensuel de l'Annuaire Santé (accord de David)
- Nouvelle base de l'application (`annuaire.db`, extraction ANS du 2026-10-09, construite le 10/10). Import exécuté le 10/10 : lot `1791651599`, **199 578 médecins, 116 213 lieux, 309 992 liens médecin-lieu, 272 354 adresses MSSanté** ; ancien lot effacé (896 871 lignes).
- **Vérifié par requête** : version active `2026-10-09`, un seul lot dans chaque table, 191 389 médecins avec un code SM, aucun code hors spécialités, aucun lien ni adresse MSSanté sans médecin.

### Import — le code SM est lu dans l'extraction RPPS quand il existe
- La base de l'application porte une nouvelle colonne `pro.savoir_faire_code`. Comparée au code que le script déduisait du libellé (199 578 médecins) : identiques pour 190 508 ; **177 pédopsychiatres rangés à tort en SM92** (vrai code SM43, les deux libellés ne diffèrent que d'une virgule) ; 642 médecins dont la colonne porte un code hors spécialités (`CEX22`, `CEX24`, `CEX26`, `CEX64`, gynécologie et urologie) que le libellé range correctement ; 62 sans code mais avec libellé.
- [annuaire-import-ans.ts](scripts/annuaire-import-ans.ts) : code de la colonne quand c'est une spécialité connue du site, sinon rapprochement du libellé (inchangé). Les bases sans la colonne restent lisibles (essai à blanc sur la base du 04/10 : 199 293 médecins et 191 217 codes, les chiffres de l'import du 08/10).
- Effet sur l'import du 10/10 : 190 685 codes lus, 704 déduits du libellé ; en base, **SM43 = 177, SM92 = 242** (avant : 0 et 418).

### Fix — Filtre de spécialité de l'annuaire : pédopsychiatrie en une seule entrée
- Le filtre avait deux entrées presque identiques, « Psychiatrie, option enfant et adolescent » (SM43, vide) et « Psychiatrie option enfant et adolescent » (SM92). [/annuaire](src/app/annuaire/page.tsx) regroupe maintenant les libellés comparés sans ponctuation : une seule entrée, codes SM43 + SM92 (93 entrées → 92, aucune autre fusion, les 95 codes toujours couverts). Libellés des fiches et de `SM_SPECIALITES` non touchés.
- Mis en ligne sur `dev` **avant** l'import, pour que les 177 médecins passés en SM43 restent trouvés par le filtre.

### Vérif
- `tsc`, lint des fichiers touchés et `npm run build` passent. `e476fb6` poussé sur `dev`, Vercel `success` ; `main` non touché.
- **`GET /ma-fiche` avec un vrai jeton** (application, `dev`, rapporté par David le 11/10) : `specialite_code = SM53`, lu par l'application.
- **Non vérifié** : le filtre dans le navigateur (page réservée à un médecin connecté ; les fonctions `annuaire_*` ne sont pas appelables par le rôle de lecture). En production, l'annuaire reste éteint et `main` n'a pas le regroupement du filtre : à emporter au prochain report.

---

## [2026-10-10] — Vidéo native sur les réseaux : dépôt des fichiers et envoi de l'adresse à Make (côté site)

Suite du cadrage du matin (Supabase passé en Pro par David). **Côté site terminé et vérifié en local ; restent les branches Make et l'essai réel par réseau (David).** Rien en production.

### Base et stockage — lancés par David (vérifiés)
- Réglage Supabase « Global file size limit » relevé (vérifié par un dépôt de 320 Mo).
- Bucket **privé** `videos-reseaux` : 500 Mo par fichier, `video/mp4` et `video/quicktime` seulement, aucune règle d'accès (tout passe par des adresses signées).
- Table `videos_fichiers` (un `vertical` et un `horizontal` par vidéo, suppression en cascade ; RLS active sans règle, `anon` et `authenticated` sans droit, `service_role` complet, `claude_readonly` en lecture).
- Colonne `posts_reseaux.media` (`image` par défaut, ou `video` ; `video` réservé aux posts d'une vidéo). Ajouts seuls : la production tourne sans changement, les 6 posts existants sont en `image`.
- Types régénérés par Claude (+47 lignes, rien de retiré).

### Feature — Fichiers vidéo dans le panneau « Publier sur les réseaux » d'une vidéo
- [FichiersVideoReseaux](src/components/admin/FichiersVideoReseaux.tsx) : deux emplacements (vertical = Reel Instagram, 300 Mo, plafond de Meta ; horizontal = vidéo Facebook, 500 Mo). Le navigateur dépose le fichier **directement au stockage** par une adresse de dépôt signée (valable 2 h), avec barre de progression et annulation ; un seul envoi, pas de reprise (320 Mo en 13 s lors de l'essai).
- Contrôles avant dépôt : MP4 / MOV, poids, **sens du fichier** (un horizontal déposé dans l'emplacement vertical est refusé), durée d'un Reel (3 s à 15 min). Si le navigateur ne sait pas lire le fichier (MOV en HEVC), le sens et la durée ne sont pas contrôlés.
- [videos-fichiers.ts](src/lib/actions/videos-fichiers.ts) : `preparerDepot` (session admin ou « contenus », chemin choisi par le serveur), `confirmerDepot` (poids et type **relus au stockage**, ancien fichier effacé en cas de remplacement), `supprimerFichier` (refusé si un post programmé attend le fichier).
- [SocialPanel](src/components/admin/SocialPanel.tsx) : choix « Image » / « Vidéo » sur les posts Instagram et Facebook d'une vidéo (LinkedIn inchangé : lien YouTube + vignette). « Vidéo » est grisé tant que le fichier du réseau manque.
  - **Choix par défaut** (décision de Claude, à revoir si besoin) : un fichier déposé fait passer le brouillon du réseau concerné en vidéo, et les nouveaux brouillons naissent en vidéo si le fichier est là. Supprimer un fichier repasse les brouillons en image.
  - Instagram en vidéo n'exige plus d'image.
- [envoi.ts](src/lib/reseaux/envoi.ts) : Make reçoit deux champs de plus, `media` (`image` / `video`) et `video_url` (adresse signée valable 24 h, générée au moment de l'envoi, ou `null`). Les champs existants ne changent pas.

### Feature — Effacement automatique des fichiers
- [purge-videos-reseaux](src/app/api/cron/purge-videos-reseaux/route.ts), chaque jour à 4 h 30 UTC, soit 6 h 30 à Paris en été (production seulement) → `purgerFichiers` ([fichiers.ts](src/lib/reseaux/fichiers.ts)) :
  - fichier publié en vidéo : effacé 7 jours après la dernière activité (dépôt, modification ou envoi d'un post en vidéo du réseau) ;
  - fichier jamais publié : 30 jours ;
  - jamais effacé tant qu'un post programmé ou en cours d'envoi l'attend ;
  - les brouillons en vidéo restés sans fichier repassent en image ;
  - fichier arrivé au stockage sans avoir été enregistré (onglet fermé) : effacé après 1 jour.
- Supprimer une vidéo efface aussi ses fichiers ([admin.ts](src/lib/actions/admin.ts) `deleteVideo`, `as any` retiré au passage).

### Vérif
- `tsc`, lint des fichiers touchés (0 erreur) et `npm run build` passent.
- **Stockage, par script** : dépôt par adresse signée sans aucune clé (60 Mo et 320 Mo acceptés, 510 Mo refusé `413`), autre type refusé (`415`), lecture par adresse signée `206`, lecture sans jeton ou par l'adresse publique `400`.
- **Panneau, dans un vrai navigateur** (build local, vidéo temporaire non publiée, faux Make local à la place du vrai : aucun post n'est parti) : **23 / 23** — refus du mauvais sens, dépôt des deux fichiers, brouillons Instagram et Facebook en vidéo et LinkedIn en image, bascule image / vidéo, envoi : le faux Make reçoit `media=video` et une adresse qui rend **le fichier identique à l'octet près**, LinkedIn inchangé, remplacement (ancien fichier effacé), suppression, bouton « Vidéo » grisé sans fichier.
- **Effacement** (tâche appelée en local) : fichier récent gardé ; gardé tant qu'un post programmé l'attend ; effacé à 10 jours une fois publié (brouillon repassé en image) ; jamais publié : gardé à 10 jours, effacé à 31 ; suppression de vidéos depuis la liste de l'admin : fichiers et lignes partis.
- Données d'essai effacées : base revenue à 19 vidéos, 0 fichier, 6 posts ; bucket vide.
- **Non testé** : la publication réelle par Make (branches à créer), l'effacement d'un dépôt abandonné de plus d'un jour (la date d'un fichier du stockage ne se falsifie pas ; le cas « récent, donc gardé » est vérifié), un MOV en HEVC.

---

## [2026-10-10] — Annuaire, tranche 3 : le site attendait son propre client PSC au lieu de celui de l'application

### Fix — Premier essai réel de l'application refusé (`401 jeton_psc_autre_client`)
- **Constat** (essai de l'application contre `dev`, 10/10 à 14:36, rapporté par la session messagerie) : `POST /api/annuaire/app/session` → `401 jeton_psc_autre_client`.
- **Cause** : `verifierJetonPsc` comparait `azp` à `NEXT_PUBLIC_PSC_CLIENT_ID`, le client PSC du site. Au bac à sable, le site et le relais de l'application partagent le même client (`100000medecins-100000medecins-org-bas`, relu dans `.env.local`), d'où l'essai local 27 / 27. En production, le relais a le sien (`100000medecins-100000medecins-org`, service « Messagerie 100000Médecins », flux CIBA, enregistré par PSC le 09/10), distinct de celui du site (`100000medecins`). L'entrée de l'étape 2 (« client PSC de l'association, partagé avec le relais ») n'était vraie qu'au bac à sable.
- **Fix** ([app-session.ts](src/lib/annuaire/app-session.ts)) : `azp` comparé au client PSC **de l'application**, choisi par l'environnement PSC du site (`CLIENT_PSC_APPLICATION`, `PSC_ENV` exporté par [psc.ts](src/lib/auth/psc.ts)) : production → `100000medecins-100000medecins-org`, bac à sable → `100000medecins-100000medecins-org-bas`. Identifiants écrits dans le code (publics, liés au même réglage que l'émetteur attendu) : aucune variable à poser chez Vercel.
  - Le client du site n'est **pas** accepté en plus : en production, un jeton émis pour `100000medecins` est refusé sur ces adresses (rien de légitime n'en présente). **Choix confirmé par David** (10/10).
  - Le message de refus cite le client attendu.
- Contrat précisé ([docs/2026-10-10-annuaire-tranche-3.md](docs/2026-10-10-annuaire-tranche-3.md)) : tableau environnement / sites / `iss` / `azp` attendu / client du site, à la place de « client PSC de l'association (`azp` = celui du relais) ».
- **Vérifié** (script temporaire non commité : fonction appelée directement, faux `userinfo` local, rien écrit en base), dans les deux environnements, **16 / 16** : client de l'application accepté ; client de l'application de l'autre environnement, client du site en production, client inconnu et `azp` absent refusés avant tout appel à PSC ; autre émetteur, jeton expiré et jeton refusé par PSC inchangés.
- `tsc`, lint des fichiers touchés et `npm run build` passent.
- **En ligne sur `dev`** (`acb8245`, `main` non touché), vérifié sur `dev.100000medecins.org` avec deux faux jetons (signature inventée, aucune session ouverte, rien écrit en base) : `azp` = client du site (`100000medecins`) → `401 jeton_psc_autre_client`, « attendu : 100000medecins-100000medecins-org » (nouveau code, environnement PSC de production) ; `azp` = client de l'application → le contrôle du client passe, le jeton part chez PSC qui le refuse (`401 jeton_psc_refuse`).
- **Identifiant de production recoupé** (10/10, après coup) : c'est la valeur de `PSC_PROD_CLIENT_ID` dans le `.env` du dépôt messagerie (ligne relue, signalée par David).
- **Pas vérifié** : un vrai jeton du relais de production (prochain essai de l'application) ; que `userinfo` de PSC rende RPPS, profession et spécialité pour un jeton du flux CIBA. Point à regarder : une profession absente n'est pas refusée (seule une profession présente et différente de `10` l'est).

---

## [2026-10-10] — Emails : le lien « confirmer mon avis » n'agit plus à l'ouverture + phrases fausses des modèles

### Fix — Revalidation d'un avis déclenchée par la simple ouverture du lien
- **Constat** (étude du 09/10) : le bouton « Confirmer mon avis en 1 clic » des rappels pointait vers `/api/revalider-avis`, qui revalidait l'avis sur un simple GET (jeton signé sans expiration). Les antivirus des messageries ouvrent les liens des mails : ils auraient revalidé des avis à la place des médecins (date de l'avis et ordre des témoignages faussés).
- **Fix** :
  - nouvelle page [/confirmer-avis](src/app/confirmer-avis/page.tsx) : nom du logiciel, bouton « Oui, je confirme mon avis » (formulaire POST), lien « Non, je le mets à jour » ; `noindex`, dynamique (propre à chaque lien, comme `/gerer-notifications`), composants `Card` et `Button` ;
  - [revalider-avis](src/app/api/revalider-avis/route.ts) : un GET n'écrit plus rien et renvoie vers la page (les liens des mails déjà partis restent utilisables) ; seul le POST revalide ;
  - [revalidation.ts](src/lib/email/revalidation.ts) : les nouveaux liens pointent directement vers la page ; vérification du jeton partagée (`jetonRevalidationValide`, comparaison à temps constant) au lieu d'une copie dans la route.
- **Deux défauts corrigés au passage** :
  - un lien invalide affichait « Merci ! Votre avis a bien été confirmé » (`/avis-confirme` ignore le paramètre `erreur`) → message « Ce lien n'est plus valable » ;
  - une revalidation qui ne touchait aucune évaluation (avis supprimé) était annoncée comme réussie → le POST vérifie qu'une ligne a été modifiée.
- `as any` de la route retirés.
- **Vérifié sur le build local** :
  - ancien lien (GET, jeton valide d'une vraie évaluation) → `307` vers la page, évaluation **inchangée en base** (relue avant / après) ;
  - page avec jeton valide → titre avec le nom du logiciel, formulaire POST, `noindex` ; jeton faux ou paramètres absents → « Ce lien n'est plus valable » ;
  - POST avec jeton faux → `303`, `erreur=lien-invalide` ; POST avec jeton valide sur une évaluation inexistante → `303`, `erreur=revalidation-echouee`, message affiché.
  - **Non testé** : le POST réussi (il modifierait l'avis d'un vrai médecin, la base locale étant celle de la production). La mise à jour elle-même est celle d'avant, plus le contrôle du nombre de lignes.
- `tsc`, lint des fichiers touchés et `npm run build` passent (`/confirmer-avis` en `ƒ`, voulu).
- **Même principe que `/gerer-notifications`** (désabonnement « HMAC-only » d'avril, que David avait en tête) : lien signé, page qui ne modifie rien à l'ouverture, action sur POST. Le lien de revalidation avait le jeton signé mais pas la seconde moitié.
- **Déployé** (accord de David) : report du code seul de `9e40a3c` sur `main` (`e11c04f`, worktree séparé ; CHANGELOG, TODO et scripts laissés à `dev`), build vert dans le worktree, Vercel `success`.
  - Production : ancien lien avec faux jeton → `307` vers `/confirmer-avis` (nouveau code en ligne) ; ancien lien avec le jeton valide d'une vraie évaluation → `307`, évaluation **inchangée en base** ; page → titre avec le nom du logiciel ; sans paramètres → « Ce lien n'est plus valable » ; POST faux jeton → `erreur=lien-invalide` ; POST sur une évaluation inexistante → `erreur=revalidation-echouee` ; accueil et `/avis-confirme` `200`.
  - Toujours non testé : le POST réussi.

### Modèles d'emails corrigés en base (demande de David)
- [scripts/fix-phrases-modeles-emails.ts](scripts/fix-phrases-modeles-emails.ts) (ex `fix-modele-relance-psc.ts`, généralisé : liste de corrections, sujet ou contenu, correction ignorée si la phrase d'origine n'est pas trouvée une seule fois). Exécuté le 10/10, relu par une requête indépendante ; anciens modèles sauvegardés dans `backups/` (hors dépôt).
- `verification_psc` (mail « Validez votre évaluation », envoyé chaque jour) : « Ce lien est valable 7 jours. » → « Vous pourrez aussi utiliser ce lien plus tard. »
- `relance_1an` : objet « … a 1 an — toujours d'actualité ? » → « … a plus d'un an — toujours d'actualité ? » ; texte « Il y a un an, vous avez évalué » → « Il y a plus d'un an, vous avez évalué ». 188 des 262 avis concernés dataient de 2023 ou 2024.
- **« en 2 clics »** (décision de David, un clic dans le mail puis un sur la page) dans `relance_1an`, `relance_3mois` et `lancement` (même bouton) : « Confirmer mon avis en 2 clics », « Deux clics suffisent pour le confirmer », « deux clics suffisent pour reconfirmer votre avis ».

### Données — compteurs de relance du 23/04 remis à zéro (décision de David)
- **Pourquoi** : 267 évaluations (250 médecins) gardaient la trace de la relance partie par erreur du site de développement le 23/04 (`last_relance_sent_at`, `relance_count = 1`). À la réactivation des rappels, leurs auteurs auraient d'abord reçu le « Rappel — votre avis est en attente de mise à jour », qui renvoie à ce mail.
- [scripts/fix-compteurs-relance-incident-avril.ts](scripts/fix-compteurs-relance-incident-avril.ts) : dry-run par défaut, `--execute`, périmètre limité au 23/04, backup dans `backups/`. Exécuté le 10/10 : 267 évaluations → `last_relance_sent_at = null`, `relance_count = 0` ; notes et dates de note inchangées (seul `updated_at` bouge, par le trigger).
- **Vérifié par requête** : plus aucune évaluation avec un compteur de relance. À la réactivation de l'interrupteur général : 525 premiers rappels (497 destinataires), aucun « Rappel ».

### Sécurité — clé SendGrid du site
- La clé du site s'appelle « 100KMed Production » dans SendGrid (identifiée par son identifiant, lecture seule) ; elle a tous les droits. Jamais examinée avant l'étude du 09/10 : l'envoi fonctionne de la même façon avec une clé complète, rien ne le signalait. Pas-à-pas donné à David (restriction sur place à « Mail Send » + « Stats » en lecture), noté en TODO.

---

## [2026-10-10] — Relance PSC : une relance toutes les 2 semaines

- **Demande de David** : garder 4 relances, mais espacées de 2 semaines au lieu d'une.
- [relance-psc](src/app/api/cron/relance-psc/route.ts) : la première relance part toujours 7 jours après le dépôt de l'évaluation ; les suivantes un lundi sur deux (`DELAI_ENTRE_RELANCES_JOURS = 13`). La dernière part donc 6 semaines après la première.
- **Pourquoi 13 jours et non 14** : la tâche ne démarre pas à la seconde près d'un lundi à l'autre. Avec un seuil pile, un démarrage un peu plus tôt que la fois précédente repousse l'envoi au lundi suivant. Simulé avec des démarrages décalés de moins d'une heure : seuil 14 → lundis 0, 2, 5, 8 ; seuil 13 → lundis 0, 2, 4, 6. Le même défaut touchait l'ancien seuil de 7 jours : la relance « hebdomadaire » pouvait sauter des semaines.
- Textes de la page Emails alignés (bandeau, confirmation à l'allumage, description du modèle).
- **Modèle `relance_psc` corrigé en base** (demande de David) : il affirmait « Ce lien est valable 7 jours. Relance n/4. » alors que le lien ne périme pas (`token_verification` sans date limite). Nouvelle phrase : « Nous vous enverrons au plus {{max_relances}} rappels à ce sujet. Celui-ci est le n° {{relance_num}}. » Elle ne cite pas le rythme, pour rester vraie s'il change.
  - [scripts/fix-modele-relance-psc.ts](scripts/fix-modele-relance-psc.ts) : dry-run par défaut, `--execute`, refus si la phrase attendue n'est pas trouvée une seule fois. Exécuté le 10/10, relu par une requête indépendante ; ancien modèle sauvegardé dans `backups/` (hors dépôt).
  - **Non modifié** : le mail initial `verification_psc` porte la même phrase « Ce lien est valable 7 jours » (TODO).
- Vérifié : `tsc`, lint des fichiers touchés (0 erreur) et `npm run build` passent. La sélection réelle n'a pas été exécutée (elle enverrait les mails).
- **Déployé** (accord de David) : report du code seul de `2cd43b9` sur `main` (`24cdadc`, worktree séparé ; CHANGELOG et TODO laissés à `dev`), build vert dans le worktree, déploiement Vercel « Production » `success`.
  - Production : accueil `200` ; `/api/cron/relance-psc` → `401` sans secret, `skipped` avec le secret ; `/admin/emails` sans jeton → formulaire de connexion sans contenu.
  - Base : `relance_psc_active` absente, interrupteur général `false`, aucune évaluation relancée.
- **Reste** : test du modèle puis allumage de « Relance PSC » par David.

---

## [2026-10-10] — Réseaux sociaux : publication validée sur les trois réseaux

- Essai réel de David en production avec le nouveau panneau (article Pro Santé Connect) : **LinkedIn** (09/10, image arrivée grâce au module « Create a Company Image Post » en *Upload by link*), **Facebook** et **Instagram** (10/10) — « fonctionne parfaitement ». Post d'essai du 08/10 (lien `localhost`) supprimé de LinkedIn par David.
- **Programmation des posts — activation lancée par David (10/10)**, après confirmation que la tâche ne touche que les posts réseaux (route relue : écrit `posts_reseaux`, lit `articles` / `videos`, un seul appel sortant vers Make, aucun envoi d'email). `pg_cron` 1.6.4 (`pg_catalog`) et `pg_net` 0.19.5 (`extensions`) installées (vérifié) ; `cron.schedule('envoyer-posts-reseaux', '*/5 * * * *', …)` a renvoyé `1`. `claude_readonly` ne lit pas le schéma `cron` (tâche non relue).
- **Programmation validée en production (10/10)** : variable `POSTS_PROGRAMMATION_ACTIVE=true` posée par David ; premier post programmé (Facebook, `programme_le` 13 h 10 heure de Paris) passé `envoye` à 13:10:03, soit 3 s après l'heure → tâche pg_cron, secret Vault et route opérationnels. David croyait avoir programmé le post LinkedIn : la date avait été saisie sur la carte Facebook (le brouillon LinkedIn est resté sur son créneau suggéré).
- **`/api/upload` avec un utilisateur connecté non admin — vérifié en production (10/10)**, seul cas resté non testé depuis le correctif du 08/10. Script d'essai : compte temporaire créé par l'API d'administration (`…@example.com`, aucun déclencheur sur `auth.users`), session ouverte avec `@supabase/ssr` (mêmes cookies que le site, pas de cookie admin), envoi d'un PNG 16×16 : `401` sans session, **`200` avec la session**, image WebP servie par le bucket `images`. Nettoyage : image et compte supprimés (confirmé par l'API).
- **Projet vidéo — cadrage décidé par David (10/10), rien de construit** : vidéos de 2-3 min, horizontales et verticales (~100-200 Mo). Make limite la taille des fichiers selon la formule (Free 5 Mo, Core 100 Mo) → **aucun fichier ne passera par Make** : Instagram (Reel, vertical) et Facebook (horizontal) téléchargent eux-mêmes le fichier à une adresse ; YouTube à la main (public), lien collé dans l'admin ; LinkedIn par lien YouTube + vignette ou dépôt manuel. Hébergement du fichier : **Supabase Pro**. n8n sur le Synology écarté (applications développeur à faire valider par LinkedIn, Meta et Google ; NAS exposé). Détail et étapes : TODO.

---

## [2026-10-10] — Annuaire : dans l'espace Mon compte, onglets, champ « Près de »

Retours de l'essai de David sur dev :
- **Menu de gauche absent sur l'annuaire** : `/annuaire` avait son propre gabarit, hors de Mon compte. Le gabarit de Mon compte devient un composant commun ([EspaceMonCompte](src/components/layout/EspaceMonCompte.tsx)), utilisé par `/mon-compte/*` et `/annuaire/*` (adresses inchangées : analytics, robots, proxy non touchés).
- **Une seule entrée « Annuaire MSSanté »** dans le menu (active sur les deux onglets et la fiche d'un confrère) ; en-tête commun [EnteteAnnuaire](src/components/annuaire/EnteteAnnuaire.tsx) avec les onglets « Ma fiche annuaire » (`/mon-compte/annuaire`) et « Annuaire MSSanté complet » (`/annuaire`), aussi sur la fiche d'un confrère (le lien de retour n'est plus collé au logo).
- **« Près de » décalé vers le bas quand on le vide** : l'aide sous le rayon (seulement sans position) allongeait sa colonne ; sortie de la grille. Vider « Près de » relance maintenant la recherche (toute la France).
- `tsc`, lint, build verts.

---

## [2026-10-10] — Annuaire, tranche 3 : étape 3, retrait des anciennes colonnes

- Feu vert de David pour mener l'étape 3 seul (la migration reste lancée par lui). Préalables : essais de suppression et de fusion de comptes (14 / 14), production passée au nouveau code (`9c97175`), voir l'entrée de l'étape 2.
- **Migration de retrait lancée par David, vérifiée** : passerelles de transition supprimées ; règles RLS des fiches, portables et compétences cochées supprimées et **droits de `authenticated` retirés** sur ces tables (le site passe par le serveur) ; lecture des intitulés réduite aux validés ; `user_id` retiré des tables de fiches, `intitules.propose_par` retiré ; journal des portables **par RPPS seulement**, lié aux identités en cascade ; `annuaire_portable_pour` n'écrit plus que les RPPS. `identites_psc.user_id` reste le seul lien (facultatif) avec un compte du site.
- Types régénérés (53 lignes, colonnes retirées) ; `tsc` et build verts sans changement de code (le code n'utilisait déjà plus ces colonnes).
- **Revérifié après la migration** : essai local de l'application **27 / 27**, essai des comptes (suppression, fusion) **14 / 14** ; le journal des médecins fictifs est parti avec leurs identités (nouvelle cascade). Base revenue à 1 identité, 1 fiche, 3 compétences, 0 proposition, 0 compte d'essai.
- Doc : [docs/2026-10-10-annuaire-tranche-3.md](docs/2026-10-10-annuaire-tranche-3.md).

---

## [2026-10-10] — Annuaire, tranche 3 : étape 2, l'application raccordée au site

### Base — migration lancée par David (vérifiée)
- `annuaire_filtres`, `annuaire_rechercher`, `annuaire_fiche` lisent les fiches **par RPPS** (nom et spécialité de l'identité PSC, à défaut du compte du site), fiches sans compte du site comprises. Mêmes signatures et droits ; `annuaire_compter` inchangée.
- `annuaire_portable_pour(lecteur, rpps)` (serveur seulement) : logique unique du portable, **plafond et journal par RPPS**, communs au site et à l'application. `annuaire_afficher_portable` (site) l'appelle avec le RPPS du lecteur connecté. Types régénérés (+4 lignes).

### Code — un seul code pour le site et l'application
- [fiche-serveur.ts](src/lib/annuaire/fiche-serveur.ts) : lire, enregistrer, proposer une compétence, supprimer une fiche **par RPPS** (service role après contrôle de l'identité), catalogue du médecin, propositions de l'Annuaire Santé. « Ma fiche » du site ([annuaire.ts](src/lib/actions/annuaire.ts)) s'appuie dessus ; formats de retour inchangés pour la page. Au passage : une compétence cochée doit exister au catalogue (validée ou proposée par le médecin), contrôle qui manquait côté serveur.
- Preuve PSC écrite par RPPS avec nom, prénom, spécialité ([identite-psc.ts](src/lib/annuaire/identite-psc.ts)) ; un compte n'est rattaché qu'à un RPPS. Suppression de compte : fiche, propositions en attente et **journal des portables** du médecin effacés ([compte.ts](src/lib/annuaire/compte.ts)). Admin : auteur d'une proposition retrouvé par RPPS.
- **Identification de l'application** ([app-session.ts](src/lib/annuaire/app-session.ts)) : jeton d'accès PSC présenté par l'application → contrôles du client émetteur (`azp` = client PSC de l'association, partagé avec le relais), de l'environnement (`iss`) et de l'expiration → validation par PSC (`userinfo`) → médecins seulement → jeton du site signé (HMAC, `ANNUAIRE_APP_SECRET`, 30 min). Adresse `userinfo` remplaçable par un faux PSC pour les essais locaux, jamais chez Vercel.
- **Adresses de l'application** (`/api/annuaire/app/…`) : `POST session`, `GET fiches` (fiches publiées + catalogue, **sans les portables**, seulement `portable_disponible`), `POST portable`, `GET/PUT/DELETE ma-fiche` (mêmes contrôles et accords que le site ; accord exigé sur la version en vigueur des textes, sinon `409`), `POST competences`.
- Contrat d'échange pour la session messagerie : [docs/2026-10-10-annuaire-tranche-3.md](docs/2026-10-10-annuaire-tranche-3.md).

### Vérif
- `tsc`, lint, `npm run build` verts.
- **Essai local** (build de production, faux PSC d'essai, médecins fictifs 99900000001 / 99900000002) : **27 / 27** — refus des jetons absents, d'un autre client, d'un autre environnement, expirés, refusés par PSC, du jeton du site falsifié et d'un jeton PSC à la place du jeton du site ; fiche vide, enregistrement refusé pour accord périmé, portable invalide, corps mal formé, compétence inconnue ; enregistrement (téléphones normalisés) et relecture ; fichier des fiches avec `portable_disponible` et **sans numéro** ; portable vu par B, revu (non recompté), le sien (sans trace), absent (`404`) ; proposition de compétence, libellé existant reconnu ; suppression. Journal contrôlé en base : **une seule ligne** (B → A). Données d'essai effacées (base revenue à 1 identité, 1 fiche, 3 compétences, 0 proposition).
- **Essai de David sur dev** (étape 1) : Ma fiche enregistrée et relue, « ça passe parfaitement ».
- **Suppression et fusion de comptes** (préalable à l'étape 3, feu vert de David « tout seul ») : script temporaire non commité, trois comptes de test (e-mails `@exemple.invalid`, RPPS fictifs), parties annuaire de `deleteUser` et `mergeAccounts` rejouées avec les vraies fonctions de [compte.ts](src/lib/annuaire/compte.ts), puis suppression des comptes : **14 / 14** — suppression : identité, fiche, portable, compétences, proposition en attente et journal des portables (lu et consulté) effacés, l'autre fiche intacte ; fusion : identité et fiche rattachées au compte conservé, portable, compétence et proposition conservés. Plus aucune donnée de test (comptes compris). L'action d'admin elle-même n'a pas été appelée : elle aurait inscrit une fausse suppression dans les statistiques et le journal d'activité.
- Plus aucun usage de `intitules.propose_par` dans le code (`ec1f846`) : le code marche avant et après la migration de retrait.
- **Déployé en production** : `dev` fusionné dans `main` (`9c97175`, worktree séparé, arbre identique à `dev`, build vert). Vérifié : accueil et solutions `200`, `/annuaire` → connexion, `/admin/utilisateurs` sans connexion → formulaire seul (0 adresse), adresses de l'application → `404 annuaire_ferme` (annuaire éteint en production).

---

## [2026-10-09] — Étude inscriptions / connexions / emails + interrupteur séparé de la relance PSC

### Étude — parcours d'inscription et emails depuis le lancement
- [docs/2026-10-09-etude-inscriptions-connexions-emails.md](docs/2026-10-09-etude-inscriptions-connexions-emails.md). Sources : comptes Supabase, `users`, `evaluations`, `psc_session_events`, `activity_log` et statistiques SendGrid, en lecture seule.
- **Aucune relance n'est partie depuis le lancement** (`crons_routiniers_actifs = false`). Les compteurs de relance PSC sont à 0 pour cette raison.
- 41 % des évaluations écrites depuis le lancement attendent la validation PSC (129 sur 314). Parmi les évaluations déposées sans compte, 61 % ne sont jamais validées.
- 64 % des comptes PSC créés depuis le lancement n'ont aucune adresse utilisable. Le retour de PSC échoue dans 0,8 % des cas depuis le 05/07.
- Les ouvertures et clics SendGrid (≈ 90 % / 45 %) sont gonflés par les robots ; l'étude mesure l'effet en base. Les envois n'ont pas de catégorie et le détail par message n'est gardé que 3 jours.
- **Prévision à l'activation de l'interrupteur général** :
  - 527 rappels de revalidation (499 destinataires, 100 par jour) ;
  - 116 relances PSC le premier lundi ;
  - 19 relances d'évaluations incomplètes ;
  - un rappel quotidien à l'admin, déclenché par le brouillon de newsletter d'avril.
- **Défaut relevé** : le lien de revalidation en un clic agit à l'ouverture (GET). Les antivirus des messageries le déclencheraient. Noté en TODO, à corriger avant l'activation.
- Au passage : la clé SendGrid du site a tous les droits, y compris la création de clés. La restreindre à l'envoi est à faire par David dans SendGrid.

### Feature — Interrupteur séparé pour la relance PSC (décision de David)
- [relance-psc](src/app/api/cron/relance-psc/route.ts) ne lit plus `crons_routiniers_actifs` mais `site_config.relance_psc_active`. Clé absente ⇒ éteint, aucun SQL nécessaire.
  - Relancer les évaluations en attente n'allume plus la revalidation ni la newsletter, et l'inverse non plus.
  - `as any` de la tâche retirés (table et lecture du réglage typées via `getSiteConfig`).
- [Page Emails](src/app/admin/emails/page.tsx) et [AdminEmailsClient](src/components/admin/AdminEmailsClient.tsx) :
  - second bandeau « Relance PSC », avec le nombre d'évaluations encore relançables (126 au 09/10) ;
  - confirmation à l'allumage, admin seulement (la clé n'est pas dans les réglages permis au rôle « contenus ») ;
  - les deux bandeaux partagent le composant local `InterrupteurEnvois` ;
  - un échec d'enregistrement remet l'interrupteur dans sa position ;
  - textes corrigés : l'interrupteur général ne mentionne plus la relance PSC, et le modèle `relance_psc` indique « jusqu'à 4 relances, une par semaine » au lieu de « 1 à 3 ».
- Décision de David : les 34 évaluations MedGPT des 27-28/08 sont relancées comme les autres.
- **Vérifié sur le build local, sans rien écrire** :
  - la tâche répond `401` sans secret, et `skipped` « relance PSC désactivée » avec le secret ;
  - `/admin/emails` en admin affiche les deux bandeaux éteints et « 126 évaluation(s) en attente ».
  - Interrupteur non actionné : la base est celle de la production.
- Vérifications : `tsc`, lint des fichiers touchés (0 erreur ; 5 avertissements déjà présents, code mort de l'email d'excuse) et `npm run build` passent.
- **Déployé** (accord de David) : report du code seul de `d722545` et `36c0c00` sur `main` (`6cb56be`, worktree séparé, sans les commits annuaire de l'autre session ; CHANGELOG, TODO et étude laissés à `dev`), build vert dans le worktree, Vercel `success`.
  - Production : accueil `200` ; `/api/cron/relance-psc` → `401` sans secret, et `skipped` « relance PSC désactivée par l'admin » avec le secret (nouveau code en ligne, rien envoyé) ; `/admin/emails` sans jeton → formulaire de connexion sans contenu.
  - Base : `relance_psc_active` absente, interrupteur général `false`, aucune évaluation relancée.
- **Reste** : test du modèle, puis allumage de « Relance PSC » par David (TODO).

---

## [2026-10-09] — Réseaux sociaux : liens vers la production, programmation désactivée, interrupteur des emails réservé à l'admin

### Fix — Lien des posts réseaux
- **Constat** (capture du module LinkedIn de David) : le dernier envoi reçu par Make portait `article_url = http://localhost:3000/blog/segur-vague-2…` → le post LinkedIn de l'essai du 08/10, préparé depuis un poste local, contenait un lien `localhost` (dans `article_url` et dans le texte rédigé par l'IA, qui reprend l'adresse fournie).
- **Fix** ([liens.ts](src/lib/reseaux/liens.ts)) : `lienArticle` utilise l'adresse fixe `https://www.100000medecins.org` au lieu de `NEXT_PUBLIC_SITE_URL` (même choix que le gabarit de la newsletter) : un post préparé depuis un poste local ou dev pointe vers la production.

### Make — module LinkedIn image
- Le module « Create a Company Image Post » propose « Upload by link » : `Image URL` = `image_url` du webhook suffit, le module HTTP « Get a file » n'est pas nécessaire.

### Décision — pas de `pg_cron` pour l'instant : programmation des posts désactivée
- David préfère ne pas activer de tâche planifiée en base (un envoi de masse involontaire à ~300 personnes par le passé). Sans elle, un post « programmé » ne partirait jamais.
- [envoi.ts](src/lib/reseaux/envoi.ts) `programmationActive()` = variable `POSTS_PROGRAMMATION_ACTIVE === 'true'` (absente → désactivée). Le [panneau](src/components/admin/SocialPanel.tsx) masque la date, « Programmer » et « Programmer tous les brouillons » (« Envoyer maintenant » passe en bouton principal, mention « La programmation n'est pas encore activée ») ; `programmerPost` refuse côté serveur. Aucun post n'était programmé (table vide de posts `programme`). Activation future : TODO.
- `pg_cron` / `pg_net` **non installées** (vérifié) ; le premier essai du SQL de l'étape 2 avait échoué (`schema "cron" does not exist`) → rien n'a été créé.

### Sécurité — Interrupteur des emails automatiques réservé à l'admin
- En ouvrant la rubrique Emails au rôle « contenus » (08/10), l'interrupteur `crons_routiniers_actifs` (éteint) lui était ouvert : l'allumer déclencherait toutes les relances (1 an, 3 mois, incomplets, PSC), la newsletter et les campagnes programmées.
- [siteConfig.ts](src/lib/actions/siteConfig.ts) : la clé retirée des réglages permis au rôle ; [page Emails](src/app/admin/emails/page.tsx) → `peutModifierCrons` ; [AdminEmailsClient](src/components/admin/AdminEmailsClient.tsx) : interrupteur grisé + « Réglage réservé à l'administrateur ».
- Au passage : `any` retirés des lectures de la page Emails (`users_notification_preferences`, `users`, `pages_statiques` typées), import inutilisé retiré.
- **Déployé** (accord de David) : report seul de `f8de287` et `52e83bc` sur `main` (`400ee3c`, worktree séparé, sans les commits annuaire en cours de l'autre session ; CHANGELOG / TODO laissés à `dev`), build vert ; Vercel `success` à 08:19. Production : accueil `200`, `/admin/emails` sans jeton → formulaire de connexion sans contenu, `/api/upload` et la tâche des posts → `401`.
- Vérifié en local : rôle « contenus » → mention présente, interrupteur désactivé ; admin → actif ; `setSiteConfig('crons_routiniers_actifs', 'false')` par le rôle « contenus » → refusé (testé avec la valeur actuelle, sans risque d'allumer) ; valeur en base toujours `false` ; `programmerPost` → « La programmation n'est pas encore activée ».

---

## [2026-10-10] — Annuaire, tranche 3 (raccordement de l'application) : étape 1, annuaire rangé par RPPS

### Décisions de David
- Identification de l'application par des adresses du site qui vérifient son jeton PSC (option A, pas de compte site pour elle) ; fiches publiées téléchargées à chaque connexion (pas dans le fichier mensuel) ; modification de sa fiche dans l'application ; lecteurs : médecins seulement.
- Conséquence : les tables de l'annuaire passent du `user_id` au RPPS (un médecin de l'application n'a pas de compte site). Le reste du site garde `user_id`.

### Base — migration d'ajout lancée par David (vérifiée)
- Base partagée avec la production, dont le code utilise `user_id` sur ces tables même annuaire éteint (suppression de compte par le médecin et par l'admin, fusion de comptes) → **trois temps** : ajout (fait), nouveau code via `dev`, retrait des anciennes colonnes une fois la production passée au nouveau code.
- `identites_psc` : clé `rpps` (11 chiffres contrôlés), `user_id` facultatif et unique, colonnes `nom` / `prenom` / `specialite_code`. Fiches, portables, compétences cochées : colonne `rpps` en clé primaire, `user_id` gardé, unique et rempli. `intitules.propose_par_rpps`, journal des portables `lecteur_rpps` / `consulte_rpps`.
- Passerelles de transition (déclencheurs) : `user_id` et `rpps` toujours remplis ; une fusion de comptes emmène les fiches. Plafond de 20 compétences compté par RPPS.
- Constat : clés en place, aucune clé manquante, la fiche existante et ses 3 compétences cohérentes. Types régénérés (+34 lignes, `user_id` devenu facultatif sur ces tables).

### Code
- Insertions de l'annuaire ([annuaire.ts](src/lib/actions/annuaire.ts), fusion de compétences dans [admin-intitules.ts](src/lib/actions/admin-intitules.ts)) : RPPS fourni en plus du `user_id` (exigé par les nouveaux types). Comportement du site inchangé.
- `tsc`, lint, `npm run build` verts. Plan, retour arrière et étape 2 : [docs/2026-10-10-annuaire-tranche-3.md](docs/2026-10-10-annuaire-tranche-3.md).

---

## [2026-10-08] — Annuaire : rayon visible (total, carte complète) et retour à la dernière recherche

### Constat (essai de David sur dev)
- « Si je change le rayon, rien ne change » (cardiologues, Paris 20e) : la recherche renvoie les **50 plus proches** et le rayon n'est qu'une borne. Dans une ville dense, les 50 plus proches sont à 2-3 km → 10, 20 ou 50 km donnent les mêmes 50, en liste comme sur la carte (il y en a **888** à moins de 10 km). Le changement de rayon ne relançait pas non plus la recherche ; sans commune sur la fiche du lecteur, la page s'ouvre en ordre alphabétique alors que le menu affichait « 10 km ».
- Au retour d'une fiche, la recherche était perdue (tout à retaper).

### Base — migration 2b-ter lancée par David (vérifiée)
- `annuaire_filtres` (interne : `execute` retiré à `anon` et `authenticated`) : morceaux de requête des filtres, partagés par la recherche et le comptage (ils ne peuvent plus diverger).
- `annuaire_rechercher` : mêmes signature, résultat et droits ; plafond par appel 100 → **2 000** (carte).
- `annuaire_compter` (nouvelle, `authenticated` seulement) : médecins répondant aux filtres dans le rayon, ou dans toute la France sans rayon. Mesuré sur la même logique : 888 cardiologues à moins de 10 km de Paris 20e en 0,12 s ; 37 866 médecins à moins de 50 km en 0,27 s.
- Types régénérés par Claude (+21 lignes, rien de retiré). SQL et retour arrière : [docs/2026-10-08-annuaire-tranche-2.md](docs/2026-10-08-annuaire-tranche-2.md).

### Feature — Recherche ([AnnuaireRecherche](src/components/annuaire/AnnuaireRecherche.tsx))
- Spécialité, compétence, commune et rayon **relancent la recherche** ; le nom attend « Rechercher ». Seule la réponse de la dernière recherche lancée s'affiche.
- **Total affiché** : « 888 confrères à moins de 10 km de Paris 20e Arrondissement » (« en France, du plus proche au plus éloigné » sans rayon ; « par ordre alphabétique » sans position). Liste : 50 plus proches d'abord, « Afficher plus ».
- Rayon grisé tant qu'aucune position n'est choisie (« Indiquez une commune ou votre position »).
- **Retour d'une fiche** : critères, résultats, vue liste/carte et position de défilement retrouvés. Gardés **en mémoire de la page seulement** (variable du module, écrite côté navigateur, propre au lecteur) : rien en base ni dans le stockage du navigateur, perdu au rechargement — la position « Autour de moi » reste « jamais enregistrée ».

### Feature — Carte ([CarteAnnuaire](src/components/annuaire/CarteAnnuaire.tsx)), comme l'application
- **Tout le rayon** jusqu'à 2 000 médecins (message au-delà : préciser la spécialité ou réduire le rayon), chargé à l'ouverture de la carte et à chaque recherche.
- Points **regroupés en grappes** (source GeoJSON MapLibre, mêmes réglages que l'application : rayon 40, jusqu'au zoom 13 ; nombre en « Source Sans Pro Bold », police du style Plan IGN) ; clic sur une grappe → zoom ; un point par cabinet, clic → liste des confrères qui y exercent (bulle défilante, éléments DOM).
- **Cercle du rayon** tracé et cadré, point de départ en bleu.
- Liens des bulles : navigation dans l'application (avant : rechargement complet de la page, qui perdait la recherche).

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build` verts. **Reste : essai de David sur dev** (fonction réelle non appelable avec le rôle de lecture de Claude).

---

## [2026-10-08] — Sécurité : les pages de l'admin envoyaient leurs données sans connexion

### Fix — Pages `/admin/*` calculées et envoyées à un visiteur non connecté
- **Constat** (contrôle de la production après le déploiement `6002f31`) : sans cookie admin, `/admin/intitules` répondait `200` avec le formulaire de connexion… et, dans la même réponse, les données de la page (catalogue, propositions, oppositions). Sondes sur la production : **`/admin/utilisateurs` → 2,4 Mo, 6 839 adresses email** (et les autres colonnes de la liste) ; `/admin/activite` 7 adresses, `/admin/solutions` 27 ; `/admin`, `/admin/emails`, `/admin/parametres` sans adresse.
- **Cause** : le contrôle était dans le [layout de l'admin](src/app/admin/layout.tsx) (formulaire au lieu de `children`). Next calcule la page **en parallèle** du layout et sérialise sa sortie dans la réponse, même quand le layout ne l'affiche pas. Faille présente depuis l'origine de ce layout, pas introduite par le déploiement du jour.
- **Fix** : le [proxy](src/proxy.ts), qui tourne déjà sur `/admin/*`, sert la nouvelle page [`/connexion-admin`](src/app/connexion-admin/page.tsx) (formulaire seul, `noindex`, statique) **à la place** de toute page d'admin demandée sans jeton valide, même adresse : la page demandée n'est jamais calculée. Le contrôle du layout reste en seconde ligne.
- **Vérifié sur le build de production en local** : sans cookie, avec un cookie inventé et en requête RSC, `/admin`, `/admin/utilisateurs`, `/admin/activite`, `/admin/solutions`, `/admin/intitules`, `/admin/emails` → même réponse de 17 Ko (formulaire), **0 adresse** ; avec le jeton admin, pages complètes (`/admin/utilisateurs` 2,5 Mo) ; connexion par le formulaire depuis une adresse réécrite (`/admin/utilisateurs`) : mauvais mot de passe → « Mot de passe incorrect », bon → `303` vers l'accueil admin + cookie `admin_token`.
- **Déployé en production** (accord de David) : `dev` fusionné dans `main` (`2c38fd5`, worktree séparé, arbre identique à `dev`). Vérifié en production : `/admin`, `/admin/utilisateurs`, `/admin/activite`, `/admin/solutions`, `/admin/intitules` → formulaire seul (17 Ko), 0 adresse, requête RSC comprise ; accueil `200`.
- Seul layout concerné : `/mon-compte` et `/annuaire` sont protégés par le proxy (redirection avant tout calcul de page). Règle ajoutée dans `CLAUDE.md`.
- **Inconnu** : si la faille a été exploitée (aucune trace côté site ; les journaux Vercel sont courts sur l'offre Hobby).

---

## [2026-10-08] — Annuaire mutualisé, tranche 2b : données de l'Annuaire Santé (ANS)

### Base — migration 2b lancée par David (SQL Editor, une transaction)
- Tables `ans_version`, `ans_medecins`, `ans_sites`, `ans_exerce`, `ans_mssante` (colonne `lot` : un import = un nouveau lot, activé d'un coup, les anciens purgés ensuite) et `annuaire_oppositions`. RLS active sans règle, écriture `service_role`, lecture `claude_readonly`.
- `annuaire_rechercher` et `annuaire_fiche` réécrites : tous les médecins de l'ANS + les fiches publiées (marqueur « fiche complétée »), oppositions écartées ; `annuaire_source()` (date de l'extraction) ; `annuaire_activer_lot` (refuse un lot de moins de 150 000 médecins) et `annuaire_purger_lots`, réservées à `service_role`. Types régénérés (commités par l'autre session dans `b17ab07`).

### Données — premier import
- [annuaire-import-ans.ts](scripts/annuaire-import-ans.ts) : lit `annuaire.db` de l'application (lecture seule), spécialités rattachées aux codes SM (TRE_R38 + abréviations), oppositions exclues, insertion par paquets de 2 000 avec reprises, activation, purge. Dry-run par défaut, `--execute` pour écrire.
- Import du 08/10 : lot `1791473883`, extraction ANS du 2026-10-04 — **199 293 médecins, 116 016 lieux, 272 074 adresses MSSanté**. Base : 196 Mo. Aucune ligne orpheline (lieux et MSSanté tous rattachés à un médecin).

### Feature — Annuaire sur les données ANS
- `/annuaire` : liste et carte de tous les médecins ; filtre de spécialité par codes SM (libellés regroupés) ; badge « Fiche complétée » ; source affichée « ANS, Annuaire Santé, données du … (Licence Ouverte 2.0) ».
- **Carte : marqueur au lieu d'exercice publié par l'ANS** (décision de David), à défaut la commune de la fiche ; un marqueur par position.
- `/annuaire/<RPPS>` : carte « Sa fiche » (déclaratif : contact préféré, coordonnées, portable, compétences) et carte « Annuaire Santé » (lieux avec téléphones cliquables, MSSanté, mention de la source et de la correction à demander à l'Ordre).
- **Ma fiche** : bloc « D'après l'Annuaire Santé » — chaque lieu (commune, position, téléphone) et chaque MSSanté se reprend d'un clic « Utiliser », rien n'est enregistré avant « Enregistrer ma fiche ».
- **Admin → Annuaire → onglet « Oppositions »** : liste, ajout (RPPS à 11 chiffres, identifiant PSC « 8… » accepté, motif facultatif), retrait ; effet immédiat dans les recherches et fiches ANS, exclusion aux imports suivants ; une fiche publiée par le médecin lui-même reste visible. Actions `assertAdmin` (rôle « contenus » exclu, page fermée par le proxy).

### Perf — Recherche par distance trop lente → migration 2b-bis (à lancer par David)
- **Constat** : 2,2 s pour 10 km autour de Paris (27 000 médecins dans le rayon), 2 à 5 s avec un filtre de spécialité. Cause : une lecture d'`ans_medecins` par médecin du rayon, et des comparaisons de texte ICU (collation de la base) très lentes sur ce serveur.
- ⚠️ **Piège de mesure** : `EXPLAIN ANALYZE` avec chronométrage par nœud gonfle fortement les temps sur ce serveur (5,7 s affichées pour 2,2 s réelles) → mesurer avec `explain (analyze, timing off)`, et répéter : le serveur varie d'un facteur 5 d'un essai à l'autre.
- **2b-bis** (même signature, même résultat) : filtres ajoutés seulement s'ils sont demandés (requête dynamique, valeurs passées par `USING`), chacun calculé une fois et comparé en bloc ; avec une position, recherche dans 10 km puis élargissement ×4 tant que la page n'est pas pleine ; `%` et `_` saisis ne sont plus des jokers ; `work_mem` 8 Mo pour la fonction. Mesuré sur la même logique : **~0,17 s** (10 km Paris, avec ou sans filtre de spécialité), recherche par nom ~0,3 s. Même migration : doubles espaces des noms de communes ANS réduits (« Paris 4e  Arrondissement », ~1 800 lignes) ; le script d'import le fait désormais.
- SQL, archive de la version 2b (retour arrière) et procédure d'import mensuel : [docs/2026-10-08-annuaire-tranche-2.md](docs/2026-10-08-annuaire-tranche-2.md).

### Vérif
- `tsc`, lint des fichiers touchés, `npm run build` verts (pages de l'annuaire en `ƒ`, privées). Commits `8ef50a1`, `ce9b0c3`, `406c981` poussés sur `dev` (annuaire toujours éteint en production).
- **2b-bis lancée par David** (vérifié : `work_mem=8MB` sur la fonction, plus aucun double espace). **Mesure réelle de la fonction** (SQL Editor, identité PSC de David, bloc terminé par une erreur volontaire pour afficher les temps, tout annulé) : Paris 10 km **4 822 ms au 1er appel** (démarrage à froid : la même recherche via « France » juste après, qui commence aussi par 10 km, **140 ms**) ; Paris 10 km médecine générale 1 308 ms ; Mende, France entière, chirurgie maxillo-faciale (65 médecins, élargissements successifs) 1 039 ms ; nom « martin » 230 ms ; sans filtre 185 ms. Tout sous la limite de 8 s ; le 1er appel d'une connexion reste lent (cache froid du serveur Nano).

### Déploiement — `dev` fusionné dans `main` (`6002f31`, accord de David)
- Fusion dans un worktree séparé (session parallèle dans le dossier partagé), sans conflit ; arbre fusionné **identique à `dev`** (`git diff origin/dev` vide), donc couvert par le build vérifié sur `dev`. Comprend la 2b et une entrée de CHANGELOG de l'autre session.
- Annuaire **toujours éteint** en production (`app_settings.annuaire_actif` absent, vérifié).

---

## [2026-10-08] — Sécurité : 9 routes API ouvertes sans connexion + accès « contenus » à l'admin

### Fix — Contrôle d'accès sur les routes de l'admin
- **Constat** (en préparant un accès admin pour la community manager) : la revue des actions serveur du jour ne couvrait pas les routes API. Neuf d'entre elles n'avaient **aucun contrôle** (le proxy ne tourne pas sur `/api/*` hors `/api/auth`) :
  - `/api/social-publish` : **n'importe qui pouvait publier sur les pages LinkedIn, Facebook et Instagram** de l'association (relais direct vers le webhook Make) ;
  - `/api/admin/update-newsletter`, `/api/admin/programmer-newsletter` : réécrire et programmer un brouillon de newsletter (identifiant du brouillon nécessaire) ;
  - `/api/generer-article`, `/api/generer-posts-sociaux`, `/api/admin/generer-newsletter`, `/api/admin/generer-seo`, `/api/suggerer-image` : appels IA facturés (et quota Unsplash/Pexels) ;
  - `/api/upload` : dépôt de fichiers (SVG compris) dans le bucket public `images`.
- **Fix** : `estAdmin()` ajouté à [admin-guard.ts](src/lib/auth/admin-guard.ts) (`assertAdmin()` s'appuie dessus) ; les huit routes d'admin répondent `401` sans cookie admin. `/api/upload` accepte l'admin **ou** un utilisateur connecté : elle sert aussi à Mon compte (espace éditeur, études DMH, questionnaires de thèse) ; tous ses appelants sont dans l'admin ou Mon compte.
- **Bug caché par un `any`** ([generer-seo](src/app/api/admin/generer-seo/route.ts)) : la requête lisait `tags.nom_court` / `nom_capital`, colonnes inexistantes (la colonne est `libelle`) → la requête échouait en silence et les « fonctionnalités clés » n'étaient **jamais** transmises à l'IA pour les meta descriptions. Corrigé (`libelle`). Au passage, les `any` de [suggerer-image](src/app/api/suggerer-image/route.ts) typés (réponses Unsplash / Pexels).
- **Vérifié sur le build de production en local** : les 9 routes → `401` sans cookie ; avec cookie admin, requêtes incomplètes → `400` (contrôle franchi, aucun effet : rien publié, généré ni écrit). Non testé : `/api/upload` avec une session médecin sans cookie admin.
- `tsc --noEmit`, lint des fichiers touchés et `npm run build` verts.
- **Déployé seul en production** (accord de David, sans la tranche 2a de l'annuaire) : report du correctif sur `main` (`8b8cda5`, CHANGELOG laissé à `dev` pour éviter le conflit). Vérifié en production : `/api/social-publish`, `/api/generer-article`, `/api/admin/update-newsletter`, `/api/admin/programmer-newsletter`, `/api/upload` → `401` (sondes à corps vide, sans effet possible).

### Feature — Accès « contenus » à l'admin (community manager)
- **Second mot de passe** `ADMIN_CONTENU_PASSWORD` (variable Vercel, à poser par David ; absente → rôle inexistant). Même page de connexion : [loginAdmin](src/lib/actions/admin.ts) reconnaît le mot de passe et pose le cookie `admin_token` du rôle (HMAC du mot de passe du rôle, [admin-session.ts](src/lib/auth/admin-session.ts)) ; arrivée sur `/admin/blog`. En-tête : « Contenus » au lieu de « Admin ».
- **Rubriques ouvertes** (décision de David, à affiner si besoin) : Blog (avec le panneau réseaux et les propositions de sujets), Annonces, Vidéos & Tutos, Citations, Newsletters (page `/admin/newsletters`, **envoi compris** ; pas la rubrique Emails, qui porte les modèles du site et les campagnes), Planning. Liste unique : [admin-rubriques.ts](src/lib/auth/admin-rubriques.ts).
- **Fermé par défaut** :
  - pages : le [proxy](src/proxy.ts) tourne désormais sur `/admin/*` et renvoie le rôle « contenus » vers `/admin/blog` hors de ses rubriques → toute nouvelle page d'admin lui est fermée sans rien faire ;
  - actions et routes : les copies du contrôle admin (une vingtaine de fichiers) ne reconnaissent que le jeton admin → refus d'office. Ouvertes au rôle : 21 actions de [admin.ts](src/lib/actions/admin.ts) (articles, catégories d'articles, annonces, vidéos et leurs rubriques, historique d'article), [citations.ts](src/lib/actions/citations.ts), [videos.ts](src/lib/actions/videos.ts) (propositions de vidéos), [propositions-articles.ts](src/lib/actions/propositions-articles.ts) ; routes `social-publish`, `generer-posts-sociaux`, `generer-article`, `suggerer-image`, `upload`, `admin/generer-newsletter`, `admin/update-newsletter`, `admin/programmer-newsletter`, `admin/send-newsletter`. Les copies locales du contrôle dans ces 3 derniers fichiers d'actions et dans `send-newsletter` remplacées par le module partagé.
  - [admin-guard.ts](src/lib/auth/admin-guard.ts) : `roleAdmin()`, `estAdmin()` (admin complet seulement), `estAdminOuContenu()`, `assertAdmin()`, `assertAdminOuContenu()`.
- **Menu** ([AdminSidebar](src/components/admin/AdminSidebar.tsx)) filtré par rôle, + entrée « Newsletters » pour le rôle « contenus ». **Planning** : les campagnes d'emails restent affichées mais sans lien pour ce rôle ([PlanningCalendar](src/app/admin/planning/PlanningCalendar.tsx)).
- **Vérifié sur le build de production en local** (`ADMIN_CONTENU_PASSWORD` provisoire) : rôle « contenus » → `/admin`, `/admin/utilisateurs`, `/admin/emails`, `/admin/solutions`, `/admin/parametres` renvoyés vers `/admin/blog` ; ses 6 rubriques + `/admin/blog/nouveau` → `200`, menu limité à ses 6 entrées ; ses routes → `400` sur requête incomplète, `generer-seo` / `send-etude` / `recalc-solution` → `401` ; actions : `toggleAnnonceActif` et `setStatutCitation` acceptées, `toggleSolutionActif` refusée (renvoi `/admin`), une action d'une page fermée (`getEmailsCampagnes`) n'est même pas exécutée (Next relaie l'appel vers la page d'origine, le proxy l'arrête). Admin : inchangé (menu complet, actions acceptées). Sans cookie ou cookie inventé : formulaire de connexion.
- Au passage : apostrophe non échappée du Planning (lint).

### Feature — Rubrique Emails ouverte au rôle « contenus »
- **Décision de David** : toute la rubrique (modèles des emails du site, newsletters, mail de lancement à toute la base, interrupteur des relances automatiques, Études & Thèses, Lancement syndicats, mise en page commune). `/admin/emails` ajoutée à ses rubriques ; l'entrée « Newsletters » séparée et les campagnes non cliquables du Planning, ajoutées plus tôt dans la journée, retirées (devenues inutiles).
- Ouvertes au rôle : `saveEmailTemplate`, `getEmailsCampagnes`, `cancelEmailCampagne`, `saveSyndicatOverride`, `clearSyndicatOverride` ; routes `test-email`, `send-lancement`, `send-etude`, `send-questionnaire` (copies locales du contrôle remplacées par le module partagé). `setSiteConfig` : rôle « contenus » limité aux 3 réglages de la page (`crons_routiniers_actifs`, `excuse_draft_html`, `excuse_draft_sujet`), journal Activité signé « Contenus ».
- **Restent admin seul** : `scheduleCampagne`, `sendCampagneNow`, `genererTexteEmail` (appelées depuis Études & Thèses, rubrique non ouverte).
- Elle voit les adresses email des médecins inscrits aux études et questionnaires (envoi ciblé).
- Au passage : `any` retirés de `send-etude`, `send-questionnaire`, `emails-campagnes.ts` (tables présentes dans les types).
- Vérifié en local : `/admin/emails` → `200` sans erreur ; `test-email` → `400` sur requête incomplète ; `send-lancement` / `send-etude` / `send-questionnaire` → `401` **sans** session (jamais appelées avec session : elles enverraient pour de vrai) ; `getEmailsCampagnes` acceptée ; `setSiteConfig` sur une autre clé et `genererTexteEmail` refusées (même erreur qu'un cookie inventé).
- **Fix (demande de David)** — `sendCampagneNow` (campagne envoyée tout de suite depuis Études & Thèses) filtrait les spécialités par `.in('specialite', …)` : les libellés PSC ne correspondent pas à ceux de la liste admin → **les médecins PSC étaient oubliés** d'une campagne ciblée, et la spécialité secondaire ignorée. Elle envoyait aussi à `users.email`, donc **aux adresses fictives `psc-…@psc.sante.fr`** (rebonds) et jamais à l'adresse de contact préférée. Alignée sur la tâche des campagnes programmées (`envoyer-campagnes-email`, déjà correcte) : `specialiteConcerneeAvecSecondaire` + `adresseEnvoi`. Effet de bord assumé (identique à la tâche programmée) : un médecin sans spécialité renseignée est inclus dans une campagne ciblée.
- **Constaté, non corrigé** : les routes `/api/admin/send-excuse-relance` et `programmer-excuse-relance` appelées par la page Emails n'existent pas (fonction morte).

### Feature — Panneau « Publier sur les réseaux » sur les fiches vidéo
- [SocialPanel](src/components/admin/SocialPanel.tsx) reçoit une `source` (article ou vidéo) au lieu d'un article. Sur [la fiche vidéo](src/app/admin/videos/[id]/modifier/page.tsx) : lien = adresse YouTube canonique (`watch?v=`, sans le `si=` de suivi des liens `youtu.be`), image = vignette enregistrée, sinon vignette YouTube `hqdefault` (JPEG). Make inchangé : le lien part dans `article_url`.
- Génération ([generer-posts-sociaux](src/app/api/generer-posts-sociaux/route.ts)) : paramètre `type`, consigne « vidéo YouTube » (sans s'en attribuer la réalisation : plusieurs vidéos viennent d'autres chaînes), description tronquée à 1 500 caractères ; type de la réponse corrigé (`instagram`, pas `twitter`).
- [youtube.ts](src/lib/youtube.ts) : identifiant, lien et vignette YouTube (le même extracteur est recopié dans 8 fichiers, non migrés).
- Au passage : `as any` retirés de la page de modification des vidéos (`videos`, `video_rubriques` sont dans les types).

### Feature — Posts réseaux enregistrés en base + vraie programmation
- **Base** (SQL lancé par David, vérifié) : table `posts_reseaux` (rattachée à un article **ou** une vidéo, suppression en cascade ; `statut` brouillon / programme / en_cours / envoye / erreur ; `image_url` vide = image du contenu au moment de l'envoi ; `cree_par` admin / contenu). RLS active sans règle, `anon` et `authenticated` sans aucun droit, `service_role` complet, `claude_readonly` en lecture. Types régénérés par Claude (+63 lignes, rien de retiré).
- **Actions** ([posts-reseaux.ts](src/lib/actions/posts-reseaux.ts), admin et rôle « contenus ») : `genererBrouillons` (remplace les brouillons, ne touche pas aux posts programmés ni envoyés), `enregistrerPost` (brouillon / erreur seulement), `envoyerMaintenant` (passage en `en_cours` conditionné au statut : un double clic n'envoie qu'une fois), `programmerPost` (refuse une date passée et Instagram sans image), `annulerProgrammation`, `supprimerPost` (jamais un post envoyé : historique).
- **Envoi** ([envoi.ts](src/lib/reseaux/envoi.ts)) : lien et image relus en base au moment de l'envoi (couverture changée entre-temps prise en compte) ; même charge utile qu'avant pour Make (`article_url`, `scheduled_at` toujours `null`). « envoye » = reçu par Make, la publication se vérifie dans l'historique Make.
- **Tâche planifiée** [/api/cron/envoyer-posts-reseaux](src/app/api/cron/envoyer-posts-reseaux/route.ts) (`CRON_SECRET`, production seulement) : passe en erreur les envois restés `en_cours` plus de 15 min, prend en charge les posts dus de façon atomique, les transmet. Les crons Vercel (Hobby) ne tournant qu'une fois par jour, elle sera appelée **toutes les 5 minutes par pg_cron**, seulement s'il y a un post dû (étape 2 du SQL, à lancer après la mise en production).
- **Panneau** ([SocialPanel](src/components/admin/SocialPanel.tsx)) réécrit sur les composants du design system : posts chargés par la page (`listerPosts`), texte et date enregistrés à la sortie du champ (l'autre personne voit le brouillon à jour), « Programmer » / « Envoyer maintenant » par post, « Programmer tous les brouillons », « Annuler la programmation », historique « Transmis à Make ». Plus de `localStorage` (les brouillons qui s'y trouvaient ne sont pas repris).
- **Bug corrigé au passage** : l'heure suggérée était calculée en UTC puis affichée comme heure locale (un créneau « 9 h » s'affichait et partait à 7 h en été).
- Génération déplacée dans [posts-sociaux.ts](src/lib/ai/posts-sociaux.ts) (partagée avec la route `generer-posts-sociaux`) ; `/api/social-publish` **supprimée** (plus aucun appelant : l'envoi se fait côté serveur) ; README mis à jour.
- **Vérifié sur le build local**, avec un faux webhook Make local qui refuse volontairement (variables de lancement prioritaires sur `.env.local`, contrôlées avant tout envoi) : génération des 3 brouillons (rôle « contenus »), refus sans session, date passée refusée, texte non modifiable une fois programmé, annulation, envoi immédiat → `erreur` avec le message de Make, programmation à +61 s → tâche sans secret `401`, avec secret `transmis: 1`, 2e passage `transmis: 0` ; charge utile reçue : image Unsplash et lien de l'article relus en base. Posts de test supprimés (table vide).

### Déploiement — `dev` fusionné dans `main` (`b5c7764`, accord de David « tout fusionner »)
- Fusion faite dans un **worktree séparé** (une autre session travaillait dans le dossier partagé) ; conflits sur les 9 routes du report `8b8cda5` résolus par la version de `dev` → arbre fusionné **identique à `dev`** (`git diff origin/dev` vide). `npm ci` + `npm run build` verts dans le worktree avant le push.
- Comprend aussi la tranche 2a de l'annuaire (autre session), toujours éteinte.
- Vérifié en production (17:50) : `/api/cron/envoyer-posts-reseaux` → `401` sans secret (route présente), `/api/social-publish` → `404`, `/api/upload` et `/api/generer-posts-sociaux` → `401`, accueil / blog `200`, `/admin` → formulaire de connexion.
- **Restent à David** : `ADMIN_CONTENU_PASSWORD` dans Vercel, étape 2 du SQL (pg_cron), module image LinkedIn dans Make (cf TODO).

### Constats — Publication sur les réseaux (scénario Make, capture de David)
- **Image absente du post LinkedIn** : le site envoie bien `image_url` (vérifié : couverture Unsplash de l'article Pro Santé Connect), mais la branche LinkedIn du scénario utilise « Create a Company Text Post », qui ne publie que du texte. À changer dans Make (module image + téléchargement de l'image). Facebook (« Create a Post ») et Instagram (« Create a photo post ») reçoivent ce qu'il faut.
- **Programmation probablement ignorée** : le scénario (Webhook → Router → 3 modules) ne contient rien qui attende `scheduled_at` → un post « programmé » part sans doute à réception. Le test de David était « Immédiat » : non confirmé.
- **Posts préparés gardés dans le navigateur** (`localStorage`, [SocialPanel](src/components/admin/SocialPanel.tsx)) : à deux, chacun ne voit que les siens, et rien n'empêche d'envoyer deux fois le même post.
- **Images WebP** : une couverture envoyée depuis l'ordinateur est convertie en WebP par `/api/upload` ; Instagram n'accepte que le JPEG. Sans effet aujourd'hui (les 9 couvertures viennent d'Unsplash / Pexels, en JPEG).

---

## [2026-10-08] — Annuaire mutualisé, tranche 2a : lecture par les confrères (base)

### Base — migration lancée par David (SQL Editor, une transaction)
- `fiches_annuaire` : 7 colonnes facultatives (`ville`, `code_postal`, `commune_insee`, `lat`, `lon` — centre de la commune, pas l'adresse —, `mssante`, `telephone_cabinet`) + index de position sur les fiches publiées.
- `annuaire_affichages_portables` : journal des affichages (lecteur, consulté, date), RLS active **sans aucune règle**, fermé à `anon`, `authenticated` et `claude_readonly` ; purge à 12 mois (tâche planifiée).
- Fonctions `security definer` (règles dans la base, réutilisables par l'application) : `annuaire_lecteur_autorise` (médecin avec preuve PSC), `annuaire_rechercher` (nom, spécialités, compétence ou spécialité équivalente, distance haversine avec préfiltre rectangle ; fiches publiées seulement, compétences validées seulement, **jamais le portable**), `annuaire_fiche` (une fiche, « portable disponible » sans le numéro), `annuaire_afficher_portable` (numéro fiche par fiche : **10 confrères différents par 24 h**, réaffichage dans les 24 h non compté, chaque affichage tracé ; sa propre fiche ni plafond ni trace), `annuaire_normaliser` (minuscules sans accents).
- ⚠️ Supabase donne d'office `EXECUTE` à `anon` sur toute nouvelle fonction (`pg_default_acl`) : `revoke … from public, anon` explicite.
- Vérifié par requête : colonnes et journal présents ; `anon` n'exécute aucune fonction, `authenticated` toutes ; journal fermé. Types régénérés par Claude (CLI Supabase disponible sur ce poste) : +106 lignes, rien de retiré.
- SQL complet et retour arrière : [docs/2026-10-08-annuaire-tranche-2.md](docs/2026-10-08-annuaire-tranche-2.md).

### Feature — Lecture de l'annuaire par les confrères (`/annuaire`, `/annuaire/<RPPS>`)
- **« Ma fiche annuaire »** gagne un bloc « Coordonnées professionnelles » : commune d'exercice (autocomplétion par le géocodeur IGN depuis le navigateur, [ChoixCommune](src/components/annuaire/ChoixCommune.tsx) ; position = centre de la commune), adresse MSSanté, téléphone du cabinet ([normaliser.ts](src/lib/annuaire/normaliser.ts) : `normaliserTelephone` fixes et mobiles, outre-mer compris ; `normaliserMssante`).
- **`/annuaire`** ([AnnuaireRecherche](src/components/annuaire/AnnuaireRecherche.tsx)) : recherche par nom, spécialité, compétence (la spécialité RPPS équivalente compte), commune + rayon 5 / 10 / 20 / 50 km ou France, comme l'application ; vue **liste** ou **carte** (MapLibre + Plan IGN, [CarteAnnuaire](src/components/annuaire/CarteAnnuaire.tsx) : un marqueur par commune, bulles construites en DOM). Point de départ : la commune saisie, à défaut celle de la fiche du lecteur ; sinon la **géolocalisation est proposée** (« Autour de moi », ou à l'ouverture de la carte), position **arrondie à ~1 km** avant envoi, jamais enregistrée (décision de David). Premiers résultats calculés côté serveur, recherches suivantes par appel direct de la fonction depuis le navigateur (aucune fonction Vercel par recherche).
- **`/annuaire/<RPPS>`** ([FicheConfrere](src/components/annuaire/FicheConfrere.tsx)) : identité, spécialité, commune, moyen de contact préféré, MSSanté, téléphone du cabinet, compétences, bouton **« Afficher le portable »** (fonction de la base : plafond, trace ; message dédié au plafond), mention « Informations déclarées par le médecin, non vérifiées par l'association » et date de mise à jour.
- Menu de Mon compte : « Annuaire des confrères » (derrière l'interrupteur). Pages privées : protégées par le proxy d'authentification (`/annuaire` ajouté), `noindex`, exclues des robots.
- **Vercel Analytics exclu** de `/annuaire*` et `/mon-compte/annuaire` ([AnalyticsSansAnnuaire](src/components/AnalyticsSansAnnuaire.tsx), `beforeSend`) — condition n° 4 du `LISEZMOI` des textes de l'annuaire.
- **Purge à 12 mois** du journal des affichages ajoutée à `/api/cron/purge-donnees`.
- Dépendance ajoutée : `maplibre-gl` 5 (chargée seulement sur la carte).
- Vérif : `tsc`, lint, build verts (`/annuaire`, `/annuaire/[rpps]` en `ƒ`, pages privées) ; sur le build de production en local : les trois pages redirigent vers la connexion sans session ; les trois fonctions refusent un visiteur anonyme (`42501`). **Reste : essai réel par David** (connexion PSC, fiche publiée, recherche, carte, portable ; plafond et journal avec une seconde identité).

---

## [2026-10-08] — Sécurité : revue des actions serveur

### Fix — 17 actions d'administration appelables sans contrôle
- **Méthode** : les 226 actions serveur exposées (manifeste de build `server-reference-manifest.json`, qui dit aussi dans quelles pages chacune est embarquée) passées au crible : contrôle admin ? session ? `userId` reçu comparé à la session ? élément modifié par identifiant appartenant bien à l'appelant ? Script d'analyse du corps de chaque fonction, puis relecture à la main des cas signalés.
- **Embarquées dans des pages de Mon compte** (donc récupérables par tout médecin connecté), sans aucun contrôle :
  - études cliniques ([etudes-cliniques.ts](src/lib/actions/etudes-cliniques.ts)) : `getEtudesCliniquesSuperAdmin`, `createEtudeCliniqueAdmin`, `updateEtudeCliniqueAdmin`, `deleteEtudeCliniqueAdmin`, `setStatutEtude` — créer, publier (bloc « Participez à la recherche » de l'accueil), modifier, supprimer une étude ;
  - questionnaires de thèse ([questionnaires-these.ts](src/lib/actions/questionnaires-these.ts)) : `getAllQuestionnairesAdmin` (**noms et emails des auteurs**), `createQuestionnaireAdmin` (publié par défaut), `updateQuestionnaireAdmin`, `setStatutQuestionnaire`, `supprimerQuestionnaireAdmin`.
- **Embarquées seulement dans l'admin**, sans contrôle (protégées par le seul fait que l'admin ne charge ses pages qu'après connexion) : campagnes d'emails ([emails-campagnes.ts](src/lib/actions/emails-campagnes.ts) : `sendCampagneNow` — **envoi de masse** —, `scheduleCampagne`, `cancelEmailCampagne`, `genererTexteEmail` — appel IA facturé —, `getEmailsCampagnes`), `saveEmailTemplate` (modèles d'emails du site), `setSiteConfig`, `saveSyndicatOverride` / `clearSyndicatOverride`, `lierPropositionAArticle`.
- **Fix** : `assertAdmin()` ([admin-guard.ts](src/lib/auth/admin-guard.ts)) en tête des 17. Tous leurs appelants sont des pages d'administration ; aucune tâche planifiée ne les appelle.
- **Deux corrections de plus** : `createUserProfile` ([user.ts](src/lib/actions/user.ts)) prenait l'email **fourni par le navigateur**, qui décide du rôle `digital_medical_hub` (`@digitalmedicalhub.com`) → l'email du compte fait foi ; `getEvaluationCompletionMap` ([solutions.ts](src/lib/actions/solutions.ts)) acceptait n'importe quel `userId` → comparé à la session.
- **Vérifié sur le build de production en local** (appel direct des actions) : `getAllQuestionnairesAdmin` et `getEmailsCampagnes` refusées sans cookie admin (`Non autorisé`), données renvoyées avec.
- **Sains après relecture** : les fonctions DMH (`assertDmhRole`), l'espace éditeur (`assertEditeurAccessToSolution`), les évaluations et favoris (filtre sur l'utilisateur), et les actions publiques par conception (suggestion d'acronyme, demande de référencement, évaluation anonyme, mot de passe oublié, lectures de contenus publiés).
### Sécurité — Connexion PSC : contrôle du `state` (protection CSRF), en mesure
- **Constat** (07/10) : le cookie `psc_state` était posé au départ de chaque connexion PSC mais jamais relu au retour. Un tiers pouvait faire aboutir dans le navigateur d'un médecin une connexion PSC qu'il avait lancée lui-même (le médecin se retrouve connecté sur le compte du tiers).
- **Fait** ([psc-callback](src/app/api/auth/psc-callback/route.ts)) : au retour, le `state` reçu (sans préfixe de relais) est comparé au cookie ; le résultat est journalisé dans `psc_session_events` (étape `state_check`, détail `ok` / `absent` / `different`), et les cookies `psc_state` / `psc_nonce` sont effacés (usage unique).
- **Pas encore bloquant**, volontairement : si l'application e-CPS rouvre parfois le retour dans un autre navigateur que celui de départ, le cookie y est absent et un blocage casserait ces connexions (le projet a déjà perdu des sessions à ce passage, d'où le choix des cookies). Le blocage s'active sans code en posant **`PSC_ETAT_STRICT=true`** dans Vercel ; la page de connexion a son message (`psc_state`).
- Rythme mesuré : ~9 connexions PSC par jour → une à deux semaines de mesure suffisent (TODO).

- **DMH limité à ses propres études** (décision de David) : `getEtudesAdmin`, `updateEtudeClinique`, `deleteEtudeClinique` filtrent sur `created_by` = le compte DMH, comme le prévoyaient les règles RLS de la table. Les 3 études existantes ont été créées depuis l'admin (`created_by` NULL) : le DMH ne les voit plus, l'admin continue de les gérer.
- **Déployé** : `dev` fusionné dans `main` (`d5c462a`, accord de David) ; production vérifiée (annuaire éteint, non forcé). La mesure `state_check` démarre avec les connexions PSC suivantes.
- **Signalé, non modifié** : `checkEmailExists` révèle si une adresse a un compte ; l'évaluation anonyme envoie un email à l'adresse saisie sans Turnstile (vecteur de spam) — en TODO.

---

## [2026-10-07] — Annuaire mutualisé, tranche 1 : tables en base (rien de visible)

### Base — 5 nouvelles tables, aucune table existante touchée
- Migration lancée par David dans le SQL Editor (une transaction) : `identites_psc` (preuve PSC, écrite seulement par le serveur, clé = RPPS), `fiches_annuaire`, `fiches_annuaire_portables` (portable à part), `intitules` (catalogue commun), `fiches_intitules` (compétences cochées). SQL complet, retour arrière et points de conception : [docs/2026-10-07-annuaire-tranche-1.md](docs/2026-10-07-annuaire-tranche-1.md).
- Règles automatiques : dates d'accord (publication, portable) posées par la base, jamais par le navigateur ; 20 compétences au plus par fiche.
- ⚠️ **Droits par défaut** : Supabase donne encore **tous les droits** à `anon` et `authenticated` sur toute nouvelle table de `public` (`pg_default_acl`, jusqu'au 2026-10-30). La migration commence par `revoke all … from anon, authenticated`, puis n'accorde que le nécessaire. Le modèle de `CLAUDE.md` (GRANT seuls) est complété dans ce sens.
- `claude_readonly` (MCP) lit les nouvelles tables **sauf** celle des portables.
- Aucun code ne lit encore ces tables : rien ne change pour les utilisateurs.

### Vérif
- RLS active sur les 5 tables, 13 règles, `anon` sans aucun droit, `authenticated` limité aux droits accordés, 3 déclencheurs en place.
- `src/types/database.ts` régénéré par David : +185 lignes (les 5 tables), rien de retiré ; `tsc --noEmit` propre.

### Données — Catalogue de départ des compétences (209 intitulés)
- [scripts/data/annuaire-catalogue-initial.json](scripts/data/annuaire-catalogue-initial.json), construit depuis `annuaire-surspecialites.md` (dépôt messagerie, 195 intitulés) : −4 pratiques non conventionnelles (seule l'hypnose reste), +5 pathologies (endométriose, insuffisance cardiaque, mucoviscidose, drépanocytose, Covid long ; SEP, Parkinson, obésité, BPCO et diabète de type 1 en synonymes), +13 intitulés pour les spécialités chirurgicales vides (neurochirurgie, plastique, vasculaire, cardiaque et thoracique). 29 rubriques ; 35 intitulés masqués pour la spécialité RPPS équivalente (15 DES, 20 options de DES).
- Inséré par [scripts/annuaire-catalogue-initial.ts](scripts/annuaire-catalogue-initial.ts) `--execute` (accord de David), backup `backups/annuaire-intitules-2026-10-07T09-25-38-019Z.json` (table vide). Relançable sans doublon.
- Vérifié : 209 lignes `valide` / `competence`, aucune avec auteur, aucune sans synonyme ; l'API refuse la lecture à un visiteur anonyme (`42501`).

### Code — Interrupteur de l'annuaire + preuve de connexion PSC
- **Interrupteur** `app_settings.annuaire_actif` (ligne absente = éteint), dans `/admin/parametres` : « Ouvrir l'annuaire mutualisé ». `getAnnuaireActif()` ([settings.ts](src/lib/db/settings.ts)) = réglage en base **ou** `ANNUAIRE_FORCER_ACTIF=true`, posée par David dans `.env.local` et dans Vercel (Preview, Development) — jamais en Production, la base étant commune à tous les environnements. L'admin signale quand l'annuaire est forcé dans l'environnement affiché.
- **Preuve PSC** : [identite-psc.ts](src/lib/annuaire/identite-psc.ts), appelé par [psc-callback](src/app/api/auth/psc-callback/route.ts) en mode association et en mode standard. Upsert `identites_psc` (RPPS, code profession, dernière connexion PSC) ; si le RPPS est encore rattaché à un autre compte (fusion passée), la preuve est déplacée et la fiche suit. N'écrit rien tant que l'annuaire est éteint, ne bloque jamais la connexion.
- Au passage ([ParametresClient](src/components/admin/ParametresClient.tsx)) : les trois réglages partagent un composant `ReglageInterrupteur` sur `<Card>` / `<Badge>` (deux copies de ~60 lignes en Tailwind brut auparavant).
- `tsc --noEmit` propre, lint des fichiers touchés propre, `npm run build` vert.

### Feature — Page « Ma fiche annuaire » (`/mon-compte/annuaire`)
- Entrée « Ma fiche annuaire » dans le menu de Mon compte (médecins, pas les éditeurs), seulement si l'annuaire est allumé ; sinon la page répond 404.
- **Sans preuve PSC** : invitation à se connecter avec Pro Santé Connect (mode association existant). **Avec** : quatre blocs — moyen de contact préféré ; portable + case de visibilité (désactivée sans numéro) ; compétences ; case « publier ma fiche » (date de l'accord affichée). Bandeau : « l'annuaire n'est pas encore ouvert, votre fiche n'est visible de personne ».
- **Compétences** : champ de recherche (libellé + synonymes, sans accents, tous les mots requis), 12 résultats au plus ; champ vide → suggestions de la rubrique de la spécialité ; intitulés qui reprennent la spécialité RPPS masqués ; pastilles par ordre alphabétique, 20 au plus ; « Proposer « … » » quand rien ne correspond exactement.
- **Actions serveur** ([annuaire.ts](src/lib/actions/annuaire.ts)) : lecture et écriture avec le client de l'utilisateur (RLS) ; dates d'accord posées par la base ; portable normalisé au format international ([normaliser.ts](src/lib/annuaire/normaliser.ts) : 06/07, outre-mer, +…, 00…) ; une proposition retirée de sa fiche par son auteur est abandonnée. `proposerCompetence` (service role, après contrôle) : renvoie l'intitulé existant s'il y en a un (libellé ou synonyme), refuse un libellé déjà proposé par un confrère, 5 propositions en attente au plus, puis crée la proposition et la coche. Elle apparaît dans le flux Activité (`a_moderer`) **sans l'auteur** : la charte promet d'effacer le lien proposition ↔ auteur à la décision, le journal (12 mois) ne doit pas le garder.
- Textes et version des accords, moyens de contact, plafonds, rubriques par spécialité : [constants/annuaire.ts](src/lib/constants/annuaire.ts) (`ANNUAIRE_VERSION_ACCORD = '2026-10-07'`, à changer avec les textes et le jour des CGU).
- Vérif : `tsc` et lint propres, build vert (`/mon-compte/annuaire` en `ƒ`, page privée) ; normalisations testées (11 formats de portable, codes SM) ; en local, `/mon-compte/annuaire` sans session → redirection vers la connexion, `/admin/parametres` sans cookie admin → formulaire de connexion. **Reste : essai réel par David** (connexion PSC BAS en local, puis remplissage de la fiche).

### Essai réel (David, en local, connexion PSC BAS) — conforme
- Nouveau compte BAS : preuve PSC écrite par le callback (RPPS `72609261540` — le « 8 » initial de l'identifiant PSC est retiré, comme dans `users.rpps` —, code profession `10`) ; fiche enregistrée (contact « messagerie », publiée, date d'accord posée par la base avec la version `2026-10-07`), 2 compétences.
- Pas encore essayés : la proposition d'un intitulé et sa décision dans `/admin/intitules`.

### Déploiement — `dev` fusionné dans `main` (`e6a3243`, accord de David)
- Vérifié en production : `/connexionPsc` renvoie `devsite_…` vers le callback de dev et garde `dev_…` sur www ; `/admin/parametres` (lecture seule) montre l'annuaire **éteint en base et non forcé** (`ANNUAIRE_FORCER_ACTIF` absente de l'environnement Production) ; `/mon-compte/annuaire` sans session → connexion.

### Feature — Administration des compétences proposées (`/admin/intitules`)
- Entrée « Annuaire » dans la navigation admin, avec le nombre de propositions en attente (badge `intitules`, [admin-badges.ts](src/lib/db/admin-badges.ts)). Le flux Activité renvoie vers cette page pour les événements `intitule`.
- Une carte par proposition : date, auteur (prénom, nom, spécialité), nombre de fiches qui l'ont cochée ; libellé, rubrique et synonymes modifiables. Actions ([admin-intitules.ts](src/lib/actions/admin-intitules.ts)) :
  - **Accepter** / **Accepter la reformulation** : statut `valide`, `propose_par` effacé, `decide_le` posé ; synonymes enregistrés en minuscules sans accents ; un libellé déjà pris renvoie vers « Fusionner » ;
  - **Fusionner** avec une compétence existante (liste groupée par rubrique) : le libellé proposé rejoint ses synonymes, les fiches qui l'avaient cochée reçoivent la cible, la proposition est supprimée (avant le report, pour ne jamais dépasser le plafond de 20) ;
  - **Refuser** (avec confirmation) : proposition supprimée, elle disparaît des fiches.
  Chaque décision marque lu l'événement correspondant du flux Activité.
- Nouveau [admin-guard.ts](src/lib/auth/admin-guard.ts) : contrôle admin partagé (les anciens fichiers d'actions gardent leur copie).
- Au passage : les 8 `as any` de `admin-badges.ts` retirés (toutes ces tables sont dans les types).
- Vérif : `tsc`, lint, build verts ; rendu réel en local avec session admin : page vide « Aucune proposition en attente · 209 compétences », entrée de menu présente ; `/admin/parametres` montre la carte annuaire éteinte avec la mention « forcé dans cet environnement ».

### Feature — Onglet « Catalogue » dans `/admin/intitules`
- Deux onglets (`?onglet=catalogue`) : « Propositions (n) » et « Catalogue (n) ». Le catalogue : recherche (libellé + synonymes, sans accents), filtre par rubrique, ajout d'une compétence, et pour chaque compétence le nombre de fiches qui la cochent, la modification en place (libellé, rubrique — existante ou nouvelle —, synonymes, codes SM pour lesquels elle est masquée) et la suppression (avec confirmation, elle disparaît des fiches). Actions `ajouterIntitule` / `modifierIntitule` / `supprimerIntitule` ([admin-intitules.ts](src/lib/actions/admin-intitules.ts)).
- Nombre de fiches par compétence lu en une requête (`fiches_intitules(count)`, comptage PostgREST) — remplace le comptage côté page des propositions.
- Vérifié en local (session admin) : « Catalogue (212) », « PrEP et suivi du VIH » cochée sur 1 fiche, « Allergologie » masquée SM57.

### Données — Retouches du catalogue (retours de David, 212 compétences)
- « ECG et holter » → **« ECG »** ; ajout de **« Holter ECG »**, **« MAPA (holter tensionnel) »** (ancien synonyme « mapa ») et **« Médecin agréé »** (Pratiques transversales ; « Médecin agréé pour le permis de conduire » reste, agrément distinct). Script réutilisable [annuaire-catalogue-modifs.ts](scripts/annuaire-catalogue-modifs.ts) (dry-run, backup `backups/annuaire-intitules-2026-10-07T16-21-32-420Z.json`) ; catalogue de départ mis à jour. Les retouches suivantes se feront dans l'onglet Catalogue.
- Essai de proposition par David : « Dépigmentation anale » — journalisée sans auteur (`a_moderer`), refusée (supprimée), événement marqué lu.

### Feature — Suppression et fusion de compte étendues à l'annuaire (étape 8)
- [compte.ts](src/lib/annuaire/compte.ts) : `effacerDonneesAnnuaire` (propositions en attente, fiche — portable et compétences en cascade —, preuve PSC), appelé par la suppression de compte du médecin ([account.ts](src/lib/actions/account.ts)) et par l'admin ([admin-users.ts](src/lib/actions/admin-users.ts)) ; `transfererDonneesAnnuaire` appelé par la fusion ([merge.ts](src/lib/actions/merge.ts)) avant la suppression du compte source : la preuve PSC passe au compte conservé s'il n'en a pas (fiche, portable, compétences suivent par `on update cascade`), ainsi que les propositions en attente.

### Vérif — Étanchéité de l'annuaire (étape 9) : conforme
- **Visiteur anonyme** (API, clé publique) : refusé sur les 5 tables (`42501`).
- **Médecin connecté, autre que le titulaire** (SQL Editor, `set_config('role','authenticated')` + `request.jwt.claims` — le menu « Role » de l'éditeur n'existe pas dans la version de David) : 0 preuve PSC, 0 fiche, 0 portable, 0 compétence cochée, 212 intitulés validés visibles. Tentative de dépublier la fiche du titulaire : aucune ligne modifiée (fiche intacte, `mise_a_jour` inchangée).
- **Titulaire** : 1 preuve, 1 fiche, 1 portable, 2 compétences, 212 intitulés.

### Fix sécurité — Actions serveur de `admin-users.ts` sans contrôle d'accès
- **Constat** (en y ajoutant l'étape 8) : fichier `'use server'` dont les fonctions travaillent en service role sans vérifier qui appelle. Une action serveur s'appelle directement avec son identifiant : seul le secret des identifiants protégeait.
  - Appelées depuis l'admin, **sans contrôle admin** : `updateUserField` (nom, email…), `deleteUser` (**suppression de compte**), `assignEditeurToUser` (**rôle éditeur**, l'escalade fermée côté base le 06/10).
  - Appelées depuis Mon compte, **avec un `userId` fourni par le navigateur** : `getEditeurDataForUser`, `updateEditeurByUser`, `updateSolutionByEditeur`, `syncGalerieByEditeur` (espace éditeur), `getHdhOptins` (inscrits aux études, DMH).
- **Fix** : `assertAdmin()` (nouveau module partagé) sur les trois premières ; `assertUtilisateurSession(userId)` sur les cinq autres (l'identifiant reçu doit être celui de la session). Signatures inchangées : les pages passent déjà `user.id` de la session.
- **Exposition réelle** : le manifeste de build montre que les identifiants de ces 8 actions sont embarqués dans la page `/mon-compte/etudes-cliniques`, ouverte à **tout médecin connecté** — n'importe quel compte pouvait donc récupérer l'identifiant de `deleteUser` ou `assignEditeurToUser` et l'appeler.
- **Vérifié sur le build de production en local** (`next start`, appel direct de l'action) : `deleteUser` **sans** cookie admin → `Error: Non autorisé`, compte intact ; **avec** cookie admin → compte de test BAS supprimé (essai de l'étape 8) : `users`, preuve PSC, fiche, compétences cochées à 0, catalogue intact (212), événement `admin_suppression` au journal.
- Reste en TODO : passer en revue les autres fichiers d'actions serveur avec la même grille.
- **Déployé** : `dev` fusionné dans `main` (`bb41b77`, accord de David « si rien ne s'affiche ») ; vérifié en production : annuaire éteint et non forcé, `/mon-compte/annuaire` sans session → connexion, onglet Catalogue visible de l'admin seulement.

### Fix sécurité — Association PSC : le compte cible n'était pas vérifié
- **Constat** (en préparant le relais dev) : en mode « association » ([psc-callback](src/app/api/auth/psc-callback/route.ts)), le compte auquel rattacher l'identité PSC vient du `state`, donc de l'URL, et n'était **jamais comparé à la session** du navigateur. Avec sa propre identité PSC et l'UUID d'un compte, n'importe qui pouvait faire rattacher son RPPS à ce compte **et se faire ouvrir une session dessus** (magic link généré pour l'email du compte cible). Même chose pour le parcours de fusion, qui partait du même `state`.
- **Exposition constatée** : les UUID ne sont pas lisibles par l'API (RLS) ; la seule fuite publique repérée est l'adresse des avatars personnels (`avatars/personal/<uuid>/…`), affichés sous les avis — **0 compte** n'en utilise aujourd'hui (sur 98 portraits). Pas de trace d'exploitation recherchable.
- **Fix** : le compte du `state` n'est retenu que s'il est celui de la session (`getUser()` côté serveur, avec `retryTransientAuth`) ; sinon connexion PSC standard (par RPPS). Une association légitime part toujours d'un navigateur connecté (boutons de Mon compte).
- Reste, noté en TODO : le cookie `psc_state` est posé mais jamais comparé au `state` au retour (protection CSRF de connexion absente).

### PSC — Relais dev réparé (marque `devsite_`)
- **Constat** : dev.100000medecins.org utilise PSC production via le relais `www.100000medecins.org/connexionPsc` ; depuis que www est le nouveau site, `/connexionPsc` renvoyait tout vers le callback de **www** : une connexion PSC lancée depuis dev se terminait connectée sur la production. ⚠️ La production préfixe **elle aussi** son `state` par `dev_` (relais, héritage de l'ancien site, vérifié dans le JS publié) : ce préfixe ne pouvait pas servir à reconnaître dev.
- **Fix** : depuis dev, le `state` est préfixé `devsite_` ([psc.ts](src/lib/auth/psc.ts) `prefixeEtatRelais`, client et [psc-initier](src/app/api/auth/psc-initier/route.ts)) ; [/connexionPsc](src/app/connexionPsc/route.ts) renvoie ces retours vers `https://dev.100000medecins.org/api/auth/psc-callback` (hôte écrit en dur, jamais lu dans la requête), le reste inchangé ; le callback retire l'un ou l'autre préfixe.
- Vérifié en local : `state=devsite_…` → 302 vers le callback de dev ; `state=dev_…` et sans state → callback local, comme avant.
- **Prend effet après fusion dans `main`** (la route tourne sur www). Avant, une connexion depuis dev reste renvoyée sur www, comme aujourd'hui.

### Décisions (catalogue et périmètre)
- Rubrique « Compétences » (compétences et pathologies fusionnées), recherche par champ de saisie, masquage de l'intitulé qui reprend la spécialité RPPS du médecin, validation des propositions par David seul. Détail : TODO (En cours) et le document ci-dessus.

---

## [2026-10-06] — Sécurité : un utilisateur connecté pouvait modifier son RPPS, son rôle et ses évaluations

### Fix — Droits d'écriture sur `users` et `evaluations`
- **Constat** (en préparant l'annuaire mutualisé, qui doit s'appuyer sur une identité PSC fiable) : `anon` et `authenticated` avaient **tous les droits de table** sur `users` et `evaluations` (droits Supabase par défaut). La RLS empêchait de toucher aux lignes des autres, pas aux colonnes de sa propre ligne : règle `User modifie son profil` sans `WITH CHECK` ni restriction de colonne, aucun déclencheur. Un utilisateur connecté pouvait donc, par l'API avec la clé publique et sa session :
  - s'écrire un `rpps` → ses évaluations passaient directement en `publiee` sans PSC (`submitEvaluation` : `statut = profile.rpps ? 'publiee' : 'en_attente_psc'`) ;
  - s'attribuer `role = 'digital_medical_hub'` (études cliniques et liste des inscrits) ou `role = 'editeur'` + l'`editeur_id` de n'importe quel éditeur ;
  - créer ou modifier ses évaluations (`statut`, notes) par les règles `User crée ses évaluations` / `User modifie ses évaluations`.
- **Ce que le site écrit avec les droits de l'utilisateur** (relevé complet de `src/`) : seulement `users.portrait` (avatar : page profil, `updateAvatar`, `removeAvatar`). Tout le reste passe par des actions serveur en `service_role`. Aucune fonction ni aucun déclencheur de la base n'écrit dans ces tables avec les droits de l'appelant.
- **SQL lancé par David le 2026-10-06** :
  ```sql
  revoke insert, update, delete, truncate, references, trigger on public.users from anon, authenticated;
  grant update (portrait) on public.users to authenticated;
  revoke insert, update, delete, truncate, references, trigger on public.evaluations from anon, authenticated;
  ```
  Lectures inchangées, structure inchangée (pas de régénération des types). Retour arrière : `grant insert, update, delete, truncate, references, trigger on public.users, public.evaluations to anon, authenticated;`
- **Code** : le retour `type=email_change` de [callback/route.ts](src/app/api/auth/callback/route.ts) écrit `email`/`contact_email` en service role (chemin plus emprunté depuis le parcours maison `confirmer-changement-email`, gardé fonctionnel) ; `setupEvaluation` supprimée ([evaluation.ts](src/lib/actions/evaluation.ts)) : aucun appelant, dernier code qui écrivait `evaluations` avec les droits de l'utilisateur.
- **Exploitation passée** : rien de visible. Un seul compte `digital_medical_hub` (bonne adresse) ; les 28 comptes éditeurs ont tous une demande dans `editeur_claims`. Pour le RPPS et les évaluations, aucun historique ne permet de conclure.
- Les règles `User modifie son profil`, `User crée ses évaluations` et `User modifie ses évaluations` restent en place mais ne servent plus (droits de table retirés).

### Constaté, non corrigé
- Les insertions de profil `users` faites avec le client utilisateur dans [auth/confirm](src/app/auth/confirm/route.ts) et [api/auth/callback](src/app/api/auth/callback/route.ts) échouaient déjà (aucune règle d'insertion sur `users`) : inchangé. Elles reprennent un `rpps` depuis `user_metadata`, modifiable par l'utilisateur → ne pas les « réparer » en service role sans revoir ce point.
- Même schéma à revoir, risque moindre : `questionnaires_these` (statut libre à l'insertion), `editeur_claims` et `propositions_utilisateurs` (statut libre, sans effet automatique), `solutions_utilisees`.

### Vérif
- Droits contrôlés par requête après le SQL : `authenticated` ne peut plus modifier que `users.portrait` et n'écrit plus dans `evaluations` ; `service_role` inchangé.
- `tsc --noEmit` propre, lint des 2 fichiers propre, `npm run build` vert.

### TODO — Mises à jour
- Ajout (Sécurité) : 2ᵉ passage sur les autres tables + fusion du code dans `main` (non urgent).
- Ajout (En cours) : annuaire mutualisé, tranche 1 — décisions du 06/10.

---

## [2026-10-01] — Génération IA du blog en sorties structurées (fin du « JSON invalide »)

### Fix — « La réponse de Claude n'est pas un JSON valide » sur les propositions de sujets
- **Constat** : erreur intermittente sur « Regénérer » (admin blog), alors que le fix du 2026-09-20 (`5ff462a`, lecture du bloc `thinking` placé en tête de réponse) était bien en place. Même message, autre cause.
- **Cause (probable)** : `max_tokens: 2000` sur `claude-sonnet-5`, qui réfléchit avant de répondre ; la réflexion est décomptée du **même** plafond que la réponse. Une réflexion un peu longue (actualités Tavily + listes d'exclusion qui grossissent chaque semaine) coupait le JSON en plein milieu. Pas prouvé par un log : la trace existante ne gardait que les 1 000 premiers caractères, sans `stop_reason`.
- **Fix** (`91007c2`), sur les **deux** appels — propositions de sujets ([propositions-sujets.ts](src/lib/ai/propositions-sujets.ts)) et rédaction d'article « Rédiger maintenant » / « Générer » ([article.ts](src/lib/ai/article.ts)) :
  - **Sorties structurées** (`output_config.format`, schéma JSON) : l'API garantit un JSON conforme. `nettoyerJson()` supprimé, prompts allégés des consignes « sans markdown, sans backticks ».
  - `max_tokens` → **16000** (plafond de sécurité, seuls les tokens produits sont facturés). Le `max_tokens` par longueur de `LONGUEUR_CONFIG` est supprimé : la longueur reste pilotée par le prompt, un plafond serré ne raccourcit pas l'article, il coupe le JSON.
  - Nouveau helper [reponse.ts](src/lib/ai/reponse.ts) : `lireReponseJson()` distingue **réponse tronquée** (`stop_reason: max_tokens`), **refus** et **JSON invalide**, et trace dans les logs Vercel `stop_reason`, `output_tokens`, le début **et la fin** de la réponse. `extraireTexte()` y est déplacé.

### Fix — Les sujets « actu » n'avaient jamais de sources
- Le prompt demandait « les URLs », mais `filtrerSourcesConnues` n'acceptait que des objets `{url}` → toutes les sources étaient jetées (`sources = []` sur les propositions du lot du 20/09). Le schéma impose désormais une liste d'URLs, toujours filtrée contre celles réellement rapportées par Tavily.

### Cron `proposer-sujets-articles`
- `maxDuration` 60 → **300 s** (maximum Fluid) : Tavily + un modèle qui réfléchit laissaient trop peu de marge.
- **N'a encore jamais tourné en prod** : la fonctionnalité y est arrivée le 30/09 (`6292963`), seul le lot manuel du 20/09 existe en base. Premier passage : **lundi 2026-10-05**, 9h15 heure de Paris.

### Vérif
- `tsc --noEmit` propre, lint des fichiers touchés sans erreur, `npm run build` vert.
- Appels réels (sans Tavily) : 3 sujets « dossier » en 14 s, brève complète en 28 s, schémas acceptés par l'API. **Branche « actu » avec Tavily non testée en réel.**
- Déployé : `dev` mergé dans `main` (`4ad698f`).

### TODO — Mises à jour
- Ajout : vérifier le premier lot automatique du lundi 2026-10-05 (sources des sujets « actu », email reçu).

---

## [2026-09-30] — Date de publication des articles modifiable + pages légales, vidéos sans cookies, page messagerie

### Fix — La date de publication d'un article était remise au jour à chaque enregistrement
- **Constat** (un brouillon de mai publié le 30/09, à antidater) : l'admin n'offrait aucun moyen de changer la date affichée, et `updateArticle` ([admin.ts](src/lib/actions/admin.ts)) réécrivait `date_publication = now()` à **chaque** sauvegarde d'un article publié. Toute retouche (coquille, image) faisait passer l'article pour neuf : en tête du blog et dans les 2 articles repris par le générateur de newsletter.
- **Fix serveur** : `extractArticleFromFormData` ne lit plus que la date saisie ; `createArticle` pose `now()` si rien n'est saisi ; `updateArticle` **conserve la date existante** (relue en base) et ne prend `now()` qu'à la première publication. `as any` retiré au passage (la table `articles` est complète dans les types).
- **Admin** : champ « Date de publication affichée » dans [ArticleForm](src/components/admin/ArticleForm.tsx), visible au statut « Publié », pré-rempli, dates futures bloquées (la programmation reste réservée aux brouillons). Jour inchangé → horodatage d'origine renvoyé tel quel ; jour modifié → midi heure de Paris.
- **Revalidation** : `updateArticle` revalide aussi `/blog/[slug]` et `/` (aperçu blog de l'accueil). Avant, seul `/blog` l'était : la page de l'article attendait l'expiration ISR (1 h).
- Au passage : programmation (date + heure) et catégorie migrées vers `<Input>`/`<Select>`, `inputClass` supprimé.
- **Données** : « IA dans les logiciels médicaux : on se trompe de cible » antidaté au **2026-06-05** 12h00 Paris (script ponctuel dry-run/`--execute`, backup `backups/article-date-ia-*.json`, script supprimé après usage). Il reste en tête du blog (l'article suivant date du 26/05).

### Légal — Mentions légales, charte de confidentialité, purge des journaux (`a4405a1`)
- `/mentions-legales` : nouvelle page (contenu en BDD, modèle `/cgu`), liée depuis le pied de page du site et de la page Messagerie, ajoutée au sitemap.
- `/rgpd` affichait la Charte de transparence : remplacée par une vraie charte de confidentialité et cookies. `/transparence` : reprise de la version à jour (enregistrée par erreur dans `/rgpd` le 2026-03-31), hébergeur corrigé. Écriture via [scripts/pages-legales.ts](scripts/pages-legales.ts), exécuté le 2026-09-30 (anciennes versions archivées par le trigger).
- Cron hebdo `/api/cron/purge-donnees` : journaux (`psc_session_events`, `activity_log`) > 12 mois, `compte_suppressions` > 3 ans.

### Sécurité — Vidéos sans cookies de suivi (`200b615`)
- Mesure du 2026-09-30 : les iframes `youtube.com` déposaient 5 cookies YouTube (`YSC`, `VISITOR_INFO1_LIVE`…) dès l'arrivée sur l'accueil, `/videos` et `/stories-tutos`, sans consentement. Passage à `youtube-nocookie.com` (7 fichiers) : aucun cookie à l'affichage, lecteur identique. Vimeo : `dnt=1`.

### Feature — Page de présentation sur messagerie.100000medecins.org (`ef13d4b`)
- URL du service déclarée à l'ANS (Pro Santé Connect). Page HTML statique autonome `public/messagerie.html`, hors layout racine (ni Vercel Analytics ni AuthProvider : aucun script, aucun cookie), non liée, hors sitemap, `noindex` (meta + `X-Robots-Tag`).
- `next.config.mjs` : rewrite de la racine du sous-domaine et de `/messagerie` vers la page, redirection 307 des autres chemins du sous-domaine vers `www`, `/.well-known` exclu.

### Vérif
- `tsc --noEmit` propre, `npm run build` vert, `/blog` reste `○` et `/blog/[slug]` `●`. Lint `ArticleForm.tsx` : seules les 2 erreurs préexistantes (`set-state-in-effect`, apostrophe non échappée).
- Déployé : `dev` mergé dans `main` (`0cdf5b5`).

### TODO — Mises à jour
- Ajout : `publishArticle` revalide `/blog/{id}` au lieu de `/blog/{slug}` (vu au passage).

---

## [2026-09-24] — Envois de masse : fin des adresses `psc-…`, plafond de relances + ménage sauvegardes

### Fix — 175 médecins avaient donné leur vrai email mais les envois partaient vers `psc-…@psc.sante.fr`
- **Constat** (en préparant la réactivation du kill-switch) : `completeProfile` écrivait `users.contact_email` et l'email auth, **jamais `users.email`**. Or **tous** les envois de masse lisent `users.email`. Résultat : 175 comptes joignables uniquement sur une adresse fictive, et **548 des 6 545 opt-in newsletter** pointant vers `psc-…`. Aucune newsletter n'étant jamais partie, aucun rebond réel.
- **Code** : `completeProfile` ([user.ts](src/lib/actions/user.ts)) aligne désormais `users.email` (minuscules) une fois l'email auth mis à jour avec succès.
- **Garde-fou d'envoi** : nouveau helper [destinataire.ts](src/lib/email/destinataire.ts) — `adresseEnvoi()` prend `contact_email` puis `email`, **jamais** une adresse `@psc.sante.fr`. Branché sur les 9 points d'envoi : 3 crons de relance (évaluations, incomplètes, PSC via `estEmailFictif`), newsletter programmée, campagnes, et les 4 envois admin (newsletter, infos mensuelles, étude, questionnaire).
- **Rattrapage** : [scripts/fix-users-email-psc.ts](scripts/fix-users-email-psc.ts) (dry-run par défaut, `--execute`, backup JSON). Dry-run : **175 à corriger, 0 conflit**, 7 dont l'email auth est encore fictif (non touché). ⚠️ **Exécution à lancer par David** : l'écriture en prod a été refusée par le garde-fou de Claude Code.

### Relances de revalidation — plafond de 100 envois par exécution
- À la réactivation, **~522 rappels** seraient partis le même matin (256 premiers rappels + 266 deuxièmes, en retard depuis la coupure d'avril). `MAX_ENVOIS_PAR_EXECUTION = 100`, plus anciens d'abord ; le surplus part les jours suivants (marquage après envoi réussi → ni perte ni doublon).
- **Flood mesuré** sur les 614 destinataires des premiers jours : 582 reçoivent un seul mail ; 28 en reçoivent 2 de revalidation (2 logiciels notés), 3 reçoivent 2 sujets différents à quelques jours d'écart, 1 reçoit 3 relances PSC le même lundi.

### Sauvegardes — ménage
- `backup.log` fusionné avec la copie de conflit d'août (210 lignes, trou 28/06→05/08 comblé), copie supprimée.
- `backup-ping` et `verif-backup` utilisent les types générés (suppression de `ClientAvecBackupPings`).
- Reste : `REVOKE ALL ON public.backup_pings FROM anon, authenticated;` (David).

### Constaté, non corrigé
- Les envois de newsletter liraient au plus **1 000 opt-in** (pas de pagination) → à corriger avant la première newsletter (cf. TODO).

### Vérif
- `tsc --noEmit` propre, `npm run build` vert, lint des nouveaux fichiers sans erreur.

---

## [2026-09-23] — Inscriptions PSC sans email : mesure de l'entonnoir + choix des notifications dès l'inscription

### Diagnostic — Pourquoi autant de comptes en `psc-…@psc.sante.fr`
- **Pas un bug d'affichage** : l'admin utilisateurs affiche bien `contact_email ?? email` ; ces comptes n'ont réellement aucun email.
- **Chiffres (comptes PSC par semaine)** : complétion ~10-15 % avant la refonte du 17/06, **~50-57 %** les deux semaines suivantes, ~35-47 % en juillet, **~20-35 % depuis août**.
- **Ce ne sont pas des évaluateurs frustrés** : depuis le 17/06, **7 incomplets sur 291** ont une évaluation (contre 79 sur 189 chez les complets).
- **Ni un formulaire trop long** : 284/292 incomplets ont spécialité + mode d'exercice fournis par PSC → l'écran n'a déjà **qu'un seul champ modifiable, l'email, obligatoire**. Durcir l'obligation (bloquer la navigation) écarté : les pages publiques sont ISR (le gate les rendrait dynamiques), et un départ du site échappe à tout blocage.

### Mesure — Entonnoir `/completer-profil` dans `psc_session_events`
- Server action `logCompleterProfilEvent` ([user.ts](src/lib/actions/user.ts)) : étapes en liste blanche (`completer_view`, `completer_email_input`, `completer_submit`, `completer_success`, `completer_fusion`, `completer_error`), utilisateur authentifié requis, jamais bloquante. `correlation_id` = un id par affichage de page ; `user_id` permet de rapprocher du handoff PSC qui précède.
- `completer_view` porte en détail l'origine (`psc`/`email`), l'email pré-rempli ou non, et `evaluation_publiee` ; `completer_success` porte les choix de notifications ; `completer_error` le message.
- **Aucune migration** : réutilisation de la table existante (colonnes `step`/`detail` libres).

### UX — Les 4 choix de notifications sur l'écran de fin d'inscription (piste « donner une raison »)
- Nouveau composant partagé [NotificationPreferencesList](src/components/notifications/NotificationPreferencesList.tsx) (sur `<Card>`), qui remplace les **deux copies** qui existaient (`/mon-compte/mes-notifications` et `/gerer-notifications`) et sert la 3ᵉ page : `/completer-profil`, bloc « Ce que vous recevrez » sous l'email.
- Sur `/completer-profil`, les choix sont enregistrés **à la validation** (`updateNotificationPreferences`, non bloquant) ; défauts inchangés (revalidation + annonces activés, études + questionnaires à activer).
- Au passage : coquille « Digital Medica Hub » corrigée dans Mes notifications, `aria-label` ajouté sur les interrupteurs.

### Vérif
- `tsc --noEmit` propre, `npm run build` vert, `/completer-profil` et `/mon-compte/mes-notifications` toujours en `○`. Lint : seule l'erreur préexistante `set-state-in-effect` (pré-sélection éditeur) sur `/completer-profil`.

### TODO — Mises à jour
- Ajout (En cours) : le 2026-10-07, lire l'entonnoir et décider de la suite.

---

## [2026-09-02] — Durée d'utilisation des témoignages : c'était l'âge de l'avis

### Fix — « 1 mois d'utilisation » affiché sous des médecins installés depuis 5 ans (remonté par un utilisateur, fiche MadeForMed)
- **Symptôme** : sous le nom de chaque confrère, la ligne bleue affichait « 1 mois d'utilisation » sur la quasi-totalité des témoignages MadeForMed — alors que le questionnaire ne se saisit **qu'en années entières** et ne peut donc pas produire une valeur en mois.
- **Cause** : `getAvisUtilisateursPaginated` ([evaluations.ts](src/lib/db/evaluations.ts)) calculait la durée entre `solutions_utilisees.date_debut` et `now()`. Or ce champ n'est **pas** une réponse de questionnaire : c'est un champ de **cycle de vie**, initialisé à `new Date()` à la création de la ligne. La vraie réponse du médecin (« Depuis combien d'années utilisez-vous ce logiciel ? ») vit dans `evaluations.scores.date_debut` (format `AAAA-01-01`), que la page publique ne lisait pas. Résultat : l'**ancienneté de l'avis** affichée à la place de la durée d'usage — une redite dégradée de la date déjà présente à côté des étoiles — et qui **grossissait toute seule** à chaque re-rendu ISR.
- **Origine précise** : le parcours **anonyme → confirmation PSC**. `submitEvaluationAnonyme` range la réponse dans `scores` (aucun utilisateur n'existe encore, donc aucune ligne `solutions_utilisees` à remplir), puis [psc-callback](src/app/api/auth/psc-callback/route.ts) créait la ligne avec `date_debut: new Date()` **sans jamais relire `ev.scores`**. Même trou dans `ensureSolutionUtilisee` (qui sert aussi à la fusion de comptes, via [merge.ts](src/lib/actions/merge.ts)) et dans l'insert de brouillon de `saveDraftEvaluation`. Le parcours connecté classique, lui, était correct : `submitEvaluation` écrase bien `date_debut` avec la réponse.
- **Fix affichage** — nouveau module [src/lib/duree-utilisation.ts](src/lib/duree-utilisation.ts) : la durée est lue **uniquement dans ce que le médecin a déclaré**, et **figée à la date de l'avis**. Une durée est une déclaration datée, pas un compteur : sans ce figement, un « 5 ans » de 2026 devient « 6 ans » en 2027 alors que le médecin n'a rien redit et a peut-être changé de logiciel. `solutions_utilisees.date_debut` n'est plus une source d'affichage.
- ⚠️ **Module à part, et pas dans `lib/actions/evaluation.ts`** : ce fichier est `'use server'`, donc **tous ses exports doivent être async** — un helper synchrone y fait échouer le build Turbopack (`Server Actions must be async functions`). Piège rencontré et documenté en tête du nouveau module.
- **Découverte au passage — `evaluations.temps_precedente_solution` porte bien la durée d'usage de la solution notée**, malgré son nom. C'est la réponse du questionnaire Firebase historique (`'1'`, `'2'`, `'3'`, `'3+'` années ; `'-1'` = non répondue), et elle reste une source légitime. Vérifié avant de s'y fier : `solutions_utilisees.solution_precedente_id` n'a **jamais** été rempli (0 ligne sur 795), et les évaluations portant les deux signaux concordent (`'3+'` ↔ début déclaré en 2016/2017). Le nom de colonne est un vestige, pas une sémantique.
- **Décision (David) — rien de déclaré, rien d'affiché.** Les avis sans aucune durée déclarée perdent la mention plutôt que d'afficher un chiffre fabriqué. Ils la retrouveront si le médecin réévalue.
- **Granularité alignée sur la saisie** : l'affichage passe en **années** (le questionnaire ne propose que ça), et `'3+'` se lit désormais « Plus de 3 ans » au lieu de « 3 ans ».
- **Fix écriture** : les trois points qui écrasaient la réponse par la date du jour reprennent maintenant `scores.date_debut` / `scores.date_fin` via le helper partagé `datesUtilisationDeclarees`.
- **Backfill exécuté** — [scripts/fix-duree-utilisation.ts](scripts/fix-duree-utilisation.ts) (dry-run par défaut, `--execute` requis, backup JSON avant écriture dans `backups/`, gitignoré) : **93 lignes corrigées, 0 erreur**, dont 43 sur MadeForMed et 10 sur Weda. Vérifié après coup : **plus aucune incohérence** entre la réponse au questionnaire et `solutions_utilisees`. Les évaluations sans durée déclarée n'ont **pas** été touchées (décision ci-dessus).
- **Chiffres vérifiés en base** sur les 795 avis publiés : **369** ont une durée déclarée via le questionnaire Firebase (affichage déjà correct), **141** via le questionnaire actuel (**dont 90 qui affichaient l'âge de l'avis**), **86** n'avaient rien de déclaré mais affichaient quand même une durée (mention supprimée), **199** n'affichaient déjà rien.
- **Résultat sur MadeForMed**, contrôlé sur la page réellement rendue : plus aucun « mois d'utilisation » — 15 × « 5 ans », 7 × « 2 ans », 6 × « 3 ans », 6 × « 4 ans », 5 × « 1 an », puis jusqu'à 13 ans, et 1 « Moins d'1 an ».

### UX / Design system — `ConfrereTestimonials` migré, et deux primitives étendues pour que ce soit possible
- Le select de tri devient `<Select size="sm" fullWidth={false}>` (avec l'`aria-label` qui manquait) et les 3 boutons de pagination deviennent `<Button size="icon">` — `variant="secondary"` pour la page courante (exactement le `bg-accent-blue text-white` d'avant), `variant="ghost"` sinon, plus `aria-label` et `aria-current="page"`.
- ⚠️ **Les deux migrations butaient sur le même piège Tailwind** : une classe passée en `className` **ne gagne pas** contre une classe de base du composant — l'arbitrage se fait par l'ordre dans la feuille CSS générée, pas par l'ordre dans l'attribut. D'où deux extensions **purement additives** des primitives, sans lesquelles la migration était impossible :
  - **`<Select>` gagne `fullWidth`** (défaut `true`), calqué sur celui qui existe déjà sur `<Button>` : `className="w-auto"` était sans effet, Tailwind émettant `.w-full` **après** `.w-auto`. `buildInputClasses()` prend un 4ᵉ paramètre optionnel ; `<Input>` et `<Textarea>` gardent leur comportement.
  - **`<Button>` gagne la taille `icon`** (carré 32px, `p-0`) : `className="rounded-full"` était sans effet (`rounded-button` vient d'`extend`, donc émis après `rounded-full`) et `p-0` ne pouvait pas neutraliser le `px-3` de `size="sm"`. C'est la **seule** taille qui bascule le radius en `rounded-full`.
- **Bénéfice au-delà de ce fichier** : `CitationCarousel` et `SolutionGallery` ont les mêmes boutons ronds en Tailwind brut, désormais migrables au fil de l'eau.
- **Écart visuel assumé** : le select de tri passe de `text-xs / px-2 py-1.5` à la taille `sm` du design system (`text-sm / px-3 py-2`), donc légèrement plus grand. C'est le prix de l'alignement ; une taille `xs` sur `Input`/`Select` serait nécessaire pour retrouver l'ancienne.

### Vérif
- `tsc --noEmit` propre, `npm run build` vert, fiche `/solutions/[idCategorie]/[idSolution]` toujours en `●`.
- **Contrôle sur le HTML réellement rendu** (serveur de dev, `/solutions/agendas-medicaux/madeformed`), et pas seulement sur le raisonnement : le select sort bien sans `w-full` avec le chevron SVG du design system, les boutons sortent en `rounded-full w-8 h-8 p-0` sans `rounded-button` concurrent, la page active en `bg-accent-blue`.
- ESLint sur les fichiers touchés : **0 erreur**, 3 warnings tous préexistants et sur du code non modifié (`useEffect` et `totalEvaluations` inutilisés, `<img>`).

### TODO — Mises à jour
- Ajout (UX / UI, design system) : `<Button size="icon">` et `<Select fullWidth>` disponibles → migrer les boutons ronds de `CitationCarousel` et `SolutionGallery` au fil de l'eau.
- Ajout (Contenu des questionnaires) : 665 évaluations n'ont aucune durée d'utilisation déclarée → n'affichent plus rien. Voir si le flux de reconfirmation d'évaluation peut reposer la question.

---

## [2026-08-19] — Espace éditeur : renommage de solution + lien de fiche réparé

### Fix — Le lien « Voir la page solution » renvoyait un 404 (remonté par un éditeur)
- **Cause** : le lien de bas de page de l'onglet « Pages solutions » pointait sur `/solutions/{slugSolution}` ([mon-espace-editeur/page.tsx](src/app/mon-compte/mon-espace-editeur/page.tsx)), alors que la fiche vit sous `/solutions/{slugCatégorie}/{slugSolution}`. Next interprétait donc le slug **solution** comme un slug **catégorie** → `notFound()`. Le slug catégorie n'était tout simplement pas dans les données du formulaire : `getEditeurDataForUser` ne remontait que `id_categorie` (un uuid, inutilisable en URL).
- **Fix** : embed `categorie:categories(slug)` ajouté à la requête solutions de `getEditeurDataForUser` ([admin-users.ts](src/lib/actions/admin-users.ts)) et lien reconstruit avec les deux segments. FK unique `solutions_id_categorie_fkey` → l'embed PostgREST est non ambigu.
- **Vérifié en base avant de rendre le lien conditionnel** : les **141 solutions** ont toutes un `slug` **et** une catégorie, et **aucune** catégorie n'a de slug vide → la condition `slug && categorie?.slug` ne masque le lien pour personne aujourd'hui. Cas de la remontée (Up-To-Date / Wolters Kluwer) : `/solutions/ia-documentaires/up-to-date`.

### Feature — L'éditeur peut renommer sa solution
- Champ « Nom de la solution » en tête du panneau déplié de chaque solution, et `nom` ajouté aux champs autorisés de `updateSolutionByEditeur`. Il hérite donc automatiquement de la plomberie existante : journal `editeurs_edit_log`, événement `EDITEUR_MODIF_SOLUTION` dans le flux Activité, et `revalidateSolution()` (fiche + listing `/solutions` rafraîchis immédiatement).
- ⚠️ **Garde-fou indispensable** : `solutions.nom` est **NOT NULL**, or la boucle de diff de `updateSolutionByEditeur` convertit toute chaîne vide en `null`. Un nom effacé n'aurait pas juste échoué sur le nom — il aurait fait échouer l'**UPDATE entier**, donc perdu au passage prix, contacts et mot de l'éditeur saisis dans la même sauvegarde. Validation posée **des deux côtés** : côté client (message inline, aucun appel réseau) et côté serveur (`throw` explicite).
- Le `handleSave` de la carte solution gagne un `catch` : jusqu'ici une erreur de sauvegarde était **silencieuse** (spinner qui s'arrête, rien d'autre).
- **Choix assumé — le `slug` reste figé.** Le régénérer depuis le nouveau nom casserait l'URL publique, les liens déjà partagés et le référencement de la fiche. Le slug reste modifiable en admin uniquement ; une mention sous le champ prévient l'éditeur que l'adresse de la page ne bouge pas.
- **Limite connue (comportement déjà en place pour logo/prix)** : le nouveau nom est immédiat sur la fiche et `/solutions`, mais met jusqu'à **1 h** à apparaître sur la page catégorie `/solutions/[cat]` et sur `/editeur/[slug]` (ISR 3600 s, non revalidés par `revalidateSolution` — qui est aussi sur le chemin chaud des évaluations, d'où le périmètre volontairement étroit).

### Perf / Fraîcheur — Les sauvegardes de l'espace éditeur revalident enfin les pages où elles se voient
- **Constat, à l'occasion du renommage** : le nouveau nom était immédiat sur la fiche et `/solutions` (couverts par `revalidateSolution()`), mais mettait jusqu'à **1 h** à apparaître sur la **page catégorie** et la **page éditeur** (ISR 3600 s). Pire, `updateEditeurByUser()` — l'onglet « Page éditeur » — ne revalidait **rien du tout** : un nom commercial, un logo ou un mot de l'éditeur modifié là restait invisible jusqu'à 1 h sur `/editeur/[slug]` **et** sur l'annuaire `/editeurs`.
- **Fix** : helper `revalidatePagesEditeur()` ([admin-users.ts](src/lib/actions/admin-users.ts)) appelé sur les **deux** chemins de sauvegarde de l'espace éditeur → `/solutions/{cat}` + `/editeur/{slug}` côté solution, `/editeur/{slug}` + `/editeurs` côté page éditeur.
- ⚠️ **Pourquoi ne PAS l'avoir mis dans `revalidateSolution()`** : cette fonction est sur le **chemin chaud des évaluations** (appelée à chaque notation), et c'est précisément là qu'un périmètre trop large avait coûté cher (cf. 2026-08-08). Le chemin « l'éditeur enregistre » est **rare** et sans rapport — d'où un helper séparé plutôt qu'un élargissement du commun.
- **Coût chiffré avant de le faire** : `revalidatePath` ne recalcule rien, il pose un marqueur ; le re-rendu est payé à la visite suivante, et **ces pages se re-rendaient de toute façon dans l'heure** — on anticipe, on n'ajoute pas de rendu récurrent. Volume réel mesuré sur `editeurs_edit_log` : **94 sauvegardes en 3 mois, 59 sur 30 jours ≈ 2/jour**. Majorant pessimiste ≈ 120 rendus/mois × ~0,5 s ≈ **1 min/mois** contre un plafond de 240 min et une consommation actuelle de ~140 min/mois → **sous le bruit de mesure**.
- **Vérifié** : `/editeur/[slug]` ne liste que les solutions de **son** éditeur (`eq('id_editeur', …)`), pas celles des filiales → une seule page éditeur à revalider, **pas de cascade maison-mère**.
- **Effet de bord utile** : le même décalage touchait le **logo** (2ᵉ champ le plus modifié par les éditeurs : 15 fois, contre 29 pour le mot de l'éditeur) — corrigé par la même occasion, puisque la revalidation est branchée sur la sauvegarde et non sur le champ.

### SEO — Le titre Google suit le renommage, sans jamais écraser un titre rédigé
- **Trou trouvé en se posant la question « faut-il forcer le SEO ? »** : le `<title>` de la fiche ne vient **pas** de `nom`. `generateMetadata` lit **`meta.title` en priorité** et ne retombe sur le titre généré que si ce champ est vide — or **les 141 solutions ont `meta.title` ET `meta.description` renseignés**, donc le repli n'est *jamais* emprunté. Et `meta.title` embarque le nom en dur (« Les avis de vos confrères sur Up-To-Date - 100 000 Médecins »). Sans correctif, un renommage changeait le `<h1>` et tout le corps de page mais laissait **Google sur l'ancien nom, indéfiniment**, sans que l'éditeur puisse le voir ni le corriger.
- **Fix** : à chaque renommage, `updateSolutionByEditeur` recalcule le titre qu'auraient produit les règles auto **pour l'ANCIEN nom** et ne remplace `meta.title` que s'il lui est **exactement** égal. Un titre écrit à la main ne matche pas le patron → intouchable. Le remplacement est journalisé (`champ: meta.title`) donc visible dans le flux Activité.
- ⚠️ **`meta.description` n'est jamais touchée automatiquement** : elles sont rédigées et propres à chaque produit, aucune règle ne peut les réécrire correctement. C'est le diff du nom dans le flux Activité qui signale qu'il faut éventuellement repasser dessus à la main.
- **Estimation vérifiée avec la vraie fonction** (`buildSolutionSeoTitle`), pas avec une approximation SQL : **140 titres sur 141** seront régénérés. ⚠️ Le seul « personnalisé » n'est pas un titre éditorial mais un **artefact du backfill** — `Agenda-en-ligne.com` stocke `Les avis sur agenda-en-ligne.com…` là où l'auto donne `…Agenda-en-ligne.com…` (une majuscule d'écart). La règle de sûreté le classe donc « personnalisé » et n'y touchera pas : comportement voulu, mais si on veut réaligner cette fiche c'est une correction d'une ligne en base, à part.

### UX éditeur — Compteur 60 caractères sous le champ « Nom »
- L'espace éditeur affiche désormais le titre exact qui s'affichera dans Google, son compteur `n/60` et une alerte si ça déborde — le formulaire admin l'avait, pas celui de l'éditeur, qui pouvait donc saisir un nom long et faire tronquer le titre **en silence**.
- Pour la fiche dont le titre est personnalisé, **pas d'aperçu trompeur** : une mention indique que le titre est défini par l'équipe et ne suivra pas le renommage. Le drapeau `seo_titre_personnalise` est calculé **côté serveur** dans `getEditeurDataForUser`, pas deviné côté client.
- **Aucun nom actuel ne déborde des 60 caractères** : l'alerte est purement préventive.

### Sitemap — Rien à faire, et c'est démontré
- Question posée avant d'envoyer : faut-il aussi toucher au sitemap ? **Non.** Il ne contient que des URLs et des `lastmod`, jamais le nom ; le **slug étant figé**, l'ensemble des URLs est inchangé → rien à ajouter, retirer ou re-soumettre à GSC.
- Le `lastModified` des fiches vient de `solutions.updated_at`, et le trigger `update_solutions_updated_at` le bumpe à chaque UPDATE → le sitemap porte une date fraîche tout seul, dans sa fenêtre ISR d'1 h. Forcer sa revalidation n'aurait rien gagné : Google relit les sitemaps à son rythme (jours), et chez nous le statut GSC est de toute façon bloqué (cf. la 6ᵉ tentative du 16/08).

### Vérification — Nom affiché sur l'onglet « Page éditeur »
- Demande de contrôle : que la barre affiche le **nom commercial**, pas le nom interne. **Déjà le cas** — `nom_commercial || nom || 'Mon entreprise'`, le nom interne n'étant qu'un repli si le nom commercial est vide (idem pour les pastilles maison-mère/filiales). Aucune modification. L'ambiguïté venait du cas observé (Wolters Kluwer), où les deux champs sont identiques.

### Vérif
- `tsc --noEmit` propre, `npm run build` vert ; `/mon-compte/mon-espace-editeur` toujours en `○`. Lint : seules les erreurs préexistantes du fichier (`set-state-in-effect` ligne 77, `<img>`), sur du code non touché.

---

## [2026-08-16] — SEO dev : le robots.txt bloquait le crawl qui aurait dû faire sortir une URL de l'index

### Fix — « Indexée malgré le blocage par robots.txt » sur dev.100000medecins.org
- **Déclencheur** : mail GSC, nouveau motif d'indexation sur `dev.100000medecins.org` — un article de blog (Ségur vague 2) indexé malgré le `Disallow: /` du dev.
- **Cause, même piège que l'audit du 2026-07-19** (`docs/2026-07-19-audit-seo-indexation-gsc.md`, alors appliqué à `/connexion` et `/solution/noter`) : `Disallow` bloque le **crawl**, pas l'**indexation**. Le dev servait à la fois `Disallow: /` (`src/app/robots.ts`) et un `<meta noindex>` correct (`src/app/layout.tsx`) — mais Googlebot ne pouvait jamais **lire** ce noindex puisqu'il lui était interdit de charger la page. Une URL de dev déjà connue de Google y restait donc indéfiniment.
- **Fix** :
  - `src/app/robots.ts` — hors prod, `Allow: /` au lieu de `Disallow: /` (`/mon-compte/` et `/api/` restent exclus). Aucun `sitemap` n'est déclaré hors prod (`src/lib/seo/sitemap-entries.ts`), donc ça autorise la relecture des URLs déjà connues sans en offrir de nouvelles à la découverte.
  - `next.config.mjs` — nouvel en-tête `X-Robots-Tag: noindex, nofollow` hors prod (`headers()`, no-op si `VERCEL_ENV=production`), en ceinture du `<meta>` : couvre le non-HTML et les routes qui redéfinissent `robots` dans leur `generateMetadata` (angle mort déjà rencontré avec l'og:image des fiches solutions le 2026-07-28 — ces routes n'héritent pas du layout racine).
- **Vérifié en ligne après déploiement** : dev sert `Allow: /` + `X-Robots-Tag: noindex, nofollow` + le `<meta noindex>` ; l'article visé répond `200` avec le header noindex (donc désormais crawlable **et** lisible par Googlebot). Prod contrôlée en parallèle, strictement inchangée (`Allow: /`, ses deux sitemaps, aucun `X-Robots-Tag`).
- **Pas de merge vers `main`** : la branche non-prod de `robots.ts` et le `headers()` de `next.config.mjs` ne sont jamais empruntés en prod (`VERCEL_ENV=production`), donc rien à propager. Poussé directement sur `dev` (`35c7dad`).
- **Suivi GSC** : les deux autres lignes du mail (« Bloquée par robots.txt », « Explorée actuellement non indexée ») ne sont pas des erreurs — comportement voulu sur un environnement de dev, aucune action. Reste à cliquer « Valider la correction » sur la ligne « Indexée malgré le blocage » (fait par David) ; délai de sortie d'index attendu : plusieurs semaines.

---

## [2026-08-09] — Intermittence `bad_jwt` close + rapports DMARC branchés sur un agrégateur

### Audit — L'entonnoir PSC comme preuve indirecte, à défaut de logs
- **Contexte** : l'item « surveiller l'intermittence `bad_jwt` » (cf. CHANGELOG 2026-07-24) prévoyait un comptage dans *Dashboard Supabase → Logs → Auth* une semaine après le fix. **Méthode impraticable** : la rétention des logs l'interdit (**Vercel Hobby = 1 h** de Runtime Logs, vérifié dans la doc ; Supabase Free = fenêtre courte). Aucun comptage rétrospectif n'était possible, ni chez l'un ni chez l'autre. Le rôle MCP `claude_readonly` est par ailleurs **refusé sur le schéma `auth`** — et de toute façon les erreurs de vérification JWT de GoTrue ne vivent pas dans Postgres mais dans Logflare.
- **Mesure de substitution** : `psc_session_events` (toujours alimenté) apparié par `correlation_id`, depuis le fix du 24/07 → **75 handoffs PSC, 73 aboutis, 2 en échec, 0 abandon silencieux**. Les 2 échecs portent `detail = "Email link is invalid or has expired"` (magic link expiré ou rejoué) — **aucun `unrecognized JWT kid`**. 55 comptes PSC créés sur la période, donc échantillon réel et non un désert de trafic.
- ⚠️ **Portée exacte du résultat** : c'est **« aucun impact utilisateur »**, **pas** « l'erreur a disparu ». `retryTransientAuth` retente **en silence** → une occurrence rattrapée au 1er essai se présente comme un `verify_success`. La question « est-ce que ça se produit encore ? » reste ouverte **par construction** et le resterait sans instrumentation dédiée.
- **Décision : item clos, instrumentation écartée sciemment.** Persister le signal en base (table dédiée + insert sur le chemin d'auth) aurait répondu à la question résiduelle, mais celle-ci n'a pas de conséquence actionnable : même au taux d'origine (~1 échec/12), épuiser les 4 tentatives suppose 4 échecs d'affilée (~1 sur 20 000 appels) sur un volume d'inscriptions/logins. *Réserve assumée : ce calcul suppose les tentatives indépendantes — si une instance GoTrue restait durablement en vrac, le backoff court (250/500/750 ms) pourrait retomber dessus. Scénario jamais observé en 75 parcours.*
- **Déclencheur de réouverture** inscrit au TODO : un `verify_error` dont le `detail` mentionne `JWT`/`kid`, ou une inscription qui échoue réellement → instrumenter, puis ticket Supabase.

### Leçon transverse — ne pas compter sur les logs pour une mesure différée
- Sur ces plans, **les logs ne sont pas un support de mesure** : toute question du type « est-ce que X arrive encore ? » posée à J+7 doit être instrumentée **en base** au moment où on se la pose, sinon elle est structurellement sans réponse. Vaut pour les prochains items de surveillance.

### Infrastructure email — Les rapports DMARC agrégés arrivent enfin dans quelque chose de lisible
- **Constat** : le domaine était déjà au maximum DMARC (`p=reject; sp=reject; np=reject`, DKIM Gandi RSA 2048), mais `rua=` pointait sur une **boîte perso** → rapports d'agrégation reçus en **XML brut, jamais lus**. On appliquait donc un **rejet à l'aveugle** : aucune visibilité sur ce qui est bloqué en notre nom, ni sur un expéditeur **légitime** qui se ferait rejeter au passage. `p=reject` est la protection ; les rapports en sont l'**instrumentation** — c'est elle qui manquait.
- **Fait** : compte **Postmark DMARC Digests** (plan **gratuit**) sur `contact@100000medecins.org` (adresse confirmée), TXT `_dmarc` repointé dans la zone **Gandi** vers `re+fbhc07ckyap@dmarc.postmarkapp.com`. **Aucun autre paramètre touché** : `p`/`sp`/`np=reject` et l'alignement *relaxed* (`adkim=r`/`aspf=r`) conservés à l'identique. Pas de `ruf=` ajouté — les rapports forensic embarquent des extraits de messages réels, donc potentiellement des données de santé chez un tiers.
- ⚠️ **Piège évité** : l'écran d'installation de Postmark propose un enregistrement tout prêt contenant `p=none; sp=none`. Le coller tel quel aurait **désactivé la protection** du domaine. Seule l'adresse `rua` était à reprendre de leur bloc.
- **Plan gratuit assumé** : 1 domaine, top 10 sources, 7 j d'historique, digest hebdo — très au-dessus de nos **2 sources réelles** (SendGrid via `em1895` + `s1`/`s2._domainkey`, et Gandi). Le payant (14 $/mois/domaine) n'ajoute qu'un dashboard web et 60 j d'historique. **Changer de plan ne touche pas le DNS** → upgradable un mois pendant la campagne syndicats, puis retour au gratuit. Les digests conservés dans un dossier de `contact@` tiennent lieu d'historique.
- **Vérification** : valeur en ligne comparée **caractère par caractère** sur les **3 NS autoritatifs Gandi** + Google/Cloudflare/Quad9 → conforme, **un seul** enregistrement TXT sur `_dmarc`. Reste le contrôle du 1er digest hebdo au 2026-08-16, inscrit au TODO.
- **Effet de bord utile** : la lecture du fichier de zone confirme que la chaîne SendGrid est complète (`em1895 → sendgrid.net` en return-path aligné, `s1`/`s2._domainkey` pour DKIM). C'est ce qui fait passer DMARC alors que le SPF racine n'autorise que Gandi — et c'est précisément ce que les rapports permettront de surveiller.

### Incident — Le TXT `_dmarc` enregistré vide : domaine sans politique DMARC pendant ~1 h
- **Symptôme** : après la première sauvegarde chez Gandi, `_dmarc` renvoyait `""`. Plus de `v=DMARC1`, donc **plus aucune politique DMARC**. Les envois n'étaient **pas** affectés (SPF et DKIM intacts) ; c'est la protection anti-usurpation qui était tombée, **silencieusement**.
- **Cause** : un **saut de ligne** embarqué par le copier-coller dans le champ de valeur — l'éditeur de zone Gandi l'a explicité ensuite (`newline in quoted string`) — puis, en tentant la correction, le préfixe `_dmarc 3600 IN TXT` collé **à l'intérieur** des guillemets, produisant une valeur imbriquée dans elle-même.
- **Réflexe à garder pour toute modif DNS** : interroger les **serveurs autoritatifs** (`Resolve-DnsName -Name _dmarc.100000medecins.org -Type TXT -Server ns-68-b.gandi.net`) plutôt qu'un résolveur public → réponse **immédiate**, sans attendre le TTL, et contrôle que l'enregistrement est **unique**. Corollaire : la **prévisualisation de l'interface Gandi affichait une valeur correcte alors que l'enregistré était vide** — elle est calculée côté navigateur et ne prouve rien sur ce qui est réellement stocké.

### TODO — Mises à jour
- « Brancher les rapports DMARC (`rua`) sur un agrégateur lisible » : **partie DNS faite et vérifiée**, item laissé **ouvert** sur ses deux points de contrôle datés (1er digest au 2026-08-16, diagnostic de repli au 2026-08-18).

---

## [2026-08-08] — Alerte Vercel Fluid CPU (3ᵉ) : diagnostic chiffré + le recalcul d'agrégats ne part plus pour rien

### Contexte — 3ᵉ alerte « Fluid Active CPU 75 % » (3h05 / 4h)
- Diagnostic chiffré depuis le graphe Vercel (fenêtre **8 juillet → 7 août**, somme des barres ≈ 3h03 ≈ compteur affiché → la fenêtre montrée est bien la période comptée) : le rythme est passé de **~8-10 min/jour début juillet à ~4,7 min/jour depuis le 26/07**. Le travail ISR de juillet a bien divisé la consommation par deux — **ce n'est pas une régression**. Répartition : function 2h48 (91 %), middleware 16m45 (9 %), ce dernier déjà borné à 5 routes d'auth ([proxy.ts](src/proxy.ts)) → rien à gratter.
- **Projection au rythme actuel : ~2h20 / 30 j, soit ~59 % du cap.** Marge de croissance ≈ **×1,7 sur le trafic** avant le mur.
- **Décision : pas de passage à Pro maintenant, mais avant la campagne de rentrée** (envoi syndicats). Le mode de défaillance Hobby est une **mise en pause du site**, pas un throttle, et une campagne multiplie les **conversions** (inscriptions + évaluations = le chemin CPU coûteux ; les lectures de pages, elles, sont absorbées par l'ISR). Coût : **20 $/mois/siège** ; Active CPU on-demand en `iad1` = **0,128 $/CPU-heure** → à ce volume ~0,40 $/mois de compute, absorbé par le crédit d'usage Pro. On paierait une **assurance anti-downtime**, pas du calcul.

### Perf — Le recalcul complet des agrégats ne part plus quand seul du texte a changé
- **Constat** : le commentaire d'un avis vit dans `evaluations.scores.commentaire` (clé du JSONB, pas une colonne). Toute sauvegarde du formulaire de notation embarquait donc le commentaire **et** déclenchait `recalcResultatsPourSolution()` — un recalcul de **tous** les critères de la solution (dizaines de requêtes séquentielles) pour un texte qui n'entre dans aucune moyenne. Corriger une faute de frappe coûtait un recalcul complet.
- **Fix** : helper `notesInchangees()` ([evaluation.ts](src/lib/actions/evaluation.ts)) qui compare deux jeux de `scores` en ignorant `commentaire`/`date_debut`/`date_fin`. Branché dans `saveDraftEvaluation` **et** `submitEvaluation` : si rien de numérique n'a bougé → on saute le recalcul et on appelle le nouveau `revalidateSolutionById()` ([revalidate-solution.ts](src/lib/revalidate-solution.ts)). **La fraîcheur est préservée à l'identique** ; seul le recalcul disparaît.
- ⚠️ **Garde-fous** (c'est là que ça pouvait casser silencieusement) : on ne saute le recalcul que si l'éval était **déjà** `statut='publiee'` **et** que sa `moyenne_utilisateur` stockée est identique à celle qu'on écrit. Sans ça, une éval qui **entre** dans les agrégats à cette sauvegarde (passage `en_attente_psc` → `publiee` après validation PSC, ou moyenne jusque-là nulle) n'aurait jamais été comptée — `recalcResultatsPourSolution` filtre précisément sur ces deux champs. La comparaison est volontairement laxiste (`3` == `'3'`) et renvoie `false` au moindre doute : **l'erreur sûre est de recalculer pour rien**.
- **Non fait (assumé)** : le **batching** de `recalcResultatsPourSolution` lui-même — quand les notes changent vraiment, la boucle reste séquentielle. Elle touche l'ancrage Firebase figé et la règle « 0 = NC » ; pas voulu la réécrire dans le même lot. L'item reste en TODO mais perd de son urgence (le cas fréquent ne l'atteint plus).

### Fix — Deux chemins réordonnaient la liste publique des avis sans revalider
- **Cause** : `reconfirmerEvaluation()` ([evaluation.ts](src/lib/actions/evaluation.ts)) et [/api/revalider-avis](src/app/api/revalider-avis/route.ts) mettent à jour `last_date_note` — qui est la **clé du tri par défaut des témoignages** sur la fiche (`getAvisUtilisateursPaginated`, [db/evaluations.ts](src/lib/db/evaluations.ts)). Un médecin qui reconfirme son avis depuis un email de relance **réordonnait la liste publique**, invisible jusqu'à l'expiration ISR (1h). Le premier ne revalidait que `/mon-compte/mes-evaluations`, le second rien du tout.
- **Fix** : `revalidateSolutionById()` sur les deux (best-effort côté route API : une revalidation ratée ne doit pas casser la confirmation de l'avis).
- **Portée réelle, à ne pas surestimer** : `ConfrereTestimonials` est un composant client qui ne reçoit du serveur que `initialAvis` (1ʳᵉ page, tri par défaut) puis refetch l'API dès que le visiteur change de tri ou de page. **Seule la première vue** était figée.

### Nettoyage — `submitScores` et sa chaîne morte supprimées (~140 lignes)
- `submitScores()` n'avait **aucun appelant** dans `src/`. Avec elle disparaissent `updateResultat()` (déjà marquée `@deprecated`, « conservée pour compatibilité avec submitScores() ») et `updateMoyenneGlobale()`, plus l'interface `CritereScore`.
- `updateResultat` portait encore l'ancienne **moyenne incrémentale avec division par 2** pour la base 5 — vestige d'avant la conversion 0-10 → 0-5 du 12/04. Elle n'avait plus rien à faire dans le fichier.
- Elle se terminait par un `revalidatePath('/solutions')` qui, d'après la note du 22/07, **ne cascade pas** jusqu'aux fiches : un faux ami de moins.

### Nettoyage au fil de l'eau
- `SCORES_META_KEYS` factorisé dans [constants/criteres.ts](src/lib/constants/criteres.ts) : la liste `['commentaire','date_debut','date_fin']` était dupliquée à l'identique dans **trois** endroits ([actions/solutions.ts](src/lib/actions/solutions.ts), [noter/page.tsx](src/app/solution/noter/[...slug]/page.tsx), et le nouveau code) — exactement le genre de constante qui dérive.

### Infrastructure — Types Supabase régénérés
- `src/types/database.ts` : ajout de la table `backup_pings` (créée à la session « supervision des sauvegardes » du 2026-08-05, commit `df03fec` ; la régé était restée en attente dans le working tree).

### Vérif
- `tsc --noEmit` **propre**, `eslint` **propre** sur les 5 fichiers touchés, `npm run build` **vert** — routes inchangées : `/solutions/[cat]` et `[cat]/[sol]` toujours en `●` (ISR), `/solutions` en `○`.

### TODO — Mises à jour
- « Optimiser `recalcResultatsPourSolution` » : **partiellement traité** (cas « seul le texte a changé » réglé ; batching de la boucle toujours à faire).
- « Vrai levier CPU » : décision datée du jour ajoutée (Pro avant la campagne de rentrée, pas maintenant) + chiffres de marge.

---

## [2026-08-01] — Encadré « cadre juridique » sur la page catégorie IA Documentaires

### Feature — Renvois externes vers les bonnes pratiques IA (demande DNS)
- **Origine** : demande de **Pauline Choné** (Directrice de Projets – Stratégie IA en santé, **Délégation au Numérique en Santé**, Ministère de la Santé) — signaler aux visiteurs le cadre d'usage de l'IA avant qu'ils ne choisissent un outil.
- Encadré ajouté dans le **hero** de [/solutions/ia-documentaires](src/app/solutions/[idCategorie]/page.tsx), sous l'intro : rappel du cadre (aucune donnée nominative, connaître le corpus, souveraineté) + deux renvois externes — l'article **« Utiliser l'IA sans aller en prison »** de *Médecins Malins* (substack) et le **guide pratique IA générative** de *e-santé Pays de la Loire* (PDF).
- Nouveau composant [CategoryCallout.tsx](src/components/solutions/CategoryCallout.tsx) (verre dépoli sur fond sombre, tokens `rounded-card` / `bg-white/10`). Liens en `target="_blank"` + `rel="noopener noreferrer"`, icône « lien externe », mention « nouvel onglet » en `sr-only`, marqueur **(PDF)** sur le guide (vérifié : l'URL renvoie bien `application/pdf`) pour éviter le téléchargement surprise.
- **Placé hors du flex row** du hero → pleine largeur, et **visible sur mobile**, contrairement à `categorie.intro` qui est en `hidden md:block`.

### Choix technique — contenu en dur, pas en base
- Contenu dans une map indexée par **slug de catégorie** ([category-callouts.ts](src/lib/constants/category-callouts.ts)), avec une liste de liens (`liens[]`) pour en ajouter d'autres sans retoucher le composant.
- **Pourquoi pas en base** : `categories` n'a **aucune colonne JSONB libre** — une gestion en admin imposerait une migration (colonne `callout` jsonb) + UI, disproportionné pour un encadré sur une page. Le jour où ces encadrés se multiplient, faire la migration plutôt que d'allonger la map (noté en commentaire dans le fichier).
- ⚠️ **Doc à corriger** : `CLAUDE.md` mentionne un `categories.meta` (JSONB) qui **n'existe pas** en base — les colonnes réelles sont `intro`, `meta_description`, `label_filtres`, `label_fonctionnalites`, `has_note_redac`…

### Nettoyage au fil de l'eau
- Suppression de 2 `as any` devenus inutiles dans [page.tsx](src/app/solutions/[idCategorie]/page.tsx) : `has_note_redac` et `label_filtres` **existent** dans `database.ts` et `Categorie = categories['Row']` les expose.

### Vérif
- `tsc --noEmit` et lint OK ; build OK et la route `/solutions/[idCategorie]` sort toujours **`●` (ISR)**, pas `ƒ` — l'encadré est en rendu serveur pur, aucune lecture de cookies/searchParams ajoutée.
- HTML rendu contrôlé en dev : encadré présent sur `ia-documentaires`, **absent** sur `logiciel-medical` ; les deux URL externes répondent `200`.

---

## [2026-07-28] — Aperçu de partage Open Graph : image du site partout + vérification du domaine Meta

### SEO / Réseaux sociaux — Image de partage Open Graph propre sur tout le site
- **Symptôme** (repéré en partageant le lien sur Facebook) : l'aperçu affichait une **image tierce** (un logo « …Care » avec stéthoscope), pas celle du site.
- **Cause** : l'accueil et les pages génériques ne servaient **aucune** balise `og:image` (vérifié en interrogeant la prod comme le robot `facebookexternalhit`). Sans image déclarée, Facebook pioche une `<img>` au hasard dans la page ou ressort un vieux cache (~30 j). Les fiches solutions, elles, sortaient le **logo éditeur brut** (`solution.logo_url`, souvent petit et hébergé chez le tiers → fragile).
- **Fix** : image de partage unique **1200×630** à la charte ([opengraph-image.png](src/app/opengraph-image.png) — fond hero signature + logo + baseline), générée par script reproductible [scripts/build-og-image.js](scripts/build-og-image.js) (sharp, buffer RGBA brut, sans dépendance pngjs). Convention Next `opengraph-image` → servie par défaut sur toutes les pages. `twitter:card` passé en `summary_large_image` ([layout.tsx](src/app/layout.tsx)).
- **Fiches solutions** : le logo éditeur en `og:image` est **retiré** au profit de l'image du site. ⚠️ **Piège Next** : une route qui **redéfinit son `openGraph`** via `generateMetadata` **n'hérite PAS** de l'`opengraph-image` racine → la fiche se retrouvait **sans aucune** `og:image` (Facebook repiochait alors le logo éditeur dans la page). Corrigé en pointant **explicitement** `images: ['/opengraph-image.png']` dans [[idSolution]/page.tsx](src/app/solutions/[idCategorie]/[idSolution]/page.tsx). Les pages qui ne redéfinissent pas `openGraph` (accueil, catégorie…) héritent bien du fichier — vérifié.
- **⚠️ Cache Facebook** : après déploiement, forcer le re-scrape via le **Sharing Debugger** (developers.facebook.com/tools/debug) → « Scrape Again », sinon l'ancien aperçu persiste des semaines.
- **Blog** : chaque article **garde sa propre image** (aperçu pertinent et non fragile) — hors périmètre.

### SEO — Vérification du domaine côté Meta Business
- Sujet **distinct** de l'image : le panneau « À propos de ce contenu » de Facebook affichait « Impossible de trouver une Page Facebook pour 100000medecins.org » (association domaine ↔ Page).
- Ajout de la balise `facebook-domain-verification` ([layout.tsx](src/app/layout.tsx), via `metadata.verification.other`). Domaine ajouté + **vérifié** dans Meta Business (Sécurité de la marque → Domaines) ; Page déjà rattachée au portefeuille. Le panneau « À propos » se met à jour côté Meta avec un délai de propagation. **Cosmétique** — n'affecte pas l'aperçu du lien.

### Vérif
- Confirmé en prod (`curl` en `facebookexternalhit`) : accueil, fiche Weda et page catégorie servent bien `og:image = /opengraph-image.png` ; balise `facebook-domain-verification` présente sur `www` **et** apex.

---

## [2026-07-26] — Points d'entrée du comparateur (fiche + cartes) + tri des avis · Coupure du cordon Firebase

### Feature — Le radar comparatif devient accessible depuis partout
- Le radar + comparatif détaillé par critères ([ComparisonSection.tsx](src/components/solutions/detail/ComparisonSection.tsx), ancre `#comparaison`) existait déjà sur chaque fiche mais **sans point d'entrée visible**. Constat clé : les demandes ne visaient pas à construire un comparateur (déjà fait) mais à **ajouter des accès**. Deux points d'entrée ajoutés :
  - **Fiche solution** : bouton discret « Comparer » dans le bandeau à droite du titre ([SolutionHero.tsx](src/components/solutions/detail/SolutionHero.tsx)), **desktop uniquement** (`lg:`, marge `lg:mr-12` pour le recentrer), simple ancre vers `#comparaison`. Affiché seulement si le radar existe (≥ 3 critères → flag `hasComparaison` calculé dans [SolutionDetailPage.tsx](src/components/solutions/SolutionDetailPage.tsx)).
  - **Cartes solutions** ([SolutionList.tsx](src/components/solutions/SolutionList.tsx)) : lien « Comparer » à droite des étoiles, **révélé au survol en desktop, masqué en mobile** (`relative z-10` pour passer au-dessus du lien étiré de la carte), vers `…/[solution]#comparaison`. Affiché seulement si la solution a des notes. La carte reste en **rendu serveur** → ISR/SEO des pages catégorie intacts. (Cas du tri « Nom » à deux notes : lien non ajouté, layout en grille sans emplacement propre.)

### UX / UI — Tri des avis élargi + accès direct aux témoignages
- **Tri des témoignages** ([ConfrereTestimonials.tsx](src/components/solutions/detail/ConfrereTestimonials.tsx), [avis/route.ts](src/app/api/solutions/[solutionId]/avis/route.ts), [evaluations.ts](src/lib/db/evaluations.ts)) : ajout de « **Avis les plus anciens** » et « **Pires notes** » aux deux tris existants (récents / meilleures notes). `tri` passe à 4 valeurs (`date`/`date_asc`/`note`/`note_asc`), une seule ligne d'`order` paramétrée (colonne + sens).
- **Accès aux avis des confrères** ([SolutionHero.tsx](src/components/solutions/detail/SolutionHero.tsx)) : la barre d'ancres n'avait **aucun lien vers les témoignages** (`#temoignages`) — « Notes utilisateurs » pointait vers la distribution des notes (`#avis-utilisateurs`). **Desktop** : puce « Avis des confrères » (→ `#temoignages`) ajoutée. **Mobile** (anti-surcharge) : « Notes utilisateurs » masquée, remplacée par « Avis utilisateurs » (→ `#temoignages`). Fallback : si 0 avis, « Notes utilisateurs » reste visible.

### Nettoyage — Comparateur orphelin `/solutions/comparer` supprimé (résout un TODO)
- La page (`src/app/solutions/comparer/page.tsx`, tableau brut sans radar) et l'état mort `comparaisonSolutionIds` + ses actions de [useAppStore.ts](src/stores/useAppStore.ts) (vestige du portage Quasar, **jamais recâblé**, aucun appelant) sont **supprimés**. La redirection des vieilles URLs `slug-vs-slug` ([idSolution]/page.tsx](src/app/solutions/[idCategorie]/[idSolution]/page.tsx)) ne pointe plus vers ce comparateur : elle envoie désormais vers la **fiche de la 1re solution ancrée sur `#comparaison`** (le radar de la fiche assure la comparaison ; `getSolutionIdsBySlugs` reste utilisé pour valider le slug). Décision : option « nettoyer » poussée jusqu'à la suppression.

### Vérif — Comparateur / tri des avis
- `npm run build` **vert** — routes `/solutions/[cat]` et `[cat]/[sol]` toujours en `●`/ISR, `/solutions/comparer` retirée de la table de routes ; `tsc --noEmit` **propre**.

### Firebase — Désinstallation de `firebase-admin` + suppression des scripts de migration
- `firebase-admin` retiré du `package.json` (−160 packages). Les **16 scripts** qui l'importaient (migration/audit Firebase→Supabase, one-shots déjà exécutés) supprimés. **0 import résiduel** dans `src/` (l'app ne l'utilisait plus, seulement les scripts).
- **Backup exporté AVANT coupure** : `evaluations_firebase_backup` (679 lignes) → `firebase-final-backup/…json` (1,26 Mo, gitignoré, local). Le count serveur (679 = 679) confirme l'export complet.
- ⏳ **Restant (DDL, David)** : `DROP TABLE public.evaluations_firebase_backup` + régé types. Résiliation du projet Firebase côté Google : plus tard (coût nul, sans urgence).

### Nettoyage — Routes/tables mortes `/actualites` + `documents` (vestiges Firebase)
- Les tables `public.actualites` / `public.documents` **n'existent pas** (contenu migré vers le blog/`articles`). Route `/actualites` (non liée, plantait à l'exécution) supprimée, avec `getActualites` + `getDocuments` (cette dernière = **code mort jamais appelé**), types `Actualite`/`DocumentRow`, et leurs re-exports (`db/index.ts`). Aucune table à DROP.

### Nettoyage — Colonnes scalaires de contact sur `solutions`
- Fallbacks legacy vers `solutions.contact_email`/`contact_telephone`/`support_email`/`support_telephone` (repli quand le JSONB `contacts_*` est vide) retirés de [SolutionForm.tsx](src/components/admin/SolutionForm.tsx), [mon-espace-editeur](src/app/mon-compte/mon-espace-editeur/page.tsx) et du SELECT de [admin-users.ts](src/lib/actions/admin-users.ts). Le JSONB multi-contacts (backfillé, en prod depuis le 24/07 ; toggle ON) est la seule source. **Le CHANGELOG du 22/07 disait « plus lues » — inexact, ces 3 fallbacks subsistaient.**
- ⏳ **Restant (DDL, David)** : `ALTER TABLE public.solutions DROP COLUMN` sur les 4 scalaires + régé types.

### Audit — Grants Supabase (anticipation deadline 30/10/2026)
- Vérifié via `has_table_privilege` : les **51 tables `public` ont la RLS active** ; **aucune** table exposée en écriture à `anon` sans RLS. Pattern « GRANT large + RLS filtre les lignes » = défaut Supabase sain. **Rien à corriger.** La deadline du 30/10 ne concerne que les **nouvelles** tables.

### Vulnérabilités npm — coupure + `npm audit fix` (non-`--force`) appliqué
- La chaîne firebase (`uuid`/`gaxios`/`google-gax`…) a disparu avec `firebase-admin`. `npm audit fix` **sans `--force`** appliqué → **critique `tar` (via CLI `supabase`) + highs fixables (axios, ws, form-data, js-yaml, linkify-it, markdown-it, `@babel/*`, next patch 16.2.6→16.2.12) résolus**. **Build vert**, **aucune dépendance directe modifiée** (`git diff package.json` = seul `firebase-admin` retiré ; le reste = patches transitifs dans `package-lock`).
- **Résidu = 6 packages uniques** (le « 22 » du compte npm est par-chemin) : `esbuild` (low, dev), et **5 corrigeables uniquement en `--force` = breaking, non appliqués** : `postcss` (→ downgrade **next@9.3.3**), `uuid` (→ downgrade **exceljs@3.4.0**), `sharp` (→0.35.3, seul enjeu runtime = parsing images `/api/upload`), `@anthropic-ai/sdk` (→0.115), `brace-expansion` (→eslint@10). `--force` **confirmé destructeur** (Next 16→9) → jamais.

### Vérif
- `npm run build` **vert** (route `/actualites` absente de la table de routes). `tsc` propre (la régé des types reste à faire après le DROP).

---

## [2026-07-25] — ISR : fraîcheur des notes utilisateur sur la fiche solution

### Contexte — alerte Vercel « Fluid Active CPU 75 % » (quota Hobby 4h/mois)
- Alerte Vercel : Fluid CPU remonté à ~93 % du quota gratuit. Diagnostic : l'ISR **tient** (build vérifié — pages publiques `○`/`●`, `jeu-concours` inclus, pas de régression) ; région iad1 à 93 % = **normal** (région par défaut des fonctions ; middleware ~8 % à l'edge). **La remontée = croissance du trafic + cap gratuit minuscule (4h)**, pas une régression. **Pas de correctif CPU miracle** : leviers réels = surveiller / passer Vercel Pro / alléger le recompute par évaluation (`recalcResultatsPourSolution` = dizaines de requêtes séquentielles).

### Fix — Une nouvelle note utilisateur ne s'affichait sur la fiche qu'après ~1h
- **Cause** : le fix de revalidation ciblée du 2026-07-22 (`revalidateSolution`) avait été branché sur les saves **admin/éditeur**, mais **pas** sur le chemin **évaluation**. `recalcResultatsPourSolution()` ([evaluation.ts](src/lib/actions/evaluation.ts)) revalidait encore `/solutions` en `'layout'` — qui, **d'après la note interne du 22/07 (cas Tandem Health), ne cascade pas jusqu'aux fiches** `/solutions/[cat]/[sol]` (ISR 1h). Donc une **nouvelle note utilisateur** (ou son retrait) n'apparaissait sur la fiche qu'à l'expiration ISR, **jusqu'à 1h après**.
- **Fix** : `recalcResultatsPourSolution()` appelle désormais `revalidateSolution(slug, id_categorie)` ([revalidate-solution.ts](src/lib/revalidate-solution.ts)) → la fiche concernée + le listing sont revalidés **immédiatement**. `revalidate-solution.ts` passe aussi son listing de `'layout'` à `page`.
- **⚠️ Honnêteté (correction d'un 1er diagnostic erroné)** : ce changement **n'est PAS un correctif CPU**. J'avais d'abord cru que le `'layout'` re-rendait les 139 fiches à chaque évaluation — **faux** (la note du 22/07 documente que `'layout'` ne cascade pas aux fiches ; il n'y avait donc pas de cascade à supprimer). C'est un **fix de fraîcheur** ; effet CPU négligeable (une revalidation de fiche en plus par évaluation). Le comportement exact de `'layout'` sur le segment parent n'est pas formellement re-vérifié.
- **Vérif** : `tsc --noEmit` OK ; table de routes inchangée.

### Perf — Fenêtres ISR blog alignées à 1h
- `blog` et `blog/[slug]` : 30 min → 1h (comme les autres pages publiques ; publication via cron + édition admin revalident déjà à la volée).

### Audit crons — RAS
- Les 10 crons ([vercel.json](vercel.json)) **sortent tôt** quand il n'y a rien à faire (flag `crons_routiniers_actifs` + requête → early-exit si vide). **Aucune optimisation pertinente** : réduire leur fréquence casserait la programmation à date pour un gain négligeable.

---

## [2026-07-24] — Auth : résilience aux erreurs JWT transitoires de Supabase

### Fix — Retry des `bad_jwt` intermittents (inscription, PSC, fusion)
- **Symptôme** : appels Supabase Auth rejetés **par intermittence** avec `invalid JWT … unrecognized JWT kid <nil> for algorithm ES256` (code `bad_jwt`), alors que le **même** appel passe sur une autre instance GoTrue. Mesuré **~1 échec / 12**. Repéré en validant la fusion de comptes sur dev.
- **Cause** : incohérence côté **infra Supabase**, pas une clé invalide. Le projet signe en **ECC P-256** (migration il y a ~5 mois, HS256 en « previously used ») et utilise les clés `sb_secret_`/`sb_publishable_` ; **aucune rotation récente** (vérifié dans *JWT Signing Keys*). Certaines instances ne retombent pas sur la clé legacy pour vérifier un token sans `kid`.
- **Impact avant fix** : un échec faisait planter une **inscription**, un **login PSC** ou une **fusion de comptes** — avec, pour la fusion, un risque d'**état partiel** (compte source supprimé mais session non établie).
- **Fix** : helper `retryTransientAuth()` ([src/lib/supabase/retry.ts](src/lib/supabase/retry.ts)) — 4 tentatives, backoff 250/500/750 ms, déclenché **uniquement** sur cette signature (`unrecognized JWT kid` / `bad_jwt`) ; toute autre erreur remonte immédiatement. Appliqué à **17 appels** : `mergeAccounts` (4, [merge.ts](src/lib/actions/merge.ts)), [psc-callback](src/app/api/auth/psc-callback/route.ts) (8), [signincallback](src/app/onboarding/signincallback/route.ts) (4), `registerWithEmail` (1).
- **À surveiller** : si l'intermittence persiste → **ticket Supabase** (leur infra de signature JWT). Ne **pas** revenir aux clés legacy (dépréciées, et le projet en est sorti volontairement).

### Validation — Fusion de comptes PSC testée de bout en bout sur dev
- Fixture jetable (2 comptes de test + lien de fusion signé HMAC) → **3 scénarios verts** : conserver le compte **sans RPPS** (le cas qui violait `UNIQUE(users.rpps)` avant le fix du 2026-07-22), conserver le compte **PSC**, et **sur mobile**. Arrivée **connecté** (`?fusion=ok`) dans les 3 cas, avec RPPS + identité + favori correctement rapatriés sur le compte conservé.

---

## [2026-07-22] — PSC (fusion serveur + RPPS) · Contacts multiples sur fiches solutions

### PSC — Fusion de comptes : session établie côté serveur (dernier verrou du nettoyage)
- `mergeAccounts` ([merge.ts](src/lib/actions/merge.ts)) posait la session via un roundtrip client `/auth/psc-session` (magic link → `verifyOtp` en JS navigateur) — le point de perte des ~16 % d'abandons au retour de l'app mobile PSC. Bascule **100 % serveur** : `verifyOtp` via le client SSR (adaptateur cookies) **dans le Server Action**, cookie de session posé directement sur la réponse → l'utilisateur revient connecté. Même modèle que le flux standard (`establishPscSession` dans [psc-callback/route.ts](src/app/api/auth/psc-callback/route.ts)).
- **Nettoyage débloqué** (`merge.ts` était le dernier consommateur) : suppression de `src/app/auth/psc-session/page.tsx` + `src/app/api/psc-session-event/route.ts`, et des commentaires périmés « via /auth/psc-session » dans psc-callback (l.345/366/459). Docs à jour ([2026-04-30-user-creation-flow.md](docs/2026-04-30-user-creation-flow.md), [2026-04-28-auth-navigation.md](docs/2026-04-28-auth-navigation.md)) + commentaire de [diag-psc-parcours.ts](scripts/diag-psc-parcours.ts). Table `psc_session_events` conservée (le `logHandoff` serveur de la callback l'alimente toujours).
- **Bonus sécurité** : le token OTP n'est plus exposé dans une URL client (consommé côté serveur).
- Validé en localhost (fixture jetable, 2 comptes) : arrivée connecté + bannière `fusion=ok`, dans les **deux sens** de fusion.

### Fix — Fusion : violation `UNIQUE(users.rpps)` quand on conserve le compte sans RPPS
- **Cause** : `mergeAccounts` copiait le RPPS du compte supprimé vers le compte conservé (`UPDATE users SET rpps=X WHERE id=keepId`) **avant** de supprimer la ligne source → deux lignes avec le même RPPS un court instant → `duplicate key value violates unique constraint "users_rpps_key"`. Déclenché ~50 % du temps (dès que l'utilisateur conserve son compte email/mdp plutôt que le compte PSC). Bug **préexistant** (sans rapport avec la migration de session), repéré en construisant la fixture de test.
- **Fix** : l'`UPDATE` de copie du RPPS (+ nom/prénom/spécialité/mode d'exercice) est **différé après** la suppression du compte source.

### Infrastructure — Serveurs de dev orphelins (Windows) + routine /end
- 3 serveurs `next start` (ports 3111/3112/3113, vestiges des tests ISR du 11-12/07) tournaient depuis 10 jours, invisibles, et l'un d'eux **bloquait un fichier supprimé** (`AvisUtilisateurs.tsx`, état « delete-pending » Windows) → `Build Error` Tailwind `ENOENT` sur un `.tsx` fantôme au démarrage du dev. Process tués + `.next` purgé → dev réparé.
- Ajout d'une **Étape 0** à [/end](.claude/commands/end.md) : balaie/tue les `next dev|start` orphelins du projet à chaque fin de session (filtre projet-spécifique, épargne `tsserver` et les serveurs MCP).

### Feature — Contacts multiples (commerciaux / support) par solution
- Un éditeur peut renseigner **plusieurs contacts** par bloc (commercial **et** support), chacun avec **libellé optionnel + email + téléphone** (« contacts nommés »). Avant : un seul couple email/téléphone figé par bloc. Demande d'un éditeur (Tandem Health).
- **Modèle** : colonnes JSONB `solutions.contacts_commerciaux` / `contacts_support` (array de `{libelle,email,telephone}`), **backfillées** depuis les anciennes colonnes scalaires ; types régénérés. `support_website` reste unique. Les anciennes colonnes scalaires (`contact_email`/`contact_telephone`/`support_email`/`support_telephone`) ne sont **plus ni lues ni écrites** → **à DROP en suivi** (cf. TODO).
- **Composant** `ContactsListEditor` (ajout/suppression de lignes, bouton « + ») **réutilisé** par l'admin ([SolutionForm.tsx](src/components/admin/SolutionForm.tsx)) **et** l'espace éditeur ([mon-espace-editeur](src/app/mon-compte/mon-espace-editeur/page.tsx)). Helpers `normalizeContacts()`/`firstContact()` ([lib/contacts.ts](src/lib/contacts.ts)).
- **Affichage** : [SupportSection.tsx](src/components/solutions/detail/SupportSection.tsx) mappe les listes ; le CTA sidebar (`TarificationCard`) et l'ancre hero prennent le **1er contact** renseigné. Sous-titre « Pour joindre… au sujet de cette solution » retiré (redondant avec les intitulés).
- **Sauvegarde** : admin via champ caché JSON ([admin.ts](src/lib/actions/admin.ts)) ; éditeur via `updateSolutionByEditeur` (diff/audit `editeurs_edit_log` rendu JSON-aware pour les listes, [admin-users.ts](src/lib/actions/admin-users.ts)).

### Fix — Revalidation ISR de la fiche solution après édition (contacts, prix, mot éditeur…)
- **Cause** : après une modif (admin **ou** éditeur), seul `revalidatePath('/solutions', 'layout')` était appelé → **ne revalide pas** la fiche `/solutions/[cat]/[sol]` (route dynamique en ISR 1h) → une modif pouvait mettre **jusqu'à 1h** à s'afficher. Confirmé empiriquement sur Tandem Health (un contact ajouté restait invisible).
- **Fix** : helper `revalidateSolution(slug, id_categorie)` ([lib/revalidate-solution.ts](src/lib/revalidate-solution.ts)) qui résout le slug catégorie et revalide la **fiche exacte** — branché dans les deux saves. Le toggle global `display_contacts_commerciaux` revalide en plus **toutes** les fiches.

### TODO — Mises à jour
- Barré : « Suivi PSC — bascule verifyOtp serveur » — sous-item fusion + cleanup **fait** (fusion migrée, routes supprimées, commentaires nettoyés).
- Ajout : SQL coordonnées (Medicab n° malformé, HyperMed commercial = support dupliqué) + activer toggle `display_contacts_commerciaux` au déploiement + DROP colonnes scalaires `contact_*`/`support_*` après validation prod.

---

## [2026-07-21] — Jeu concours WONCA (page gagnants) + bandeau d'annonce

### Feature — Page publique `/jeu-concours`
- Hero + **affiche WONCA 2026** en tête + **3 cartes à égalité** (pas de podium 1er/2e/3e) avec **photo du lot** (batterie / lecteur carte Vitale / mini-ECG — WebP sur Storage `images/jeu-concours/`), prénom + initiale du nom (RGPD), texte d'invitation au prochain jeu, lien **règlement** (PDF Storage, généré à la charte via `brand-templates/build-reglement-jeu.js`). Contenu 100 % éditable dans [gagnants.ts](src/lib/data/gagnants.ts) (pas d'admin dédié).
- Gagnantes : Dr Sarah R. (batterie), Dr Marion B. (lecteur Vitale), Dr Léticia S. (mini-ECG). Tirage 03/07 (clôture WONCA Europe 2026), parmi 56 évaluateurs sur le stand.

### UX / UI — Bandeau d'annonce (table `annonces`)
- Le bandeau d'accueil s'affichait **derrière la navbar `fixed`** (conflit d'empilement). Corrigé : **intégré dans l'en-tête fixe** ([Navbar.tsx](src/components/layout/Navbar.tsx), prop `annonces`), et l'en-tête **glisse vers le haut au scroll** (borné à la hauteur du bandeau, mesurée par `ResizeObserver` → gère aussi sa fermeture) → le bandeau **défile et disparaît**, la nav reste fixée.
- Style **sobre** (navy + pastille d'accent au lieu du fond pleine couleur), padding réduit ; sur **mobile, titre seul** (contenu `hidden sm:inline`).

---

## [2026-07-20] — PSC : validation de la bascule verifyOtp serveur (abandons 16 % → 0 %)

### PSC — Bascule verifyOtp serveur confirmée par la mesure
- Entonnoir rejoué sur `psc_session_events` (au niveau `correlation_id`) : **post-merge (≥ 05/07) = 85 handoffs → 84 `verify_success`, 1 `verify_error`, 0 abandon silencieux (0,0 %)**, contre **14,8 %** avant (17/115, ≈ baseline 16,2 %). Fix **validé** statistiquement (0/85 → borne haute ~3,5 % à 95 %).
- Flux standard confirmé **100 % serveur** (`establishPscSession` dans [psc-callback/route.ts](src/app/api/auth/psc-callback/route.ts)) ; les commentaires « via /auth/psc-session » (l.345/459) sont **périmés** (code remplacé).
- Nettoyage `/auth/psc-session` + `/api/psc-session-event` **encore bloqué** : [merge.ts](src/lib/actions/merge.ts) (fusion de comptes) redirige toujours vers `/auth/psc-session` (fusion non migrée). Le flux standard ne les utilise plus.

### TODO — Mises à jour
- « Suivi PSC — bascule verifyOtp » : **validation stat barrée (faite)** ; reste scindé en sous-item « migrer `merge.ts` (fusion) en session serveur → supprimer `/auth/psc-session` + `/api/psc-session-event` + nettoyer les commentaires périmés de psc-callback ».

---

## [2026-07-19] — Refonte email de lancement syndicats + Vercel Web Analytics

### Email — Refonte du template « lancement_syndicat »
- **En-tête réordonné** : logo du **syndicat** en 1er, puis ♥, puis le logo **100 000 Médecins « 3 lignes »** (`logo-principal-couleur`, l'original empilé) à la place de l'alternatif horizontal (`logo-secondaire`).
- **Cadre « Aujourd'hui »** remonté juste après le paragraphe d'intro (« En 2019, {{syndicat}} a participé… »), avant la liste des réalisations de l'association.
- **Atouts réordonnés** : « think-tank des médecins geeks » avant « représentation aux réunions ANS/DNS/CNAM ».
- **Wording catégories** reformulé (« De nouvelles catégories pour vous aider au quotidien : agendas, IA « Scribes », IA Documentaires, mais également téléexpertise, téléconsultation, télétransmission… »).
- **Gras → liens** : accueil, 6 catégories (`agendas-medicaux`, `intelligence-artificielle-medecine`, `ia-documentaires`, `teleexpertise`, `teleconsultation`, `teletransmission` — toutes peuplées, 10-42 solutions), `/glossaire`, `/stories-tutos`, études/thèses/idées (`/mon-compte/*`, ⚠️ derrière login), FEIMA/DNS → `/glossaire` (⚠️ FEIMA pas encore dans le glossaire). Style bleu accent gras sans soulignement. Helper `link()` centralisé, **UTM conservés** sur tous les liens.
- Source de vérité [scripts/save-lancement-syndicat-template.mjs](scripts/save-lancement-syndicat-template.mjs) → poussée en base (`email_templates`) → 7 fichiers [docs/lancement-syndicats/*.html](docs/lancement-syndicats/) régénérés (aucun override syndicat en base → propagation à tous).

### Infrastructure — Vercel Web Analytics + régé types
- Ajout `@vercel/analytics` + `<Analytics/>` dans [layout.tsx](src/app/layout.tsx) — sans cookie (pas de bandeau RGPD), capte les UTM pour l'attribution par syndicat des emails de lancement. **Reste 1 action manuelle** : activer l'onglet **Analytics** dans le dashboard Vercel (sinon rien n'est collecté). Attribution `utm_source` limitée sur plan Hobby ; Plausible si besoin d'un vrai découpage par syndicat.
- `src/types/database.ts` régénéré : il était **vide** dans le working tree (bloquait `npm run build`), régénéré via `supabase gen types` (inclut la table `annonces`). `npm run build` repasse vert.

### Email — Logos syndicats (PNG + cartouche) + peaufinage (passe 2)
- **Logos CSMF/SML** : récupérés depuis `partenaires` (SVG/WebP, non fiables en email) → **convertis en PNG** (sharp) → uploadés sur `storage/images/syndicats/{csmf,sml}.png`. Logos sombres sur en-tête sombre → **cartouche blanc** (`logo_bg=#ffffff` dans `pages_statiques.metadata`). **Cache-bust `?v=2`** sur les URLs logos ([generate-lancement-syndicats.mjs](scripts/generate-lancement-syndicats.mjs) + [LancementSyndicatsManager.tsx](src/components/admin/LancementSyndicatsManager.tsx)) — le CDN Supabase servait l'ancienne image sur URL identique.
- **études/thèses → ancre `#communaute`** (au lieu de `/mon-compte/*` derrière login) : ajout `id="communaute"` + `scroll-mt` sur la section « Participez à la recherche » ([CommunautePreview.tsx](src/components/sections/CommunautePreview.tsx)). « soumettre vos idées » : lien retiré, gras bleu conservé.
- **Réagencement + wording** : CTA remontés juste sous l'encadré d'annonce ; citation « Notre avenir passe par le numérique… » déplacée **après le mot du président** ; réalisations reformulées (« Mais l'association 100 000 Médecins, c'est aussi : », Collège des Médecins Geeks, groupes de travail DNS/ANS/CNAM **sans liens**, « portabilité des logiciels métiers » en gras bleu).

---

## [2026-07-14] — Notes utilisateurs : règle « 0 = non noté » + comptage PSC admin

### Fix — Scoring : un critère à 0 (« NC ») faussait le radar et la note
- **Symptôme** : le radar « Utilisateurs » de Med'Oc affichait Fonctionnalités = 0 malgré de vraies notes ; d'autres solutions étaient injustement tirées vers le bas par des critères laissés à 0.
- **Cause** : `recalcResultatsPourSolution` ([evaluation.ts](src/lib/actions/evaluation.ts)) agrégeait les `0` comme de vraies notes, alors qu'un `0` = **critère non renseigné (NC)** (le formulaire exige > 0). En legacy, un ancrage Firebase figé à `0` était aussi compté comme un vrai 0.
- **Fix code (3 volets)** : exclusion `num > 0` dans l'agrégation par critère ; ancrage Firebase à 0 = « pas d'ancrage » (NC) ; critère sans note valide remis à NC (plus de « 0 fantôme » figé).
- **Fix données** : `scripts/fix-notes-zero-nc.ts` (dry-run par défaut, `--execute`, **backup JSON**) — 4 solutions corrigées : **Med'Oc** (fonctionnalités → NC, note globale figée **2.47 → 3.09**, elle avait le 0 « cuit dedans »), **Doctolib** (editeur 3.10→3.88, qualité-prix 2.70→3.38), **MonMédecin.org** (qualité-prix → NC), **Tandem Health** (5 critères orphelins → NC).
- **Décision clé (≠ plan initial)** : règle **strictement « 0 = NC »**. Les notes Firebase **figées non nulles ne sont PAS recalculées** depuis les sous-critères de l'ancien site → **Premiocare reste 4.34** (litige connu), Medistory / MLM / etc. inchangées. Le plan initial (recalcul des 22 solutions depuis le JSONB) est abandonné.

### Admin — Comptage des comptes PSC ayant noté (non tronqué)
- `/admin/utilisateurs` : le compteur « comptes sans email (PSC) ayant posté des évaluations » pouvait sous-évaluer au-delà de 1000 évals notées (limite implicite Supabase). Fix : helper `getUserIdsAvecNotes` paginé par 1000 ([page.tsx](src/app/admin/utilisateurs/page.tsx)), intersection en mémoire avec les users (tous paginés) → jamais tronqué.

### TODO — Mises à jour
- Barré : « Notes utilisateurs faussées : critère à 0 » (fait — approche resserrée, Premiocare non modifié).

---

## [2026-07-12] — Pages publiques cacheables par ISR — passe 2 + tri catégorie

### Infrastructure — ISR passe 2 : bascule des pages publiques restantes
- Suite de la passe 1 (accueil + fiches). Recette : lectures publiques via `createPublicClient` (anon, sans cookies) + `generateStaticParams`, build de vérif `ƒ→○/●` fichier par fichier.
- **12 pages `ƒ→○`** : `/cgu`, `/rgpd`, `/transparence`, `/qui-sommes-nous`, `/tous-ensemble`, `/difficile-de-changer`, `/irritants-esante`, `/lancement-100k`, `/comparatifs`, `/videos` (switch `getPageBySlug/OrNull`, `getVideos/getVideoRubriques`, inline comparatifs) + `/glossaire`, `/stories-tutos` (email du formulaire de suggestion lu **côté client** via `useAuth` au lieu de la session serveur ; `force-dynamic` retiré).
- **2 pages `ƒ→●`** : `/blog/[slug]` (switch + `generateStaticParams`) et la **page catégorie `/solutions/[cat]`** — filtrage tags + tri (global/critère/prix/nom) **déportés côté client** (fonction pure `filterAndSortSolutions` + `SolutionsCategoryBrowser`/`useSearchParams`, fallback `<Suspense>` = vue par défaut rendue serveur → solutions dans le HTML statique pour le SEO). `SolutionFilters`/`SolutionSortBar` inchangés. Vérif rendu serveur : 30/41 solutions dans le HTML selon la catégorie.
- Plan : [docs/2026-07-11-plan-isr-passe-2.md](docs/2026-07-11-plan-isr-passe-2.md).

### UX / UI — Tri « Nom » de la page catégorie : 2 correctifs
- **Notes masquées en tri Nom** : les cartes affichaient « Pas encore noté » en A→Z (`displayNote` forcé à `null`). Fix : en `tri === 'nom'`, afficher **les deux notes** (Utilisateurs + Rédaction) comme sur l'accueil, si présentes ([SolutionList.tsx](src/components/solutions/SolutionList.tsx)).
- **Tri Nom perdu au filtrage** (bug préexistant) : cocher un tag en tri Nom repassait sur « Note utilisateurs ». Cause : `SolutionFilters.buildUrl` omettait `tri` quand `!== 'nom'` → URL sans `tri` = retour au défaut. Fix : n'omettre que le vrai défaut (`!== 'note_utilisateurs'`) + `DEFAULT_DIR` complété (`prix`).

### Nettoyage — Route morte `/actualites`
- Découvert pendant la passe 2 : `/actualites` interroge `public.actualites`, table **inexistante** (vérifié SQL ; vestige Firebase, contenu migré vers `articles`). Route non liée, laissée dynamique pour ne pas casser le build ; `getActualites` conservé sur `createServerClient` (commenté). À nettoyer.

### TODO — Mises à jour
- Barré : « Cartes solutions — compteur d'avis + clic » (fait) ; test mobile e-CPS PSC (fait).
- Ajout (Nettoyage) : route morte `/actualites` (+ `documents`).
- Passe 2 : statut (phases 1/1b/2 + page catégorie faites ; reste `/blog` liste + sous-page avis).

---

## [2026-07-10] — Upload de fichiers dans la galerie éditeur

### UX / UI — Galerie éditeur : upload de fichiers (compressé)
- L'espace éditeur ne permettait d'ajouter des images de galerie que par **URL collée** (hotlink) ; l'admin avait déjà l'upload fichier. Ajout de l'upload côté éditeur ([mon-espace-editeur/page.tsx](src/app/mon-compte/mon-espace-editeur/page.tsx)) : bouton « Uploader des images » (multiple) + lien « ou uploader un fichier » par item.
- Les uploads passent par `/api/upload` → **resize ≤1600px + WebP q80** (bucket `images`), comme les logos et la galerie admin → nouvelles captures éditeur compressées d'office (cohérent avec l'effort egress). Bouton URL conservé (« Ajouter via une URL »).

### TODO — Mises à jour
- SEO : actions GSC (suppression des 2 entrées + re-soumission `sitemap.xml`) marquées faites (09/07) ; reste surveillance 48 h.
- Egress : patch upload confirmé **déployé** sur `main` (merge `a8f255a`) ; reste surveillance du dashboard + décision Pro.

---

## [2026-07-11] — Pages publiques cacheables par ISR (CPU Vercel Fluid) — passe 1

### Infrastructure — Lectures publiques cookie-less → ISR
- **Cause** : les pages publiques lisaient les cookies via `createServerClient()` → Next les rendait **dynamiquement à chaque requête** (le `revalidate` était ignoré ; prouvé au build : accueil `ƒ`). 1er poste de CPU Vercel Fluid (~91 % du quota Hobby).
- **Fix** : nouveau `createPublicClient()` ([server.ts](src/lib/supabase/server.ts)) — clé anon **sans cookies** (RLS conservée). Bascule des fonctions de lecture publique du chemin accueil/fiches (`solutions.ts`, `tooltips.ts`, `categories.ts` publiques, `misc` home/tags/critères) + 4 composants de sections d'accueil qui fetchaient inline.
- **`generateStaticParams() { return [] }`** ajouté à la fiche solution (pattern déjà utilisé par `/editeur/[slug]`) : bascule la route de `ƒ` à `●` (ISR on-demand).
- **Résultat (build + `tsc` OK)** : accueil **`ƒ→○`**, 139 fiches solutions **`ƒ→●`** (rendu ~1×/h au lieu d'à chaque requête). Découverte : beaucoup de fonctions fiche étaient **déjà** en service-role (settings, citations, avis, résultats). Plan : [docs/2026-07-11-plan-isr-pages-publiques.md](docs/2026-07-11-plan-isr-pages-publiques.md).
- **Passe 2 (à venir)** : même recette pour blog/actualités/pages éditoriales + filtres catégorie côté client (cf. TODO Performance).

### UX / UI — Cartes logiciels de l'accueil cliquables en entier
- Le clic sur le **logo central** d'une carte (accueil `RecommendedSoftware`) ne faisait rien : le lien étiré (`after:inset-0`) passait **sous** le logo agrandi au survol (`group-hover:scale` → contexte d'empilement). Fix : **`after:z-[1]`** → toute la carte cliquable (comme les comparatifs), le lien « N avis » (`z-10`) reste distinct.

### TODO — Mises à jour
- Ajout (Performance) : « Réduire la CPU Vercel Fluid — passe 2 (extension ISR) ».

---

## [2026-07-10] — Réduction de la CPU Vercel Fluid (fenêtres ISR)

### Infrastructure — Allongement des fenêtres de revalidation ISR
- **Contexte** : alerte Vercel (Fluid Active CPU à ~91 % des 4h incluses du plan Hobby → **risque de mise en pause du site**). Cause : les fiches solutions (`/solutions/[cat]/[sol]`, ~10-13 requêtes BDD par rendu × 139 pages) en `revalidate=300` régénéraient en continu sous le crawl des bots. Les crons (quotidiens/hebdo) sont négligeables.
- **Fix** : fenêtres ISR allongées — fiches solutions & catégories `300→3600`, accueil `1800→3600`, blog (liste + article) `300→1800`. → **~6-12× moins** de régénérations en arrière-plan. Sans impact de fraîcheur notable (les modifs admin revalident déjà à la volée via `revalidatePath` ; un nouvel avis se reflète sous 1h).
- **À suivre** : chez Vercel, dépassement = **mise en pause** (site hors ligne), pas un throttle → envisager **Pro** avant la campagne de rentrée (assurance anti-downtime). L'optimisation ISR garde la facture basse même en Pro.

---

## [2026-07-09] — Sitemap (nettoyage doublon) + nombre d'avis cliquable

### SEO — Sitemap : suppression du doublon `sitemap-v2.xml`
- Route `src/app/sitemap-v2.xml/route.ts` supprimée : le `/sitemap.xml` principal est robuste (ISR + repli `try/catch`, jamais de 5xx), le doublon (workaround 2026-06-07) n'a plus d'intérêt.
- Diagnostic GSC : « Impossible de récupérer » sur les 2 sitemaps avec « Dernière lecture » VIDE = échec unique à la soumission (mi-juin), jamais réessayé par Google. Serveur sain (200, XML valide, 234 URLs, canonique www propre). Action : re-soumettre `sitemap.xml` dans GSC. Non bloquant (pages indexées par crawl direct).

### UX / UI — Nombre d'avis cliquable sur les cartes solutions
- « N avis » affiché près de la note utilisateurs (home `RecommendedSoftware` + `SolutionList`), lien vers `#temoignages` de la fiche.
- Cartes : passage du `<Link>` global à un motif « lien étiré » sur le nom (`after:absolute inset-0`) pour permettre un 2e lien imbriqué valide (pas d'`<a>` dans `<a>`).
- `getNbNotesUtilisateurs` ([solutions.ts](src/lib/db/solutions.ts)) fiabilisé : lecture de la ligne `type='moyenne'` d'abord (1/solution → évite la troncature à 1000 lignes de `resultats`), repli sur le max des critères majeurs.

### TODO — Mises à jour
- Sitemap : diagnostic + action GSC consignés, route v2 retirée.
- Egress : recompression appliquée le 2026-07-08 (média −81 %, images −90 %) ; reste déploiement du patch upload + surveillance dashboard.

---

## [2026-07-08] — Egress Supabase (compression images) + synchro questionnaire ↔ criteres

### Infrastructure — Pipeline de compression des images Storage
- **Contexte** : mail Supabase (Fair Use Policy applicable au 6 août 2026) — le cached egress dépasse le quota Free (5 GB/mois). Cause : aucun pipeline d'images — ~170 `<img>` servent des originaux pleine résolution depuis le Storage, endpoint d'upload sans compression ni `cacheControl`.
- **Upload** ([route.ts](src/app/api/upload/route.ts)) : tout nouvel upload raster (JPEG/PNG/WebP) est redimensionné (≤1600px) + converti WebP q80 + `cacheControl` 1 an via `sharp`. GIF (logo animé email) et SVG intacts ; repli sur l'original si `sharp` échoue.
- **Recompression de l'existant** ([optimize-storage-images.ts](scripts/optimize-storage-images.ts)) : recompresse en WebP les images d'un bucket, ré-uploadées sous le même chemin (aucune URL à changer en base). Dry-run par défaut, `--execute` requis, backup binaire + `manifest.json` avant écriture. Audit BDD : 132 captures galerie (bucket `media`) = 1er poste d'egress.
- **Doc** : [docs/2026-07-08-optimisation-egress-supabase.md](docs/2026-07-08-optimisation-egress-supabase.md) (audit chiffré, bascule avatars stock → `public/`, arbitrage plan Pro).
- **Exécuté le 2026-07-08** : recompression appliquée — `media` −81 % (72,7→13,6 Mo, 235 objets), `images` −90 % (24→2,3 Mo, 75 objets), `avatars` déjà légers. URLs inchangées. Reste : déployer le patch upload (merge dev→main) pour compresser aussi les *nouveaux* uploads.

### TODO — Mises à jour
- Ajout : « Réduire le cached egress Supabase sous 5 GB avant le 6 août 2026 » (Mises à jour techniques).

### Admin — Synchro `questionnaire_questions` ↔ `criteres` (désynchro supprimée à la source)
- L'éditeur de questionnaires ([QuestionnaireEditor.tsx](src/components/admin/QuestionnaireEditor.tsx) → [questionnaires.ts](src/lib/actions/questionnaires.ts)) n'écrivait que `questionnaire_questions` ; la ligne jumelle `criteres` (`is_enfant`, pilote la moyenne de sous-critère + le « Comparatif détaillé par sous-critères ») devait être ajoutée à la main → risque d'orphelins.
- `createQuestion` / `updateQuestion` / `deleteQuestion` maintiennent désormais le jumeau automatiquement via le helper `resolveCritereTwin` (`id_categorie` via slug, `parent_id` = majeur canonique `type='note'`, `type` copié d'un frère de la catégorie). `deleteSection` supprime jumeaux **+ questions** (aucune FK cascade). `reorderQuestions` = no-op (les enfants n'ont pas d'`ordre`).
- Option A « libellé court » : nouvelle colonne `questionnaire_questions.nom_court` + input « Libellé court » dans l'éditeur (le comparatif affiche `criteres.nom_court`, repli sur la clé technique — cf [comparison.ts](src/lib/actions/comparison.ts)).
- Fix data : `tt_ecpf_remplacant` repassé `type=NULL` (le script e-CPF avait mis `detail`, incohérent avec la convention `NULL` de la télétransmission).
- Vérif : `tsc` OK + test d'intégration BDD **19/19** (create/update/delete, 0 orphelin maintenu). Plan : [docs/2026-07-08-plan-synchro-questionnaire-criteres.md](docs/2026-07-08-plan-synchro-questionnaire-criteres.md).

---

## [2026-07-07] — Question e-CPF « médecin junior » (télétransmission + logiciel médical)

### Feature — Question e-CPF pour remplaçants / internes
- Ajout d'une question évaluant la gestion de la carte **e-CPF** (Carte de Professionnel en Formation) pour un remplaçant/interne, dans 2 questionnaires : **Télétransmission** (clé `tt_ecpf_remplacant`, critère `fonctionnalites`) et **Logiciel médical** (clé `detail_ecpf_junior`, critère `interface`).
- Écriture dans les **deux** tables via [scripts/add-question-ecpf-junior.ts](scripts/add-question-ecpf-junior.ts) : `questionnaire_questions` (affichage du formulaire) **et** `criteres` (ligne jumelle `type=detail`, `parent_id`/`id_categorie` recopiés d'un sous-critère frère, pour la moyenne de sous-critère + « Comparatif détaillé par sous-critères »). INSERT pur, idempotent, backup JSON avant écriture.
- **Désynchro identifiée** : l'admin (`createQuestion`) n'écrit que `questionnaire_questions` → une question créée en admin compte dans son critère majeur + la note globale, mais n'a pas de moyenne de sous-critère isolée tant qu'on n'ajoute pas la ligne `criteres` à la main.

### TODO — Mises à jour
- Ajout (Nettoyage) : « Auditer le scoring des sous-critères sur toutes les catégories » + « Synchroniser `questionnaire_questions` ↔ `criteres` — supprimer la désynchro à la source ».
- Archivage (`/todo-clean`) des items terminés du 03/07 vers `TODO-archive.md`.

---

## [2026-07-05] — PSC : déblocage internes/CPF + signalement d'identité ciblé

### PSC — Débloquer l'inscription des internes/CPF sans spécialité (commit `da62810`, mergé main)
- Cause : les internes via **CPF** (et certains généralistes) n'ont pas de spécialité — ni parfois de mode d'exercice — dans le retour Pro Santé Connect. Ces champs, requis pour valider, étaient en **lecture seule** pour les comptes PSC → champ vide + verrouillé → bouton « Terminer » grisé à vie (idem édition profil).
- Fix (100 % côté formulaire) : spécialité / mode d'exercice **verrouillés uniquement si PSC les a fournis**, sinon éditables ([/completer-profil](src/app/completer-profil/page.tsx) **et** [/mon-compte/profil](src/app/mon-compte/profil/page.tsx) ; « Éditeur » exclu pour un compte PSC). Ajout de « Interne » à `SPECIALITES`.

### PSC — Signalement d'identité restreint aux champs verrouillés (commit `e22713e`, sur dev)
- Le modal « Une erreur ? » ([completer-profil](src/app/completer-profil/page.tsx)) ne propose plus que les champs **réellement fournis par PSC** (non modifiables). Un champ vide étant désormais éditable, il n'apparaît plus → fin des mails « spécialité vide » (l'utilisateur la renseigne). Le signalement reste dispo pour une vraie valeur PSC erronée.

### TODO — Mises à jour
- Item « bascule verifyOtp serveur » enrichi : mesure dev (7/7 post-déploiement, échantillon petit + métrique brouillée par base partagée dev/prod) + **checklist de tests avant merge** (persistance session, 6 flux PSC, fusion non migrée, **mobile prioritaire**).

---

## [2026-07-04] — Expéditeur email unique (EMAIL_SENDER)

### Infrastructure — Centralisation de l'expéditeur SendGrid
- Nouveau module [src/lib/email/sender.ts](src/lib/email/sender.ts) exportant `EMAIL_SENDER` (`{ email, name }`) : **source de vérité unique** du `from` de tous les envois SendGrid. `email` figé (expéditeur vérifié Sender Authentication — une adresse non vérifiée casse la délivrabilité) ; `name` surchargeable sans toucher au code via la variable d'env `EMAIL_FROM_NAME` (repli `100000medecins.org`).
- ~30 fichiers migrés (routes `send-*`, crons email, server actions) : suppression des `from: {...}` codés en dur → `from: EMAIL_SENDER`.

---

## [2026-07-03] — Citations en base + admin, radar utilisateurs, fix sticky, bascule session PSC, espace éditeur

### Feature — Citations éditables en base (admin + proposition médecin)
- Le carrousel de citations passe de la constante front à une table Supabase `citations` (statut `en_attente`/`publiee`/`refusee`, `propose_par`). Lecture publique via `getCitationsActives()` (service-role, ISR) avec fallback sur la constante si table vide/erreur. Seed initial [scripts/seed-citations.ts](scripts/seed-citations.ts) (37 citations).
- Admin [/admin/citations](src/app/admin/citations/page.tsx) : ajout, filtres (à modérer/publiées/refusées), publier/refuser, édition inline, suppression. Item + badge « à modérer » dans la sidebar admin.
- Proposition médecin : onglet « Une citation » sur [/mon-compte/proposer](src/app/mon-compte/proposer/citation/page.tsx) (texte requis + auteur facultatif) → `statut=en_attente`, notif admin + journal d'activité. Actions dans [src/lib/actions/citations.ts](src/lib/actions/citations.ts). GRANTs explicites + RLS, types régénérés.

### UX / UI — Radar, filtres, carrousel
- Radar comparatif ([ComparisonSection.tsx](src/components/solutions/detail/ComparisonSection.tsx)) : ouverture par défaut sur les notes utilisateurs (au lieu de la rédaction) sur toutes les fiches ; bouton « Rédaction » toujours dispo.
- Filtres catalogue ([SolutionFilters.tsx](src/components/solutions/SolutionFilters.tsx)) : accordéon (chevrons) conservé jusqu'à `md` au lieu de `sm` → fini le passage « liste déployée pleine largeur » en tablette.
- Carrousel citations : rotation ralentie de 8 s à 14 s.

### Feature — Navbar : bouton « Évaluer » contextuel
- Sur une fiche solution, « Évaluer » pointe vers l'évaluation de cette solution ; ailleurs, parcours générique. ([Navbar.tsx](src/components/layout/Navbar.tsx))

### Fix — Bandeau de tri sticky cassé sur les comparatifs
- Cause : `overflow-x: hidden` sur `<html>`/`<body>` ([layout.tsx](src/app/layout.tsx)) forçait `overflow-y` à `auto` → racine transformée en conteneur de défilement → tous les `position: sticky` neutralisés (pas seulement le bandeau de tri). Le layout n'était pas en cause.
- Fix : `overflow-x: hidden` → `overflow-x: clip` (coupe le débordement horizontal sans créer de scroll container). Restaure le sticky du bandeau de tri (et les autres sticky du site). Layout catalogue remis en flex (bandeau + liste dans la colonne haute).

### PSC — Établissement de session côté serveur (bascule verifyOtp)
- Mesure tranchée (table `psc_session_events`, entonnoir 105 handoffs réels du 28/06→03/07) : `verify_success` 82,9 %, `verify_error` 1,0 %, abandon silencieux 16,2 %. Le `verifyOtp` n'échoue quasiment jamais côté serveur → **piste A (correctif serveur) abandonnée**. La perte réelle est un abandon avant l'issue (contexte navigateur perdu au retour de l'app mobile PSC). Cf [docs/2026-06-16-diagnostic-emails-psc.md](docs/2026-06-16-diagnostic-emails-psc.md) §7.
- Bascule : le `verifyOtp` passe côté serveur dans [psc-callback/route.ts](src/app/api/auth/psc-callback/route.ts) (client SSR + adaptateur cookies, modèle `/auth/confirm`), redirection directe vers la destination — plus de roundtrip client `/auth/psc-session`. Appliqué aux flux standard + association. Objectif : récupérer les ~16 % d'abandons. **En test dev, non mergé en prod** ; validation par mesure post-merge (`verify_success` doit alors porter un `user_id`).

### Feature — Espace éditeur : upload de logo + lien communauté (commit `72906ae`)
- Upload de logo par fichier (composant [ImageUploadField.tsx](src/components/ui/ImageUploadField.tsx)) en plus du lien URL, côté espace éditeur et formulaires admin (Editeur/Solution/Partenaire).
- Lien vers la communauté de l'éditeur ([EditeurCommunautes.tsx](src/components/solutions/detail/EditeurCommunautes.tsx), `communauteTypeMeta.ts`), affiché sur fiche solution / page éditeur.

### UX / UI — Acronymes dans le questionnaire + notifications
- Le questionnaire d'évaluation ([solution/noter/[...slug]/page.tsx](src/app/solution/noter/[...slug]/page.tsx)) surligne désormais les acronymes du glossaire (titres de section/critère + questions) via `AcronymText`.
- Notifications : retrait de la mention « Plus d'informations prochainement » sous « Questionnaires de recherche » (feature publique) dans [mes-notifications](src/app/mon-compte/mes-notifications/page.tsx) et [gerer-notifications](src/app/gerer-notifications/GererNotificationsClient.tsx).

### TODO — Mises à jour
- Terminé : « Carrousel de citations — édition en admin (passage en base) » (table + admin CRUD/modération + proposition médecin livrés).
- Terminé (commit `72906ae`) : « Upload de logo (fichier) » + « Lien vers la communauté de l'éditeur ».
- PSC : piste A abandonnée (mesure) ; bascule verifyOtp serveur en test dev (vérifs post-merge notées).
- Ajouté : question « user-friendly médecins juniors avec e-CPF » (questionnaires).

---

## [2026-06-30] — Carrousel de citations aléatoires (catalogue)

### Feature — Carrousel de citations en tête du catalogue
- Réintroduction du système de citations aléatoires de l'ancien site Quasar, en tête de la page catalogue ([solutions/[idCategorie]/page.tsx](src/app/solutions/[idCategorie]/page.tsx), entre le hero et la liste). Composant [CitationCarousel.tsx](src/components/CitationCarousel.tsx) : tirage aléatoire au montage (sans mismatch SSR), auto-rotation 8 s, pause au survol, navigation aux flèches, respect de `prefers-reduced-motion`. Rendu volontairement discret (ligne italique estompée, sans carte). `/solutions` redirigeant vers la catégorie par défaut, le carrousel couvre de fait toutes les pages catalogue.
- Corpus en constante front [citations.ts](src/lib/constants/citations.ts) : 37 citations (36 issues de l'ancien front `ancien-site-frontend` + « Le prix s'oublie, la qualité reste » sans auteur). Vérifié : aucune citation en base Firebase (corpus hardcodé côté front à l'époque). Corpus + traçabilité dans [docs/2026-06-30-citations-ancien-site.md](docs/2026-06-30-citations-ancien-site.md).

### TODO — Mises à jour
- Archivés (→ TODO-archive.md) : redirections 404/SEO, finitions Télétransmission / Téléconsultation / Téléexpertise (vérifiées en base), DMARC `p=reject`.
- Ajouté : « Carrousel de citations — édition en admin (passage en base) » (v1 front livrée ; reste le CRUD admin via table Supabase, constante actuelle = seed).

---

## [2026-06-26] — Passe d'ergonomie mobile (accueil, blog, acronymes, catalogue, évaluation)

### UX / UI — Corrections d'affichage mobile
- **Accueil, boutons de catégories** ([RecommendedSoftware.tsx](src/components/sections/RecommendedSoftware.tsx)) : « IA Documentaires » passait sur 2 lignes. `whitespace-nowrap` + `px-3 sm:px-4` + `text-[13px] sm:text-sm` → libellés longs sur une seule ligne sur mobile, desktop inchangé.
- **Article de blog, fil d'Ariane** ([blog/[slug]/page.tsx](src/app/blog/[slug]/page.tsx)) : le titre complet de l'article était répété en dernier item du fil d'Ariane et se superposait au hero sur mobile. Suppression de cet item → le fil s'arrête sur la catégorie (Accueil › Blog › Actualités), tous cliquables, sur une ligne.
- **Catalogue, cartes solutions** ([SolutionList.tsx](src/components/solutions/SolutionList.tsx)) : noms longs type « Téléconsultation » coupés en plein milieu (« Téléconsultatio/n ») sur mobile. Plus de largeur utile (`gap-3`, `p-3`) + `hyphens-auto` (au lieu de `break-words`) + `text-sm sm:text-base` → le mot tient entier ; si vraiment trop étroit (≤320px), césure correcte « Télé-consultation » (page en `lang="fr"`). Desktop inchangé.
- **Évaluation, sélecteur de note** ([solution/noter/[...slug]/page.tsx](src/app/solution/noter/[...slug]/page.tsx)) : le label « Non concerné » débordait/était rogné quand NC était coché sur mobile. Conteneur en `flex-wrap`, étoiles `w-6 sm:w-7`, label `whitespace-nowrap` → tout reste visible (label sous les étoiles si besoin sur écran étroit). Desktop inchangé.

### Acronymes — Infobulle au clic/tap (commit `b61183d`)
- Nouveau composant [AcronymPopover.tsx](src/components/AcronymPopover.tsx) monté dans le layout racine : gestionnaire de clic unique par délégation, ciblant tous les `<abbr data-acronym>` (générés React via `AcronymText` ou injectés HTML via `injectAcronymsInHtml`). Le `title` natif (survol desktop) ne marchait pas sur tactile → tap affiche désormais une popover navy avec la définition + lien discret « Voir dans le glossaire → » (`/glossaire#SIGLE`). Ferme au clic ailleurs / scroll / resize / Échap.

### Fix — Spinner bloqué à la soumission d'évaluation (commit `8899ec5`)
- Le spinner restait affiché après l'envoi d'une évaluation.

---

## [2026-06-25] — DMARC `p=reject` (déploiement final email)

### Sécurité email — Passage de la politique DMARC à `reject`
- **Changement DNS** (Gandi, `_dmarc.100000medecins.org`) : `p=quarantine; pct=100` → **`p=reject`**, avec `sp=reject` et `np=reject` (verrouillage complet org + sous-domaines + domaines inexistants). Relaxed conservé (`adkim=r; aspf=r`) — indispensable pour l'alignement SPF de SendGrid via le sous-domaine `em1895`. Enregistrement final : `v=DMARC1; p=reject; sp=reject; np=reject; adkim=r; aspf=r; fo=0; rua=mailto:david.azerad@100000medecins.org`. Propagation vérifiée en live (DNS Google `8.8.8.8`).
- **Décision fondée sur les rapports agrégés (~18-24/06/2026)** : 5 rapports (Google ×3, Enterprise/Outlook.com ×2). 100 % du trafic légitime aligné DKIM **et** SPF — seules sources réelles : SendGrid (`s1` / `em1895`) et Gandi (`gm1`). Unique échec : 1 mail depuis `callibri.fr` usurpant `header_from=100000medecins.org` (DKIM+SPF fail), déjà quarantiné par Outlook → non lié à notre infra, exactement la cible de `reject`.
- **Aboutissement de la montée progressive** : `p=none` (2026-05-03) → `quarantine pct=10` → `pct=50` (2026-05-15) → `pct=100` (2026-06-04) → `reject` (2026-06-25). Item TODO « Déploiement final » clos.

---

## [2026-06-23] — Questionnaires télémédecine, maison-mère sur fiche éditeur, easter egg logo & confort admin

### Module — Questionnaires d'évaluation Téléconsultation & Téléexpertise (+ affichage détaillé)
- **Téléconsultation** : questionnaire déjà en BDD (3 sections / 18 questions, préfixe `tlc_*`) — confirmé et documenté ([docs/2026-06-09-teleconsultation-questionnaire.md](docs/2026-06-09-teleconsultation-questionnaire.md)).
- **Téléexpertise** : questionnaire créé (3 sections / 17 questions, préfixe `tle_*`), servi automatiquement par `getSectionsForSlug('teleexpertise')` ([docs/2026-06-22-teleexpertise-questionnaire.md](docs/2026-06-22-teleexpertise-questionnaire.md)). Aucune modif de code (lecture BDD).
- **Affichage « Comparatif détaillé » câblé pour les 3 catégories télémédecine** : les sous-questions vivaient seulement dans `questionnaire_questions` (notation), pas dans `criteres` (affichage par sous-critère). Insertion des sous-critères enfants (`is_enfant=true`, `parent_id` = critère majeur) dans `criteres` : `tt_*` (20), `tlc_*` (18), `tle_*` (17). `recalcResultatsPourSolution` les agrège désormais dans `resultats` → l'accordéon détaillé les affiche (comme logiciel métier / agendas / IA). Se peuple au 1ᵉʳ recalcul d'éval d'une solution.

### Feature — Maison-mère affichée sur la page éditeur publique (commit `f6f38d4`)
- Sur `/editeur/[slug]`, si l'éditeur a un `parent_id`, carte cliquable « Fait partie du groupe » vers la fiche de la maison-mère (à droite du texte en desktop, dessous en mobile). `getEditeurWithSolutions` récupère le parent (type `EditeurParent`) ; rendu dans `page.tsx`.

### UX / UI — Easter egg du logo (navbar)
- Survoler volontairement le logo affiche des messages par paliers cumulés (5 / 20 / 40 / 60 / 80 survols), compteur sans reset (remis à zéro au changement de page). Bulle auto-disparaissante dans `Navbar.tsx` ; keyframe `fadeIn` ajoutée au thème Tailwind. Desktop only (déclenché au survol).

### Admin — Conserver le filtre catégorie au retour (confort de saisie des fiches)
- Après validation (`updateSolution`) ou suppression depuis la liste (`deleteSolution`), retour sur `/admin/solutions?categorie=<catégorie de la solution>` (+ `scroll` sur la fiche éditée) au lieu de perdre le filtre → permet d'enchaîner les fiches d'une même catégorie.

### Infrastructure — Flag preview (commit `af94fc1`)
- Flag d'env pour afficher les catégories/solutions inactives en environnement de dev.

### TODO — Mises à jour
- Terminé : questionnaires Téléconsultation & Téléexpertise ; éditeurs orphelins (fiches Aatlantide + MEDEXT Group créées).
- Ajout : tester le parcours de notation des 3 catégories télémédecine quand tout est prêt.
- Archivés vers TODO-archive.md : migration changement d'email (HMAC), éditeurs orphelins.

---

## [2026-06-22] — Logo animé « frappe au clavier » (navbar au survol + GIF e-mail)

### UX / UI — Logo animé dans la navbar (au survol)
- Survol du logo → frappe en cascade (100 000 → Médecins → .org) + « clic » localisé par touche (seul le liseré de la touche concernée s'éclaircit via clone clippé `<use>` + `clip-path` ; les touches vides ne bougent pas). Au repos = logo identique à la marque.
- `src/components/ui/LogoAnime.tsx` (client) inline le SVG (un `<img>`/`<object>` ne reçoit pas le hover / casserait le lien cliquable) ; SVG embarqué dans `src/components/ui/logoAnimeSvg.ts` (régénéré depuis `public/logos/logo-anime-hero.svg`). `Navbar.tsx` : les 2 `<Image>` du logo remplacés par `<LogoAnime>`. Respecte `prefers-reduced-motion`.
- Sources : `public/logos/logo-anime.svg` (boucle, source du GIF) et `logo-anime-hero.svg` (survol, scopé `svg:hover`).

### Email — Logo d'en-tête animé (GIF)
- En-tête du master_layout : PNG statique → GIF animé **transparent rogné** (`logo-anime-transparent-trim.gif`, 480×289, lecture unique, 1ʳᵉ frame = logo complet pour le fallback Outlook). Le logo du **footer reste statique** (inchangé). GIF hébergé sur Supabase Storage (`images/logos/`).
- Génération `scripts/gen-logo-gif.mjs` (puppeteer fige l'animation frame par frame via Web Animations API, encodage `gifenc` ; options `--transparent --trim --loop=-1 --width --frames --matte`). Dép. dev `gifenc` ajoutée.
- Déploiement `scripts/upload-logo-gif.ts` (upload Storage) + `scripts/swap-master-layout-logo.ts` (remplace l'en-tête uniquement, backup auto, footer préservé). Appliqués en prod (BDD + storage).
- Signature Thunderbird : pointer l'`<img>` vers l'URL Storage du GIF.

---

## [2026-06-21] — Supervision admin : flux d'activité du site + digest hebdo

### Admin — Journal d'activité unifié (`activity_log`)

Nouveau flux de supervision pour l'admin : voir inscriptions, évaluations et modifications sensibles des éditeurs sans fouiller table par table. Doc de référence : [docs/2026-06-21-supervision-activite.md](docs/2026-06-21-supervision-activite.md).

- **Table `activity_log`** (append-only) : 1 ligne = 1 événement, avec diff `{ champ: { avant, apres } }`, gravité (`info`/`a_moderer`), `lu`. RLS activée **sans policy** (inaccessible hors `service_role`) ; `claude_readonly` en SELECT pour le MCP. `cible_id` en **text** (ids Firebase). GRANTs explicites (anticipation 2026-10-30).
- **Helper `logActivity()`** ([src/lib/activity/log.ts](src/lib/activity/log.ts)) : point d'entrée unique, **ne fait jamais échouer l'action métier** (erreur avalée). Catalogue `ACTIVITY_TYPES`.
- **12 événements branchés** sur les server actions : inscriptions email (`registerWithEmail`) + PSC (callback, création seule via `isNewUser`), évals publiée/en attente PSC (`submitEvaluation`, création seule) + à compléter (`saveDraftEvaluation`, 1re bascule), modifs éditeur fiche+solution (`admin-users.ts`, événement résumé en plus du `editeurs_edit_log` champ par champ existant), propositions, revendications, demandes de référencement, suppression & paramètre admin (`setSiteConfig`, si valeur change).
- **Page [/admin/activite](src/app/admin/activite/page.tsx)** : flux des 200 derniers, filtres (Tous / À modérer / Inscriptions / Évaluations / Modifs éditeur), non-lus surlignés, diff avant→après, bouton « Tout marquer comme lu » (`actions/activity.ts`). Badge non-lus intégré à `AdminBadges` (clé `activite`).
- **Digest hebdo** [/api/cron/digest-activite](src/app/api/cron/digest-activite/route.ts) : cron Vercel lundi 7h30, récap 7 jours → `david.azerad@100000medecins.org`. N'envoie rien si période vide. **Non gaté** par le kill-switch des relances (email interne admin, pas une relance utilisateur).

### UX / UI — Sidebar admin
- « Communautés » déplacée en **sous-page de « Solutions »** (retirée du niveau racine ; son badge remonte sur le parent).
- Nouvelle entrée « Activité » au-dessus de « Utilisateurs ».

### TODO — Mises à jour
- Implémenté : « Supervision admin — notifications d'activité du site » (cadré puis livré le 2026-06-21).

---

## [2026-06-20] — Changement d'email migré vers SendGrid (dernier flux natif Supabase éliminé)

### Email — Migration du changement d'adresse email vers un lien HMAC idempotent

Dernier flux email qui dépendait de Supabase natif (`auth.updateUser({ email })`), migré sur le modèle signup/reset. **Plus aucun email natif Supabase.**

- Token `src/lib/email/email-change-token.ts` : HMAC `sha256(EMAIL_SECRET, "email-change:uid:newEmail:iat")`, TTL 1h. Le **nouvel email est signé** → anti-rejeu (un lien valide ne peut pas être détourné vers une autre adresse).
- `requestEmailChange(newEmail)` (`src/lib/actions/user.ts`) : pré-check d'unicité + envoi du lien via SendGrid à la **nouvelle** adresse.
- `GET /confirmer-changement-email` : re-vérifie le HMAC → `admin.updateUserById({ email, email_confirm: true })` + **sync `public.users.email` ET `public.users.contact_email`** (les 3 alignés) + email de courtoisie à l'**ancienne** adresse. Au retour, le profil rafraîchit la session (nouvel email affiché sans reconnexion).
- ⚠️ Fix de suivi (même jour) : la v1 ne mettait pas à jour `contact_email` → pour les comptes PSC (qui priorisent `contact_email`), l'ancien email restait affiché et un faux champ « Email Pro Santé Connect » apparaissait. Corrigé : `contact_email` aligné + refresh session sur `?email_changed=1`.
- `profil/page.tsx` : `auth.updateUser` → `requestEmailChange`. Cancel/pending (hint `localStorage`) inchangés.
- 2 templates BDD : `confirmation_changement_email`, `notification_changement_email`. `SAMPLE_VARS` admin complétés. Commit `8e21784`.
- Doc : [docs/2026-04-27-email-architecture.md](docs/2026-04-27-email-architecture.md) — section « natifs Supabase = morts » + flux détaillé.

### UX / UI — Warning next/image (logo en-tête admin)
- `w-auto` déplacé de la className vers `style` inline (Next 16/Turbopack lit le style inline) → silence le warning aspect-ratio. Cosmétique, dev-only. Commit `2a622f2`.

### Infrastructure — WIP de l'autre poste committé (kakemono, design-system, fiche éditeur)
- `feat(print)` : route `src/app/print/kakemono-collage/` + scripts (`applique-cadre`, `export-kakemono-collage`, `generate-fond-png`) + dépendance `puppeteer`.
- `chore(design-system)` : aperçus HTML du design system pour la skill `/design-sync` (Claude Design).
- `fix(editeur)` : retrait du bloc « employés / ville » de la fiche éditeur publique.
- `.gitignore` étendu : `backups/`, `brand-templates/` (gros binaires Office), `docs/backup-*.json`.

### TODO — Mises à jour
- Barré : « Migrer le flux changement d'email vers SendGrid » (fait 2026-06-20).

---

## [2026-06-19] — Onboarding PSC allégé + signalement d'erreur d'identité

### UX / UI — `/completer-profil` : moins de friction pour les comptes PSC
- Mot de passe rendu **optionnel** (replié), **pseudo + avatar retirés** de l'écran (réglables dans `/mon-compte/profil`), **email toujours requis**. Cible le point de décrochage n°1 : ~85 % des comptes PSC s'arrêtaient sur cette page (vérifié en base : 104/122 inscrits PSC depuis le 25/05 non complétés).
- `completeProfile` (`src/lib/actions/user.ts`) : `is_complete=true` même sans mot de passe ; `pseudo`/`portrait` non écrasés s'ils ne sont pas fournis (spread conditionnel) ; re-signin post-submit seulement si un mot de passe est défini (sinon la session PSC reste valide).
- Sous-titre : « Vérifiez vos informations et indiquez juste votre email pour terminer. »
- Commits `711e46f` (allègement) + `2642675` (signalement), mergés `main` (`b33c9ac`, `0571806`).

### Feature — Signaler une erreur sur l'identité PSC (lecture seule)
- Lien **« Une erreur ? »** + modale sur `/completer-profil` (info concernée, message, email requis). Server action `signalerErreurIdentite` → email à `david.azerad@100000medecins.org` (reply-to = médecin), identité PSC récapitulée.
- **Option A (sans table)** : les champs PSC viennent de l'annuaire RPPS et ne sont pas modifiables → le signalement sert au triage manuel (correction de mapping côté site, surcharge admin, ou orientation vers l'Ordre).

### Diagnostic — Emails PSC synthétiques (doc)
- [docs/2026-06-16-diagnostic-emails-psc.md](docs/2026-06-16-diagnostic-emails-psc.md) : PSC production ne renvoie pas l'email des médecins (absent du RPPS) → repli `psc-{rpps}@psc.sante.fr` (~90 % des inscriptions récentes). Fix casse login (`checkEmailExists`/`signInWithEmail` normalisés) livré le 16/06.

---

## [2026-06-18] — Évaluations : comptabilisation dès les 5 critères principaux + fix étoiles par critère

Doc de référence mise à jour : [docs/2026-04-26-evaluation-scoring.md](docs/2026-04-26-evaluation-scoring.md) (§« Cycle de vie & comptabilisation »).

### Fix — Étoiles par critère affichées à moitié (carte témoignages)

Sur les fiches solution, les étoiles par critère (Interface, Fonctionnalités…) s'affichaient à ~2,5/5 alors que la note globale était correcte. Cause : `getAvisUtilisateursPaginated` ([src/lib/db/evaluations.ts](src/lib/db/evaluations.ts)) divisait les scores par 2 (heuristique legacy « ancien format 0-10 sauf clés `detail_*` »), ce qui touchait les évals au nouveau format à préfixe catégorie (`agenda_*`, sans `detail_`). Vérifié : 0 score et 0 moyenne > 5 sur 689 évals → la conversion 0-10→0-5 est complète, la division par 2 était du code mort nuisible. Supprimée (scores **et** moyenne).

### Fix — Incohérence du nombre d'avis (carte comparatif vs témoignages) + comptabilisation « 5 critères principaux = valide »

Constat : carte comparatif « 9 avis » vs « Témoignages (8) » pour une même solution. Cause racine : la colonne `evaluations.statut` a pour **DEFAULT `'publiee'`** ; `saveDraftEvaluation` insère les brouillons **sans statut** → publiés d'emblée, mais sans `moyenne_utilisateur` ni `last_date_note`. Ces brouillons étaient comptés dans `nb_notes` (carte, filtre `statut='publiee'`) mais exclus de la note et des témoignages.

**Décision produit** : remplir les **5 critères principaux** = condition minimale pour valider une note → elle **doit compter**, même si l'utilisateur ferme le navigateur avant de finaliser les sous-critères. Côté son compte, elle apparaît « Note comptée — à compléter ».

- **`saveDraftEvaluation`** ([evaluation.ts](src/lib/actions/evaluation.ts)) : dès que les 5 principaux sont présents (> 0), pose `moyenne_utilisateur` (moyenne des 5, base 5) + `last_date_note`, passe `solutions_utilisees.statut_evaluation` à **`'aCompleter'`**, et déclenche `recalcResultatsPourSolution`.
- **`recalcResultatsPourSolution`** : filtre désormais sur `statut='publiee'` **ET `moyenne_utilisateur IS NOT NULL`** → les brouillons partiels (< 5 principaux) ne polluent plus `nb_notes`/les moyennes.
- **« Mes évaluations »** : statut `aCompleter` → libellé « Note comptée — à compléter » (le bouton « Compléter mon évaluation » existait déjà via `getEvaluationCompletionMap`).
- **Backfill** des évals « page 1 remplie, jamais finalisées » (`scripts/backfill-evals-aCompleter.ts`, dry-run + backup) : 3 évals valides sur 2 solutions (Weda ×2, MadeForMed) ré-alignées (moyenne + last_date_note + `aCompleter`). 4 autres orphelines écartées (un critère principal à 0 → réellement incomplètes). Recalc déclenché via `POST /api/admin/recalc-solution`.

---

## [2026-06-16] — Maison-mère (groupes d'éditeurs) + recherche sur la liste admin éditeurs

### Feature — Un compte éditeur peut gérer plusieurs marques via une maison-mère (`editeurs.parent_id`)

Besoin : une personne chez Equasens souhaite gérer les solutions de toutes les marques rachetées (Medistory, Prokov, Medilink, ICT Solutions…) depuis un seul compte. Or le lien compte ↔ éditeur était strictement 1→1 (`users.editeur_id` scalaire). Choix retenu : **Option A — notion de maison-mère** (hiérarchie d'éditeurs), plutôt qu'une table de jonction many-to-many (plus lourde) ou des comptes multiples.

- **Migration BDD** : nouvelle colonne `editeurs.parent_id text NULL REFERENCES editeurs(id) ON DELETE SET NULL` + index `idx_editeurs_parent_id`. **Type `text`** (et non `uuid`) car `editeurs.id` est un `text` sur ce projet. Types Supabase régénérés.
- **`src/lib/actions/admin-users.ts`** :
  - `getEditeurDataForUser` : après le fetch du parent, récupère les filiales (`editeurs.parent_id = parent.id`) et agrège les solutions du parent **+ de toutes ses filiales** (`.in('id_editeur', editeurIds)`). Renvoie aussi `filiales` pour l'affichage. La solutions query inclut désormais `id_editeur`.
  - `assertEditeurAccessToSolution` : autorise le save des solutions du parent **et** des filiales (sécurité alignée sur l'agrégation).
- **`src/app/mon-compte/mon-espace-editeur/page.tsx`** : badge de marque (`Building2`) sur chaque carte solution quand l'éditeur a des filiales (multi-marque), pour distinguer à quelle marque chaque solution est rattachée.
- **Admin** : nouveau sélecteur **« Maison-mère (groupe) »** sur la fiche éditeur (`EditeurForm.tsx` + threading via `EditeurWithSearch.tsx`, options = tous les autres éditeurs fournies par `modifier/page.tsx`). `createEditeur`/`updateEditeur` persistent `parent_id`.
- **Procédure** : créer/avoir un éditeur Equasens → définir `parent_id = Equasens` sur chaque marque → rattacher le compte de la personne à Equasens (`users.editeur_id`) → son espace éditeur liste les solutions des 4 marques.

### Feature — Édition des pages éditeur des filiales depuis l'espace maison-mère

Extension de la maison-mère (livrée dans la foulée le même jour) : le compte rattaché au parent peut éditer la **page éditeur** de chaque filiale, pas seulement celle du parent.

- **`src/lib/actions/admin-users.ts`** : `getEditeurDataForUser` remonte les champs éditables complets des filiales (logo, website, mot_editeur, localisation…). `updateEditeurByUser(userId, editeurId, fields)` prend désormais un `editeurId` explicite et **vérifie l'autorisation** (cible = éditeur du user OU une de ses filiales, sinon `Éditeur non autorisé`). Audit log avec le bon `id_cible`.
- **`src/app/mon-compte/mon-espace-editeur/page.tsx`** : onglet « Page éditeur » avec un sélecteur de marque en pastilles (parent badgé « maison-mère » + filiales), affiché uniquement s'il y a des filiales. `EditeurInfoCard` re-monté par `key` au changement de marque, `onSaved` met à jour la bonne fiche en état.

### Fix — Connexion par email cassée pour les casses différentes (+ diagnostic emails PSC)

Investigation suite au constat de comptes `psc-…@psc.sante.fr` sans email réel + impossibilité de se connecter par email pour un compte pourtant présent. Détail complet dans [docs/2026-06-16-diagnostic-emails-psc.md](docs/2026-06-16-diagnostic-emails-psc.md).

- **Cause emails synthétiques** : PSC **production** (live depuis le 25/05) ne renvoie pas l'email des médecins (absent de l'annuaire RPPS) → repli `psc-{rpps}@psc.sante.fr`. ~90 % des inscriptions récentes, 89 comptes sans aucun email réel. Ce ne sont pas des inscriptions ratées : auth PSC OK, mais décrochage massif à `/completer-profil` (email + mot de passe imposés → 13/102 seulement complètent).
- **Bug corrigé** : `check_auth_email_exists` fait un match exact sensible à la casse ; la page connexion passait l'email non normalisé → faux « Aucun compte trouvé » + redirection inscription pour toute casse différente. Correctif sans DDL (`auth.users.email` déjà en minuscules) : `checkEmailExists` (`src/lib/actions/user.ts`) et `signInWithEmail` (`src/components/providers/AuthProvider.tsx`) normalisent en `trim().toLowerCase()`.
- **Pistes restantes non implémentées** (cf doc) : rendre le mot de passe optionnel à `/completer-profil` pour les PSC, afficher `contact_email` à côté de `email` dans l'admin utilisateurs.

### Admin — Recherche + filtre sur la page liste éditeurs

`/admin/editeurs` (60+ fiches) n'avait aucun filtre. Ajout d'une recherche calquée sur la liste solutions.

- **Nouveau composant client** `src/components/admin/AdminEditeursTable.tsx` : barre de recherche (nom, nom commercial, ville, site web) + bouton-filtre **« À compléter »** (fiches sans logo/description/site) avec compteur, + compteur « X / N éditeurs » quand un filtre est actif.
- **`src/app/admin/editeurs/page.tsx`** : tableau inline extrait vers ce composant. Onglet « Demandes » et fetch service-role inchangés.
- À noter : `EditeurWithSearch.tsx` (recherche IA d'enrichissement dans le formulaire) n'a aucun rapport — le nom prêtait à confusion.

### Divers
- Fil de l'eau : 2 apostrophes non échappées corrigées dans `EditeurForm.tsx` (`react/no-unescaped-entities`).
- `tsc --noEmit` : exit 0. Aucune nouvelle erreur lint.
---

## [2026-06-15] — SEO : robustesse sitemap (5xx) + 404 résiduelles Search Console

Suite à 2 emails Google Search Console (échec validation « Introuvable 404 » + nouveau motif « Erreur serveur 5xx ») et au statut collant « Impossible de récupérer le sitemap » sur `/sitemap.xml` ET `/sitemap-v2.xml`.

### Diagnostic (vérifié live, pas sur mémoire)

- Les 2 sitemaps répondent **200, XML valide, 139 URLs, < 0,5 s** au moment du diag. Le statut Search Console était soit du cache négatif collant (depuis le 27/05), soit des 5xx intermittents.
- **Cause racine probable du « impossible à récupérer » + « 5xx »** : `src/app/sitemap.ts` était en `force-dynamic` → interrogeait Supabase à **chaque** hit Googlebot. Un cold-start / hoquet BDD = route 5xx, que Google journalise comme « Impossible de récupérer le sitemap ».
- Les 3 URLs 404 du rapport (toutes redirigées 308 mais aboutissant en 404) :
  - `…/logiciels-metiers/Odaiji/evaluations` → 404 car la **sous-page `/evaluations` ne normalisait pas la casse** (la page solution parente le fait, pas elle). `Odaiji` majuscule (propagé par le redirect wildcard `logiciels-metiers/:slug*`) → introuvable.
  - `…/logiciels-metiers/www.weda.fr` → 404 : slug zombie pré-migration (URL brute comme firebaseId). Vrai slug = `weda`.
  - `…/logiciels-metiers/Medaplix` → 404 **légitime** : Medaplix désactivée volontairement (absente du sitemap/BDD active). Pas d'action — Google la déréférencera seul.
  - `/index.html` → 404 : fichier racine Firebase, n'a jamais existé en Next.js.

### Correctifs

- **`src/app/sitemap.ts`** : `force-dynamic` → **`revalidate = 3600`** (ISR caché 1 h). Pages statiques calculées hors BDD et **`try/catch`** autour du fetch Supabase → en cas d'erreur BDD, repli sur les pages statiques au lieu d'un 5xx. Garantit que Googlebot ne tombe **jamais** sur un sitemap en erreur serveur.
- **`src/app/sitemap-v2.xml/route.ts`** (casseur de cache négatif créé le 07/06, distinct de l'ancien `sitemap_v2.xml` underscore) : aligné sur le même cache ISR (`revalidate = 3600`, `Cache-Control: max-age=3600`). Hérite déjà du repli try/catch via `sitemapGenerator()`.
- **`src/app/solutions/[idCategorie]/[idSolution]/evaluations/page.tsx`** : ajout de la **normalisation de casse** (redirect 308 CamelCase → minuscule, suffixe `/evaluations` préservé) — même logique que la page solution. Corrige `Odaiji/evaluations` et tous les cas futurs.
- **`next.config.mjs`** : 2 redirections 301 ajoutées :
  - `/solutions/logiciel-medical/www.weda.fr` → `…/weda` (le wildcard `logiciels-metiers` y mène via une 2e redirection).
  - `/index.html` → `/`.

### Action côté Google (manuelle, après déploiement)

- Relancer la validation du rapport « Introuvable (404) » une fois déployé (Odaiji/evaluations, www.weda.fr, index.html corrigés ; Medaplix restera en 404 légitime).
- Exporter les **2 URLs exactes** du motif « Erreur serveur (5xx) » pour confirmer que c'était bien le sitemap (non présentes dans les CSV fournis).
- Sitemaps : garder les 2 soumis tant que `/sitemap.xml` n'est pas repassé en « Réussite » ; v2 pourra être retiré ensuite.

---

## [2026-06-13] — Clôture du chantier meta title SEO : 31 `nom_seo` remplis

Fin du chantier ouvert le 2026-06-11. Les 31 solutions dont le nom complet débordait des 60 caractères du `<title>` ont leur champ `solutions.nom_seo` rempli manuellement via le filtre admin « Nom SEO à fixer ». Compteur ramené à **0** côté admin.

- Aucun changement de code. Travail éditorial pur dans `/admin/solutions` (ouverture fiche par fiche, saisie du nom court, sauvegarde — auto-recompute du `meta.title` côté server action).
- Pas d'action Google nécessaire (sitemap inchangé, recrawl passif sous 1-2 semaines).
- Item TODO URGENT archivé.

---

## [2026-06-12] — Bug fix cartes éditeur + nouveau pattern meta title SEO « Les avis de vos confrères sur … »

### Fix — Cartes solutions sur fiche éditeur affichaient « Pas encore noté » à tort

`/editeur/[slug]` listait toutes les solutions sans note alors que les évaluations existaient en BDD.

- **Cause** : `getEditeurWithSolutions()` faisait `select('*, categorie:categories!inner(*)')` sans calculer les agrégats de notes. Le composant `SolutionList` attend `noteRedacBase5`, `noteUtilisateursBase5`, `nbNotesUtilisateurs` enrichis sur chaque solution (comme le fait la page comparatif catégorie) → `displayNote = null` → fallback « Pas encore noté ».
- **Fix** :
  - `src/lib/db/editeurs.ts` : après le fetch solutions, appel parallèle à `getNotesGlobalesRedac`, `getNotesUtilisateursGlobales`, `getNbNotesUtilisateurs` + map enrichi sur chaque solution.
  - `src/app/editeur/[slug]/page.tsx` : passe `tri="note_utilisateurs"` et `displayPrixFront` à `<SolutionList>` — alignement total avec le rendu du comparatif catégorie.

### SEO — Nouveau pattern meta title (`Les avis de vos confrères sur … - 100 000 Médecins`)

Bascule de l'ancien pattern `<nom> — Avis médecins | <catégorie>` vers `Les avis de vos confrères sur <nom> - 100 000 Médecins` sur toutes les fiches solutions. Décision validée avec Ben : sur l'ancien site ce pattern performait mieux (CTR moderne > position-weighting brut, match longue traîne « avis confrères X », brand signal en fin de title).

- **Helper unique** `src/lib/seo/title.ts` (`buildSolutionSeoTitle`) — source de vérité importée par l'API admin, le script standalone, le fallback runtime et le server action.
- **Nouvelle colonne BDD** `solutions.nom_seo TEXT NULL` : nom court à injecter quand le nom complet déborde des 60 caractères (ex. `HelloDoc Assistant` → `HelloDoc`). Logique : `nom_seo ?? nom`. Types Supabase régénérés.
- **API admin** `src/app/api/admin/generer-seo/route.ts` : title déterministe via helper (plus d'appel LLM, gain coût + prédictibilité), LLM réservé à la description. Renvoie 400 avec message clair si overflow.
- **Fallback runtime** `src/app/solutions/[idCategorie]/[idSolution]/page.tsx` : utilise aussi le helper quand `meta.title` est null.
- **Script standalone** `scripts/regenerate-seo-non-lgc.mjs` : aligné sur le helper, liste les solutions en overflow en fin de run.
- **Server action** `src/lib/actions/admin.ts` : enregistre `nom_seo` au save. **Auto-recompute** de `meta.title` quand le title submitted suit un pattern auto-généré (actuel ou legacy `— Avis médecins | …`) → remplir `nom_seo` et sauver suffit, pas besoin de cliquer « Générer SEO » ni de relancer le script.
- **Form admin** `src/components/admin/SolutionForm.tsx` : champ « Nom court pour SEO (optionnel) » sous le nom, aperçu live du `<title>` final + avertissement rose en cas d'overflow.
- **Liste admin** `src/components/admin/AdminSolutionsTable.tsx` : filtre bouton « Nom SEO à fixer » avec compteur, badge `⚠️ Nom SEO` inline à côté des noms en overflow.
- **Migration de masse** `scripts/migrate-meta-title-pattern.ts` (idempotent, dry-run par défaut, backup JSON auto avant écriture). **65 / 96 solutions** migrées au nouveau pattern ce soir, 31 restantes en overflow à traiter manuellement via le filtre admin.
- **Pas d'action côté Google** : le sitemap.xml ne contient pas de `<title>`, rien à resoumettre. Recrawl passif sous 1-2 semaines.

### TODO — Mises à jour
- ✅ Bug cartes solutions sur fiche éditeur : corrigé.
- 🔄 Pattern meta title SEO : plomberie + migration de masse livrées, reste 31 `nom_seo` à remplir manuellement (suivi dans TODO URGENT). *(clôturé le 2026-06-13 — cf entrée du jour)*

---

## [2026-06-06] — Migration xlsx → exceljs : vulnérabilité high éliminée

### Sécurité — Désinstallation de `xlsx` et `xlsx-js-style`

`xlsx` était la dernière dépendance restante avec une vulnérabilité high (Prototype Pollution + ReDoS, no fix sur npm). Migration vers `exceljs` qui n'a pas de vulnérabilité high connue.

- **`npm audit`** : `12 moderate + 1 high` → `12 moderate + 0 high` (les 12 moderate restantes sont toutes dans la chaîne `firebase-admin`, partiront avec le cordon Firebase).
- **Nouveau helper** `scripts/lib/excel-helper.ts` : encapsule l'API exceljs avec une signature compatible avec les anciens usages xlsx (`readExcelAsRows`, `createWorkbook`, `addSheetFromJson`, `writeWorkbook`). Permet de minimiser la diff côté scripts appelants.
- **4 scripts migrés** :
  - `scripts/import-agendas.ts`, `scripts/import-ia-documentaires.ts`, `scripts/import-ia-scribes.ts` : lecture Excel + détection en-têtes + mapping colonnes déplacés dans `main()` car `exceljs` est async (contrairement à `xlsx` qui était sync).
  - `scripts/export-mapping-firebase-supabase.ts` : migration triviale (déjà dans `main()` async).
- **1 script désactivé** : `scripts/export-catalogue-editeurs.ts` utilisait `xlsx-js-style` pour du styling (gras, couleurs, fusions de cellules). Migration vers exceljs plus délicate (API styling très différente) et pas réutilisée en pratique selon David → désactivé proprement avec instructions de réactivation en en-tête. `xlsx-js-style` aussi désinstallé.

### TODO — Mises à jour
- ✅ Vulnérabilité `xlsx` : éliminée (cf section Sécurité ci-dessus).

---

## [2026-06-04] — Toggle modale tooltip + toggle contacts commerciaux + module tarification + DMARC 100% + brouillon Téléexpertise

### Admin — Toggle « Afficher la modale détaillée » dans la tooltip note globale

Permet de désactiver la modale détaillée au clic sur l'icône ⓘ à côté de la note globale d'une fiche solution. Utile quand le texte court suffit et qu'on ne veut pas ouvrir une modale supplémentaire.

- **`src/lib/db/tooltips.ts`** : interface `NoteGlobaleTooltip` étendue avec `modale_active: boolean`. Validation rétrocompat : si le champ est absent du JSON existant en BDD (fiches d'avant le 2026-06-04), défaut = `true` → comportement inchangé.
- **`src/components/admin/TooltipNoteGlobaleForm.tsx`** : nouveau toggle stylisé à droite du titre « Modale détaillée (au clic) ». Champs titre+corps disabled et grisés quand OFF.
- **`src/lib/actions/admin.ts`** (`updateNoteGlobaleTooltip`) : lit la checkbox `modale_active`, validation conditionnelle (titre/corps obligatoires uniquement si modale activée).
- **`src/components/solutions/detail/NoteGlobaleTooltip.tsx`** : si `modale_active === false` → clic sur l'icône toggle le popover (utile sur mobile où il n'y a pas de hover), suppression du lien « En savoir plus » dans le popover, modale jamais rendue.

### Admin — Toggle « Afficher les contacts commerciaux des éditeurs » (défaut OFF)

Beaucoup de coordonnées commerciales en BDD sont incorrectes ou inappropriées. Masquage global du sous-bloc commercial (demande de démo/devis) sur toutes les fiches solutions, sans toucher aux données (réversible en 1 clic).

- **`src/lib/db/settings.ts`** : nouveau type `'display_contacts_commerciaux'` + helper `getDisplayContactsCommerciaux()` (défaut `false`).
- **`src/lib/actions/admin.ts`** : server action `setDisplayContactsCommerciaux(value)`, revalide `/solutions` au layout.
- **`src/components/admin/ParametresClient.tsx`** : 2ᵉ bloc toggle dans `/admin/parametres` (icône Briefcase + texte explicatif sur le pourquoi du défaut OFF).
- **`src/components/solutions/detail/SupportSection.tsx`** : nouvelle prop `displayCommercial`. Le bloc « Contacts commerciaux » n'est rendu que si toggle ON ET coordonnées renseignées. Le bloc « Contacts support » (SAV) reste toujours affiché si renseigné.
- **`src/components/solutions/detail/SolutionHero.tsx`** : prop miroir + logique d'ancre `Contacts utiles` qui disparaît du menu si seules des coordonnées commerciales sont renseignées (évite une ancre pointant vers une section vide).
- **`src/components/solutions/SolutionDetailPage.tsx`** et **`src/app/solutions/[idCategorie]/[idSolution]/page.tsx`** : fetch en parallèle et propagation de la valeur.

### Feature — Module tarification + page admin paramètres

Nouveau module pour afficher les prix des solutions sur les fiches et listings, avec un panneau admin pour activer/configurer cet affichage.

- **Nouveaux fichiers** :
  - `src/lib/prix.ts` — utilitaires de calcul (formatage, conversion, plage de prix)
  - `src/lib/db/settings.ts` — helpers d'accès key/value pour les paramètres globaux (table `app_settings`)
  - `src/components/solutions/PriceTag.tsx` — composant prix dans les listings
  - `src/components/solutions/detail/TarificationCard.tsx` — carte tarification sur fiche solution
  - `src/components/admin/ParametresClient.tsx` — UI admin des paramètres
  - `src/app/admin/parametres/page.tsx` — nouvelle route admin
- **Modifs intégration** :
  - `src/components/admin/AdminSolutionsTable.tsx` : colonne prix dans le listing admin (+109/-25)
  - `src/components/admin/AdminSidebar.tsx` : lien « Paramètres » dans la sidebar
  - `src/components/solutions/SolutionList.tsx`, `SolutionSortBar.tsx` : affichage et tri par prix
  - `src/components/solutions/SolutionDetailPage.tsx` : intégration `TarificationCard` sur fiche
  - Pages `/solutions/[idCategorie]/[idSolution]/page.tsx`, `/solutions/[idCategorie]/page.tsx`, `/mon-compte/mon-espace-editeur/page.tsx` : fetch et passage des données prix
- **Types** : `src/types/database.ts` régénéré (+101 lignes — table `app_settings` + colonnes prix).

### Sécurité — DMARC : passage de `pct=50` à `pct=100`

Analyse des rapports DMARC du 26 au 30/05 : 7 mails sur 5 jours, 100 % DKIM/SPF aligné, seulement Gandi (selector `gm1`) + SendGrid (selector `s1` via sous-domaine `em1895.100000medecins.org`), aucune source inconnue. Cohérent avec les 3 semaines précédentes à `pct=50`.

- Passage du DNS `_dmarc.100000medecins.org` chez Gandi : `p=quarantine; pct=50` → `p=quarantine; pct=100`.
- Étape finale (`p=reject`) prévue ~2026-06-25 à 2026-07-02 après 2-3 semaines à `pct=100` clean.

### Module — Catégorie Téléexpertise (préparation seeding)

- Nouveau document de travail `docs/2026-06-04-teleexpertise-import.md` (237 lignes) : mapping de 10 solutions du CSV `Comparatif_teleexpertise_medecins_2026.csv` vers la future catégorie `teleexpertise` (à créer). Inclut grille de tags (4 séparateurs + 17 toggles), sites web devinés à valider, décisions sur les prix nuls. Seeding effectif à faire dans une session dédiée.

### Infrastructure
- `.gitignore` : exclusion de `*.ts.new` (sortie temporaire de `npx supabase gen types`).

### TODO — Mises à jour
- Ajout : retravailler le texte de la modale d'information à côté de la note globale (texte actuel à revoir).
- ✅ DMARC `pct=50` → `pct=100` (validé par analyse rapports clean).

---

## [2026-06-01] — Refonte design system emails : logo 3 lignes + label BDD + migration de 10 templates

### Email — Nouveau master_layout avec logo 3 lignes débordant + slot label

- **Nouveau master_layout** : logo 3 lignes (`logo-principal-couleur-trimmed.png`, 140px) débordant en haut à gauche via `margin-bottom:-50px`, label de la catégorie en blanc à droite (aligné en bas du logo), spacer de 60px au-dessus du contenu de la carte blanche, footer simple (logo 110px + lien `Gérer mes notifications`).
- **Sauvegarde** du master_layout d'avril dans `email_templates.master_layout_backup_2026_05_31` (rollback possible via `UPDATE master_layout SET contenu_html = (SELECT contenu_html FROM master_layout_backup_2026_05_31)`).
- **Nouveau bac à sable** dans `/admin/emails` → onglet « Template email » : 2ᵉ bloc « 🧪 Master layout de test » qui édite `master_layout_test` (clone initial du master_layout). Les envois de test depuis ce bloc utilisent `master_layout_test` + un contenu de démo (`bac_a_sable`), sans toucher au layout de production.

### Email — Schéma : colonne `label` + injection dans le layout via `{{label}}`

- **`ALTER TABLE email_templates ADD COLUMN label TEXT`** : chaque template déclare son label court (ex. "Fusion de comptes", "Votre avis a 1 an") une seule fois en BDD.
- **`buildEmail()`** modifié : lit `template.label`, substitue `{{label}}` dans le layout. Évite la duplication des labels dans chaque template HTML.
- **Signature étendue** : `buildEmail(templateId, vars, siteUrl, layoutId)` — le `layoutId` par défaut est `master_layout`, peut être surchargé pour le bac à sable.
- **Fallback `lien_desabonnement`** : si pas passé en vars, automatiquement remplacé par `${siteUrl}/mon-compte/mes-notifications` (évite que `{{lien_desabonnement}}` apparaisse littéralement dans les mails qui n'ont pas de désabo).

### Email — Migration de 10 templates de full-HTML vers fragment `<tr><td>` + master_layout

Cause : 10 templates contenaient leur propre `<!doctype>`, `<body>`, fond, logo header et footer — la modif du master_layout n'avait aucun effet sur eux. Pattern hérité d'une migration progressive jamais finie.

- **Templates migrés** : `relance_1an`, `relance_3mois`, `relance_incomplet`, `relance_psc`, `verification_psc`, `suppression_compte`, `etude_clinique`, `questionnaire_recherche`, `infos_mensuels` (9). Chacun ne garde que le contenu intérieur de la carte sous forme `<tr><td>...</td></tr>`, et déclare son label en BDD.
- **`lancement_syndicat` non migré** : cas particulier avec en-tête tripartite (logo 100K + cœur + logo syndicat dynamique), garde son full-HTML.
- **4 templates déjà au format fragment avant la session** : `fusion_comptes`, `reinitialisation_mot_de_passe`, `lancement`, `confirmation_inscription` — labels posés en BDD.
- **Backup** : 10 lignes `*_backup_2026_05_31` créées en BDD avant migration.

### Admin — Ajout de 4 templates manquants dans `/admin/emails`

- `confirmation_inscription` (mail envoyé à l'inscription par email avec lien HMAC), `relance_incomplet`, `relance_psc`, `infos_mensuels` (newsletter mensuelle, encore en placeholder) — désormais éditables et testables depuis l'admin via les boutons « Envoyer un test ».
- SAMPLE_VARS ajoutés dans `/api/admin/test-email/route.ts` pour ces templates.

### TODO — Mises à jour
- ✅ Tooltip mobile testé OK (déjà acté).
- ✅ Logo condensé sur l'index — couvert par le logo 3 lignes débordant de la navbar.
- ✅ Note résiduelle bascule prod (legacy noindex) — pas d'action restante, retiré du TODO.
- Ajout : retravailler `lancement_syndicat` plus tard pour le faire passer dans le master_layout avec un slot logo dynamique.

---

## [2026-05-31] — Logo navbar 3 lignes + cleanup fallbacks hardcodés pages statiques

### UX / UI — Logo navbar 3 lignes

- Remplacement du logo horizontal desktop (`logo-secondaire-couleur-trimmed.png`) et de l'ancien logo mobile 44px par **un seul logo 3 lignes** (`logo-principal-couleur.svg`, le même que le footer).
- **Desktop ≥ 1150px** : logo 120px, débordant sous la navbar (qui reste à 72px) via `self-start` + cellule grid 72px + `z-10`.
- **Mobile < 1150px** : logo 80px, centré verticalement, `translateY(-1px)` pour ajustement visuel, `pl-0` (collé au bord gauche).
- Constantes `LOGO_HEIGHT_DESKTOP` / `LOGO_HEIGHT_MOBILE` en haut du composant pour ajustement futur en 1 ligne.
- Col droite (loupe + Évaluer + burger + CTAs) `translateY(-2px)` pour corriger le centrage perçu.
- **Pourquoi déborder** : ~40 fichiers dépendent du `72px` de la navbar (offset top, sticky, padding-top des `<main>`). Changer cette hauteur aurait été un chantier transversal lourd.

### Nettoyage — Suppression des fallbacks hardcodés sur pages statiques (cf TODO 2026-05-29)

Suite à l'incident GRANT du 2026-05-29 (pages BDD pourries pendant 2 mois à cause de `try{} catch{}` vides), suppression du pattern dans les pages statiques :

- **`src/app/(static)/cgu/page.tsx`** : suppression du fallback hardcodé (245 lignes), seule la BDD est lue. Commentaire décision en tête.
- **`src/app/(static)/rgpd/page.tsx`** : suppression du fallback hardcodé (300 lignes).
- **`src/app/(static)/transparence/page.tsx`** : suppression du fallback hardcodé (223 lignes).
- **`src/app/(static)/error.tsx`** (nouveau) : page d'erreur dédiée aux pages statiques (« Contenu temporairement indisponible » + bouton Réessayer + ref d'erreur Next.js). Couvre tous les `(static)/*`.

### TODO — Mises à jour
- ✅ Try/catch silencieux : nettoyé sur cgu/rgpd/transparence (les autres pages BDD restent à faire).
- ✅ Tooltip note globale — testé OK sur mobile.
- Ajout : mettre le logo 3 lignes dans les templates emails (vérifier le rendu et changer le template).

---

## [2026-05-30] — Tooltip note globale + slugs éditeurs + référencement éditeurs + fixes divers

### Feature — Tooltip explicative "Note globale" sur les fiches solutions

Suite à un signalement utilisateur (note site ≠ moyenne arithmétique des avis affichés), ajout d'une tooltip pédagogique éditable depuis l'admin.

- **Nouveau composant** `NoteGlobaleTooltip.tsx` : icône ⓘ à côté de la note utilisateurs sur chaque fiche, popover navy au survol (texte court différent selon `is_firebase_legacy`), modale détaillée au clic.
- **Stockage BDD** : `pages_statiques` slug=`tooltip-note-globale`, contenu JSON 4 champs (`tooltip_court_legacy`, `tooltip_court_standard`, `tooltip_long_titre`, `tooltip_long_corps`).
- **Admin** : nouveau form dédié `TooltipNoteGlobaleForm` + routage conditionnel dans `/admin/pages/[id]/modifier` (les autres pages gardent `BlogForm`).
- **Helper** `getNoteGlobaleTooltip()` dans `src/lib/db/tooltips.ts` — pas de fallback silencieux (cause de bugs cachés cf 2026-05-29 sur pages_statiques) : logs explicites + `null` si erreur.
- **Bugs corrigés dans la foulée** :
  - Cause : `Modal` ne fait pas de portail React → héritage CSS du parent. Fix : `className="normal-case tracking-normal text-left font-medium"` sur le card de Modal.
  - Cause : hydration error `<div>` dans `<p>`. Fix : `RatingCard` passe son label de `<p>` à `<div>` (`SolutionHero.tsx`).
  - Cause : tooltip popover disparaît au survol entre icône et popover. Fix : gestion JS `onMouseEnter`/`onMouseLeave` avec délai 180 ms + popover interactif.
  - Cause : popover sort du viewport en haut. Fix : positionnement `top-full mt-2` (en dessous de l'icône) + flèche triangulaire.

### Fix — `sanitizeHtml` autorise les liens internes `/xxx`

Découverte en remplaçant `mailto:contact@…` par `<a href="/contact">` : `sanitizeHtml` n'acceptait que les href en `http(s)://` ou `mailto:` → les liens relatifs étaient silencieusement supprimés.

- `src/lib/sanitize.ts` : ajout d'une branche pour les href commençant par `/` (interne au site, pas de `target="_blank"`). Sécurité préservée : `//evil.com`, `javascript:`, `data:` toujours bloqués via la regex `/^\/[^/]/`.
- Effet collatéral positif : tous les contenus passés par `sanitizeHtml` (descriptions solutions, pages statiques, articles) supportent maintenant les liens relatifs.

### Fix — Solutions des catégories inactives ne fuitent plus

Signalement : sur la page éditeur Doctolib, "Doctolib Télétransmission" apparaissait alors que la catégorie Télétransmission n'est pas encore activée. Pareil pour `getSolutionsLiees`.

- `src/lib/db/editeurs.ts` (`getEditeurWithSolutions`) : INNER JOIN `categories!inner` + `.eq('actif', true)` + `.eq('categorie.actif', true)`.
- `src/lib/db/solution-liens.ts` (`getSolutionsLiees`) : même filtre, pour éviter qu'une fiche solution masquée apparaisse via un lien depuis une autre fiche.

### Feature — Slugs éditeurs + page publique liste éditeurs + référencement éditeurs

Chantier indépendant (travail externe à la session, intégré dans le même commit) :

- **Routes** : `src/app/editeur/[idEditeur]` renommé en `src/app/editeur/[slug]`, nouvelle page publique `/editeurs/` (liste de tous les éditeurs).
- **Composants** : `EditeursListClient`, `EditeurReferencementForm` (côté public, demande de référencement), `AdminEditeurDemandesRef` (côté admin, modération).
- **Admin** : nouvelle action dans `src/lib/actions/admin.ts` pour gérer les demandes de référencement.
- **Navbar** : lien vers `/editeurs`.
- **EditeurForm** : améliorations.

### TODO — Mises à jour
- ✅ Tooltip note globale livrée (chantier complet front + admin).
- ✅ URLs éditeurs en slug — la route publique passe en slug (chantier en partie fait).
- Ajout : améliorer lisibilité modale (déjà en partie fait, reste à confirmer) + remplacer mailto par /contact (fait).
- Ajout : versioning/audit des contenus admin (table d'audit `pages_statiques_history`).
- Ajout : retirer les `try { } catch {}` vides qui ont caché 2 mois le bug GRANT (cf 2026-05-29).

---

## [2026-05-29] — SEO : redirections 301, sitemap, archive/legacy + nettoyage colonnes mortes

### SEO — Redirections des anciennes URLs Quasar + sitemap

Suite au constat de résultats Google pointant vers des 404 après la bascule en prod. Diagnostic complet dans [docs/2026-05-29-redirections-404-seo.md](docs/2026-05-29-redirections-404-seo.md) : la plupart des URLs SEO gardent le même schéma ; les 404 venaient surtout du sitemap (qui exposait des pages inactives et que Google n'arrivait pas à lire) et de `legacy.` indexé.

- **`next.config.mjs`** : 10 redirections 301 des anciennes URLs renommées (camelCase→kebab : `difficileDeChanger`, `tousEnsemble`, `lancement100k`, `monCompte/*`, `connexion/creationCompte/*` ; + `presentation100k`→`qui-sommes-nous`).
- **Comparaison `slug-vs-slug`** : l'ancienne URL `/solutions/:cat/:slugA-vs-:slugB` est interceptée dans la page solution, les slugs sont résolus en UUIDs (`getSolutionIdsBySlugs` dans `src/lib/db/solutions.ts`) et redirigée 301 vers `/solutions/comparer?ids=`. Fallback `/solutions` si un slug est introuvable.
- **`src/app/sitemap.ts`** : refonte — solutions filtrées `actif=true` + catégorie active, éditeurs ayant ≥1 solution active (dédoublonnés), ajout des articles de blog, `force-dynamic`, fix typo fallback `BASE_URL`.

### Infrastructure — Réparation archive. et noindex sur legacy.

- **`archive.100000medecins.org`** réparé : la page blanche venait d'un mismatch de build (l'`index.html` servi demandait `app.12dfe04f.js`/`vendor.a19a643d.js` alors que `htdocs/js/` contenait d'autres hash). Réupload cohérent de `dist/spa/`. Le `.htaccess` SPA était déjà en place. Rôle = transfert SEO uniquement (noindex + canonical), données vides sans importance.
- **`legacy.100000medecins.org`** : ajout d'un `.htaccess` avec `Header set X-Robots-Tag "noindex, follow"` (uploadé côté Gandi) pour le déréférencer de Google sans le rendre inaccessible. Vérifié en live (en-tête présent sur HTTP 200).
- **Search Console** : sitemap re-soumis (l'erreur « impossible de récupérer » du 27/05 était antérieure aux corrections ; le fichier répond bien, ~450 URLs). Sitemap fantôme `sitemap_v2.xml` (vestige 2024, 404) à retirer.

### Nettoyage — Colonnes mortes Supabase

- Suppression de colonnes inutilisées : `categories.criteres_recherche`, `categories.schema_evaluation`, `resultats.notes_critere`, `users.date_naissance`. Détail dans [docs/2026-05-29-audit-colonnes-mortes-supabase.md](docs/2026-05-29-audit-colonnes-mortes-supabase.md).
- Régénération de `src/types/database.ts` + nettoyage de `src/types/models.ts` (type `SchemaEvaluation` retiré) et `src/lib/db/evaluations.ts` (références `notes_critere`).
- **`CLAUDE.md`** : nouvelle section sur les chemins d'accès BDD (MCP `claude_readonly` + BYPASSRLS pour les analyses, `service_role` pour les écritures, DDL via SQL Editor).

### TODO — Mises à jour
- Ajout section URGENT (404/redirections, en grande partie traitée).
- Ajout : URLs éditeurs en slug, éditeurs orphelins, logo condensé index, sitemap propre.

---

## [2026-05-28] — Audit & corrections des évaluations importées de Firebase (Fix #1, #1bis, #2)

### Contexte — Signalement utilisateur sur Odaiji

Un utilisateur de l'ancien site signale que la fiche Odaiji n'affiche pas certains avis présents avant migration et que les notes individuelles divergent (ex. Daphné Julie : note moyenne incorrecte + commentaire écrit absent). Investigation lancée sur Odaiji puis étendue aux 24 solutions `is_firebase_legacy = true`.

### Audit — Comparaison Firebase ↔ Supabase sur les 24 solutions legacy

- Script `scripts/audit-global-evaluations-firebase.ts` (ré-exécutable, lecture seule) : compare évals FB ↔ SB par RPPS pour chaque solution `is_firebase_legacy = true`. Rapport détaillé dans [docs/2026-05-28-audit-evaluations-firebase-vs-supabase.md](docs/2026-05-28-audit-evaluations-firebase-vs-supabase.md).
- **Bug critique découvert pendant l'audit** : tous les scripts utilisant `.from('users').select(...)` étaient plafonnés silencieusement à **1000 rows** (limite Supabase par défaut), alors qu'on a 5930 users avec RPPS. Conséquence : la première passe d'audit et de fix manquait ~83% des utilisateurs. Corrigé par pagination explicite (`.range(from, from+PAGE-1)`).
- **Chiffres clés (post-fixes)** : 705 évals FB vs 644 SB (24 solutions) ; 638 matchées ; 63 non importées ; 16 en ancien format (clés numériques `"6"-"50"`) ; 5 user-SB-sans-RPPS pré-launch.

### Fix #1 — Moyenne + 5 critères majeurs alignés sur Firebase /2

- Script `scripts/fix-firebase-evals-moyennes-et-criteres.ts` (idempotent, dry-run par défaut, `--execute` requis).
- Pour chaque éval SB pré-`DATE_MISE_EN_LIGNE` (2026-04-12) matchée par RPPS avec une éval FB ayant `moyenneUtilisateur > 0` :
  - `moyenne_utilisateur` = `fb.moyenneUtilisateur / 2`
  - `scores.interface/fonctionnalites/fiabilite/editeur/qualite_prix` = valeurs Firebase brutes (idTech 1-5) /2, ou `null` si absent côté FB
- Aucun impact sur l'agrégat : `recalcResultatsPourSolution` en mode legacy filtre `created_at >= DATE_MISE_EN_LIGNE`, donc modifier les scores d'une éval pré-lancement n'affecte ni `resultats.firebase_moyenne_base5` (figé) ni l'agrégat affiché.
- **Résultat : 378 évals corrigées** (171 critères majeurs ajoutés, 1069 modifiés, 0 supprimé). Backup JSON intégral dans `docs/backup-fix-firebase-20260528-*.json`.
- Cas extrême corrigé : Alexis Doro (Odaiji) → moyenne `1.9` → **`4.6`** (les critères `fonctionnalites`, `fiabilite`, `editeur` étaient null SB → comptés comme 0 dans le calcul).

### Fix #1bis — Recalcul moyenne pour les évals Firebase avec `moyenneUtilisateur = 0`

- Cause découverte : pour ~154 évals Firebase historiques (typiquement MLM/Medistory 2023-01-20), le médecin n'avait noté que les sous-critères (idTech 6-50), pas les 5 majeurs (idTech 1-5). `moyenneUtilisateur=0` côté FB est un artéfact de l'ancien site. Côté SB, les 5 majeurs ont été reconstruits depuis les sous-critères mais souvent 1 sur 5 reste `null` → bug calcul `null = 0` → moyenne anormalement basse.
- Script `scripts/fix-firebase-evals-fb-zero.ts` : recalcule `moyenne_utilisateur` comme la moyenne des 5 critères majeurs SB **en excluant les `null`** (au lieu de les compter comme 0). Ne touche QUE `moyenne_utilisateur`, pas les scores individuels.
- **Résultat : 37 évals corrigées** (toutes avec 4/5 critères utilisés). Changements modérés : aucun > +1.0. Ex MLM 10101095734 : `2.93` → **`3.66`**. Backup JSON.

### Fix #2 — Commentaires Firebase perdus restaurés

- Script `scripts/fix-firebase-commentaires-perdus.ts` : pour chaque éval SB matchée FB sans `scores.commentaire`, copie le texte du critère commentaire FB (idTech 50, `_fid=XEMuh3cPWbJjS7KYmj0l`) vers `sb.scores.commentaire`.
- **Résultat : 10 commentaires restaurés** dont Daphné Julie (Odaiji, 1524 caractères), Eva De Peretti Della Rocca (Odaiji), Marie-Hélène Fabre (Doctolib), Charles Cartou (Doctolib), Carine Korkmaz (Follow + TAMM), Baptiste Ferry (Medistory), Philippe Luthier (DrSanté), Gaëlle Lunardi (Alma Pro), Arthur Deroure-Corte (Alma Pro). Backup JSON.

### Garde-fous évals vides

- **154 évals Firebase avec `moyenneUtilisateur=0`** : sont skippées par Fix #1 (logique : pas d'ancrage FB pour `/2`), traitées par Fix #1bis si reconstruisibles depuis SB.
- Cohérence avec la décision passée (nettoyage 2026-05-23) : 48 évals vides supprimées et archivées dans `evaluations_vides_supprimees`.

### Reste à faire

- **Fix #3** (16 évals encore en ancien format clés `"6"-"50"`) — avec garde-fou évals vides
- **Fix #4** (63 évals Firebase non importées) — création users + insert evals, avec garde-fou évals vides
- Vérifier après Fix #3/#4 que l'agrégat des solutions reste figé (`firebase_moyenne_base5` non touché)

### TODO — Mises à jour
- Ajout : Fix #3 (16 évals ancien format) + Fix #4 (63 évals FB non importées) pour la prochaine session
- Ajout : `.gitignore` exclut maintenant `docs/backup-fix-*.json` (les 4 backups du jour commités comme référence)

---

## [2026-05-27] — Audit grants Supabase + fix `solution_liens`

### Contexte — Changement de politique Supabase au 30/10/2026

Email d'annonce reçu : à partir du **30 octobre 2026**, Supabase n'expose plus automatiquement les nouvelles tables `public` à la Data API (PostgREST/`supabase-js`). Sur notre projet existant (`qnspmlskzgqrqtuvsbuo`), **les tables existantes conservent leurs grants implicites** — seules les tables créées après cette date devront recevoir des `GRANT` explicites.

Le réflexe est déjà documenté dans [CLAUDE.md](CLAUDE.md) (section « GRANTs explicites sur toute nouvelle table »).

### Audit de l'état actuel

Vérification via `pg_class.relacl` (et non `information_schema.role_table_grants`, qui peut être filtré selon le rôle interrogateur) : **toutes les tables `public` existantes ont bien les grants implicites** sur les rôles `anon` / `authenticated` / `service_role` (format `arwdDxtm` = tous privilèges).

Une seule anomalie détectée : `solution_liens` était lisible via le MCP `claude_readonly` mais pas correctement visible — le rôle n'avait pas reçu son grant SELECT explicite.

### Fix — GRANT explicites sur `solution_liens`

```sql
GRANT SELECT ON public.solution_liens TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.solution_liens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.solution_liens TO service_role;
GRANT SELECT ON public.solution_liens TO claude_readonly;
```

Le rôle `claude_readonly` (utilisé par le MCP Supabase) peut maintenant lire la table — utile pour le diagnostic depuis Claude Code. Aucun impact sur le site (les server actions utilisaient déjà `service_role`).

### TODO — Mises à jour
- Ajout dans `Mises à jour techniques` : « Audit grants Supabase avant le 30 octobre 2026 » avec checklist (Security Advisor du dashboard à utiliser ~1 mois avant la deadline).

---

## [2026-05-25] — Bascule du site en production sur www.100000medecins.org (Vercel)

### Infrastructure — Mise en production du nouveau site

Le nouveau site Next.js (`100KMed-V2`) est désormais servi sur `https://www.100000medecins.org` (au lieu de `dev.` jusque-là). L'ancien site Quasar (`Frontend`) est déplacé sur `https://archive.100000medecins.org` avec `noindex,follow` + canonical vers le nouveau pour transférer le SEO proprement.

### DNS — Modifications dans la zone Gandi
- `@ A` : `217.70.184.55` (ancien Gandi) → `216.198.79.1` (Vercel IP range moderne)
- `www CNAME` : `webacc8.sd6.ghst.net.` → `c7aae8f426bf52ce.vercel-dns-017.com.`
- `archive CNAME` ajouté → `webacc8.sd6.ghst.net.` (sert l'ancien site)
- `_vercel TXT` (×2) ajoutés pour valider la propriété de `www` et de l'apex
- 4 CNAME SSL `sectigo.com`/`comodoca.com` supprimés (ancien certificat hébergeur, plus utile)
- `_dmarc TXT` restauré (était vide) : `v=DMARC1; p=quarantine; pct=50; rua=mailto:contact@100000medecins.org`

### Ancien site Quasar — Déplacement et sécurisation SEO
- Nouveau sous-domaine `archive.100000medecins.org` créé chez Gandi (vhost + cert HTTPS Let's Encrypt)
- Contenu de l'ancien vhost dupliqué via SFTP : 528 fichiers, 93 Mo
- `<meta name="robots" content="noindex, follow">` + `<link rel="canonical" href="https://www.100000medecins.org/">` ajoutés dans `src/index.template.html` (template Quasar) + injectés dans le `dist/spa/index.html` servi
- `public/robots.txt` créé avec `Disallow: /` (ceinture + bretelles)
- `sitemap.xml` supprimé du repo
- README enrichi d'un bloc d'avertissement « V1 archivée »
- Repo `100KMed/Frontend` reçoit le commit `chore(seo): noindex + canonical vers nouveau site Next.js`

### Vercel
- `www.100000medecins.org` + `100000medecins.org` (apex) ajoutés comme domaines de production
- Apex configuré pour redirection 308 vers `www` (un seul canonique)
- `NEXT_PUBLIC_SITE_URL` (env Production) : `https://dev.100000medecins.org` → `https://www.100000medecins.org`
- Production redéployée pour prendre l'env var en compte
- **Séparation `main` / `dev`** : `dev.100000medecins.org` détaché de Production, rattaché à la branche `dev` (Preview). Désormais `main` → `www`/apex, `dev` → `dev.`
- Note : un ancien projet Vercel orphelin `frontend-v2` revendiquait `www.` — résolu via la vérification TXT, propriété transférée automatiquement par Vercel à notre projet actuel

### Supabase
- `Authentication → URL Configuration → Site URL` : `https://dev.100000medecins.org` → `https://www.100000medecins.org`
- Redirect URLs : ajout de `https://www.100000medecins.org/**` et `https://100000medecins.org/**` (les wildcards `*.100000medecins.org/**` existants couvraient déjà la plupart des cas)

### Reste à faire
- Activer le kill-switch « Emails routiniers » dans `/admin/emails` (cf TODO Déploiement final) — sans ça les relances PSC/évaluations/newsletter ne partiront pas

---

## [2026-05-25] — Import des 15 solutions de téléconsultation

Catégorie `Téléconsultation` (jusqu'ici vide) peuplée avec les 15 solutions du fichier source `Comparatif_teleconsultation_medecins_2026_3.xlsx` (panorama 2026). Toutes les fiches sont importées en `actif = false` — elles seront revues une par une par David avant publication (logos, URLs, SEO, validation finale).

### Grille de tags — catégorie Téléconsultation
19 entrées créées dans `tags` (4 séparateurs + 15 toggles) pour piloter les "fonctionnalités cochables" de chaque fiche :
- **Type de solution** : Plateforme agréée · Liée à un agenda ou un LGC · Solution régionale
- **Modèle économique** : Gratuit côté médecin · Salariat/CDI temps partiel · Abonnement mensuel · Commission à l'acte
- **Facturation** : SESAM-Vitale via la plateforme · SESAM-Vitale via le LGC
- **Fonctionnalités** : Cabines/bornes · Télépaiement intégré · Intégration DMP/MES · Échange de documents · App patient · Téléexpertise/télésurveillance · Notification médecin traitant

### Éditeurs
- **7 nouveaux** : Qare, Livi, MEDADOM, Tessan, MédecinDirect, Globule, « Solutions régionales » (générique pour les plateformes ARS/URPS/GRADeS)
- **6 réutilisés** : Doctolib, Cegedim Santé, CompuGroup Medical, Hellocare, MadeForMed, Medaviz

### Solutions importées (15)
- **Plateformes agréées** (6) : Qare · Livi · MEDADOM · Tessan · Medaviz Téléconsultation · MédecinDirect
- **Liées à un agenda/LGC** (6) : Doctolib Téléconsultation · Maiia Téléconsultation · Hellocare Pro · MadeForMed Téléconsultation · Clickdoc Téléconsultation · Globule
- **Régionales** (3) : TELMI (BFC) · Prédice (HDF) · Télémédecine SARA / MonSisra (AURA)

Pour chaque solution : description courte + longue, prix décodé (`prix_ttc` / `prix_ttc_min/max`, `prix_frequence`, `prix_duree_engagement_mois`), points forts/faibles arrayifiés, et 4 à 8 tags cochés (2 à 4 marqués `is_tag_principal`).

> **À noter** : `Medaviz Téléconsultation` est une seconde fiche dédiée à la dimension TLC de Medaviz, la fiche `Medaviz` existante (catégorie « Agendas médicaux ») n'a pas été touchée. Les deux sont reliées par un lien `meme_suite`.

### Liens entre solutions (`solution_liens`)
7 liens créés vers des solutions déjà en base :
- `meme_suite` : Doctolib TLC ↔ Doctolib Médecin · Maiia TLC ↔ Maiia Médecin · MadeForMed TLC ↔ Odaiji · Clickdoc TLC ↔ AxiSanté 5 · Clickdoc TLC ↔ HelloDoc · Medaviz TLC ↔ Medaviz (agendas)
- `interoperable` : Globule ↔ Weda (interopérabilité annoncée par l'éditeur)

### Suivi / docs
- Mapping détaillé conservé dans [docs/2026-05-25-teleconsultation-import.md](docs/2026-05-25-teleconsultation-import.md) (descriptions, prix, tags, sources fichier Excel).
- Types Supabase régénérés (`npx supabase gen types…`).
- Reste à compléter par David fiche-par-fiche : logos, URLs éditeur (devinées), `meta.title`/`meta.description` SEO, puis bascule `actif = true`.

### Fix — /noter ne respectait pas le filtre `categories.actif`

`/solutions/[idCategorie]` (comparatif) masque correctement les catégories inactives via `getCategorieBySlug()` qui filtre sur `.eq('actif', true)`. En revanche, `/solution/noter` lisait directement `solutions` avec un simple `.eq('actif', true)` sur la solution, sans regarder le `actif` de la catégorie jointe — donc une catégorie inactive avec des solutions individuellement actives apparaissait quand même dans la liste « Évaluer un logiciel ».

- **Symptôme** : Télétransmission (catégorie en `actif=false` mais 2 solutions en `actif=true`) apparaissait sur `/noter` alors qu'elle était invisible sur `/solutions`.
- **Fix** dans [src/app/solution/noter/page.tsx:46-49](src/app/solution/noter/page.tsx#L46-L49) : passage en INNER JOIN PostgREST (`categories!inner`) + filtre `.eq('categorie.actif', true)`. Comportement maintenant cohérent entre `/noter` et `/solutions`.

### TODO — Mises à jour
- Archivé dans `TODO-archive.md` : Email lancement syndicats (24/05), DROP `evaluations_vides_supprimees` (24/05), Checklist passage prod www (25/05), Bascule DNS prod (25/05).
- Conservé en TODO : note résiduelle bascule prod (`legacy.100000medecins.org` sans noindex).

---

## [2026-05-25] — Vidéos liées aux solutions (drag & drop admin) + Phase 1 du design system

### Vidéos — Drag & drop pour réordonner les vidéos d'une fiche solution

Dans l'admin d'une solution, le panneau « Vidéos liées » permet désormais de réordonner les vidéos par glisser-déposer. L'ordre défini par l'admin est respecté par la galerie publique de la fiche solution.

- Nouvelle action `reorderVideosForSolution(solutionId, orderedVideoIds[])` qui persiste `video_solutions.ordre = 0, 1, 2…` dans l'ordre du tableau.
- Composant [VideosLieesManager](src/components/admin/VideosLieesManager.tsx) réécrit avec `@dnd-kit/sortable` (déjà installé) : poignée `GripVertical` sur chaque chip, drag & drop horizontal, mise à jour optimiste avec rollback si erreur serveur, support clavier (Tab + flèches).
- **Changement de sémantique** : `video_solutions.ordre` passait pour un « score décroissant » (tri DESC), il est maintenant une **position croissante** (tri ASC). Migration SQL : backfill `ordre = ROW_NUMBER() OVER (PARTITION BY solution_id ORDER BY created_at)` + index `(solution_id, ordre)`.
- `linkVideoToSolution` ajoute désormais la nouvelle vidéo en **fin de liste** (`ordre = max+1`) au lieu d'écraser à 0.
- Le tri ASC est appliqué partout : galerie publique ([src/lib/db/solutions.ts](src/lib/db/solutions.ts:62)) + lecture admin (`getVideosLieesASolution`).

### Vidéos — Plomberie « vidéos ↔ solutions » (M-N)

Panneau symétrique côté solution et côté vidéo, qui permet à l'admin de rattacher une même vidéo à plusieurs solutions (utile pour les comparatifs « X vs Y »).

- Côté `/admin/solutions/[id]/modifier` : section « Vidéos liées » avec chips, recherche pour ajouter une vidéo existante (statuts publié/en attente), bouton détacher.
- Côté `/admin/videos/[id]/modifier` et `/admin/videos/nouveau` : champ « Solutions liées » multi-select avec recherche (filtrage par nom + catégorie).
- Astuce inline : si la vidéo n'existe pas, redirection vers `/admin/videos/nouveau` avec champ « Solutions liées » pré-rempli.
- Panneau de modération `/admin/videos` (propositions en attente) : badges 🎬 indiquent les solutions liées à chaque proposition.
- Server actions : `linkVideoToSolution`, `unlinkVideoFromSolution`, `getVideosLieesASolution`, `getSolutionsLieesAVideo`, `getVideosForSolutionSelector`, `syncVideoSolutions`.

### UI — Phase 1 du design system

Premier lot d'extractions du mini design system (cf. [src/components/ui/README.md](src/components/ui/README.md) pour les conventions tokens).

- **`<Button>` enrichi** ([src/components/ui/Button.tsx](src/components/ui/Button.tsx)) : 7 variants (primary, secondary, outline, ghost, danger, white, cta), 3 tailles (sm/md/lg), prop `loading` avec spinner intégré, support `disabled` et `fullWidth`. Plus de classes Tailwind dupliquées dans chaque form.
- **`<Badge>`** ([src/components/ui/Badge.tsx](src/components/ui/Badge.tsx)) : variants info / warning / success / danger / neutral / dark, 2 tailles. Consolide les ~4 styles de chips qui coexistaient.
- **`<Input>` / `<Textarea>` / `<Select>`** : style cohérent (rounded-button, focus ring accent-blue) pour tous les champs de formulaire admin.
- **`<Field>`** ([src/components/ui/Field.tsx](src/components/ui/Field.tsx)) : wrapper label + helper text + erreur.
- Migration au fil de l'eau (pas de big-bang) : ArticleForm, BlogForm, CategorieForm, EditeurForm, PartenaireForm, SolutionForm, VideoForm, AdminLoginForm, PropositionForm, VideosPendingPanel + pages admin listing (CTA « Ajouter… ») + cards `_public`/`questionnaires-these` (badge « Hors spécialité »).

### UI — Phase 4 du design system : `<Modal>` composé

Composant `<Modal>` extrait (4ᵉ phase après Button/Badge/Input/Textarea/Select). Pattern composé pour plus de flexibilité.

- **[src/components/ui/Modal.tsx](src/components/ui/Modal.tsx)** : `<Modal>` + sous-composants `Modal.Header`, `Modal.Body`, `Modal.Footer`. Gère pour toi : ESC pour fermer, clic backdrop (opt-out via `closeOnBackdropClick={false}`), scroll body bloqué automatiquement, `aria-modal="true"`. 4 tailles (sm/md/lg/xl). 4 variantes de Header (default/danger/success/warning) qui changent la couleur de l'icône + titre. Mode « libre » disponible : `<Modal>{children}</Modal>` sans les sous-composants, pour les cas custom (carousel zoom, etc.).
- **3 modales migrées en démo** :
  - `DeleteAccountModal` : pattern composé complet (Header danger + Body + Footer) + `<Button>` partout. ~50 lignes de boilerplate en moins.
  - `ProposeCommunauteModal` : mode libre avec header custom préservé (sous-titre « pour {solutionNom} »). `useEffect` Escape supprimé (géré par Modal).
  - `PublishEmailModal` : juste l'overlay externe remplacé, contenu interne (324 lignes) préservé pour limiter le risque sur ce gros composant.
- **Reste à migrer au fil de l'eau** (~9 modales) : `SolutionGallery`, `ArticleForm`, `BlogForm`, `EmailTemplateEditor`, `LancementSyndicatsManager`, `AdminEmailsClient`, `NewslettersClient`, `etudes-cliniques/_public`, `questionnaires-these/page`.

### Méthode — Ajout d'un contrat comportemental dans CLAUDE.md

Section « Contrat comportemental » ajoutée en tête de [CLAUDE.md](CLAUDE.md) (audit inspiré des 4 ratés récurrents de Karpathy) :

- Définir « done » en 1 ligne avant de commencer toute tâche non triviale.
- Vérifier l'état réel du code / de la BDD avant d'agir — jamais sur hypothèse ou mémoire seule.

Les 3 autres règles Karpathy (ambigu→demande, diff minimal, code minimum) étaient déjà couvertes côté mémoire et system prompt.

---

## [2026-05-24] — Refonte du mail de lancement par syndicat + WYSIWYG override + nouveau logo Jeunes Médecins

### Email — Refonte complète du wording « lancement syndicat »

Réécriture complète de l'email envoyé par chaque syndicat membre à sa base de sympathisants pour annoncer la nouvelle version du site. Style et structure totalement revus : intro « depuis 2019 », 6 bullets historique (premier site d'éval LGC, représentation ANS/DNS/CNAM, think-tank, journées e-santé, congrès, co-portage FEIMA/DNS sur la portabilité des logiciels métiers), encart bleu clair « Aujourd'hui » agrandi (titre 22px) avec 5 bullets nouveautés, 2 boutons centrés (« Découvrir la nouvelle version » + « Évaluer un logiciel »), citation finale « Notre avenir passe par le numérique. Mobilisons-nous pour guider sa transformation. ».

- Tailles de police remontées de 2px (corps 14→16, titre 24→26, etc.) pour lisibilité Gmail Android.
- En-tête refait : **logo 100K Médecins ♥ logo syndicat** côte à côte, avec cœur orange centré.
- Encart « Le mot du Président » : label adapté automatiquement selon le titre du syndicat (« Le mot du Président », « de la Présidente », « des Présidents », « de l'ex-Président »).
- Convention de nommage : `100 000 Médecins` (espaces insécables) pour l'association, `100000Medecins.org` pour le site.
- Article syndicat (« la CSMF », « le SML », « Avenir Spé », « Le Bloc », etc.) géré via nouveau champ `article` dans `pages_statiques.metadata[i]`.

### Email — Personnalisation par syndicat (override WYSIWYG inline)

Nouvelle fonctionnalité dans `/admin/emails` → onglet « Lancement syndicats » : si un syndicat demande une modif spécifique, on peut créer une version dédiée pour lui sans toucher au template général.

- Nouvelle carte orange sous l'éditeur principal : « Personnalisation pour {syndicat} ».
- Bouton **Personnaliser pour {syndicat}** → ouvre un textarea pré-rempli avec le template général ; bouton **Enregistrer pour {syndicat}** ; bouton **Réinitialiser** (avec confirmation) qui supprime l'override.
- Pictogramme ✨ Sparkles dans le sélecteur de syndicat quand l'override est actif.
- Server actions `saveSyndicatOverride` + `clearSyndicatOverride` (`src/lib/actions/syndicatOverride.ts`) qui écrivent dans `pages_statiques.metadata[i].contenu_html_override`.
- Le générateur de fichiers HTML (`scripts/generate-lancement-syndicats.mjs`) utilise l'override si présent.

### Email — Personnalisation visuelle des logos par syndicat

Chaque logo syndicat dans l'en-tête email peut maintenant être personnalisé sans toucher au PNG : nouveau placeholder `{{logo_syndicat_cell}}` qui factorise toute la cellule, alimenté par 2 nouveaux champs metadata.

- `logo_height` (px, défaut 48) — permet d'agrandir ou réduire individuellement par syndicat.
- `logo_bg` (couleur hex ou null) — si défini, ajoute un cartouche coloré à coins arrondis derrière le logo, avec **padding proportionnel automatique** à la hauteur (`Math.round(height × 0.17)` × `Math.round(height × 0.25)`).
- Valeurs initiales : CSMF 55px, SML 60px, FMF 38px avec cartouche blanc, Avenir Spé 48px avec cartouche blanc, SNJMG 48px avec cartouche blanc, Jeunes Médecins 48px avec cartouche blanc. Le Bloc reste sur les défauts.
- Logo Jeunes Médecins **remplacé** : ancien PNG → nouveau (les 4 cercles dégradés bleu marine + texte « JEUNES MÉDECINS »), converti depuis `public/logos/logo-jeunes-medecins.svg` via `sharp` (768×280 PNG), uploadé dans `storage/images/syndicats/jeunes-medecins.png`.

### Scripts — Découverte de vidéos YouTube

Nouveau script `scripts/discover-videos-youtube.mjs` — interroge l'API YouTube Data v3 pour découvrir des vidéos pertinentes pour les solutions du site, les insère dans `videos` (statut `en_attente`) + `video_solutions`. La validation finale se fait via `VideosPendingPanel` côté admin.

### TODO — Mises à jour
- Ajout : « Vidéos par solution — découverte YouTube + affichage front » (plomberie SQL + script de découverte livrés ; reste clé YOUTUBE_API_KEY, smoke test Doctolib, affichage carousel sur fiche solution).

---

## [2026-05-23] — Correction des notes globales Firebase legacy + ciblage spécialités PSC

### Fix — Notes globales Firebase : restauration des valeurs d'origine + mode incrémental

Cause signalée par un utilisateur : Premiocare affichait 4.8 sur le nouveau site contre 4.3 sur l'ancien. Investigation Firebase + Supabase : la divergence ne venait ni d'une perte de données ni d'un bug isolé, mais d'un **changement silencieux de définition** entre les deux sites.

Origine — Firebase calculait les notes de critères majeurs à partir des notes directes saisies par les médecins (`scores.interface = 4` ou `5`). Le nouveau site applique `buildRefinedCritereScores` qui **remplace** la note brute par la moyenne des sous-critères dès que > 50 % sont remplis ; valeurs typiquement plus hautes (4.5-5.0). Cumulé au recalcul du 2026-05-07 (qui a propagé ces moyennes raffinées dans `resultats`), les notes affichées dérivaient sans qu'aucune nouvelle évaluation ne soit arrivée. Impact mesuré : 6 solutions avec écart > 0.3 (TAMM +0.79, éO Médecin +0.47, Premiocare +0.45, Shaman +0.39 ; Medimust −0.49, MedicaWin −0.48, Mediclick −0.36).

Décision produit (avec David) — figer les notes Firebase historiques pour la continuité avec les éditeurs partenaires qui surveillent leur note publique. Les nouvelles évaluations sur le nouveau site continuent d'utiliser la logique de raffinement par sous-critères, mais glissent doucement la moyenne via un calcul incrémental ancré sur la valeur Firebase.

Schéma — Trois migrations SQL :
- `solutions.is_firebase_legacy` (boolean) marque les 24 solutions importées de Firebase.
- `resultats.firebase_moyenne_base5` + `firebase_nb_notes` figent la valeur Firebase comme ancrage immuable. Calcul incrémental : `(firebase_moy × firebase_nb + Σ notes_post_lancement) / (firebase_nb + nb_post)`.
- `evaluations_vides_supprimees` (RLS service_role only) — backup des 48 évaluations vides supprimées au passage.

Restauration — Script ponctuel (non versionné) interrogeant Firestore via `firebase-admin` :
- 24 solutions marquées `is_firebase_legacy = true` (matchées par nom + 1 alias manuel `MLM → monlogicielmedical`).
- 144 lignes `resultats` (5 critères × 24 solutions + ligne `type='moyenne'` × 24) restaurées aux valeurs Firebase (`moyenneUtilisateurs / 2`).
- Ancrage Firebase rempli dans les 2 nouvelles colonnes immédiatement après restauration.

Code — `recalcResultatsPourSolution` (`src/lib/actions/evaluation.ts`) refactorisée :
- Lit `solutions.is_firebase_legacy`. Si `true` → mode incrémental sur évaluations `created_at >= 2026-04-12`, agrégées par-dessus l'ancrage Firebase. Si `false` → full recalc comme avant.
- Gère explicitement la ligne `criteres.type='moyenne'` (jamais touchée jusqu'ici car `identifiant_tech` IS NULL) : recalcule sa valeur à partir des `evaluations.moyenne_utilisateur` agrégées sur l'ancrage Firebase.
- Crée la ligne `type='moyenne'` automatiquement pour une solution non-legacy qui n'en a pas encore (1ère évaluation).

Affichage — `getNotesUtilisateursGlobales` (`src/lib/db/solutions.ts`) et `getAverageNoteUtilisateurs` (`src/lib/db/evaluations.ts`) :
- Lecture prioritaire de la ligne `criteres.type='moyenne'` (= source de vérité unique).
- Fallback automatique sur la moyenne des 5 critères majeurs pour les solutions sans ligne `moyenne` (solutions ajoutées post-migration sans encore d'agrégation).

Vérification — Premiocare repasse à 4.3 (= 4.34 base5). Simulation : une nouvelle évaluation à 4.8 ferait passer Premiocare à 4.4, pas un saut vers 4.8.

### Nettoyage — Suppression des 48 évaluations vides

Diagnostic en passant : sur 699 évaluations en base, 48 ont `scores` complètement vide ou tous les critères principaux à `undefined`. Probablement des brouillons publiés (clic « Soumettre » sans rien remplir, ou évaluations cassées importées de Firebase). Toutes supprimées de `evaluations` ; backup intégral dans `evaluations_vides_supprimees` (RLS bloque tout sauf service_role). Impact : `nb_notes` reflète désormais le nombre réel d'évaluations utilisables (Premiocare : 6 au lieu de 7).

### Nettoyage — Conversion des 16 évaluations Firebase encore en ancien format

Diagnostic complémentaire : 16 évaluations stockaient leurs scores sous l'ancien format Firebase (clés `"1"`-`"5"` au lieu de `interface`, `fonctionnalites`..., et valeurs en 0-10 au lieu de 0-5). Le code actuel ne savait pas les lire → invisibles dans la carte « avis des confrères ». Solutions concernées : Doctolib Médecin (4), Medistory (2), Crossway (2), Alma Pro (2), Odaiji (2), MLM, TAMM, Follow, AxiSanté 5.

Script ponctuel (non versionné) : mapping `"1"→interface`, `"2"→fonctionnalites`, `"3"→fiabilite`, `"4"→editeur`, `"5"→qualite_prix`, valeurs divisées par 2, `moyenne_utilisateur` recalculée en base 5. Anciennes clés numériques supprimées. **Pas de recalcul `resultats`** nécessaire : ces évaluations concernent des solutions Firebase legacy ancrées sur la valeur Firebase d'origine, qui les incluait déjà dans son calcul agrégé.

### Feat — Ciblage par spécialité aligné PSC vs admin

Les libellés de spécialité utilisés côté PSC et côté liste admin diffèrent (ex. « Cardiologie et Maladies vasculaires » en PSC vs « Cardiologie » en liste admin). Conséquence : un filtre SQL `.in('specialite', specialites_cibles)` ratait systématiquement les utilisateurs authentifiés via PSC.

- Liste `SPECIALITES` (`src/lib/constants/profil.ts`) enrichie (Allergologie, Anatomie/Cytologie, Biologie médicale, Médecine interne, Médecine légale, Neurochirurgie, Santé publique, Stomatologie) et triée alphabétiquement.
- Nouveau mapping `PSC_TO_SPECIALITE` + helper `specialiteConcernee()` : rapproche un libellé PSC d'un ou plusieurs libellés de la liste admin. Valeurs PSC absentes du mapping → rattachées à « Autre » par défaut.
- Bascule du filtrage côté code dans `send-etude`, `send-questionnaire`, `envoyer-campagnes-email` (le `.in()` SQL ne suffit plus). UI `mon-compte/etudes-cliniques` et `questionnaires-these` alignée sur la même comparaison.

### Chore — `npm audit fix` (sans `--force`)

Avant la mise en prod : passage de 15 vulnérabilités à 12. Trois deps résolues (`ws`, `protobufjs`, et 1 transitive), aucun breaking change — seul `package-lock.json` modifié. Build complet vérifié OK (`tsc --noEmit` et `next build`).

Restantes :
- **11 moderate** : chaîne `uuid` / `@google-cloud/*` / `firebase-admin`. Disparaîtra avec la suppression de `firebase-admin` (cf. TODO « Couper le cordon Firebase », prévu ~2 mois post-prod).
- **1 high** : `xlsx` (Prototype Pollution + ReDoS), no fix npm. Utilisé uniquement dans 3 scripts de seed admin (`import-agendas`, `import-ia-documentaires`, `import-ia-scribes`), pas dans le code du site. Migration vers `exceljs` prévue après l'import des 2 catégories en attente.

### Déploiement — Clés Cloudflare Turnstile actives en production

Création des clés Turnstile côté Cloudflare et pose dans Vercel (env Production) : `TURNSTILE_SECRET_KEY` + `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (préfixe `0x4A...`). Également renseignées en `.env.local` pour dev. Le captcha sur `/inscription` n'est plus en mode no-op : les soumissions sont effectivement vérifiées. Item correspondant retiré de la section « Déploiement final » du TODO.

### TODO — Mises à jour
- Ajout : « Vider la table `evaluations_vides_supprimees` après ~90 jours sans regret » (rétention de backup).
- Mise à jour : item « Régler les vulnérabilités npm » → « Vulnérabilités npm restantes » avec le détail xlsx (3 scripts seed) et plan de migration vers exceljs.
- Retiré : « Clés Cloudflare Turnstile en production » (fait le 2026-05-23, archivé).

---

## [2026-05-22] — Emails de lancement par syndicat + captcha Turnstile à l'inscription

### Email — Mail de lancement « clé en main » diffusable par chaque syndicat membre
- Objectif : un email annonçant le nouveau site, envoyé par chaque syndicat membre à sa propre base de sympathisants. Modèle « clé en main » — un fichier HTML par syndicat, envoyé depuis l'outil d'emailing du syndicat (pas d'envoi via notre SendGrid).
- Nouveau template `lancement_syndicat` dans `email_templates` (source de vérité, éditable en admin) : reprend formellement le `master_layout` (logo officiel en-tête + pied, carte blanche, barre accent). Placeholders par syndicat : `{{nom_syndicat}}`, `{{logo_syndicat}}`, `{{citation}}`, `{{president_nom}}`, `{{president_fonction}}`, `{{utm_source}}`.
- Le « mot du président » est repris des métadonnées de la page « Qui sommes-nous » (`pages_statiques`, slug `qui-sommes-nous`). Logos servis depuis le storage Supabase — le domaine du site renvoyait un 404 HTML sur `/images/syndicats/*.png`.
- Admin : nouvel onglet « Lancement syndicats » dans `/admin/emails` (`LancementSyndicatsManager`) — sélecteur de syndicat émetteur, aperçu iframe, édition du wording, téléchargement du HTML par syndicat (ou les 7 d'un coup) + copie. MG France exclu (`actif=false`).
- Scripts : `save-lancement-syndicat-template.mjs` initialise le template en base ; `generate-lancement-syndicats.mjs` (refondu — lit le template en BDD) génère les 7 rendus versionnés dans `docs/lancement-syndicats/` + un `_index.html` d'aperçu.

### Sécurité — Captcha Cloudflare Turnstile sur le formulaire d'inscription
- Intégration de Turnstile (invisible) sur `/inscription` : widget `TurnstileWidget`, vérification serveur `verifyTurnstileToken` (`src/lib/turnstile.ts`) appelée dans `registerWithEmail`.
- Dégradation gracieuse : sans `TURNSTILE_SECRET_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, widget et vérification sont no-op (dev local, déploiement avant pose des clés).
- Token à usage unique : réarmé (`turnstileRef.reset()`) en cas d'erreur de soumission.

### Refacto — Renvoi de l'email de confirmation d'inscription
- Extraction de `sendConfirmationEmail`, partagée par `registerWithEmail` et le nouveau `resendConfirmationEmail`.
- Le bouton « Renvoyer » de l'écran de succès utilise désormais le lien HMAC idempotent maison au lieu de `supabase.auth.resend()` — cohérent avec l'abandon des tokens OTP Supabase. Réponse silencieuse si l'email est inconnu.

### TODO — Mises à jour
- Marqué terminé : « captcha anti-bots Cloudflare Turnstile sur l'inscription ».
- Ajout : « Email de lancement par syndicat — finaliser le wording » (base livrée, reste le texte de l'annonce).

---

## [2026-05-21] — Next 16 en production + template email fusion + manager Communautés + refacto questionnaires + reset mdp HMAC

### Fix — Reset mot de passe : lien HMAC idempotent
- **Problème** : le lien de reset mdp reposait encore sur un token OTP Supabase à usage unique (`admin.generateLink({ type: 'recovery' })`) → même bug de pré-scan que la confirmation d'inscription : les clients mail / antivirus consomment le token avant le clic réel de l'utilisateur, qui tombe alors sur un lien mort.
- **Fix** : abandon du token Supabase, remplacé par un lien HMAC maison **idempotent** (rejouable).
  - `src/lib/email/reset-token.ts` (nouveau) — HMAC `sha256(EMAIL_SECRET, "reset:uid:iat")`, TTL 1 heure.
  - `sendPasswordReset` (`user.ts`) réécrit : résout l'uid depuis la table `users`, génère un lien `/reinitialiser-mot-de-passe?uid&iat&token`, envoie via SendGrid (template `reinitialisation_mot_de_passe`). Silencieux si l'email est inconnu (ne révèle pas l'existence d'un compte).
  - Nouvelle action `resetPasswordWithToken(uid, iat, token, newPassword)` : re-vérifie le HMAC côté serveur (jamais confiance au client) puis `admin.updateUserById`.
  - Page `/reinitialiser-mot-de-passe` réécrite en **Server Component** : vérifie le HMAC au rendu, n'affiche le formulaire que si le token est valide. Supprime tout le bricolage session / `access_token` / `sessionStorage` / bypass-lock de l'ancienne version (253 lignes → ~66). Le formulaire de saisie est isolé dans un client component `ResetPasswordForm.tsx`.
  - Idempotence : le GET du lien n'affiche que le formulaire, c'est le POST (`resetPasswordWithToken`) qui agit → le pré-scan ne consomme rien. Validé en test (idempotence OK).
- `PasswordInput` : ajout de `suppressHydrationWarning` (les gestionnaires de mots de passe des extensions navigateur injectent des attributs après le rendu SSR → mismatch d'hydratation inoffensif).

### Fix — Templates email : double logo sur `confirmation_inscription`
- Le template `confirmation_inscription` avait été créé sans accès au `master_layout` (MCP Supabase cassé) → il embarquait ses propres `<img>` logo (+ tables TipTap imbriquées), alors que le `master_layout` injecte déjà un logo. Une fois encapsulé : triple logo.
- Refait en fragment `<tr><td>` propre calqué sur `fusion_comptes` : suréglet « Bienvenue », titre, texte, bouton `{{lien_confirmation}}`, mention validité 7 jours + lien en clair, mention « si vous n'êtes pas à l'origine ». Plus aucun logo embarqué.
- `reinitialisation_mot_de_passe` : c'était un document HTML complet auto-suffisant (donc non encapsulé, pas de double logo immédiat) mais qui embarquait ses propres logos → bug latent et incohérent avec les autres templates. Repassé en fragment `<tr><td>` sans logo. Texte corrigé : « valable 24 heures » → « 1 heure » (TTL réel du nouveau lien HMAC).
- Couleurs thème appliquées : navy `#1B2A4A`, accent-blue `#4A90D9`, texte `#374151`.
- UPDATE en BDD via service role + test d'envoi OK (MCP Supabase de nouveau cassé — erreur interne `-32603`).

### Infrastructure — Migration Next 16 mergée en production
- `dev` → `main` mergé (merge commit `e0cbd38`, `--no-ff`) : `main` passe de Next 14.2.35 à Next 16, build de la production Vercel déclenché. Le domaine `dev.100000medecins.org` a été rebasculé sur la branche `main` côté Vercel.

### Admin — Template email `fusion_comptes` branché dans /admin/emails
- Le template `fusion_comptes` (créé en base le 2026-05-20) n'apparaissait pas dans l'interface (liste codée en dur). Ajout dans « Notifications système » + variable `lien_fusion` dans les variables fictives de l'aperçu et de l'envoi de test.
- Fix rendu : le contenu était en `<h1>/<p>` nus → éjecté hors de la carte blanche du `master_layout` (qui injecte `{{contenu}}` dans un `<table>`). Reformaté en fragment `<tr><td>` calqué sur `reinitialisation_mot_de_passe`.

### Feature — Manager admin des communautés par solution
- Nouveau bloc `SolutionCommunautesManager` dans `/admin/solutions/[id]/modifier` : ajout direct (statut `approuve`), édition, suppression — sans passer par la file de modération. Lien vers `/admin/communautes` pour les propositions en attente.
- 3 server actions dans `solution-communautes.ts` : `listCommunautesBySolution`, `createCommunauteAdmin`, `updateCommunaute` (gardées par `assertAdmin()`).
- Carte publique `SolutionCommunautesCard` : état rempli aligné sur la typo de « Contacts utiles » (titre `text-lg`, contenu aéré). État vide (barre compacte) inchangé.

### Sécurité — Durcissement de la server action `generateAcronyme`
- `generateAcronymeInfo` était exportée sans contrôle d'accès → appelable par n'importe qui (consommation possible du budget API Tavily + Anthropic). Ajout de `assertAdmin()`. Identifié par la revue de sécurité du 2026-05-20.

### Refacto — Questionnaires d'évaluation : sortie du fallback ambigu `default`
- **Contexte** : le slug `default` jouait 2 rôles incompatibles — questionnaire réel de « Logiciels métier » + filet de secours pour toute catégorie sans questionnaire (qui affichait alors le questionnaire Logiciels métier au lieu d'un message adapté).
- **Étape 1** : questionnaire renommé `default` → `logiciels-metiers` (`UPDATE questionnaire_sections`, 10 sections). La catégorie ayant déjà ce slug, un simple renommage a suffi. `slugLabels` ajusté.
- **Étape 2** : `getSectionsForSlug` ne retombe plus sur `default` → renvoie `[]`. La page `/solution/noter/[...slug]` affiche « Questionnaire en cours d'élaboration » si la catégorie n'a pas de questionnaire ; le fallback hardcodé n'est plus utilisé.
- **Étape 3** : suppression de ~190 lignes de code mort (`SECTIONS_DETAILLEES`, `SECTIONS_PAR_CATEGORIE`, `getSectionsForCategorie`, `getTotalQuestions`).

### Fix — Confirmation d'inscription : lien HMAC idempotent (anti pré-scan)
- **Symptôme** (retour bêta testeur éditeur) : « Une erreur est survenue lors de la connexion » après clic sur le lien de confirmation, alors que le compte était bel et bien validé (connexion possible ensuite).
- **Cause** : le token OTP natif de Supabase est à usage unique. Les clients mail / antivirus pré-scannent les liens → ils « consomment » le token avant le clic réel de l'utilisateur. Le compte est confirmé (par le scanner) mais l'utilisateur tombe sur un token mort.
- **Fix** : abandon du token Supabase pour la confirmation d'inscription, remplacé par un lien HMAC maison **idempotent** (rejouable), sur le modèle du lien de désabonnement.
  - `src/lib/email/confirm-token.ts` — HMAC `sha256(EMAIL_SECRET, "confirm:uid:iat")`, TTL 7 jours.
  - Server action `registerWithEmail` (`user.ts`) : crée le compte via `admin.createUser({ email_confirm: false })` (donc **aucun email natif Supabase**), crée le profil `public.users`, envoie notre email via SendGrid (template `confirmation_inscription`).
  - Route `/auth/confirm-email` : vérifie le HMAC → `updateUserById({ email_confirm: true })` (idempotent) → auto-login best-effort via magiclink frais généré/consommé côté serveur → `/completer-profil`. Dégradé gracieux si l'auto-login échoue (`/connexion?confirmed=1`).
  - `AuthProvider.signUpWithEmail` branché sur `registerWithEmail` (plus de `supabase.auth.signUp`).
  - Le `?type=editeur` est préservé (transite par le lien de confirmation → `/completer-profil?type=editeur`).
- **Garde-fou anti-bot** : contrôle temporel dans `registerWithEmail` (soumission < 2,5 s = bot, faux succès silencieux). Un honeypot avait d'abord été posé puis retiré — les password managers le remplissaient à tort.
- **Template email** : nouveau `confirmation_inscription` en BDD, structure calquée sur `reinitialisation_mot_de_passe`.
- `/connexion` : messages explicites pour `?error=confirm_invalid` / `confirm_expired` et succès `?confirmed=1`.
- Le flux PSC n'est pas touché.

### UX / UI — Badge « acronymes » dans le hero d'accueil
- 6e badge flottant dans l'illustration animée du hero : nombre d'acronymes du glossaire. `getSiteStats` compte désormais la table `acronymes`.

### Feature — Enrichissement éditorial : listes, liens, éditeur riche du mot éditeur
- `sanitizeHtml` étendu : autorise les listes (`ul/ol/li`) et les liens (`<a href>` sécurisés — schémas `http(s)`/`mailto` uniquement, `target`/`rel` forcés). Filet : un contenu en texte brut voit ses retours à la ligne convertis en `<br>`.
- `RichTextEditor` : nouveau mode `minimal` (toolbar gras/italique/souligné/listes/lien) — branché sur les 2 champs « mot de l'éditeur » de l'espace éditeur (auparavant de simples textareas).
- Sécurité : le « mot de l'éditeur » (page éditeur + page solution via `PublisherWord`) est désormais rendu via `sanitizeHtml` → ferme le risque XSS (champs éditables par les éditeurs).
- Fix affichage : les modales étude clinique / questionnaire-thèse utilisaient `prose prose-sm` (classes inexistantes — plugin Typography non installé) → paragraphes collés. Remplacé par la classe maison `.prose-custom`.
- Images des études : cadrage `object-top` (évite de rogner le haut du visuel).

### TODO — Mises à jour
- Marqué terminé : « Passer en main avec Next.js 16 », « Refacto questionnaires d'évaluation », « Durcir generateAcronyme », questionnaire d'évaluation télétransmission (déjà livré le 2026-05-17).
- Actualisé : « Régler les vulnérabilités npm » (15 vulnérabilités, plus 26).
- Supprimé : « Pistes futures génération avatar perso depuis photo ».
- Ajout : « Captcha anti-bots Cloudflare Turnstile sur l'inscription » (le garde-fou actuel est temporel).
- Ajout : « Reset mot de passe — passer au lien HMAC idempotent » (même bug de pré-scan latent que la confirmation d'inscription).
- Archivage `/todo-clean` : 10 items terminés déplacés vers `TODO-archive.md`.

---

## [2026-05-20] — Correctif sécurité : prise de contrôle de compte via la fusion + ajustements acronymes/admin

### Sécurité — Faille de prise de contrôle de compte dans la fusion de comptes (`completeProfile`)
- **Contexte** : revue de sécurité de la branche `dev` (en amont d'un test d'intrusion white hat). Une vulnérabilité critique a été identifiée dans le parcours de fusion de comptes.
- **Faille** : `completeProfile` détectait qu'un `contact_email` saisi appartenait déjà à un autre compte et renvoyait directement au navigateur un jeton de fusion HMAC valide — sans jamais vérifier que l'appelant possède cette boîte mail. Un attaquant authentifié pouvait saisir l'email d'un confrère, obtenir le jeton, choisir le compte de la victime comme compte conservé dans `mergeAccounts`, et récupérer une session authentifiée sur ce compte. = prise de contrôle complète + destruction du compte victime.
- **Fix** : le jeton de fusion n'est plus jamais renvoyé au client. En cas de conflit, `completeProfile` envoie le lien `/fusionner-compte?token=...` **par email** à l'adresse saisie et retourne `{ status: 'FUSION_EMAIL_SENT' }`. Recevoir le lien prouve la possession de la boîte. La page `/completer-profil` affiche un écran « Vérifiez votre boîte mail » au lieu de rediriger.
- **Migration BDD** : nouveau template email `fusion_comptes` inséré dans `email_templates` (contenu encapsulé dans le `master_layout`, variable `{{lien_fusion}}`, éditable depuis `/admin/emails`).
- `merge.ts` et le callback PSC : inchangés — le chemin PSC reste sûr car la fusion y est déclenchée après un match RPPS (identité vérifiée par l'État).
- **Second point du rapport écarté** : la server action `generateAcronyme` sans `assertAdmin()` — impact limité à de la consommation d'API externe, hors périmètre vulnérabilité. Durcissement recommandé mais non bloquant (ajouté à la TODO).

### Fix — Détection des acronymes : regex plus robuste
- `buildRegex` (`acronymesCache.ts`) : tri des sigles par longueur décroissante (les expressions longues priment sur les courtes, ex. « Téléservices CNAM de base » avant « CNAM ») + frontières par lookaround `(?<!\w)…(?!\w)` au lieu de `\b` (qui cassait quand un sigle commence/finit par un caractère non-mot, ex. un guillemet).

### Admin — Filtre catégories de la page solutions
- `admin/solutions/page.tsx` : `getCategories()` → `getAllCategoriesAdmin()` pour le filtre par catégorie (inclut les catégories non visibles côté public, ex. catégories inactives).

### TODO — Mises à jour
- Ajout : durcir `generateAcronyme` avec `assertAdmin()` (recommandation revue sécurité, non bloquant).

---

## [2026-05-19] — Module Communautés autour des solutions + bouton retour en haut + claim éditeur enrichi + fixes UI mobile

### Feature — Module « Communautés autour des solutions »
- **Migration SQL** : table `solution_communautes(id, solution_id, type, nom, url, description, statut, proposed_by, proposer_email, note_admin, created_at, approved_at)` avec CHECK sur `type` (whatsapp/telegram/discord/facebook/forum/autre) et `statut`. FK ON DELETE CASCADE sur solutions, FK ON DELETE SET NULL sur `auth.users`. GRANTs explicites (anticipation 2026-10-30), RLS lecture publique pour les `approuve` uniquement.
- **UI publique** : composant `SolutionCommunautesCard` en bas de la fiche solution (colonne gauche, après `SupportSection`). Version compacte : barre fine d'une ligne quand vide, liste dense avec icônes colorées par type quand des liens existent. Modal `ProposeCommunauteModal` (sélecteur type + nom facultatif + URL + description + email pour anonymes).
- **Soumission** : ouverte aux connectés ET anonymes (avec email facultatif pour notification). Seule l'URL est obligatoire — si nom non fourni, fallback automatique sur le hostname de l'URL (ex. `chat.whatsapp.com`).
- **Server actions** : `src/lib/actions/solution-communautes.ts` (`submitSolutionCommunaute`, `listSolutionCommunautesAdmin`, `setStatutCommunaute`, `deleteSolutionCommunaute`).
- **Notif email** : best-effort à `contact@100000medecins.org` à chaque nouvelle proposition. Notif au proposeur (si email fourni) lors du passage à `approuve` avec lien direct vers la fiche solution.
- **Admin** : page `/admin/communautes` + `CommunautesAdminClient` (filtres statut/type, actions Approuver/Refuser/Remettre en attente/Supprimer). Nouvel item sidebar admin « Communautés » avec icône `MessageCircle` et badge en attente. Extension `getAdminBadges()` avec champ `communautes`.

### Feature — Bouton « Retour en haut » contextuel
- Nouveau composant `ScrollToTopButton` intégré dans `Footer.tsx` (présent sur toutes les pages publiques, absent du back-office admin).
- Visible uniquement quand (a) on a scrollé d'au moins 1 viewport (page assez longue) ET (b) il reste moins de 800px avant le bas. Sur pages courtes ne s'affiche jamais.
- Bouton flottant rond accent-blue bottom-right, smooth scroll au clic.

### Feature — Claim éditeur : champ « Précisez votre rôle / fonction » facultatif
- `completer-profil/page.tsx` + `mon-compte/profil/page.tsx` : nouveau state `roleMessage` + textarea redimensionnable (`resize-y`, min-h 72px ≈ 3 lignes) qui s'affiche quand un éditeur/solution est sélectionné dans le dropdown (et pas en mode « Autre »). Stocké dans la colonne existante `editeur_claims.libre_texte` (pas de migration).
- `AdminEditeurClaims.tsx` : libellé « Texte libre » remplacé par « Message du demandeur » (cohérent avec les 2 sémantiques : rôle/fonction quand éditeur sélectionné, nom de solution proposée sinon). Ajout `whitespace-pre-wrap` pour respecter les retours à la ligne du textarea.

### UX / UI — Plusieurs fixes mobile sur la fiche solution + catégorie + glossaire
- **Fiche solution mobile** : carte `MainFeatures` (sidebar) masquée en `< lg` (cheveu sur la soupe quand la sidebar passe en dessous du contenu, et les données métier perdent leur contexte d'analyse).
- **Hero catégorie mobile** : icône avant le titre masquée en `< md` (doublon avec l'illustration de droite). Suppression du `mb-2` mobile sur le `h1` pour aligner verticalement le titre avec l'image (le `mb-6` desktop est conservé pour espacer de l'intro).
- **Glossaire** : fix espace manquant entre le nombre et le mot « acronymes » dans le sous-titre (« 65acronymes » → « 65 acronymes »). Cause : trimming JSX entre expression `{}` et texte par Next 16 Turbopack. Fix : template literal pour forcer l'espace dans la chaîne.

### Infrastructure — Types Supabase régénérés
- `src/types/database.ts` régénéré pour inclure `solution_communautes`. Nettoyage manuel de l'artefact plugin `<claude-code-hint>` (réinjecté à chaque génération — récurrent) et du message d'update CLI à la fin du fichier (mélange stdout/stderr lors de la redirection).

### TODO — Mises à jour
- Item « Favoriser l'entraide entre utilisateurs (« trucs et astuces ») » partiellement traité par le module Communautés (la piste « lien vers groupe WhatsApp/Telegram/forum » est livrée).

---

## [2026-05-18] — Solutions liées + admin avatars catalogue + bascule génération perso text2image + acronymes disambiguation

### Feature — Solutions liées (table `solution_liens` + UI sidebar + admin + seed initial)
- Migration SQL : table `solution_liens(id, solution_a_id, solution_b_id, type, created_at)`, lien non-dirigé (CHECK `a_id < b_id` + UNIQUE sur `(a_id, b_id, type)`), FK ON DELETE CASCADE, GRANTs explicites (anticipation Supabase 2026-10-30), RLS lecture publique.
- Types autorisés : `meme_suite`, `interoperable`, `embedded`, `partenariat`.
- **UI publique** : composant `SolutionLiensCard` (sidebar de la fiche solution) — vignettes logo + nom + catégorie + libellé du type. Click → fiche de l'autre solution dans sa catégorie.
- **Admin** : `SolutionLiensManager` dans le formulaire d'édition d'une solution (recherche + sélecteur type).
- **Server actions** : `src/lib/actions/solution-liens.ts` (`createLien`, `deleteLien`).
- **DB queries** : `src/lib/db/solution-liens.ts` (lecture publique des liens d'une solution avec jointure sur l'autre fiche).
- **Seed initial — 22 liens créés via SQL Editor** :
  - 11 liens Télétransmission↔LGC d'origine (`meme_suite`) — Doctolib Tt↔Médecin, VitalZen↔Weda, MLM Tt↔MLM, Crossway Tt↔Crossway, AxiSanté Tt↔AxiSanté 5, HelloDoc Tt↔HelloDoc, Libellia Tt↔Libellia, Hypermed Tt↔HyperMed, Desmos Médecins Tt↔Desmos Médecin, Odaiji Tt↔Odaiji, Acteur.fr Tt↔Acteur.fr
  - 1 lien `embedded` : Stellair Intégral↔Odaiji Tt
  - 2 liens `interoperable` : Simply Vitale↔MLM, Simply Vitale↔Crossway
  - 3 liens `meme_suite` cross-éditeurs : HelloDoc Edition SESAM↔HelloDoc, ExpressVitale↔Medistory, AxiAM↔AxiSanté 5 (historique CGM)
  - 5 liens suite Doctolib (`meme_suite`) : Médecin↔Agenda↔Tt + Doctolib Assistant relié aux 3 autres

### Admin — Manager du catalogue d'avatars (`/admin/utilisateurs/avatars`)
- CRUD complet du catalogue d'avatars (67 fiches) avec drag & drop pour l'ordre (`@dnd-kit/sortable`).
- Création / suppression / réordonnement / upload de nouveaux PNG vers le bucket Storage `avatars/`.
- Server actions dédiées (`src/lib/actions/admin-avatars.ts`).
- Nouveau layout `src/app/admin/utilisateurs/layout.tsx` qui rassemble les sous-pages (gestion users + avatars).

### Module — Bascule génération avatar perso : img2img → text2image
- **Contexte** : la pipeline img2img Retro Diffusion (photo user → pixel art) livrée le 2026-05-17 ne donnait pas un rendu satisfaisant — fidélité à la photo trop élevée pour donner un vrai look catalogue (les essais ressemblaient à des photos pixelisées plutôt qu'à des avatars de style cohérent).
- **Décision** : abandon img2img, bascule vers **text-to-image** avec description fournie par l'user (champ texte, 10-300 caractères). Prompt master appliqué côté serveur : `pixel art portrait, ${desc}, frontal bust, chunky pixels, 8-bit retro, transparent bg, friendly face`. Résolution native 64×64 puis upscale nearest ×4 → 256×256 via `sharp`.
- **Style aligné** sur le catalogue low_res 64 (sans le mot "Bullfrog" qui faisait littéralement apparaître des grenouilles quand RD filtrait les IP).
- **UX** (`<RequestCustomAvatar>` réécrit) : textarea + bouton Générer + display résultat + boutons "Choisir" / "Re-générer". Quota inchangé (3 par 24h, exemptions par env var).
- **Cleanup auto désactivé** : `cleanupAbandonedPersonalAvatars` n'est plus appelé à chaque génération / sélection d'avatar — l'user veut pouvoir conserver tous ses avatars perso (anciens choix + essais) dans la grille "Mes avatars personnels" et les supprimer manuellement via ✕ rouge.

### Feature — Acronymes : champ `disambiguation` + génération auto IA + intégration tags
- **Champ `disambiguation`** : nouvelle colonne TEXT NULL sur `acronymes`, pour préciser entre plusieurs significations possibles d'un même sigle. Champ texte optionnel dans le form CRUD admin.
- **Suppression du `.toUpperCase()` automatique** : certains sigles ont une casse mixte intentionnelle (ex. `ADRi`, `DMTi` — le `i` en minuscule signifie "intégré").
- **Génération auto IA** (`src/lib/actions/generateAcronyme.ts`) : nouvelle server action qui, à partir d'un sigle, génère définition + description courte via l'API Anthropic. Bouton "Générer avec IA" dans le form admin — permet de pré-remplir rapidement les champs à valider / ajuster.
- **Intégration sur les libellés de tags** : `<AcronymText>` désormais appliqué dans `SolutionFilters.tsx` — les sigles dans les filtres deviennent survolables avec tooltip définition (notamment les 7 téléservices CNAM `ADRi`, `AATi`, `ALDi`, `DMTi`, `IMTi`, `HRi`, `INSi`). Idem dans `GlossaireClient` et la page `/glossaire`.
- **Cache** (`acronymesCache.ts`) : adaptation pour le nouveau champ disambiguation.

### Fix — Hint FK explicite sur les jointures avatars
- **Symptôme** : depuis la migration `users.portrait` `text` → `uuid` + FK (livrée 2026-05-17), certaines requêtes Supabase utilisant `avatar:avatars(url)` étaient ambigües côté PostgREST.
- **Fix** : explicitation du nom de la contrainte FK dans les selects → `avatar:avatars!users_portrait_fkey(url)` dans `src/lib/db/users.ts` (`getUserById`) et `src/lib/db/evaluations.ts` (`getAvisUtilisateurs`, `getLastAvisUtilisateurs`, `getAvisUtilisateursPaginated`).

### Docs — Refonte du brouillon questionnaire téletransmission
- `docs/2026-05-17-teletransmission-questionnaire.md` retravaillé en prévision du chantier "Questionnaire d'évaluation pour la catégorie Télétransmission" (TODO en attente).

### Fix — Typing `Awaited<Props['searchParams']>` dans `/gerer-notifications` (Next.js 16)
- Petit ajustement : `searchParams` est une Promise en Next 16, le helper `renderContent` doit le recevoir `Awaited` pour éviter l'erreur TypeScript.

### TODO — Mises à jour
- Marqué terminé : "Solutions liées (interopérabilités, suites produits)" — table + UI + seed initial 22 liens livrés.

---

## [2026-05-17] — Migration complète des avatars (catalogue + perso + bannière)

### Module — Renouvellement du catalogue d'avatars (67 nouveaux)
- 60 médicaux générés via API Retro Diffusion (RD Plus + Classic + prompt master Bullfrog v1) + 17 décalés "geek" (jedi, wookie, yoda, robot, sorcier, chevalier, pirate, ninja, samouraï, cowboy, vampire, astronaute, steampunk, princesse, viking, détective, boxer, sorcière, cyborg, savant fou) — archétypes génériques, pas de personnages identifiables nommément (choix IP).
- Pipeline scripté de bout en bout : `scripts/generate-avatars.ts` (batch 80 prompts × 2 variantes = 160 PNG), `scripts/finalize-avatars.ts` (tri → renommage `avatar-1..67.png` + upscale x2 nearest neighbor 256×256), `scripts/upload-avatars-to-supabase.ts` (bucket Storage public + génération SQL d'insert).
- Coût final : ~10 USD pour 160 images (estim initiale 30 USD largement surévaluée).
- Doc complète du style + prompts + workflow dans `docs/2026-05-17-avatars-prompts-theme-hospital.md` (historique des décisions plans A/B/C tracé).

### Module — Migration BDD avatars (URL → UUID + FK)
- `users.portrait` : type `text` → `uuid`, FK `users_portrait_fkey` vers `avatars(id)` avec `ON DELETE SET NULL`.
- `avatars` : ajout colonnes `display_order INTEGER` (catalogue : 1-50 médicaux puis 51-67 décalés) et `user_id UUID NULL REFERENCES users(id) ON DELETE CASCADE` (catalogue : NULL ; perso : user_id).
- Nouvelle table `avatar_generations` (id, user_id, created_at) pour le tracking du quota + RLS (self read).
- Reset complet : `UPDATE users SET portrait = NULL` (révoque migration random de la veille qui assignait un avatar arbitraire à 5 908 utilisateurs sans considération de genre/ethnie) + `DELETE FROM avatars` (49 anciens supprimés).
- GRANTs explicites sur `avatar_generations` (anticipation Supabase 2026-10-30).
- Types TS régénérés.

### Feature — Génération d'avatar personnel à partir d'une photo (img2img Retro Diffusion)
- Server action `generatePersonalAvatar(formData)` : appel API RD avec `input_image` base64 + `prompt_style: rd_plus__classic` + `strength: 0.65` (équilibre fidélité photo / stylisation pixel art). PNG résultat uploadé dans `avatars/personal/<user_id>/<ts>.png` + ligne `avatars` avec `user_id` non-NULL.
- Quota : 3 générations / 24h par user (table `avatar_generations` + helper `getRemainingAvatarGenerations`). Exemption via env var `AVATAR_QUOTA_UNLIMITED_EMAILS` (séparés par virgules) — affiche le décompte mais autorise au-delà de 0.
- **RGPD** : la photo source n'est jamais stockée, juste envoyée à l'API RD. Seul le PNG résultat (stylisé pixel art) est conservé.
- Cleanup automatique : à chaque génération / sélection / suppression d'avatar, les essais perso non choisis sont supprimés (BDD + fichier Storage) via `cleanupAbandonedPersonalAvatars()`. Au plus 1 avatar perso stocké à la fois par user (son portrait actuel).
- Script de garbage collection des orphelins Storage : `scripts/cleanup-avatar-storage.ts` (compare fichiers `avatars/personal/**/*.png` vs lignes BDD, supprime les fichiers non référencés). À lancer ponctuellement.

### UX / UI — Page profil + bannière
- **Bannière `<NouveauxAvatarsBanner>`** : insérée dans `/mon-compte/layout.tsx`, affichée si `users.portrait IS NULL` ET cookie `avatars_banner_dismissed` pas set. Mode accordéon : ligne compacte avec icône Sparkles + 5 avatars chevauchés en illustration + chevron, déploie la grille complète + lien mailto "Aucun ne me ressemble — envoyer une photo" + lien "Ne plus jamais m'afficher". Cookie 1 an.
- **Page profil `Mon avatar`** : 2 sections distinctes "Mes avatars personnels" (au-dessus si l'user en a) puis "Catalogue", médaillons ronds avec fond pastel `bg-surface-light` (PNG transparents préservés), grille 4 cols mobile / 8 sm / 10 md, bouton Supprimer à côté de Changer en mode compact, ✕ rouge en hover sur chaque avatar perso (avec confirmation).
- Composant `<RequestCustomAvatar>` (replié par défaut, visible uniquement quand la grille de sélection est ouverte) : upload photo (max 5 Mo), preview, bouton Générer avec loader 5-15s, affichage du résultat + bouton "Le choisir comme avatar" + "Re-générer (utilise un crédit)", display du quota restant + mention "illimité pour ton compte" pour les exemptés.

### Décisions assumées (choix éditoriaux / techniques)
- Style final : compromis "pixel art cartoon moderne 16-bit propre" entre Bullfrog et Stardew Valley. Le Bullfrog Theme Hospital pur n'était pas reproductible de façon homogène avec RD Plus (biais "jeune femme → anime" trop fort, même bombardé d'anti-anime). Le rendu retenu privilégie la cohérence du set sur la pureté du style cible.
- Pas de portraits voilés dans le set médical (choix éditorial assumé — la diversité passe par âges, ethnies, coupes de cheveux, tenues).
- Archétypes geek génériques uniquement (pas de Yoda/Pikachu/Link nommément) pour éviter tout risque IP.
- Fond transparent dans les PNG ; les "médaillons" pastels sont reproduits via `bg-surface-light` côté CSS (flexible, modifiable sans toucher aux images).

### TODO — Mises à jour
- Marqué terminé : "Remplacer les avatars utilisateurs" (entrée Avatars de la TODO).
- À venir : page admin `/admin/avatars` (CRUD via Supabase Storage, drag & drop pour l'ordre, ~2-3h de dev, non bloquant).

---

## [2026-05-16] — Stats activité utilisateurs + parcours "Proposer une vidéo"

### Feature — Colonne « Dernière connexion » dans `/admin/utilisateurs`
- Source : `auth.users.last_sign_in_at` (natif Supabase, MAJ à chaque login email/MDP **et** PSC).
- Lu côté serveur via `supabase.auth.admin.listUsers` paginé (1000/page) puis mergé par id avec les profils publics. Coût : ~6 appels paginés sur ~5 916 users → page un peu plus lente au premier hit (admin only, force-dynamic, acceptable).
- UI : nouvelle colonne triable, format relatif (« il y a 3j », « il y a 2 mois », etc.), tooltip avec date+heure complète au survol. Affichage italique gris pour les comptes jamais connectés.

### Feature — Stats d'activité dans `/admin/statistiques`
- 3 nouvelles cards KPI : **Actifs 7 jours / 30 jours / 90 jours** (avec % du total).
- LineChart « Dernière connexion par mois (12 derniers mois) » — note d'avertissement explicite sous le graphe : Supabase ne stocke que la dernière connexion → ce n'est pas un vrai MAU mais un proxy d'activité historique. Pour un vrai MAU, il faudrait un cron qui snapshotte quotidiennement.
- BarChart horizontal « Distribution de l'inactivité » — 7 buckets exclusifs : <7j / 7-30j / 30-90j / 90-180j / 180-365j / >1 an / Jamais connecté. Utile pour identifier la cohorte fantôme à recibler.
- Réutilise les composants `LineChart`, `BarChartHorizontal`, `KpiCard` et `Panel` déjà existants.

### Feature — Parcours utilisateur « Proposer » (Idée / Correction / Vidéo) + modération admin
- **Sidebar `/mon-compte`** : nouvel item "Proposer" (icône Sparkles), actif sur tout le sous-arbre `/proposer/*`, caché pour les éditeurs.
- **Espace `/mon-compte/proposer`** avec 3 onglets dans cet ordre : **Idée** (par défaut) → **Correction** → **Vidéo**. Layout client avec tab nav (border-bottom, pas de page reload entre onglets).
- **Migration SQL** : nouvelle table `propositions_utilisateurs` (id, user_id FK auth.users ON DELETE SET NULL, type CHECK('idee','correction'), titre, description, url_concernee, statut CHECK('en_attente','traite','refuse'), admin_notes, created_at, updated_at). GRANTs explicites (anticipation 2026-10-30) + RLS (utilisateur ne voit/crée que ses propres propositions). Index sur statut, user_id, type.
- **Migration SQL videos** (déjà appliquée plus haut dans la journée) : `ALTER TABLE videos ADD COLUMN created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL` + `CREATE INDEX idx_videos_statut`. Statuts videos étendus : `publie`, `brouillon`, `en_attente`, `refuse`.
- **Composant partagé** `src/components/mon-compte/PropositionForm.tsx` pour Idée et Correction (mêmes champs, copy distincte par type). Champ URL pré-rempli automatiquement avec `document.referrer` same-origin sauf si on vient déjà du sous-arbre `/proposer/` (évite que les changements d'onglet écrasent l'URL).
- **Server actions** (`src/lib/actions/propositions.ts`) : `submitProposition({type, titre, description, urlConcernee})` (utilisateur connecté → INSERT statut='en_attente' + envoi email best-effort), `setPropositionStatut(id, statut)`, `deleteProposition(id)`. Garde `assertAdmin` pour les 2 dernières.
- **Server actions vidéos** (`src/lib/actions/videos.ts`) : inchangées — `submitVideoProposal`, `approveVideoProposal`, `rejectVideoProposal`.
- **Notification admin email** : à chaque nouvelle proposition (idée ou correction), envoi SendGrid à `contact@100000medecins.org` avec proposeur, titre, URL concernée, description, lien vers `/admin/propositions`. Best-effort : si SendGrid down ou clé absente, l'INSERT a déjà eu lieu — l'utilisateur ne voit pas l'erreur.
- **Admin `/admin/propositions`** : page de modération avec filtres (statut : En attente / Toutes / Traitées / Refusées + type : Tous / Idée / Correction). Pour chaque proposition : icône+couleur par type, titre, description (whitespace-pre-wrap), proposeur (lien mailto si email), URL concernée (résolue en absolute pour `/...` paths), boutons Traiter / Refuser / Remettre en attente / Supprimer.
- **Admin `/admin/videos`** : panel "Propositions à modérer" déjà en place depuis ce matin (mêmes patterns, table `videos`).
- **Badges** : `getAdminBadges()` étend la signature avec `propositions: number` (en plus de `videos: number`). Sidebar admin : badge ajouté aux items "Vidéos & Tutos" et "Propositions" (nouvel item après Vidéos).
- **VideoForm** : sélecteur de statut élargi (`publie`, `brouillon`, `en_attente`, `refuse`).
- **Sécurité publique** : les requêtes `getHomepageVideos`, `getVideos`, `getStoriesTutos` filtrent déjà sur `statut='publie'` → propositions en attente et refus invisibles côté front. Les propositions idée/correction ne sont jamais exposées en public.
- **Restructure UI** : la page provisoire `/mon-compte/proposer-video` créée plus tôt dans la journée a été supprimée (remplacée par `/mon-compte/proposer/video`).

### Fix — `assertAdmin()` des nouvelles actions admin propositions / vidéos

- **Symptôme** : « Non autorisé » au clic sur Traiter / Refuser / Supprimer dans `/admin/propositions`, et idem sur Publier / Refuser dans le panel pending de `/admin/videos`.
- **Cause** : `assertAdmin()` (dupliqué dans `propositions.ts` et `videos.ts`) cherchait un user Supabase avec `role='admin'`. Or l'admin du site est cookie-based HMAC (`admin_token` dérivé de `ADMIN_PASSWORD`), pas Supabase Auth — l'admin n'a donc pas de session Supabase avec ce rôle.
- **Fix** : alignement sur le pattern déjà dupliqué dans `admin.ts`, `groupes.ts`, `questionnaires.ts` — `generateToken()` + vérif cookie `admin_token`. `submitProposition` et `submitVideoProposal` (côté utilisateur connecté) restent inchangées.

### Fix — Vidéo approuvée invisible dans `/admin/videos` jusqu'au reload

- **Symptôme** : après acceptation d'une proposition vidéo, la vidéo passait bien à `statut='publie'` en base mais n'apparaissait pas dans la liste principale sans F5.
- **Cause** : `VideosAdminList` est un client component qui initialise son state via `useState(() => buildItems(initialVideos, rubriques))` — appelé une seule fois au mount. `revalidatePath('/admin/videos')` côté serveur n'a aucun effet visible tant que le client ne refetch pas ses props.
- **Fix** : `router.refresh()` ajouté dans `VideosPendingPanel.tsx` après approve/reject réussi (force le refetch). `useEffect` ajouté dans `VideosAdminList.tsx` qui re-synchronise `items` quand l'ensemble des IDs côté serveur change. Clef stable basée sur les IDs uniquement (séparateur `'|'` entre vidéos et rubriques) → un drag & drop local en cours n'est pas écrasé tant qu'aucun ajout/suppression n'arrive en parallèle.

---

## [2026-05-16] — Fix avatars : format legacy `Avatars/` + uniformisation avatar-28 (bug source Firebase)

### Fix #1 — `users.portrait` au format relatif `Avatars/avatar-XX.png`
- **Symptôme** : sur la page solution `/solutions/.../weda`, l'avatar de l'utilisateur "Ahc" (CESAR ANCELLE-HANSEN) s'affichait cassé (icône image brisée).
- **Cause** : `users.portrait` contenait `Avatars/avatar-28.png` (chemin relatif sans `/` initial). Le navigateur tentait de résoudre depuis l'URL courante → 404. Format attendu côté code : `/images/portraits/avatar-XX.png` (servi depuis `public/images/portraits/`).
- **Périmètre** : 60 utilisateurs sur 5 916 (le reste avait déjà le bon format).
- **Fix** : `UPDATE users SET portrait = REPLACE(portrait, 'Avatars/', '/images/portraits/') WHERE portrait LIKE 'Avatars/%'` → 60 lignes corrigées.

### Investigation — distribution anormale `avatar-28` partagée par 99,8 % des comptes
- **Constat post-fix #1** : 5 898 / 5 916 utilisateurs (99,8 %) avaient `/images/portraits/avatar-28.png`. Pas un effet du fix #1 (5 838 l'avaient déjà avant), mais le fix l'a rendu visuellement plus flagrant sur la page Weda.
- **Vérifications côté code Supabase** : DEFAULT de la colonne `portrait` = NULL (confirmé par test d'insertion). Aucun INSERT applicatif ne force avatar-28 (parcours `/completer-profil` initialise `selectedAvatar = null`, scripts d'inscription `createUserProfile`, callbacks PSC, `auth/confirm`, `evaluation.ts` — tous laissent `portrait` absent ou recopient la valeur source).
- **Vraie cause — bug natif Firebase (ancien site)** : query sur Firestore production via `firebase-admin` (JSON conservé sur le laptop) → sur 6 437 docs `users`, **6 421 avaient `Avatars/avatar-28.png`** (99,8 %), 7 avaient un avatar personnalisé, 1 NULL, 8 sans champ portrait. L'ancien site forçait `avatar-28` comme valeur par défaut. Le script de migration `migrate-firebase-to-supabase.ts` (ligne 429) a fidèlement recopié via `portrait: d.portrait || null` — pas de bug de migration, pas de bug Supabase, **uniquement Firebase amont**.
- **Conséquence** : pas de patch code à faire — les nouvelles inscriptions web ne récidivent pas (vérifié : sur les inscriptions récentes avec heure précise, Julienne 2026-05-15 → avatar-3, Joris 2026-04-25 → avatar-41).

### Fix #2 — Redistribution aléatoire des `avatar-28` sur les 48 avatars du catalogue
- `UPDATE users SET portrait = '/images/portraits/avatar-' || (floor(random() * 48) + 1)::int || '.png' WHERE portrait = '/images/portraits/avatar-28.png'` → 5 898 lignes redistribuées.
- Vérif : top 10 entre 132 et 148 par avatar, attendu ~123 (variance conforme à un tirage uniforme sur 48 valeurs).
- **Effet de bord négligeable** : statistiquement 1 utilisateur sur 5 898 avait peut-être réellement choisi `avatar-28` — il sera re-randomisé. Tolérable.
- 9 utilisateurs au portrait NULL laissés intacts.

### Reste à faire (non bloquant)
- La vraie migration vers UUID décrite dans `docs/2026-05-08-avatars_migration_plan.md` permettrait de changer les images sans `UPDATE` massif. Non urgent — l'avatar du site est maintenant cohérent.

---

## [2026-05-15] — DMARC `pct=10` → `pct=50` + nettoyage legacy

### Ops — DMARC `pct=10` → `pct=50` sur `100000medecins.org`
- Analyse des 4 rapports DMARC reçus depuis le passage à `pct=10` (2026-05-03) : 1 rapport Outlook (2026-04-25, encore en `p=none`) + 3 rapports Google (2026-05-10, 11, 13).
- 24 mails observés au total, 2 sources identifiées et 100 % alignées :
  - **Gandi** (217.70.183.x, IPv6 `2001:4b98:dc4:8::`) — DKIM selector `gm1`, SPF `100000medecins.org` — 5 mails.
  - **SendGrid** (149.72.x, 159.183.x) — DKIM selector `s1` + `sendgrid.info/smtpapi`, SPF `em1895.100000medecins.org` — 19 mails.
- 0 record en échec, 0 source inconnue, 0 disposition quarantine appliquée. Volume faible (essentiellement des tests pré-launch vers Gmail/Outlook) mais signal propre.
- Record DNS `_dmarc.100000medecins.org` mis à jour : `v=DMARC1; p=quarantine; pct=50; rua=mailto:david.azerad@100000medecins.org` (les tags `sp`, `adkim`, `aspf`, `np`, `fo` omis reprennent les défauts qui matchent la config précédente).
- Prochaine étape prévue ~2026-05-29 à 2026-06-05 : passage à `pct=100` après 2 semaines de stabilité et idéalement un envoi groupé légitime entre-temps. Puis `p=reject` 2-3 semaines plus tard si tout reste clean.

### Chore — Suppression des anciens dossiers `Frontend-V2-main` (post-migration Synology)
- Laptop : `C:\Users\david\Documents\100 000 Médecins\Claude IA\Frontend-V2-main` supprimé. Le `node_modules` résiduel (10 paquets) plantait l'Explorer Windows à cause de la limite 260 chars sur les chemins profonds — contourné via `robocopy /MIR` depuis un dossier vide temporaire.
- Desktop : commande équivalente fournie à exécuter via Synology Drive ou en local. À confirmer si la synchro Synology bidirectionnelle a déjà propagé la suppression côté NAS.
- Item TODO "Supprimer les anciens dossiers Frontend-V2-main" barré côté laptop (date 2026-05-15). Repo migré hors Synology depuis le 2026-04-25 → 3 semaines de stabilité, largement au-delà du délai prévu de 1-2 semaines.

---

## [2026-05-14] — Refonte pseudo (vide par défaut) + fix build database.ts

### Fix — Ligne artefact de plugin dans `src/types/database.ts` (cassait le build)
- `database.ts` contenait une ligne `<claude-code-hint v="1" type="plugin" value="supabase@claude-plugins-official" />`, committée dans `a9937de` — artefact du plugin Claude Code `supabase`.
- Ce n'est pas du TypeScript valide → `npm run build` / `tsc` échouent → le déploiement Vercel aurait échoué.
- Ligne retirée. À surveiller côté config du plugin pour éviter que ça se reproduise.

### Refactor — Pseudo vide par défaut, fallback "Prénom N." calculé à l'affichage
- **Constat** : le texte d'aide promettait "si non rempli → prénom + initiale", mais ce fallback n'était implémenté nulle part. Les composants d'avis faisaient `pseudo || 'Anonyme'`. Un auto-remplissage du pseudo avec la partie locale de l'email (`createUserProfile`, `updateProfile`, `evaluation.ts`) masquait le trou — on voyait la partie email au lieu de 'Anonyme'.
- **A — Arrêt de l'auto-remplissage** : `createUserProfile` n'insère plus de pseudo, `completeProfile` fait `pseudo?.trim() || null`, `updateProfile` ne re-remplit plus si vide, `evaluation.ts` n'insère plus de pseudo. La page profil envoie désormais `null` (et non `undefined`) pour qu'un pseudo vidé soit réellement effacé en base.
- **B — Vrai fallback à l'affichage** : nouveau helper `src/lib/displayName.ts` → `getDisplayName({ pseudo, prenom, nom })` retourne `pseudo` sinon `"Prénom N."` sinon `"Anonyme"` (dernier cas : users sans prénom, ex. évaluations anonymes). Les requêtes `getAvisUtilisateurs` / `getLastAvisUtilisateurs` / `getAvisUtilisateursPaginated` (`evaluations.ts`) et `getUserById` (`users.ts`) chargent maintenant `nom, prenom`. Types alignés (`models.ts` + types inline des composants). Helper utilisé dans `AvisUtilisateurs`, `UserReviewsSidebar`, `ConfrereTestimonials`.
- **C — Texte d'aide profil** : "Si laissé vide, vos avis publiés afficheront votre prénom suivi de l'initiale de votre nom."
- **Existant non touché** : les pseudos déjà en base (partie email ou "Prénom N." selon le parcours d'origine) sont laissés tels quels — seules les sauvegardes futures sont propres.

---

## [2026-05-14] — Footer désabonnement : 3 senders + 3 templates transactionnels + doc

### Fix — Footer "Gérer mes notifications" retiré des 3 templates transactionnels
- **Constat (mea culpa)** : j'avais incorrectement supposé hier que les mails de reset mdp étaient des mails Supabase natifs. Vérification faite, le template `reinitialisation_mot_de_passe` est bien envoyé par notre code (`sendPasswordReset` → `admin.generateLink` pour générer le lien + `buildEmail` + SendGrid). Le bug "lien mort" rapporté par un utilisateur le 13/05 venait donc bien d'un mail à nous.
- **Mais** : pour les mails transactionnels/sécurité (`reinitialisation_mot_de_passe`, `verification_psc`, `suppression_compte`), le footer "Gérer mes préférences" n'a pas de sens — l'utilisateur ne peut pas opter-out (la page elle-même affiche "Les emails de compte ne peuvent pas être désactivés"). Donc plutôt que de "réparer" le lien avec la nouvelle archi HMAC, on retire le footer entièrement de ces 3 templates.
- **Mise à jour BDD** : 3 templates UPDATE'd via `scripts/clean-transactional-email-templates.mjs` (dry-run par défaut, --apply pour écrire). Le bloc `<p>...{{lien_desabonnement}}...</p>` retiré, le logo et la séparation conservés. ~220 chars retirés par template. Idempotent.
- **Tooling créé** : `scripts/dump-email-templates.mjs` (dump des templates choisis vers `tmp/email-templates/{id}.html` pour inspection/backup).

### Fix — 3 routes d'envoi ne passaient pas par `generateUnsubscribeLink()`
- `src/app/api/admin/send-newsletter/route.ts`, `send-infos-mensuels/route.ts` et `test-email/route.ts` hardcodaient `${siteUrl}/mon-compte/mes-notifications` au lieu d'appeler `generateUnsubscribeLink()`. Leurs mails contenaient donc un lien qui exigeait une session loggée → perd l'intérêt du HMAC-only mis en place la veille.
- Patch : import + appel de `generateUnsubscribeLink(user.id, siteUrl)` dans les 3 routes.
- `test-email` : lookup du destinataire en base via son email pour générer un vrai lien HMAC fonctionnel en preview (fallback sur l'URL loggée si destinataire absent de la base) → l'aperçu admin reflète désormais ce que recevront les vrais utilisateurs.

### Docs — Architecture emails : section footer HMAC ajoutée
- `docs/2026-04-27-email-architecture.md` : nouvelle section "Footer Gérer mes préférences (lien HMAC-only)" — explique l'architecture (URL idempotente, HMAC `sha256(EMAIL_SECRET, "notif:uid:iat")`, TTL 1 an, résistance aux scanners Outlook/Gmail), la génération via single source of truth (`generateUnsubscribeLink`), et la contrainte d'inclure `{{lien_desabonnement}}` dans le HTML du template (le `master_layout` ne l'injecte pas automatiquement).
- Checklist d'ajout d'un nouvel email étendue : placeholder à inclure dans le template + appel de `generateUnsubscribeLink` côté code + test du lien après envoi.

### Docs — Drift PSC corrigée dans user-creation-flow + cross-refs entre docs
- `docs/2026-04-30-user-creation-flow.md` §Flux 2 disait "Vérifie OTP côté serveur" alors que le code vérifie l'OTP **côté client** dans `/auth/psc-session` via `supabase.auth.verifyOtp({ token_hash, type: 'magiclink' })`. Le callback se contente de générer un magiclink et de rediriger. Découpage du Flux 2 en 2 étapes distinctes : "Callback PSC" (serveur, prépare le magiclink) et "Création de session" (client, consomme le magiclink).
- Ajout d'un encart "Voir aussi" en tête de chaque doc (`auth-navigation.md` et `user-creation-flow.md`) pointant vers l'autre, avec la séparation explicite des angles : navigation vs données. Pas de fusion — chaque doc reste consultable seul selon le bug qu'on chasse.

### Chore — `.gitignore`
- Ajout de `tmp/` pour éviter de commiter les dumps DB transitoires générés par les scripts d'inspection.

### Refactor — N éditeurs par éditeur + chaîne complète d'édition côté éditeur
- DB : DROP des colonnes `editeurs.culture` et `editeurs.gouvernance` (jamais lues côté code). DROP `editeurs.user_id` : le lien bidirectionnel disparaît au profit de `users.editeur_id` seul, ce qui permet N utilisateurs de partager le même éditeur (employés d'une même boîte). FK `users.editeur_id` passée en `ON DELETE SET NULL` pour éviter les orphelins.
- Backend : `approuverEditeurClaim` simplifié (un seul UPDATE sur users), `assignEditeurToUser` ne touche plus à `editeurs.user_id`, helper `assertEditeurAccessToSolution` factorise la vérif de sécurité, split des actions en `updateEditeurByUser` (champs partagés table editeurs) et `updateSolutionByEditeur` (champs spécifiques solution).
- Page `/mon-compte/mon-espace-editeur` restructurée en 2 blocs : "Mon entreprise" unique (nom_commercial, logo entreprise + titre, website, mot éditeur, contact email/tel/adresse complète) et 1 carte par solution (logo solution, image principale, tarification complète prix_ttc/devise/frequence/duree, galerie). Message clair "demande en cours de validation" si claim pas encore approuvée.
- Côté admin (`/admin/utilisateurs`) : utilise `users.editeur_id` comme source de vérité ; le ✗ "déjà revendiqué" disparaît puisque N users par éditeur est désormais autorisé.

### Feature — Audit log des modifications éditeur + page admin de consultation
- Nouvelle table `editeurs_edit_log` (user_id, table_cible, id_cible, champ, ancienne_valeur, nouvelle_valeur, created_at) avec GRANTs explicites (anticipation Supabase 2026-10-30) + RLS (éditeur ne voit que ses propres logs).
- `updateEditeurByUser` et `updateSolutionByEditeur` lisent les anciennes valeurs avant l'UPDATE, calculent le diff champ par champ, n'enregistrent que les vrais changements.
- Page `/admin/editeurs-log` : tableau triable par date (200 dernières modifications), colonnes date / éditeur / table / champ / avant / après.

### Feature — Point rouge admin (badges modération sur sidebar)
- `getAdminBadges()` (`src/lib/db/admin-badges.ts`) fetch en parallèle les compteurs : `editeur_claims` en_attente, `etudes_cliniques` + `questionnaires_these` en_attente, `emails_campagnes` pending dont `scheduled_at <= now()`.
- Layout admin fetche les badges côté serveur et les passe à la sidebar.
- `AdminSidebar.tsx` : badge (cercle rouge + compteur, "99+" max) à droite du label. Le parent "Solutions" agrège automatiquement les badges de ses sous-items.
- Architecture extensible : pour brancher Blog, Vidéos, Planning plus tard, ajouter une clé dans `AdminBadges` et la requête correspondante.

### Style — Ajustements UI mineurs
- Paddings verticaux réduits sur AboutMission, BlogPreview, RecommendedSoftware (homepage)
- Boutons "Évaluer" et "Site internet" du hero solution rapetissés sur mobile
- "Lire cet article" → "Lire l'article" sur les MissionCard

---

## [2026-05-13] — Refonte désabonnement (HMAC-only) + 2 fixes UI

### Feat — Désabonnement HMAC-only, résistant aux scanners email
- **Symptôme remonté** : utilisateur clique sur "Gérer mes préférences de notification" en bas d'un mail → page d'erreur. Causes côté code écartées au diagnostic (le flow marche en navigation propre).
- **Cause probable** : les scanners anti-phishing (Outlook Safe Links, Gmail) pré-fetchent les URLs sortantes et consomment le magiclink Supabase **single-use** avant que l'utilisateur ne clique → lien mort à l'arrivée.
- **Ancien flow** : `/api/se-desabonner?uid&token` → vérif HMAC → génération magiclink Supabase → redirect `/auth/psc-session` → `verifyOtp` (consomme l'OTP) → session créée → `/mon-compte/mes-notifications`. Faille = la consommation de l'OTP est exposée en GET.
- **Nouveau flow** : `/gerer-notifications?uid&iat&token` rendue par un Server Component, page idempotente (GET ne modifie aucun état). HMAC vérifié côté serveur à chaque toggle (POST avec token rejoué via server action). Aucun magiclink, aucune session créée — le scanner peut pré-fetcher à l'infini, rien ne se consomme.
- **HMAC** : `sha256(EMAIL_SECRET, "notif:<userId>:<iat>")` — `iat` en query param, TTL 1 an. Écran "Lien expiré" gracieux au-delà, avec CTA `/connexion`. Vérif via `timingSafeEqual` pour éviter les attaques timing.
- **Détection de session existante** : si l'utilisateur est déjà loggué dans le navigateur (cookie Supabase présent), un lien "Aller à mon compte" s'affiche en bas de la page publique.
- **Propagation auto** : tous les emails (campagnes, relances, newsletter, lancement, questionnaires, études) suivent automatiquement via `generateUnsubscribeLink()` mis à jour — aucune modif côté cron/templates.
- **Domaine-agnostique** : URL relative, l'origin est dérivé de `req.url` ou `NEXT_PUBLIC_SITE_URL` → zéro changement de code lors du futur switch `dev.100000medecins.org` → `www.100000medecins.org`.
- **Fichiers créés** : `src/lib/email/notif-token.ts`, `src/lib/actions/notifications-public.ts`, `src/app/gerer-notifications/{page,GererNotificationsClient}.tsx`.
- **Fichier supprimé** : `src/app/api/se-desabonner/route.ts` — sinistralité nulle car pré-launch (anciens liens en inbox non communiqués hors test interne).
- **Script de test** : `scripts/preview-unsub-link.mjs` génère un vrai lien pour un user donné (résolution uid|email via Supabase), supporte `--local` et `--target=https://...`.

### Fix — Bannière PSC masquée pour les éditeurs sur /mon-compte/profil
- La bannière "Vérifiez votre identité médicale" (CTA Pro Santé Connect) s'affichait pour tout utilisateur sans RPPS, **y compris** ceux inscrits comme éditeur.
- Or PSC n'a aucun sens pour un éditeur (il représente un logiciel, n'évalue pas) — condition étendue avec `!isEditeur` (calculé via `modeExercice === 'Éditeur'`, donc actif dès l'inscription, avant validation admin), cohérent avec la logique mise en place hier sur Navbar/layout.

### Fix — Contraste des étapes inactives sur le questionnaire d'évaluation
- Remontée utilisateurs : sur les pages `/solution/noter/[...]`, les étapes non actives (cercle + label) étaient quasi-invisibles selon les écrans (`bg-gray-200` + `text-gray-400` sur fond bleuté).
- Cercle inactif cliquable : `bg-gray-400` + `text-white` (au lieu de `bg-gray-200/text-gray-500`).
- Cercle inactif non-cliquable : `bg-gray-300` + `text-gray-600`.
- Label : `text-gray-400` → `text-gray-600` (et `text-gray-300` → `text-gray-500` pour non-cliquable).
- Hiérarchie préservée : étape active toujours en `text-navy` + cercle `bg-accent-blue`.

---

## [2026-05-13] — Fix chaîne d'inscription / approbation / UI éditeur

### Fix — Lien bidirectionnel manquant après approbation
- `approuverEditeurClaim` ne remplissait que `users.editeur_id` et `users.role = 'editeur'`, sans toucher à `editeurs.user_id`
- Conséquence : `/mon-compte/mon-espace-editeur` cherche via `editeurs.user_id` → affichait "Aucun éditeur associé" même après validation admin
- Fix : ajout d'un `UPDATE editeurs SET user_id = ... WHERE id = ...` dans le flux d'approbation + revalidation des paths côté éditeur

### Fix — Sélecteur d'éditeur non verrouillé sur /mon-compte/profil
- L'utilisateur pouvait re-soumettre des claims successifs, le sélecteur restait ouvert
- Fix : chargement du dernier claim (`editeur_claims` ordre desc), affichage verrouillé avec badge selon statut (`en_attente` orange, `approuve` vert avec ✓)
- Si statut `rejete` : sélecteur réouvert avec affichage de la note admin
- Validation du formulaire ajustée : ne réclame plus `claimFilled` quand un claim verrouillé existe

### Fix — UI épurée dès l'inscription éditeur (avant validation admin)
- Avant : l'UI éditeur (masquage "Évaluer un logiciel", onglets "Mes évaluations" / "Études cliniques" / "Questionnaires de thèse", 3 notifs) ne s'appliquait qu'après que l'admin ait défini `users.role = 'editeur'`
- Fix : nouveau flag `isEditeur` dans `AuthProvider`, true si `mode_exercice === 'Éditeur'` OU `role === 'editeur'`. L'UI filtrée s'applique dès le premier login post-inscription
- 3 composants utilisant le flag : `Navbar.tsx`, `app/mon-compte/layout.tsx`, `mes-notifications/page.tsx`

### TODO — Mises à jour
- Marqué terminé : Vérifier tous les comportements utilisateurs (tests end-to-end) ✅
- Ajouté (IMPORTANT) : Vérifier le comportement d'un inscrit en tant qu'éditeur
- Ajouté (UX/UI) : Point rouge admin sur catégories parent si modération en attente
- Ajouté (UX/UI) : Parcours utilisateur pour proposer une vidéo stories & tutos

---

## [2026-05-12] — Nettoyage colonnes obsolètes table `solutions`

### Refactor — Suppression colonnes Firebase résiduelles sans usage front
- Champs admin retirés de `SolutionForm.tsx` (section "Tarification et segments"
  + input "Version") : ils s'affichaient encore alors qu'ils n'avaient plus
  aucune traduction côté site
- Colonnes DROP : `solutions.version`, `solutions.segments`,
  `solutions.nb_utilisateurs`, `solutions.duree_engagement`
  (migration `006_cleanup_solutions_obsolete_columns.sql`)
- Server action `extractSolutionFromFormData` (`src/lib/actions/admin.ts`) :
  retrait des 4 propriétés correspondantes du payload
- Composant `SolutionDetail.legacy.tsx` supprimé (mort, plus importé nulle part,
  seul consommateur du champ `version`)
- Type `Prix` retiré de `src/types/models.ts` (faisait référence à `solutions.prix`
  déjà supprimé précédemment, jamais importé ailleurs)
- Champ `logo_titre` conservé : utilisé comme `alt` d'image sur `SolutionList`,
  `SolutionHero`, page éditeur, admin éditeurs (SEO + accessibilité)
- Migration SQL appliquée + `database.ts` régénéré au cours de la session

---

## [2026-05-12] — Import users Firebase tardifs

### Migration — 55 users Firebase post-2026-01-01 importés dans Supabase
- Contexte : la migration initiale Firebase→Supabase du 12 avril 2026 a omis des
  comptes créés entre janvier et avril (raison probable : timing du snapshot).
  Plan défini la veille, exécuté ce jour.
- Périmètre scanné : 1029 users Firestore avec `creation >= 2026-01-01`
  - 492 déjà présents dans Supabase via RPPS (skip)
  - 482 sans email exploitable côté Firebase (skip — comportement identique
    au flow PSC actuel : à leur prochaine connexion PSC, ils seront redirigés
    sur `/completer-profil` exactement comme un nouveau)
  - 55 candidats nets importés (auth + table `users` + évaluations Firebase
    remappées avec `critereId → identifiantTech`)
  - 0 conflit email, 0 doublon interne Firebase
- Cas spéciaux gérés :
  - `dr.azerad@gmail.com` (David, RPPS 10100394740) : déjà migré, ses 5 évals
    Firebase = tests perso → skippées
  - `eva.de.peretti@gmail.com` : déjà migrée, éval `Crossway` commune (on garde
    la version Supabase 2023-01-20), éval `Odaiji` (2026-04-07) absente côté
    Supabase → importée
- Bilan : **55 users créés, 18 évaluations importées, 10 solutions recalculées,
  0 erreur**. Comptes créés sans email de notification (option B : ces users
  pourront faire "mot de passe oublié" s'ils reviennent).
- Script : `scripts/import-firebase-late-users.ts` (idempotent, dry-run par
  défaut, `--execute` requis pour écrire). Conservé pour archive et au cas
  où d'autres users tardifs apparaîtraient.

### UX / UI — Page completer-profil sans navigation cliquable
- Remplacement de la `Navbar` cliquable par un header minimal sur `/completer-profil`
  (logo non cliquable + lien "Se déconnecter" en haut à droite, `Footer` supprimé)
- Raison : tout utilisateur PSC sans `is_complete=true` est de toute façon
  re-redirigé ici à chaque login → éviter l'errance dans le site sans mot de passe
- Escape hatch conservée : déconnexion explicite pour éviter la session active qui
  re-piège l'utilisateur à chaque visite

### UX / UI — Hero illustration plus vivant
- Amplitude des animations flottantes ~1.8x plus large (translation 18-22px vs 9px,
  rotation ~1.5-2° vs ~1°) sur `HeroIllustration`
- Durées ~30% plus courtes (2.7-4s vs 3.9-6s) → mouvement plus perceptible

---

## [2026-05-11] — Fix : statut éval rattachée respecte la validation PSC

### Fix — Rattachement éval anonyme ne doit pas publier sans RPPS
- Symptôme : éval anonyme → inscription email/mdp (sans PSC) → l'éval était publiée
  sur la page solution alors que l'utilisateur n'avait pas validé son identité médicale
- Cause : `auth/callback`, `rattacherEvalsAnonymes()` et `merge.ts` passaient
  systématiquement `statut: 'publiee'` au rattachement, ignorant la règle métier
- Fix : avant rattachement, lecture de `users.rpps` du compte cible
  - RPPS présent → `publiee` + recalc
  - RPPS absent → `en_attente_psc` (éval rattachée mais pas publiée, l'utilisateur
    voit la bannière "Validez via PSC" dans `/mon-compte/mes-evaluations`,
    publication automatique au moment de la validation PSC via `psc-callback`)

---

## [2026-05-10] — Rattachement évals anonymes + audit recalc résultats + mobile

### Fix — solutions_utilisees manquante après rattachement éval anonyme
- Symptôme : éval anonyme rattachée à un compte (signup, login ou fusion) → la note
  apparaît sur la page solution mais l'évaluation n'apparaît pas dans
  `/mon-compte/mes-evaluations`
- Cause : `submitEvaluationAnonyme` ne crée pas de `solutions_utilisees` (normal),
  mais le rattachement ultérieur n'en crée pas non plus alors que la page
  `mes-evaluations` itère sur cette table
- Fix : nouveau helper `ensureSolutionUtilisee(userId, solutionId)` (idempotent)
  appelé à chaque rattachement — `auth/callback` (signup), `rattacherEvalsAnonymes`
  (login), `psc-callback` (3 chemins), `merge.ts` (après migration)

### Fix — Rattachement évals anonymes à un compte
- Cas "nouveau compte avec même email" : `api/auth/callback` rattache les évals
  `en_attente_psc` correspondant à l'email après confirmation d'inscription (`type=signup`)
- Cas "compte existant + login email/mdp" : nouvelle action `rattacherEvalsAnonymes()`
  appelée au chargement de `/mon-compte/profil`
- Fix `merge.ts` : recalc des résultats manquant après fusion de comptes — cause du
  bug "éval visible dans mes-évaluations mais note absente sur la page solution"

### Fix — Audit complet des appels recalcResultatsPourSolution
- `account.ts` : recalc déclenché même quand `supprimerAvis: false` (anonymisation) —
  le bug silencieux laissait les scores de l'ancien `user_id` dans `resultats.notes`
- Suppression de `finalizeEvaluation` (dead code, jamais appelée, bug recalc manquant)
- Suppression de `deleteAccount()` dans `user.ts` (doublon orphelin sans recalc)

### Admin — Boutons recalc résultats
- Nouvel endpoint `POST /api/admin/recalc-solution` : supporte `solutionId` ou `all:true`
- Bouton "Recalculer les résultats" sur la page modifier d'une solution
- Bouton "Recalcul global" sur la liste des solutions (avec confirmation)

### UX / UI — Mobile évaluation
- Page `/solution/noter` : clic sur une catégorie collapse les autres tuiles sur mobile
  et scrolle automatiquement vers la barre de recherche
- Page notation `[...slug]` : boutons "Soumettre / Retour" en colonne sur mobile (full width)

### UX / UI — Refonte mobile pages comparatifs + fix gradient hero
- Page `/comparatifs` : tuiles en layout centré (titre haut + illustration centrée), suppression du bouton "Explorer" (la tuile entière reste cliquable), sizing per-slug des illustrations sur mobile (`agendas-medicaux` 60px, `logiciels-metier` 79px, autres 69px)
- Page `/solutions/[idCategorie]` : layout passé en grid CSS — "Trier par" au-dessus des filtres sur mobile, "Fonctionnalités" alignée avec la 1ère ligne de tuiles sur desktop. Hero `text-xl` → `text-lg` mobile pour titres longs ("IA Documentaires"). Padding section réduit
- `SolutionFilters.tsx` : `text-left` sur les boutons de groupe — corrige le centrage hérité de `<button>` sur les longs titres ("LOGICIEL D'AIDE À LA PRESCRIPTION", "STRUCTURE D'EXERCICE CIBLÉE"). Masquage du titre "Fonctionnalités" sur mobile
- `SolutionSortBar.tsx` : "Note globale" rendu sous le bouton de tri actif (au lieu d'être centré indépendamment). `mb-6` mobile → 0
- Hero homepage : gradient de sortie aligné sur `#C6D5EE` (= `bg-surface-muted`) — supprime la barre claire visible au raccord avec la section suivante
- Section "Les logiciels les mieux notés" : `py-20 md:py-28` → `pt-8 pb-20 md:pt-14 md:pb-28`
- Cleanup `solution/noter/page.tsx` : suppression du `useRef` + `scrollIntoView` mobile inutilisés

### TODO — Mises à jour
- Aucun item terminé cette session

---

## [2026-05-09] — Fix note rédaction homepage + bundle + sécurité deps

### Fix — Note rédaction affichée 0.1 sur la homepage
- `getNotesRedacGlobales` calculait une moyenne brute de tous les `note_redac_base5` dans `resultats`, y compris les critères N/A stockés à `-0.50`
- Résultat : Premiocare affichait 0.1 en homepage, 4.2 sur sa fiche et en listing
- Fix : lit `solutions.evaluation_redac_note` (colonne stockée, maintenue par trigger), aligné sur `getNotesGlobalesRedac` utilisé en listing

### Perf — Analyse bundle + suppression framer-motion
- `@next/bundle-analyzer` installé pour cartographier les chunks JS (client/serveur/middleware)
- Diagnostic : framer-motion (250 modules, chunk ~8342.js) chargé pour les animations Hero uniquement
- Remplacement par animations CSS pures (`@keyframes hero-float` + CSS custom properties inline)
- `HeroIllustration.tsx` devient Server Component (suppression `'use client'`)
- `framer-motion` désinstallé ; autres findings classés sans action requise
- Doc : `docs/2026-05-09-optimisation-bundlecode.md`

### Sécurité — npm audit fix (27 → 15 vulnérabilités)
- 1 critical résolue : protobufjs (arbitrary code execution)
- 7 high résolues : axios, flatted, fast-xml-parser, node-forge, picomatch, minimatch…
- 4 moderate résolues
- Restants sans action : firebase chain (scripts only), next/eslint (session Next.js dédiée), xlsx (no fix disponible)

### TODO — Mises à jour
- Marqué terminé : Note rédaction fausse homepage ✅
- Marqué terminé : Alléger les pages du site — bundle / code inspection ✅
- Ajouté : Import ~10 utilisateurs Firebase post-migration

### Fix — Overflow horizontal mobile sur pages solution

- Cause racine : items CSS Grid sans `min-w-0` → la pagination des témoignages
  (flex nowrap, jusqu'à 12 boutons sur Weda) forçait la grille à 620px sur mobile
- Fix : `min-w-0` sur les deux colonnes du grid dans `SolutionDetailPage.tsx`
- Fix : pagination condensée sur mobile (`← X/Y →`) dans `ConfrereTestimonials.tsx`
  au lieu des boutons numérotés en flex-nowrap
- Fix : scroll automatique vers le début des avis au changement de page

### UX / UI — Navbar mobile + boutons d'ancre page solution

- Navbar mobile : padding asymétrique `pl-5 pr-0` pour mieux ancrer les boutons
  (loupe, Évaluer, burger) vers le bord droit
- Boutons d'ancre (page solution) : `text-[11px]` + `px-2.5` + `gap-1` sur mobile
  pour tenir en 2 lignes au lieu de 3

---

## [2026-05-08] — Fix auth email change + fusion PSC + suppressions de compte

### Fix — Template email "Change email address" (Supabase dashboard)
- Template utilisait `{{ .ConfirmationURL }}` → routait vers Supabase auth server, pas vers notre callback, session SSR jamais établie
- Fix : tous les templates (change email, confirm signup, reset password) passés au format `token_hash` : `{{ .SiteURL }}/api/auth/callback?token_hash={{ .TokenHash }}&type=...`

### Fix — Synchronisation email après changement (api/auth/callback/route.ts)
- Callback ne mettait pas à jour `public.users.email` ni `contact_email` après confirmation
- Fix : ajout d'un `update({ email, contact_email })` pour `type === 'email_change'`

### Fix — Banner PSC affiché à tort (mon-compte/profil/page.tsx)
- `isFromPsc` se basait sur `user_metadata.provider === 'psc'` → vrai même après fusion (la métadonnée du compte supprimé restait)
- Fix : `isFromPsc = !!data.rpps` uniquement (présence du RPPS = compte PSC)

### Fix — Fusion PSC : mauvais compte conservé (merge.ts)
- Magic link généré avec `public.users.email` → pouvait créer un utilisateur fantôme si l'email PSC synthétique (`psc-RPPS@psc.sante.fr`) différait de `auth.users.email`
- Fix : `auth.admin.getUserById(keepId)` pour récupérer le vrai email auth avant `generateLink`

### Fix — Fusion PSC : contraintes FK bloquant la suppression (merge.ts)
- Suppressions échouaient silencieusement sur plusieurs contraintes FK sans CASCADE : `users_notification_preferences`, `solutions_favorites`, `users_preferences`, `editeur_claims`, `questionnaires_these` (migré vers `keepId` avant suppression)
- Ajout d'error handling explicite sur la suppression `public.users` + `auth.admin.deleteUser`

### Fix — Suppression de compte (account.ts + admin-users.ts)
- `deleteAccount` : crash Server Components après suppression → ajout `authClient.auth.signOut()` avant le `return`
- Même contraintes FK manquantes que la fusion : ajout de `solutions_favorites`, `users_preferences`, `editeur_claims`, `questionnaires_these` (→ `created_by = null`)
- `deleteAccount` (supprimerAvis=true) et `deleteUser` (admin) : `resultats` non recalculés après suppression des évaluations → ajout de `recalcResultatsPourSolution` pour chaque solution affectée

### TODO — Mises à jour
- Marqué terminé : Changement d'email non fonctionnel (sync public.users) ✅
- Marqué terminé : Fusion PSC mauvais compte conservé ✅
- Marqué terminé : Suppression compte — crash Server Components ✅

### Fix — Crash sanitizeHtml(null) sur pages IA / Agenda
- `sanitizeHtml()` appelé avec `null` sur certaines fiches (champs éditoriaux vides)
- Fix : guard `|| ''` avant chaque appel dans les composants concernés

### BDD — Audit complet (3 passes) + corrections
- Policy `etudes_cliniques` INSERT restreinte à `role='digital_medical_hub'` (tout authentifié pouvait soumettre)
- Trigger `update_editeurs_updated_at` ajouté (colonne `updated_at` créée sans trigger)
- Colonnes supprimées : `users.age` (doublon inutilisé), `solutions.date_fondation` (TEXT inutilisé)
- `solutions.updated_at` + trigger ajoutés ; policy publique `email_templates` supprimée
- FK + index sur `solutions_utilisees.solution_precedente_id`
- `database.ts` régénéré post-migrations ; `CLAUDE.md` note stale corrigée (editeurs.updated_at)
- Docs : `audit_bdd_05_2026.md` (v4 final), `schema_bdd_05_2026.md`, `avatars_migration_plan.md`

### Nettoyage — Code aligné sur les colonnes BDD supprimées
- `solutions.ts` : suppression branche `meilleure_note` (référençait `date_publication` supprimée)
- `admin-solutions.ts`, `SolutionForm.tsx`, `SolutionWithSearch.tsx` : suppression `date_lancement`
- `users.ts` : `getTrancheAge` — `parseInt(annee_naissance)` → accès direct INTEGER

### Perf — Listing catégorie : appel getNotesGlobalesRedac conditionnel
- En mode alphabétique (`tri === 'nom'`), la requête était appelée inutilement
- Fix : `needsRedacNotes = tri !== 'nom'` dans `[idCategorie]/page.tsx`

### TODO — Mises à jour (session 2)
- Archivé : Audit BDD complet ✅
- Archivé : Architecture email PSC (décision validée) ✅
- Ajouté : Plan migration avatars (`docs/2026-05-08-avatars_migration_plan.md`)

---

## [2026-05-07] — Fix système de notation + comparateur détaillé toutes catégories

### Fix — recalcResultatsPourSolution (bug silencieux depuis la mise en ligne)
- Cause : `criteres.identifiant_tech` des 5 critères principaux contenait des valeurs numériques héritage Firebase (`'1'`-`'5'`) au lieu de `'interface'`, `'fonctionnalites'`, `'fiabilite'`, `'editeur'`, `'qualite_prix'`
- Conséquence : `recalcResultatsPourSolution` cherchait `scores['1']`, `scores['2']`... ne trouvait rien, et ne mettait jamais à jour `resultats` lors des nouvelles évaluations
- Fix BDD : UPDATE des 5 lignes `criteres` pour aligner `identifiant_tech` sur les clés texte de `evaluations.scores`
- Fix code : suppression du filtre `.is('parent_id', null)` dans `evaluation.ts` — la fonction agrège maintenant tous les critères (principaux + sous-critères)
- Recalcul SQL ponctuel : `resultats` remis à jour pour les 27 solutions concernées
- Bonus : 4 évaluations encore sur échelle 0-10 corrigées (division par 2 + recalcul `moyenne_utilisateur`)

### Fix — Comparateur vue détaillée : toutes catégories (agenda, IA)
- Cause 1 : `getDetailedComparisonData` filtrait `identifiant_tech.startsWith('detail_')` → excluait mécaniquement `agenda_*`, `docai_*`, `scribe_*`
- Cause 2 : `DETAIL_CRITERE_MAP` (hardcodé) ne couvrait que les sous-critères `detail_*`
- Fix code (`comparison.ts`) : suppression du filtre prefix + remplacement de `DETAIL_CRITERE_MAP` par un lookup dynamique via `critere.parent_id` depuis la DB
- Fix BDD : insertion de 65 sous-critères dans `criteres` (25 agenda, 18 IA documentaires, 22 IA scribes) avec `parent_id` pointant vers le critère majeur correct

### TODO — Mises à jour
- Marqué terminé : Faire le mapping sous-critères → critères principaux pour IA et agendas ✅

### Fix — Page profil (mon-compte/profil)
- Changement email et mot de passe : remplacement des `<form>` par des `<div>` + `onClick` explicite sur les boutons
- Corrige la régression où "Confirmer" ne déclenchait rien (submit intercepté par un formulaire parent)
- Ajout prop `type` sur le composant `Button` (défaut `"submit"`) pour contrôle explicite

### Fix — Admin : slug catégorie non modifiable après création
- Champ slug en `readOnly` sur le formulaire d'édition de catégorie
- Visuel désactivé + label "non modifiable après création"

### Fix — Notation agenda : mauvais questionnaire + sections repliées
- Clé `agenda-medical` → `agendas-medicaux` dans `SECTIONS_PAR_CATEGORIE` (page de notation)
- `defaultOpen={true}` sur toutes les sections détaillées (plus seulement la première)

### Fix — Slug `agenda-medical` → `agendas-medicaux` (propagation complète)
- `src/lib/data.ts` (nav), scripts email (`bake-logo`, `regenerate-seo`, `save-lancement`, `seed-questionnaires`, `send-test-email`), page admin questionnaires
- Vérification BDD via MCP Supabase : `categories` et `questionnaire_sections` à jour

### Outillage — MCP Supabase opérationnel
- Connexion MCP Supabase en lecture seule configurée dans `.claude/settings.local.json`

### TODO — Mises à jour (session 2)
- Marqué terminé : Configurer le MCP Supabase ✅
- Marqué terminé : Changement d'email non fonctionnel ✅
- Marqué terminé : Questionnaires de notation repliés par défaut ✅
- Marqué terminé : Évaluation agenda — mauvais questionnaire affiché ✅
- Marqué terminé : URGENT — Vérifier les occurrences de l'ancien slug agenda-medical en BDD ✅

---

## [2026-05-05] — Automatisation emails études & thèses + validation admin

### Feature — Campagnes email (études cliniques & questionnaires de thèse)
- Nouvelle table `emails_campagnes` : type, statut (pending/sent/cancelled), spécialités cibles, lien, texte promoteur, scheduled_at
- `PublishEmailModal` : modale de publication avec lien, spécialités cibles, texte promoteur (éditeur riche), mode d'envoi "Maintenant" ou "Programmer"
- Bouton "Générer avec IA" (Anthropic claude-haiku) : génère 2-3 phrases HTML incitant à participer, basé sur le titre et la description
- `sendCampagneNow` : envoi immédiat → filtre les users ayant la préf active + spécialité ciblée, envoie via SendGrid, logue en `sent`
- `scheduleCampagne` : insertion en `pending` avec `scheduled_at`
- Cron `/api/cron/envoyer-campagnes-email` (horaire Vercel) : déclenche les campagnes différées arrivées à échéance, respecte le kill-switch `crons_routiniers_actifs`
- Section "Études & Thèses" dans `/admin/emails` : deux accordions séparés (études / thèses), historique sent/cancelled, badge amber pour les pending avec bouton Annuler

### Feature — Études cliniques : flux validation admin (ex DMH)
- Ajout colonne `statut` (`en_attente` | `publie` | `refuse`) sur `etudes_cliniques`
- Les études créées par DigitalMedicalHub (DMH) passent désormais en `en_attente` (comme les questionnaires de thèse)
- `AdminEtudesThesesClient` refonte : 4 onglets (en attente / actives / archives / refusées), badges statut, "Publier" ouvre `PublishEmailModal`
- Page DMH `/mon-compte/etudes-cliniques` : badges statut (amber/vert/rouge)
- Planning `/admin/planning` : campagnes email `pending` visibles dans le calendrier (types `email_etude` et `email_questionnaire`)

### TODO — Mises à jour
- Marqué terminé : Programmer l'envoi des questionnaires de thèse ✅
- Marqué terminé : Préférences de notification — études cliniques par spécialité ✅

---

## [2026-05-03] — Planning éditorial + planification articles blog

### Feature — Planning éditorial /admin/planning
- Nouvelle page `/admin/planning` : calendrier 3 mois (grille CSS, lun-dim, français)
- Dots colorés par type : bleu = article, orange = newsletter
- Section "⚠ En attente de publication (heure passée)" en rouge pour les brouillons dont la date est dépassée
- Liste chronologique avec heure et badge type, lien direct vers l'éditeur
- Lien ajouté dans la sidebar admin (`CalendarDays`)

### Feature — Planification de publication d'article
- Colonne `scheduled_at timestamptz` ajoutée sur la table `articles` (migration SQL)
- Picker `datetime-local` dans `ArticleForm` — visible uniquement en mode brouillon, avec bouton Annuler
- Badge "Programmé · JJ MMM HH:MM" en orange dans la liste `/admin/blog`
- Cron `/api/cron/publier-articles-programmes` (toutes les heures via Vercel) : publie les articles dont `scheduled_at <= now()`, revalide les slugs et `/blog`
- Types Supabase régénérés après migration

### Feature — Espace éditeur (inscription + validation admin)
- Bouton "Créer un espace éditeur" ajouté dans `EditorCTA` (CTA homepage/solutions)
- Inscription `/inscription?type=editeur` → `/completer-profil` pré-sélectionné sur "Éditeur"
- Mode exercice "Éditeur" : masque spécialité, affiche dropdown éditeurs + solutions sans éditeur (ordre alphabétique)
- Option "Je ne trouve pas dans la liste" → champ texte libre
- Server action `createEditeurClaim` : crée une demande en attente dans `editeur_claims`
- Migration SQL : table `editeur_claims` (FK `editeur_id text` + `solution_id uuid`)
- Onglet "Demandes" dans `/admin/editeurs` avec badge compteur + approbation/rejet
- Badge "Demande éditeur" dans `/admin/utilisateurs` pour les comptes avec claim en attente
- Types Supabase régénérés après migration

### Fix — Callback confirmation email
- Cause : `/api/auth/callback` ne gérait que le param `code` (PKCE/OAuth), pas `token_hash`+`type=signup` (confirmation email)
- Résultat : clic sur le lien de confirmation → page erreur, malgré le compte bien créé
- Fix : branche `else if (token_hash && type)` avec `verifyOtp({ token_hash, type })`

### TODO — Mises à jour
- Marqué terminé : Planning éditorial — vue calendrier ✅
- Marqué terminé : Blog — Planification publication article ✅
- Marqué terminé : Espace éditeur — accès limité aux éditeurs existants ✅

---

## [2026-05-01] — Scoring évaluations, SLUGS_UTILITE → BDD, email account

### Fix — Bug silencieux : résultats agrégés non peuplés pour agenda/IA
- Cause 1 : `submitEvaluation()` ne peuplait jamais `resultats` — toutes les nouvelles évaluations (agenda, IA) étaient ignorées ; les 1200 lignes logiciels-métier venaient exclusivement de la migration Firebase
- Cause 2 : `updateResultat()` ignorait `statut` → scores `en_attente_psc` (PSC non confirmé) gonflaient les moyennes publiques
- Fix : nouvelle fonction `recalcResultatsPourSolution()` dans `src/lib/actions/evaluation.ts` — recalcul complet depuis `evaluations WHERE statut='publiee'` uniquement (Option B)
- `submitEvaluation()` appelle désormais `recalcResultatsPourSolution()` si `statut='publiee'`
- PSC callback (`src/app/api/auth/psc-callback/route.ts`) : appel aux 3 endroits de publication `en_attente_psc → publiee` (association PSC, compte email/mdp existant, évaluations anonymes liées par token)
- `updateResultat()` marqué `@deprecated` (conservé pour `submitScores()` devenu code mort)

### Refactor — SLUGS_UTILITE migré vers colonne BDD `label_fonctionnalites`
- SQL : `ALTER TABLE categories ADD COLUMN label_fonctionnalites text` + `UPDATE` pour les 2 catégories IA
- `SLUGS_UTILITE` et `CRITERE_LABELS_IA` supprimés de `src/lib/constants/criteres.ts`
- Signatures `getCritereLabels/getCritereLabel` : `categorieSlug?: string` → `labelFonctionnalites?: string | null`
- 4 call sites mis à jour : `ConfrereTestimonials.tsx`, `SolutionDetailPage.tsx`, `noter/[...slug]/page.tsx`
- `src/types/database.ts` restauré manuellement après corruption par `npx supabase` (CLI non installé localement) → `supabase@2.98.0` ajouté en devDependency pour éviter le problème à l'avenir

### Email — account.ts migré vers buildEmail()
- `deleteAccount()` : suppression de la substitution manuelle inline, utilise désormais `buildEmail('suppression_compte', { nom, prenom }, siteUrl)`

### TODO — Mises à jour
- Marqué terminé : bug statut évaluations ✅, SLUGS_UTILITE → BDD ✅, vérif `nom_capital` toutes catégories ✅, vérif `resultats` toutes catégories ✅, `account.ts` templates email ✅

---

## [2026-04-30] — Documentation scoring + flux auth + fix mobile cartes

### Docs — evaluation-scoring.md : couverture complète multi-catégories
- Nouvelle section "Système de questionnaires multi-catégories" : tables DB (`questionnaire_sections` + `questionnaire_questions`), champ `critere_majeur` par question, API `/api/questionnaire/[slug]` → `getSectionsForSlug()`
- Priorité DB > hardcodé documentée : `sectionsDB.length > 0 ? sectionsDB : getSectionsForCategorie()` (noter/page.tsx ~l.600)
- Table des préfixes de clés par catégorie (`detail_*`, `agenda_*`, `docai_*`, `ias_*`)
- Clarification `DETAIL_CRITERE_MAP` : utilisé **uniquement** dans `comparer/page.tsx` (vue détaillée comparateur), **jamais** dans le calcul de score
- Clarification `SLUGS_UTILITE` : cosmétique uniquement ("Fonctionnalités" → "Utilité" pour catégories IA)
- Commentaires ajoutés dans `criteres.ts` et `evaluations.ts` pour guider les contributeurs

### Docs — user-creation-flow.md : flux auth documenté
- Tables impliquées (`auth.users` vs `public.users`), responsabilités, lien entre les deux
- Flux 1 (email/mdp) et Flux 2 (PSC) : étapes, fonctions, fichiers, cas limites
- Schéma ASCII du parcours complet

### Fix — Mobile : cartes RecommendedSoftware (homepage)
- Cause : label "UTILISATEURS" (~72px) + étoiles + badge dépassent la largeur des cartes 2-colonnes (~131px utile) — badge débordait à droite
- Labels abrégés sur mobile (`sm:hidden`) : "Util." / "Réd.", texte complet sur sm+
- `RatingBadge` placé avant `StarRating` (badge = info critique, toujours visible) + `overflow-hidden min-w-0` sur conteneur droit

### TODO — Mises à jour
- Marqué terminé : "Documenter le flux de création utilisateur" ✅
- Marqué terminé : "Documenter le système questionnaire / scoring" (intégré dans `evaluation-scoring.md`) ✅

---

## [2026-04-29] — Auth email/mdp : confirmation, completer-profil, correction PSC

### Fix — /completer-profil : comportement PSC vs email/mdp unifié
- Champ mot de passe masqué pour les utilisateurs email/mdp (déjà défini à l'inscription)
- Email de contact en lecture seule pour les non-PSC (déjà confirmé via Supabase), texte "Adresse confirmée"
- `isValid` : password non requis pour `isFromPsc = false`
- `handleSubmit` : `password: isFromPsc ? password : undefined`, re-auth `signInWithPassword` conditionnelle PSC uniquement (évite un crash pour les email/mdp dont le password est vide à ce stade)

### Fix — /completer-profil : router.push → window.location après signInWithPassword
- Cause : `router.push` après une op auth échoue silencieusement — middleware voyait encore les vieux cookies PSC invalidés par `updateUserById`, profil PSC apparaissait vide à l'arrivée sur Mon compte
- Fix : `window.location.href`, suppression de `useRouter` devenu inutile

### Feature — Inscription : gestion email non confirmé
- `AuthProvider.signInWithEmail` : message explicite "Votre email n'est pas encore confirmé" quand Supabase retourne "Email not confirmed"
- Page `/inscription` : bouton "Renvoyer" affiché après inscription réussie avec confirmation requise — appelle `supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo } })`

### Supabase Dashboard (hors code)
- Redirect URLs : ajout de `http://localhost:3000/api/auth/callback` et `https://*.100000medecins.org/api/auth/callback` (nécessaires pour que Supabase accepte l'`emailRedirectTo` du signup)
- "Confirm email" activé (ON) — confirmation email obligatoire avant accès au site
- SMTP SendGrid confirmé déjà configuré (`smtp.sendgrid.net`, expéditeur `contact@100000medecins.org / 100 000 Médecins`)

### TODO — Mises à jour
- Rappel existant : MAJ templates Supabase natifs (confirm signup, change email) — priorité montée maintenant que "Confirm email" est activé

---

## [2026-04-28] — Assainissement architecture auth + corrections UX profil/inscription

### Fix — Navigation post-auth : window.location partout (règle architecturale)
- Cause racine identifiée : `router.push/replace` Next.js 14 App Router échoue silencieusement depuis les callbacks async post-auth — session établie, navigation ratée, page bloquée ou utilisateur redirigé vers `/`
- Fix systémique : toutes navigations post-auth migrent vers `window.location.href` / `window.location.replace` (navigation native navigateur, rechargement complet garanti)
- Suppression des `useEffect([user, loading])` dans `/connexion` et `/inscription` qui créaient des doubles navigations (useEffect + handler se déclenchant simultanément)
- Middleware (`middleware.ts` + `lib/supabase/middleware.ts`) : `/connexion` et `/inscription` ajoutés au matcher ; si déjà connecté → redirect serveur `/mon-compte/profil` (remplace proprement les useEffects supprimés)
- `docs/2026-04-28-auth-navigation.md` créé : documentation des 7 flux d'auth, règle fondamentale, anti-patterns à ne jamais reproduire

### Fix PSC — /auth/psc-session encore bloquée malgré le timeout
- `router.replace` → `window.location.replace` dans `psc-session/page.tsx`
- Ajout de console.logs de diagnostic (token reçu, résultat verifyOtp, destination)
- Suppression de `useRouter` (plus nécessaire)

### Fix Inscription — Bouton "Se connecter" restait grisé après email existant
- `router.push` → `window.location.href` après `signInWithEmail` réussi
- L'erreur "Un compte existe déjà" n'est plus effacée avant l'await (évite le flip d'intitulé visible pendant le chargement)

### Feature Profil — Bouton "Enregistrer" désactivé si aucune modification
- `initialValuesRef` : snapshot des valeurs chargées depuis la BDD
- `isDirty` : comparaison en temps réel (nom, prénom, spécialité, mode d'exercice, avatar)
- Bouton grisé au chargement et immédiatement après chaque sauvegarde réussie
- Étoiles rouges `*` sur les 4 champs obligatoires (prénom, nom, spécialité, mode d'exercice)

---

## [2026-04-27] — Unification des notes + refonte visuelle (fond, hero, cartes)

### Fix — Unification source de notes (listing = page solution = hero)
- `getNotesUtilisateursGlobales` : filtre critères corrigé — requête 2 étapes via `nom_capital IS NOT NULL` au lieu de `parent_id IS NULL` (qui incluait nps/synthèse)
- `getAverageNoteUtilisateurs` : aligné sur le même filtre ; note lue depuis `resultats.moyenne_utilisateurs_base5` (cohérente avec listing et homepage)
- Page comparatif (`comparer/page.tsx`) : même filtre appliqué côté client
- Suppression du cache `.next/cache` nécessaire pour voir l'effet (ISR stale)

### Docs — Doctrine du système de notes établie
- `docs/2026-04-26-evaluation-scoring.md` : tables "état actuel / état cible", règle fondamentale (note globale = moyenne des 5 critères affichés), statuts des corrections
- `docs/2026-04-26-database-notes.md` : nettoyé, état des données confirmé (migration Firebase 0→5 terminée le 2026-04-12), plan d'action Phase 2

### UX / UI — Refonte visuelle pages solutions et index

#### SolutionHero — cartes de notes dans le cadre principal
- Les deux cartes (utilisateurs + rédaction) déplacées à l'intérieur du cadre blanc, à droite du logo/titre/description (plus de sidebar extérieure)
- Breadcrumb déplacé dans une fine bande blanche translucide sous la navbar (variante "default" lisible sur fond clair — bug contraste corrigé)
- Suppression de la constante `SVG_GRADIENT_BG` inutilisée (SolutionHero + SolutionDetailPage)

#### Index — section "Les logiciels les mieux notés" simplifiée
- Suppression du toggle "par vos collègues / par 100 000 Médecins"
- Chaque carte affiche désormais les deux notes (utilisateurs + rédaction)
- Tri par note utilisateurs par défaut (rédaction en fallback)

#### Fond de page bleuté + trame de points
- Fond body : `#D8E6F8` + points `rgba(59, 110, 195, 0.07)` à 28px
- `surface-light` → `#D8E6F8`, `surface-muted` → `#C6D5EE` (Tailwind)
- Classe utilitaire `bg-dots` créée et appliquée sur `RecommendedSoftware` et `BlogPreview`
- Gradient SVG opaque de `SolutionDetailPage` supprimé (fond dots visible)
- Hero : fondu bas corrigé (transparent coloré `rgba(15,30,56,0)` → pas de bande lumineuse grise)

### Email — Master layout centralisé + refonte système d'envoi
- `buildEmail(templateId, vars, siteUrl)` ajouté dans `emailTemplates.ts` : charge template + master_layout en parallèle, détecte `isFullDocument` pour la rétro-compatibilité, injecte `{{contenu}}`, remplace toutes les variables dans HTML et sujet
- 8 routes d'envoi migrées : `send-etude`, `send-lancement`, `send-questionnaire`, `test-relance-email`, `relance-evaluations`, `relance-incomplets`, `relance-psc`, `sendPasswordReset` dans `user.ts`
- Nouvelle route `/api/admin/test-email` : envoie n'importe quel template avec données fictives, destinataire par défaut `david.azerad@100000medecins.org`
- Admin → Emails : nouvel onglet "Template email" pour éditer/prévisualiser le `master_layout` ; bandeau excuse 23/04 supprimé
- `EmailTemplateEditor` : aperçu rendu final (layout + contenu composés), guard `isFullDocument` côté client, envoi de test avec destinataire modifiable
- Logo email réduit à 276px (85%) dans `baseTemplate.ts` et `newsletter-template.ts`
- `docs/2026-04-27-email-architecture.md` mis à jour : table des 10 templates, section master layout, guide migration progressive, checklist ajout email

### UX / UI — Améliorations mobile listing et navbar
- Navbar mobile : accordion par groupe de catégories (premier groupe ouvert par défaut)
- `SolutionSortBar` : options mobile dédiées (Note utilisateurs en premier), refs simplifiées
- `SolutionList` : padding mobile réduit (`p-4 sm:p-6`), badge + étoiles plus petits
- `SolutionFilters` : alignement titre groupe corrigé (flex-wrap, items-start)
- Questionnaires thèses : bouton "Proposer" masqué en header mobile, pleine largeur en bas
- Listing : `SLUGS_SANS_NOTES_REDAC` hardcodé remplacé par le flag `has_note_redac` BDD

### TODO — Mises à jour
- Marqué terminé : "Fil d'Ariane — contraste insuffisant", "Cadre note de droite dans le cadre titre"
- Marqué terminé : "Visualiser les templates email depuis l'admin" (onglet Template email + éditeurs)
- Ajout : "Créer un design system pour le site" (UX / UI)
- Ajout : "MAJ templates Supabase natifs — cohérence visuelle avec le master layout"

---

## [2026-04-26] — Phase 2 corrections système de notation + identité RPPS PSC complète

### Fix TypeScript — Correction des erreurs de types (0 erreur npx tsc)
- 25+ fichiers : casts `(supabase as any)` pour les tables absentes du type auto-généré (`acronymes`, `actualites`, `solutions_favorites`, `etudes_cliniques`…)
- `startTransition` : wrapping `async () => { await fn() }` pour respecter la signature `void` attendue par React
- `mes-favoris/page.tsx`, `mes-preferences/page.tsx` : `.then(({ data }: { data: any })` pour éviter le `any` implicite sur les PromiseLike Supabase
- `profil/page.tsx` : réécriture de l'`useEffect` en `async/await` (`.catch()` inexistant sur `PromiseLike`)
- `client.ts` : `fn: () => Promise<any>` pour `LockFunc` (générique non assignable sinon)
- `KonamiGame.tsx` : cast `(gs.phase as Phase)` pour contourner le narrowing TypeScript

### Feature PSC — Règles de connexion et identité RPPS clarifiées

#### Dogme identité
- Un compte = un RPPS. Le RPPS est l'identifiant médical unique, défini lors de la première connexion PSC réussie.
- Avant connexion PSC : toutes les évaluations soumises par un compte email/mdp ont `statut = 'en_attente_psc'` → non visibles publiquement.
- Après connexion PSC : le RPPS est lié au compte, toutes les évals en attente passent à `statut = 'publiee'` → visibles.

#### 4 cas de figure couverts
1. **Connexion PSC classique** (nouveau compte ou reconnexion) : flow inchangé — lookup par RPPS puis email, création si absent.
2. **Compte email/mdp sans PSC** : banner bleu dans `/mon-compte/profil` expliquant l'impact sur la visibilité des évaluations, bouton "Connexion via PSC" passant le `userId` dans le state.
3. **Compte email/mdp + PSC (même RPPS)** : mode association — `psc-callback` reçoit `currentUserId` dans le state, associe le RPPS, publie les évals en attente, rafraîchit la session. Redirige vers `/mon-compte/profil?psc=associe`.
4. **Compte email/mdp + PSC (RPPS déjà sur un autre compte)** : détection conflit dans `psc-callback`, génération d'un token HMAC signé, redirection vers `/fusionner-compte?token=...`. L'utilisateur choisit l'email à conserver. Toutes les données (évals, favoris, solutions_utilisees) sont migrées vers le compte conservé, l'autre est supprimé.

#### Fichiers créés
- `src/lib/auth/fusionToken.ts` : `generateFusionToken` / `verifyFusionToken` — HMAC-SHA256, expiry 15 min, encodé en base64url pour passer en URL
- `src/lib/actions/merge.ts` : `getFusionDetails` (charge les 2 comptes pour l'UI) + `mergeAccounts` (migration, suppression compte source, magic link pour compte conservé)
- `src/app/fusionner-compte/page.tsx` : page de fusion avec sélecteur d'email, confirmation, redirection automatique via `/auth/psc-session`

#### Fichiers modifiés
- `src/lib/auth/psc.ts` : `connectWithPsc(options?)` — state 3-part `stateUuid|userId|verificationToken` (compatibilité descendante avec l'ancien format 2-part `stateUuid|token` de `psc-initier`)
- `src/app/api/auth/psc-callback/route.ts` : parsing state 3-part, branche "mode association" avant la recherche standard, publie les évals `en_attente_psc` du compte courant après association
- `src/lib/actions/evaluation.ts` : `finalizeEvaluation` et `submitEvaluation` vérifient `users.rpps` → `statut = 'publiee'` si RPPS présent, `'en_attente_psc'` sinon. Le lookup utilise le service role pour bypasser le RLS.
- `src/app/mon-compte/mes-evaluations/page.tsx` : banner orange + bouton PSC si l'utilisateur a des évals `en_attente_psc` et aucun RPPS (chargé en parallèle dans le `Promise.all`)
- `src/app/mon-compte/profil/page.tsx` : banner bleu si `!isFromPsc`, messages de succès `?psc=associe` et `?fusion=ok` lus depuis les searchParams

### Fix — Unification des sources de notes utilisateurs
- `computeEvalGroupAvg` : suppression de la détection Firebase/Supabase par présence de clés `detail_*` — les 47 évaluations sans sous-critères n'étaient plus divisées par 2 par erreur
- `getAverageNoteUtilisateurs` : remplace le recalcul depuis `evaluations.scores` (JSONB brut, buggé) par une lecture de `evaluations.moyenne_utilisateur` (valeur pré-calculée, cohérente avec listing et homepage)
- `computeAggregatedResultats` : même simplification pour le fallback (table `resultats` vide)
- Tri par défaut du listing catégorie : `'nom'` → `'note_utilisateurs'`
- Mode alpha : note masquée dans `SolutionList` (ne plus afficher la note rédaction quand tri = alphabétique)
- Admin : suppression de la ligne `evaluation_redac_note = null` dans `extractSolutionFromFormData` — le trigger Supabase gère ce champ, l'écraser à null à chaque save était un bug silencieux

### Nettoyage — Section "Dates et publication" supprimée de l'admin
- `SolutionForm.tsx` : suppression de la section "Dates et publication" (5 champs : date_publication, date_lancement, date_maj, date_debut, date_fin)
- `extractSolutionFromFormData` : retrait des 5 champs correspondants — ces dates ne sont pas utilisées sur le front public

### Infrastructure — Trigger SQL ajouté aux migrations
- `supabase/migrations/005_trigger_evaluation_redac_note.sql` : DDL du trigger `update_evaluation_redac_note` ajouté au repo pour reproductibilité (existait dans le Dashboard Supabase mais pas dans les fichiers)

### TODO — Mises à jour
- Marqués terminés : items Phase 2 dans "Consolidation BDD"
- Ajout : "Affichage des notes — vérifier comportement par statut" (tester en prod que `statut = null` = publié, `en_attente_psc` = masqué)

---

## [2026-04-25] — Nettoyage code excuse, fix inscription, backup BDD, TODO

### Fix — Inscription avec email déjà existant
- `AuthProvider.tsx` : ajout d'un contrôle `data.user?.identities?.length === 0` après `supabase.auth.signUp()` — Supabase ne retourne pas d'erreur pour un email existant en mode "confirm email", mais l'utilisateur retourné a un tableau `identities` vide. L'utilisateur voit désormais un message explicite au lieu de "Compte créé !".

### Nettoyage — Code email d'excuse (post-envoi)
- Suppression des routes API : `send-excuse-relance`, `programmer-excuse-relance`, `envoyer-excuse-programmee`
- Suppression de `excuseTemplate.ts`
- Retrait de l'entrée cron `envoyer-excuse-programmee` dans `vercel.json`
- Le bloc UI était déjà absent de `AdminEmailsClient.tsx`

### Infrastructure — Script backup Supabase automatisé
- Script PowerShell `C:\Users\david\scripts\backup-supabase\backup-supabase.ps1` créé
- Connexion via Session Pooler (`aws-1-eu-west-1.pooler.supabase.com:5432`)
- Format : dump custom compressé (`-Fc`), schéma `public` uniquement
- Rotation automatique : conservation des 8 derniers dumps
- Planification via Windows Task Scheduler (hebdomadaire, dimanche 3h)

### Fix — Imports excuseTemplate orphelins (build Vercel cassé)
- Cause : `excuseTemplate.ts` supprimé mais deux imports restants cassaient le build Vercel
- `AdminEmailsClient.tsx` : suppression import `buildExcuseEmail`, prévisualisation remplacée par contenu brut
- `admin/emails/page.tsx` : suppression imports `EXCUSE_DEFAULT_SUJET` / `EXCUSE_DEFAULT_BODY`, valeurs inlinées
- Correction connexe : virgule traînante dans `vercel.json` rendait le JSON invalide

### Nettoyage — Suppression fichiers Office du repo Git
- 5 fichiers binaires supprimés : `2025-12 Critères de notation IA Scribes v1.2 - test.docx`, `2026 Listing agendas médicaux.xlsx`, `2026-02 - Critères de notation #2.xlsx`, `comparatif_ia_documentaires_2026.xlsx`, `comparatif_ia_scribes_2026.xlsx`
- Ces fichiers n'ont pas leur place dans un repo Git (binaires non versionnables)
- À archiver sur le NAS Synology si besoin de conservation

### TODO — Mises à jour
- Marqué terminé : email d'excuse envoyé + code supprimé, Easter egg Konami, PSC BAS → prod
- Ajout : tableau de bord emails (vue calendrier), notifications études par spécialité, accès éditeur pour toutes les solutions, menu burger mobile, bundle selon méthode Ben, migration dev hors Synology

---

## [2026-04-24] — Audit base de données, intégrité PSC, admin études cliniques

### Admin — Création d'études cliniques
- Nouvelle action serveur `createEtudeCliniqueAdmin()` dans `etudes-cliniques.ts`, sans garde de rôle DMH
- Bouton "Ajouter" + formulaire de création (`EtudeForm`) dans l'onglet Études cliniques de l'admin
- Fix : `EtudeForm` importé en statique (plus de `dynamic()`) pour éviter un `ChunkLoadError` sur les imports dynamiques imbriqués

### Intégrité base de données — Audit complet du schéma
- Audit complet des 30+ tables du schéma public Supabase (colonnes, FK, cohérence)
- **Backfill `solutions_utilisees`** : les anciennes évaluations (pré-migration) n'avaient pas de ligne dans `solutions_utilisees`, rendant les solutions notées invisibles sur `/mes-evaluations`. SQL exécuté pour rétablir la cohérence.
- **FK ajoutée** : `evaluations(user_id, solution_id) → solutions_utilisees(user_id, solution_id) ON DELETE CASCADE` — garantit qu'une évaluation ne peut exister sans ligne lifecycle correspondante. Les évaluations anonymes (`user_id = NULL`) ne sont pas impactées (PostgreSQL ignore les FK avec colonnes NULL).
- **Tables backup identifiées** à supprimer lors d'une prochaine maintenance : `criteres_backup`, `evaluations_backup`, `resultats_backup`
- **FKs manquantes identifiées** (dette technique) : `solutions_criteres_actifs.id_critere → criteres.id` et `solutions_utilisees.solution_precedente_id → solutions.id`

### Fix PSC — Comptes doublons par normalisation RPPS
- **Cause** : PSC production renvoie le format `idNat_PS` = `"8"` + RPPS 11 chiffres (12 chiffres total), alors que PSC BAS renvoyait le RPPS brut (11 chiffres). 5 médecins avaient deux comptes distincts.
- **Fix** : nouvelle fonction `normaliseRpps()` dans `psc.ts` — si l'identifiant fait 12 chiffres et commence par `"8"`, on retire le préfixe pour obtenir le RPPS standard 11 chiffres.
- **Fusion des doublons** : SQL exécuté pour transférer évaluations et solutions utilisées des nouveaux comptes vers les anciens, puis suppression des 5 comptes en doublon.

### Restriction PSC — Médecins uniquement
- Nouvelle fonction `extractCodeProfession()` dans `psc.ts` — lit `SubjectRefPro.exercices[0].codeProfession` du token PSC
- Callback PSC bloque les connexions dont le code profession est explicitement différent de `"10"` (Médecin) avec redirection vers `/connexion?error=psc_non_medecin`
- Page `/connexion` : messages d'erreur spécifiques pour chaque code d'erreur PSC (`psc_non_medecin`, `psc_auth_error`, `psc_no_identity`, `psc_create_error`, `psc_session_error`)

---

## [2026-04-23] — Sécurité crons, sync email PSC, outil test relance

### Kill-switch emails routiniers (Admin → Emails)
- Nouveau toggle ON/OFF en haut de la page Admin > Emails
- Désactive tous les crons routiniers (relances évaluations, PSC, incomplets, newsletter) sans affecter les emails transactionnels
- Valeur stockée dans `site_config` (clé `crons_routiniers_actifs`), OFF par défaut jusqu'au déploiement final
- Nouvelle action serveur `siteConfig.ts` (`getSiteConfig` / `setSiteConfig`)

### Guard VERCEL_ENV sur les 7 crons
- Tous les crons retournent `{ skipped: true }` si `VERCEL_ENV !== 'production'`
- Empêche les déploiements de preview/dev de déclencher de vrais envois d'emails
- Suite à l'incident : 300+ utilisateurs avaient reçu des relances depuis `dev.100000medecins.org`

### Double vérification kill-switch dans chaque cron
- Après le guard VERCEL_ENV, chaque cron consulte `site_config.crons_routiniers_actifs`
- Si désactivé par l'admin → skip silencieux (HTTP 200, pas d'erreur Vercel)

### Fix sync email PSC → public.users
- Le callback PSC mettait à jour nom/prénom/spécialité mais pas l'email lors des reconnexions
- Si `public.users.email` est fictif (`@psc.sante.fr`) ou null ET que PSC fournit un vrai email → mise à jour automatique au prochain login
- SQL de migration one-shot pour corriger les comptes existants :
  ```sql
  UPDATE public.users u SET email = a.email FROM auth.users a
  WHERE u.id = a.id
    AND (u.email IS NULL OR u.email LIKE '%@psc.sante.fr' OR u.email != a.email)
    AND a.email IS NOT NULL AND a.email NOT LIKE '%@psc.sante.fr';
  ```

### Outil de test email relance (Admin → Emails)
- Bouton "Envoyer test" dans l'onglet Emails de l'admin
- Champ email optionnel pour cibler un compte précis (recherche dans `auth.users` si absent de `public.users`)
- Le lien 1-clic généré pointe vers l'origine de la requête (dev ou www selon le déploiement)
- Email de test envoyé à `contact@100000medecins.org` avec préfixe `[TEST]`
- Route : `POST /api/admin/test-relance-email`

### Logo Jeunes Médecins
- Nouveau fichier SVG `public/logos/logo-jeunes-medecins.svg`

---

## [2026-04-22] — PSC relay : test connexion prod sur dev.100000medecins.org

> **Fonctionnalité critique — authentification Pro Santé Connect**
> Cette section documente en détail le mécanisme de relay OAuth mis en place pour tester
> la connexion PSC production depuis le nouveau site (dev.100000medecins.org) sans
> modifier la configuration PSC ni impacter les utilisateurs du site actuel.
> En cas de problème, voir la section **Rollback** ci-dessous.

### Contexte et contrainte

Pro Santé Connect (ANS) n'autorise qu'**une seule `redirect_uri` par application**.
L'application PSC `100000medecins` a comme redirect_uri enregistrée :
```
https://www.100000medecins.org/connexionPsc
```

Le nouveau site est servi sur `dev.100000medecins.org` (Next.js).
Il ne peut pas recevoir directement le callback PSC sans changer cette URI.

### Architecture en place (avant ce changement)

```
Ancien site (www — Vue.js SPA statique sur Apache/Gandi)
  ↓ bouton "Se connecter avec PSC"
PSC prod → redirect vers https://www.100000medecins.org/connexionPsc?code=XXX
  ↓ (route Vue Router côté client)
Firebase Cloud Function connectPSC (échange code → token)
  ↓
Session dans sessionStorage
```

### Solution implémentée : relay OAuth via Apache

**Principe** : l'ancien site Apache peut intercepter les requêtes entrantes au niveau
serveur (`.htaccess`) AVANT que le JavaScript Vue.js ne charge. On détecte si le
`state` OAuth commence par `dev_` et on redirige vers le nouveau site.

Le nouveau site (dev) initie le flux PSC en :
1. Utilisant `https://www.100000medecins.org/connexionPsc` comme `redirect_uri`
   (l'URI enregistrée chez PSC — inchangée)
2. Préfixant le `state` OAuth avec `dev_` pour être identifiable au retour
3. Utilisant le `client_id` et `client_secret` PSC production

```
Nouveau site (dev.100000medecins.org — Next.js)
  ↓ bouton "Se connecter avec PSC"
  ↓ redirect_uri = https://www.100000medecins.org/connexionPsc
  ↓ state = "dev_<uuid>"
PSC prod → redirect vers https://www.100000medecins.org/connexionPsc?code=XXX&state=dev_YYY
  ↓ Apache .htaccess détecte state=dev_* (AVANT que Vue.js charge)
  ↓ 302 vers https://dev.100000medecins.org/api/auth/psc-callback?code=XXX&state=dev_YYY
Nouveau site reçoit le callback
  ↓ échange code → token avec PSC (redirect_uri = https://www.100000medecins.org/connexionPsc)
  ↓ session Supabase créée
Utilisateur connecté sur dev ✓
```

**Pourquoi le site actuel (www) n'est pas affecté :**
L'ancien site Vue.js n'envoie AUCUN paramètre `state` dans ses requêtes PSC
(visible dans le code compilé `407.80b8b265.js`). La règle `.htaccess` ne se
déclenche donc jamais pour les vrais utilisateurs sur www.

### Variable d'environnement à ajouter

```
NEXT_PUBLIC_PSC_RELAY_REDIRECT_URI=https://www.100000medecins.org/connexionPsc
```

Cette variable active le mode relay. Quand elle est absente, le comportement
est identique à l'état précédent (redirect_uri = origine courante + /api/auth/psc-callback).

**À définir :** dans le dashboard Vercel du projet `dev.100000medecins.org`,
ou dans `.env.local` pour les tests en local.

**Après basculement DNS (www → Next.js)** : cette variable peut rester définie
(elle pointe vers le même domaine, le relay devient un simple pass-through),
ou être supprimée (le comportement direct reprend). Dans les deux cas, aucune
modification de la configuration PSC n'est nécessaire.

### Fichiers modifiés

#### `htdocs/.htaccess` (site V1 — à uploader sur Gandi)
Ajout de 2 lignes avant les règles SPA existantes :
```apache
RewriteCond %{QUERY_STRING} (?:^|&)state=dev_
RewriteRule ^connexionPsc$ https://dev.100000medecins.org/api/auth/psc-callback [R=302,L,QSA]
```
- `RewriteCond` : vérifie que le query string contient `state=dev_` (en début ou après `&`)
- `RewriteRule` : redirige `/connexionPsc` vers le callback du nouveau site
- `QSA` (Query String Append) : transmet tous les paramètres (`code`, `state`, `session_state`…)
- `L` : stop processing (ne pas appliquer les règles suivantes)
- Le flag `R=302` (temporaire) est intentionnel — ne pas mettre 301 (mis en cache par le navigateur)

#### `src/lib/auth/psc.ts`

**`connectWithPsc()`** (flux client — bouton PSC dans la navbar) :
- Si `NEXT_PUBLIC_PSC_RELAY_REDIRECT_URI` défini → `redirect_uri` = cette valeur, `state` = `dev_<uuid>`
- Sinon → comportement antérieur (`redirect_uri` = `origin/api/auth/psc-callback`, `state` = `<uuid>`)
- Note : le cookie `psc_state` stocke toujours le `stateUuid` nu (sans préfixe `dev_`),
  ce qui est cohérent avec la vérification future éventuelle

**`exchangePscCode(code, redirectUri)`** (signature modifiée) :
- Ancienne signature : `(code: string, origin: string)` → construisait `${origin}/api/auth/psc-callback`
- Nouvelle signature : `(code: string, redirectUri: string)` → utilise la valeur telle quelle
- CRITIQUE : PSC vérifie que le `redirect_uri` de l'échange token est identique à celui
  de la demande d'autorisation initiale. En mode relay, les deux doivent être
  `https://www.100000medecins.org/connexionPsc`.

#### `src/app/api/auth/psc-initier/route.ts`

Flux serveur (lien email vers évaluation anonyme PSC). Même logique que `connectWithPsc()` :
- Si relay → `redirect_uri` = relay URI, state = `dev_<stateUuid>[|token]`
- Sinon → comportement antérieur

#### `src/app/api/auth/psc-callback/route.ts`

- Parsing du `state` : strip du préfixe `dev_` avant d'extraire le `verificationToken` (après `|`)
- Calcul du `callbackRedirectUri` : relay URI si définie, sinon `origin/api/auth/psc-callback`
- Ce `callbackRedirectUri` est passé à `exchangePscCode` (voir ci-dessus)

#### `src/app/connexionPsc/route.ts` (nouveau fichier)

Route Next.js à `/connexionPsc`. Double rôle :

**Phase de test (DNS encore sur Gandi)** : jamais appelée sur dev car le `.htaccess`
redirige directement vers `/api/auth/psc-callback`. Présente pour complétude.

**Après basculement DNS (www → Next.js)** : PSC redirige vers
`https://www.100000medecins.org/connexionPsc` qui arrive maintenant sur ce serveur.
Cette route redirige en 302 vers `/api/auth/psc-callback` en préservant tous les
query params. **Aucune modification de la config PSC requise.**

### Rollback

**Rollback immédiat (si le test plante)** :
1. Ouvrir le `.htaccess` téléchargé localement
2. Supprimer les 2 lignes du bloc PSC RELAY (le `RewriteCond` et le `RewriteRule`)
3. Re-uploader sur Gandi via FTP
4. Le site www reprend son comportement normal en quelques secondes

**Rollback côté dev** :
- Supprimer `NEXT_PUBLIC_PSC_RELAY_REDIRECT_URI` du dashboard Vercel → redéployer
- Les connexions PSC sur dev échoueront (attendu : PSC refusera le redirect_uri)
- Aucun impact sur les utilisateurs de www

### Migration DNS (quand www bascule vers Next.js)

Quand les DNS de `www.100000medecins.org` pointeront vers Vercel/Next.js :
1. Le `.htaccess` Gandi devient inactif (plus de trafic vers Gandi)
2. `src/app/connexionPsc/route.ts` prend le relais automatiquement
3. `NEXT_PUBLIC_PSC_RELAY_REDIRECT_URI` peut être gardée ou supprimée — indifférent
4. **Zéro retouche de la configuration PSC** (l'URI enregistrée reste valide)

### Notes pour un développeur externe

- Le flux PSC est entièrement implémenté en mode manuel (sans lib OIDC tierce)
- Les endpoints PSC prod sont dans `src/lib/auth/psc.ts` → `PSC_ENVS.production`
- Le `client_secret` PSC ne doit jamais être exposé côté client (var sans `NEXT_PUBLIC_`)
- Les codes OAuth PSC sont à usage unique — si le callback échoue, l'utilisateur doit relancer
- L'ancien site (Firebase Function `connectPSC`) et le nouveau site (Next.js) utilisent
  le même `client_id` (`100000medecins`) mais des `client_secret` différents potentiellement
- Le `state` OAuth n'est pas vérifié contre le cookie en callback (dette technique préexistante,
  hors scope de cette PR)

---

## [2026-04-22] — Glossaire : suppression catégories · Ancres inter-acronymes · Recherche navbar

### Nouvelles fonctionnalités
- **Ancres inter-acronymes** : dans le glossaire public, chaque sigle détecté dans une définition ou description est rendu cliquable et pointe directement vers l'entrée correspondante (`#SIGLE`) — sans TreeWalker, via regex JSX côté client sur les données déjà chargées
- **Recherche navbar — Glossaire** : les acronymes apparaissent désormais dans l'overlay de recherche global (section "Glossaire"), avec navigation directe vers `/glossaire#SIGLE`

### Suppressions / simplifications
- **Catégories d'acronymes supprimées** : champ retiré du formulaire admin, du groupement public, des actions CRUD (`createAcronyme`, `updateAcronyme`, `approveSuggestion`) et des types TypeScript — affichage alphabétique simple dans l'admin et le glossaire public

### SQL requis (Supabase)
```sql
-- Nouveaux acronymes à insérer (voir session 2026-04-22)
-- La colonne `categorie` reste en base (données existantes), seul le code l'ignore désormais
```

### Fichiers modifiés
- `src/components/GlossaireClient.tsx` — ancres `id={sigle}`, `linkifyText()`, suppression groupement catégories
- `src/components/admin/AcronymesAdminClient.tsx` — suppression champ catégorie, liste plate
- `src/app/glossaire/page.tsx` — suppression `categorie` du select SQL et du type
- `src/lib/actions/admin.ts` — suppression `categorie` des 3 actions acronymes
- `src/app/api/search/route.ts` — ajout requête `acronymes` (ilike sigle + définition, max 5)
- `src/components/search/SearchOverlay.tsx` — section "Glossaire" dans l'overlay

---

## [2026-04-21] — Tooltips acronymes · Navbar CTA · Améliorations UI

### Nouvelles fonctionnalités
- **Tooltips acronymes** : détection automatique des acronymes de la table `acronymes` dans les zones de texte importantes — tooltip natif `<abbr title="...">` au survol
  - Route `/api/acronymes` (cache `revalidate = 3600`)
  - `AcronymText` pour le texte brut, `AcronymHtml` pour le contenu HTML (injection HTML-safe sur les nœuds texte uniquement)
  - Cache module-level partagé (1 seul fetch par session)
  - Zones couvertes : description solution, avis rédaction, points forts/faibles, mot de l'éditeur, extrait et corps des articles de blog

### Améliorations UI
- **Navbar — bouton "Évaluer un logiciel"** : fond navy + contour blanc `border-2` (desktop), contour blanc léger `border white/40` (mobile burger), pour le différencier du bouton "Mon compte"
- **Button** : nouvelle variante `cta` disponible (fond accent-yellow)

---

## [2026-04-21] — Glossaire e-Santé · Propositions d'acronymes · Améliorations UI

### Nouvelles fonctionnalités
- **Glossaire public `/glossaire`** : page hero + barre de recherche + ancres alphabétiques + groupes par catégorie, `revalidate = 3600`
- **Admin `/admin/acronymes`** : CRUD inline avec groupement par catégorie, autocomplete catégorie, recherche — déplacé en sous-item de "Page d'accueil" dans la sidebar
- **Propositions d'acronymes** : formulaire public en bas du glossaire (sigle + définition + email optionnel) → table `suggestions_acronymes` ; onglet "Propositions" dans l'admin avec approbation inline (éditable avant publication) ou rejet
- **Pré-remplissage email** : si l'utilisateur est connecté, son email est pré-rempli et remplacé par une checkbox "Me notifier lors de la publication"
- **Bouton "Ajouter un acronyme"** : placé à côté de la barre de recherche, scrolle vers le formulaire et l'ouvre avec focus automatique sur le champ Sigle (via `#proposer` + `hashchange`)
- **Liens officiels** : 20 acronymes enrichis avec leur URL officielle (sesam-vitale.fr, cnda.ameli.fr, esante.gouv.fr, has-sante.fr…)
- **Navbar** : lien Glossaire ajouté dans le dropdown Communauté (desktop + mobile)

### Cartes solutions (comparatifs & noter)
- Fond dégradé harmonisé avec le hero (`#148080 → #7c35c0 → #1e4da0`) sur `/comparatifs` et `/solution/noter`
- Illustrations centrées verticalement, taille réduite

### SQL requis (Supabase)
```sql
CREATE TABLE suggestions_acronymes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sigle text NOT NULL, definition text NOT NULL,
  description text, email text, created_at timestamptz DEFAULT now()
);
ALTER TABLE suggestions_acronymes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "insert public" ON suggestions_acronymes FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "read admin only" ON suggestions_acronymes FOR SELECT USING (false);
ALTER TABLE acronymes ADD COLUMN IF NOT EXISTS categorie text;
```

### Nouveaux fichiers
- `src/app/glossaire/page.tsx` — page publique glossaire
- `src/components/GlossaireClient.tsx` — client recherche + ancres alphabétiques
- `src/components/GlossaireSuggestForm.tsx` — formulaire de proposition
- `src/app/admin/acronymes/page.tsx` — page admin acronymes
- `src/components/admin/AcronymesAdminClient.tsx` — CRUD + onglet propositions

---

## [2026-04-20] — Recherche navbar · Vidéos accueil admin · Améliorations UI mobile · Corrections

### Nouvelles fonctionnalités
- **Recherche navbar** : loupe → overlay de recherche debounced, 3 sections (Solutions / Articles / Catégories) via `pg_trgm` + RPC Supabase, page `/recherche?q=...` pour résultats complets
- **Vidéos page d'accueil** : sélection de 4 vidéos depuis `/admin/videos` avec drag & drop des pills, expiration 30 jours, email de rappel (cron lundi 8h), fallback auto sur les 4 dernières publiées ; SQL requis : `ALTER TABLE videos ADD COLUMN homepage_pinned_at timestamptz, ADD COLUMN homepage_ordre int, ADD COLUMN created_at timestamptz DEFAULT now()`
- **Session admin** : durée étendue à 7 jours + renouvellement automatique du cookie à chaque action (corrige les déconnexions intempestives lors des toggles de fonctionnalités)

### Améliorations UI mobile
- **Navbar mobile** : loupe + Évaluer justifiés à droite, burger à gauche, breakpoint custom `min-[1150px]`
- **Comparatifs mobile** : 2 cartes par ligne, textes catégories plus lisibles
- **Hero catégorie mobile** : illustration visible, filtres fonctionnalités sur 2 colonnes, boutons taille réduite
- **Stories & Tutos** : 2 colonnes mobile (orphelin masqué), 4 colonnes desktop dans `max-w-4xl lg:mx-auto`
- **SolutionSortBar** : tri sur une ligne, justifié à droite
- **SolutionFilters** : intertitres et fonctionnalités sur 2 colonnes, taille boutons réduite

### Footer & layout
- Footer recentré (colonne unique), liens en haut, logo en bas (100px)
- EditorCTA : padding réduit (`pt-10 pb-6`)
- StoriesSection : `max-w-4xl` + `gap-8` desktop, max 4 vidéos

### Corrections
- **Mon compte** : correction race condition auth (profil & évaluations restaient en loading)
- **SEO auto** : prompt corrigé (n'utilisait plus toujours "logiciel métier")
- **Canonical vide** : supprimé des pages solution
- **`setHomepageVideos`** : correction `update()` sans filtre (rejeté par Supabase JS v2)
- **`getHomepageVideos`** : mode auto trie par `ordre` (évite le tri sur `created_at` NULL)

### Nouveaux fichiers
- `src/app/api/search/route.ts` — endpoint de recherche
- `src/components/search/SearchOverlay.tsx` — overlay de recherche
- `src/app/recherche/page.tsx` — page résultats complets
- `src/app/api/cron/rappel-accueil-videos/route.ts` — cron rappel expiration sélection vidéos
- `scripts/regenerate-seo-non-lgc.mjs` — régénération masse SEO hors LGC
- `scripts/search-functions.sql` — fonctions RPC + index pg_trgm (à exécuter dans Supabase)

---

## [2026-04-19] — Navigation Communauté + sections page d'accueil + corrections

### Navbar — menu Communauté
- Nouveau dropdown "Communauté" regroupant : Blog, Vidéos & tutoriels (`/stories-tutos`), Irritants de l'e-santé (toggle), Études cliniques (toggle), Questionnaires de thèse (toggle)
- Les anciens liens top-level Blog et Irritants sont supprimés du header
- Ordre : Comparatifs → Communauté → Qui sommes-nous ?
- Menu mobile : section "Communauté" avec les mêmes liens et toggles

### Page d'accueil — nouvelles sections
- **BlogPreview** : 3 derniers articles publiés en grille 3 colonnes, titre "Ce qu'on décrypte pour vous", lien "Voir tous les articles →", photo sans texte incrusté, extrait dans la zone blanche
- **CommunautePreview** : 2 études cliniques + 2 questionnaires de thèse en grille 4 colonnes, compacte, cachée si aucun contenu ou toggle off — descriptions HTML strippées
- Espacement des sections réduit (py-20/28 → py-12/16) sur AboutMission, BlogPreview, StoriesSection, CommunautePreview

### Admin — toggles navigation & accueil
- Accordéon "Navigation & sections" : 3 nouveaux toggles (`nav_etudes_visible`, `nav_questionnaires_visible`, `section_communaute_visible`)
- API `/api/nav-categories` mise à jour avec les 3 nouvelles clés `site_config`

### Corrections
- `ScrollRestoration` : désactive la restauration de scroll du navigateur au refresh (évitait le saut visible vers le milieu de la page)
- Supabase Auth Rate Limits ajustés dans le dashboard : emails 30→100/h, sign-ups 30→60/h

---

## [2026-04-18] — Newsletter mensuelle : lien navigateur + page web + corrections template

### Newsletter — lien "Voir dans le navigateur"
- **Template** (`newsletter-template.ts`) : ajout du placeholder `{{lien_navigateur}}` en haut de chaque email
- **Routes d'envoi** (`send-newsletter`, `envoyer-newsletter-programmee`) : substitution `{{lien_navigateur}}` → `/nl/{id}`
- **Page publique** `/nl/[id]` (route handler) : affiche le HTML brut de la newsletter avec variables génériques — accessible dès la création du brouillon, conservée indéfiniment
- **Admin** (`NewslettersClient`) : bouton "Voir en ligne" sur chaque newsletter envoyée + icône `ExternalLink`

### Newsletter — corrections template
- **Logos** : migration vers Supabase Storage (`images/logos/`) — URL stables en local, preview et prod (le domaine principal n'est pas encore relié aux DNS Vercel)
  * Header : `logo-secondaire-couleur-trimmed.png` (153×37px)
  * Footer : `logo-principal-couleur-trimmed.png` (120px centré)
- Suppression "Infos du mois · moisLabel" dans le header (redondant avec la carte)
- Suppression `contact@100000medecins.org` dans le footer
- Lien "Voir dans le navigateur" et désabonnement : `rgba(255,255,255,0.45)` pour meilleure lisibilité

### Migration base de données
- **`004_newsletters_etudiant_questionnaires.sql`** : migration idempotente — tables `newsletters`, `questionnaires_these`, `etudes_cliniques`, colonne `is_etudiant` sur `users`, colonnes `etudes_cliniques` + `questionnaires_these` sur `users_notification_preferences`
- **`scripts/run-migration-004.mjs`** : tente `supabase db push`, sinon affiche le SQL à coller dans le dashboard
- **`scripts/send-test-newsletter.mjs`** : envoie la newsletter du mois à l'adresse de test avec variables substituées

### Newsletter — mise en forme finale des cartes
- Toutes les cartes (blog, études, questionnaires, nouveautés) normalisées : titre 15px gras, description 13px, padding 20×24px, icône 36px
- Intertitres de section : 13px, `rgba(255,255,255,0.85)`, `padding-top:20px` pour aérer entre sections
- Logo header : `padding:10px 0 16px` (cohérent avec les autres templates)
- Suppression accroche italique sur les cartes articles (redondant avec le titre)
- Bouton "Lire l'article" en bleu `#4A90D9` (cohérent avec la barre de couleur de la carte)

### Navbar
- Logo réduit de 38px → 32px (×0.85)

---

## [2026-04-18] — Refonte logos emails alignement + site navbar/footer + PSC logo officiel

### Emails transactionnels — refonte design logos (11 templates)
- **Fix alignement logo** : remplacement de `<td align="center">` par `<table align="center">` sur le wrapper 580px — évite la cascade `text-align:center` de Gmail sur tous les descendants
- **Logos PNG rognés** (`trim-all-logos.mjs`) : tous les SVG convertis en PNG 500px via `sharp.trim({ threshold:10 })` pour supprimer le blanc transparent équilibré qui centraient visuellement les logos malgré les styles d'alignement
  * `logo-principal-nb-trimmed.png`, `logo-principal-couleur-trimmed.png`
  * `logo-secondaire-nb-trimmed.png`, `logo-secondaire-couleur-trimmed.png`
- **Logo header** : `logo-secondaire-couleur-trimmed.png` à 325px, anchor `display:block`, td `padding:10px 0 16px`
- **Logo footer** : `logo-principal-couleur-trimmed.png` à 120px, centré, lien désabonnement en `rgba(255,255,255,0.7)`
- **Fond gradient** : bleu clair positionné à `52% 6%` (bord droit du logo header) pour faire ressortir le logo
- **Illustration logiciels** (relance_1an, relance_3mois) : 120px en haut à droite de la carte via layout 2 colonnes
- **Logo PSC officiel** dans templates `verification_psc` et `relance_psc` : `ProSanteConnect_sidentifier_COULEURS.png` (260px) en remplacement du bouton texte
- **Salutation** : "Bonjour Dr {{nom}}," restaurée sur tous les templates avec salutation
- `scripts/save-relance1an.mjs` : template canonique de référence pour relance_1an
- `scripts/bake-logo-in-templates.mjs` : refonte complète appliquant le design sur les 11 templates Supabase

### Site web — logos navbar et footer
- **Navbar** : logo `logo-secondaire-couleur-trimmed.png` (PNG rogné, 38px de hauteur) — visuellement équivalent à l'ancienne version SVG 80px avec transparence
- **Footer** : `logo-principal-couleur.svg` sans filtre CSS — l'ancien `logo-principal-nb.svg + brightness-0 invert` affichait des blocs blancs opaques sur fond sombre
- **Page connexion** : bouton PSC remplacé par logo officiel `ProSanteConnect_sidentifier_COULEURS.svg` (h-14)

---

## [2026-04-18] — Fix logos emails : URL absolue, restauration 11 templates

### Emails — logo via URL absolue (fix critique)
- Réécriture complète de `scripts/bake-logo-in-templates.mjs` :
  * Logo header via URL absolue `https://www.100000medecins.org/logos/logo-secondaire-couleur-500.png`
  * Suppression du base64 — bloqué par Gmail, Outlook, Apple Mail (données URI interdites)
  * Footer avec les dots originaux restaurés (plus de logo image en footer)
  * Wrapper `max-width:580px` correct sur tous les templates
  * Les 3 templates manquants recréés : `verification_psc`, `suppression_compte`, `reinitialisation_mot_de_passe`
- `scripts/send-test-logo.mjs` nettoyé : plus d'injection base64 (logo baked dans le template)
- Aperçu admin : le logo s'affiche via l'URL absolue dans l'iframe `srcDoc`

---

## [2026-04-18] — Refonte logos plateforme (navbar, footer, admin, emails)

### Nouveaux logos — plateforme
- Dossier `public/logos/` créé avec 4 variantes : `logo-principal-couleur.svg`, `logo-principal-nb.svg`, `logo-secondaire-couleur.svg`, `logo-secondaire-nb.svg`
- PNG 500px pour emails : `logo-secondaire-couleur-500.png`, `logo-secondaire-nb-500.png`
- Favicons multi-tailles : `favicon.png`, `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png`
- Composant `src/components/ui/Logo.tsx` créé (variante + couleur + taille configurables)

### Navbar
- Logo secondaire NB (`logo-secondaire-nb.svg`) inline, 80px de hauteur, légèrement débordant

### Footer
- Logo principal NB (`logo-principal-nb.svg`), 140px, `brightness-0 invert` pour apparaître blanc sur fond `navy-dark`

### Admin header
- Logo secondaire couleur (`logo-secondaire-couleur.svg`), 52px + séparateur `|` + label "Admin"

### Emails transactionnels — logo injecté côté serveur
- `src/lib/email/logo.ts` : `withEmailLogo()` injecte le logo comme premier `<tr>` dans le conteneur `max-width:580px` de chaque email
- Logo **couleur** (base64 PNG) utilisé pour compatibilité maximale — CSS `filter` non supporté par Outlook/Gmail
- Tous les points d'envoi SendGrid wrappés : 6 routes API + 2 actions serveur (`user.ts`, `account.ts`)
- Aperçu admin (`EmailTemplateEditor`) : `withPreviewLogo()` inline avec URL relative `/logos/logo-secondaire-couleur-500.png`
- Anciens headers HTML (dots + nav) supprimés de tous les templates Supabase via script Node.js

---

## [2026-04-17] — Design emails hero gradient généralisé, illustrations catégories, template lancement v16

### Design email — hero gradient généralisé sur tous les emails
- Tous les templates transactionnels et marketing mis à jour via `scripts/update-email-templates.mjs` (7 templates : relance_1an, relance_3mois, relance_incomplet, relance_psc, infos_mensuels, etude_clinique, questionnaire_recherche)
- Nouveaux HTMLs fournis pour `reinitialisation_mot_de_passe`, `suppression_compte`, `verification_psc` (à insérer en mode "HTML brut" dans l'admin)
- Convention : fond `#0f1e38` + radial-gradients, logo dots en header, card blanche avec bande colorée en top-border, footer avec lien désabonnement

### Admin emails — mode "HTML brut" + aperçu iframe
- `EmailTemplateEditor` : ajout d'un mode textarea "HTML brut" bypassant TipTap (qui strippait les styles inline)
- Aperçu redessiné : `<iframe srcDoc>` isolé du CSS de l'app, variables `{{nom}}` etc. remplacées par des valeurs fictives pour l'aperçu

### Template lancement — v16 avec illustrations catégories
- Mail de lancement refondu avec illustrations Supabase Storage pour toutes les catégories (logiciels métier, agenda, IA doc, IA scribe)
- Layout card principale : texte pleine largeur + ligne boutons+image (illustration en bottom-right, sans réduire la largeur du texte)
- Cards IA doc & IA scribe : 2 colonnes (texte+bouton 58% / image bottom-right 42%), hauteurs équilibrées
- `scripts/save-lancement-template.mjs` : sauvegarde le HTML v16 en production dans `email_templates` avec variables `{{nom}}`, `{{solution_nom}}`, `{{lien_1clic}}`, `{{lien_reevaluation}}`, `{{lien_desabonnement}}`

### Illustrations catégories — redimensionnement automatique
- `scripts/upload-category-image.mjs` : resize → 600px webp 85% via sharp, upload Supabase Storage, affiche l'URL publique
- `/comparatifs` : contraintes `max-h-[155px] max-w-[40%]` pour uniformiser les tailles quelle que soit la transparence de l'image
- `/solutions/[idCategorie]` : hero image `max-h-32 lg:max-h-40` pour les nouvelles illustrations

### Emails — Dr. NOM cohérent partout
- `relance-incomplets` et `account.ts` (suppression_compte) : passage de `{{prenom}}` à `Dr. NOM` via `nomDisplay`

---

## [2026-04-17] — Système de newsletter mensuelle, refonte emails admin, Dr. NOM

### Système de newsletter mensuelle automatique
- Nouvelle table SQL `newsletters` (mois, sujet, contenu_html, status draft/sent, timestamps)
- Cron `GET /api/cron/generer-newsletter-draft` — s'exécute le 22 de chaque mois à 9h : interroge les études cliniques actives, questionnaires de thèse publiés et le CHANGELOG du mois, génère le brouillon HTML via Claude Haiku, notifie l'admin par email
- Cron `GET /api/cron/rappel-newsletter` — quotidien à 8h30 : relance l'admin par email si un brouillon est en attente depuis plus de 5 jours
- Route `POST /api/admin/send-newsletter` — envoie la newsletter validée à tous les utilisateurs `marketing_emails: true`
- Page admin `/admin/newsletters` : liste des brouillons avec prévisualisation iframe, confirmation et envoi
- `vercel.json` : ajout des deux nouveaux crons
- Sidebar admin : "Newsletters" ajouté en sous-menu d'Emails

### Admin emails — restructuration en onglets
- Page `/admin/emails` réécrite avec 3 sections : Notifications système / Études & Thèses / Infos mensuels
- Nouveau composant `AdminEmailsClient` (onglets) + `AdminEmailsAccordion` rendu générique (`masseApiRoute` dynamique)
- Route `POST /api/admin/send-infos-mensuels` créée : envoie `infos_mensuels` aux opt-in `marketing_emails`

### Emails — passage à Dr. NOM
- Tous les envois d'emails (relances cron, lancement, infos mensuels, études, questionnaires) remplacent désormais `{{prenom}}` / `{{nom}}` par `Dr. NOM` (ex : Dr. DUPONT)
- Sélection `prenom` → `nom` dans toutes les requêtes Supabase des routes d'envoi
- **SQL requis en prod** : `CREATE TABLE newsletters (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), mois text NOT NULL UNIQUE, sujet text, contenu_html text, status text NOT NULL DEFAULT 'draft', notified_at timestamptz, reminded_at timestamptz, sent_at timestamptz, recipient_count integer, created_at timestamptz DEFAULT now());`

### Design email — prototype hero gradient
- Script de test `scripts/send-test-email.mjs` : envoie un aperçu du mail de lancement
- Nouveau design aux couleurs du hero (fond `#0f1e38` + radial-gradients bleu/violet/vert, cards glass `rgba(255,255,255,0.09)`, bandes colorées par section)

---

## [2026-04-16] — Correctifs UX, admin utilisateurs, filtres ET, hotfix 500

### Hotfix — erreur 500 en production
- `getVideos()` et `getVideoRubriques()` : remplacement de `throw error` par log + retour tableau vide si la table `video_rubriques` n'existe pas encore en production
- **SQL requis en prod** : `CREATE TABLE IF NOT EXISTS video_rubriques (...); ALTER TABLE videos ADD COLUMN IF NOT EXISTS rubrique_id uuid REFERENCES video_rubriques(id);`

### Admin solutions — recherche textuelle
- Nouveau composant `AdminSolutionsTable` (client) : champ de recherche en temps réel par nom, catégorie ou éditeur, avec croix effacement et compteur de résultats

### Admin utilisateurs
- Export emails CSV : bouton "Exporter emails (N)" avec BOM UTF-8 (compatible Excel), colonnes email/prénom/nom/pseudo/rôle/spécialité/RPPS/inscription
- Bannière informative (bas de page) : nombre de comptes sans email PSC + nb ayant posté des évaluations
- Pagination affichée en haut ET en bas du tableau
- Affichage compteur : "N résultats sur M" uniquement quand une recherche est active
- Suppression du scroll horizontal (colonnes Pseudo/Spécialité/RPPS masquées sur petits écrans)

### Comparatifs — filtre fonctionnalités ET au lieu de OU
- `getSolutionsByTags` : comportement corrigé de OU → ET (intersection stricte : une solution doit posséder tous les tags sélectionnés)

### Navbar — flash de liens masqués
- Liens "Blog" et "Les irritants de l'e-santé" non affichés avant le fetch de la config (`navLoaded` flag) — plus de flash au chargement

### Description solutions — rendu HTML
- `SolutionHero` : affichage via `dangerouslySetInnerHTML` + `sanitizeHtml` (les `<p>`, `<strong>` etc. s'affichent correctement)
- `SolutionList` : balises strippées avant affichage `line-clamp-2` dans les cartes

### Formulaire contact
- Labels * (obligatoire) sur Nom, Email, Message ; "(optionnel)" sur Prénom et Téléphone
- Suppression du `required` incorrect sur le champ Prénom

### Admin vidéos — rubriques séparateurs
- Rubriques affichées comme séparateurs glissables dans la liste plate
- Glisser une vidéo sur/entre rubriques met à jour son `rubrique_id` automatiquement
- Glisser une rubrique déplace toute la section (rubrique + ses vidéos)

### Navbar mobile
- Comparatifs dépliés par défaut à l'ouverture du menu mobile

---

## [2026-04-16] — SEO automatique, Stories & Tutos, performances, admin vidéos enrichi

### SEO solutions — génération automatique par IA

- Nouvelle route API `POST /api/admin/generer-seo` : appel Claude Haiku avec le contexte de la solution (nom, catégorie, éditeur, tags principaux, points forts), génère `meta.title` et `meta.description` respectant les mots-clés imposés (avis, comparatif, médecin, lgc/logiciel métier si pertinent)
- Nouvelle page admin `/admin/seo` : liste div-based (sans tableau pour éviter le scroll horizontal) de toutes les solutions avec statut SEO (vert/orange), génération en masse avec barre de progression, bouton "Arrêter", bouton "Regénérer" et "Modifier" par ligne
- Bouton "Générer le SEO" dans `SolutionForm` (édition uniquement) avec compteurs de caractères (60/155)
- Robustesse : parsing nettoyé des blocs markdown, retry automatique sur 429/5xx, délai de 3s entre les appels en bulk

### Module Stories & Tutos — v2 enrichie

- **Rubriques vidéos** : nouvelle table `video_rubriques` (id, nom, ordre) + colonne `rubrique_id` sur `videos`
  - SQL requis : `CREATE TABLE video_rubriques (...); ALTER TABLE videos ADD COLUMN rubrique_id uuid REFERENCES video_rubriques(id);`
- **Admin vidéos enrichi** (`VideosAdminList.tsx`) :
  - Drag-and-drop natif HTML5 pour réordonner les vidéos (server action `reorderVideos`)
  - Toggle on/off statut inline (server action `toggleVideoStatut`)
  - Miniature YouTube automatique via `img.youtube.com/vi/{id}/mqdefault.jpg`
  - Gestion des rubriques en bas de page (ajout/suppression)
  - `VideoForm` : remplacement du champ "thème" libre par un dropdown "Rubrique"
- **Page publique `/stories-tutos`** : groupage par rubriques avec `<h2>` de section, vidéos sans rubrique en section "Autres vidéos", grille 2/3/4/5 colonnes en aspect ratio 9/16 compact
- Section homepage `StoriesSection` remplace `EHealthVideos` (données hardcodées) — lit depuis la DB les vidéos `is_videos_principales = true` et `statut = publie`, bouton "Voir toutes les vidéos"

### Performances — ISR sur les pages solutions

- `/solutions/[idCategorie]` et `/solutions/[idCategorie]/[idSolution]` : remplacement de `force-dynamic` par `revalidate = 300` (5 min)
- Les `revalidatePath('/solutions', 'layout')` déjà présents dans les server actions invalident le cache immédiatement après chaque modification admin
- Gain estimé : TTFB divisé par 3 à 5 sur les pages les plus visitées

### Sidebar admin

- Sous-navigation pour "Solutions" : Éditeurs, Catégories, SEO, Questionnaires en retrait avec ligne verticale bleue, visibles uniquement quand on est dans la section Solutions
- "Pages statiques" en sous-item de "Page d'accueil"

---

## [2026-04-15] — Hero animé, UX mobile navbar & comparatifs

### Hero — illustration animée (Framer Motion)

- Installation de `framer-motion@11`
- Extraction du bloc illustration en `HeroIllustration.tsx` (client component)
- Flottement indépendant par élément : chaque carte/badge a sa propre amplitude, durée et délai (durées premières entre elles pour éviter toute resynchronisation)
- Ajout d'une carte "inscrits" (badge teal 👥) dans l'illustration hero : compte en temps réel depuis la table `users` via `getSiteStats` (nouveau champ `nbInscrits`)
- Repositionnement des badges "avis" et "inscrits" en superposition biais sur d'autres cartes pour plus de dynamisme

### Navbar

- **Desktop** : interversion des boutons — "Évaluer un logiciel" en premier, "Me connecter" en second
- **Mobile** : bouton "Évaluer" toujours visible dans la barre (colonne dédiée à droite du hamburger), "Me connecter" dans le menu en `variant="white"` (était `ghost`, illisible sur fond sombre)

### Logos partenaires

- Logos SML et Le Bloc augmentés (`h-6`) sur mobile uniquement, les autres partenaires conservent `h-4`

### Comparatifs — barre de tri mobile

- Bouton "Tous critères" affiché sur une deuxième ligne centrée sous le bouton de tri actif (via mesure `getBoundingClientRect`)
- `router.push` avec `{ scroll: false }` sur tous les changements de tri — la page ne remonte plus en haut

### Page solution — onglets de navigation

- Onglets (Avis rédaction, Galerie, Évaluation détaillée…) centrés sur mobile (`justify-center`), alignés à gauche sur desktop

### Comparatif détaillé par sous-critères (mobile)

- Nom du critère affiché sur sa propre ligne au-dessus des barres (layout `flex-col` sur mobile, `flex-row` sur desktop)
- Barres réduites à `w-16` sur mobile (au lieu de `w-24`) pour tenir dans l'écran

---

## [2026-04-14] — Rôle Health Data Hub, reset mot de passe, types Supabase

### Rôle Health Data Hub

- Nouveau rôle `health_data_hub` assignable depuis `/admin/utilisateurs` (badge teal)
- Page `/mon-compte/health-data-hub` : liste des utilisateurs ayant opté pour les études cliniques (`etudes_cliniques = true`), avec export CSV (UTF-8 BOM pour Excel)
- Accès conditionnel dans le layout `mon-compte` (lien "Études cliniques" visible uniquement pour ce rôle)
- Server action `getHdhOptins()` : vérifie le rôle côté serveur avant de retourner les données

### Réinitialisation du mot de passe

- Correction du blocage sur la page `/reinitialiser-mot-de-passe` : `AbortError` causée par collision entre `getSession()` et `onAuthStateChange()` dans `AuthProvider` — suppression de l'appel `getSession()` redondant (l'événement `INITIAL_SESSION` suffit)
- Contournement du lock interne `@supabase/auth-js` : `updateUser()` remplacé par un appel direct `PUT /auth/v1/user` avec le Bearer token
- Token de récupération persisté dans `sessionStorage` pour survivre aux Fast Refresh en développement
- Redirection post-succès via `window.location.href` (rechargement complet) pour éviter le freeze du client Supabase
- Header simplifié sur la page reset (sans navbar/boutons compte) pour éviter la confusion utilisateur
- `beforeunload` : déconnexion automatique si l'utilisateur quitte la page sans changer son mot de passe

### Client Supabase

- `createBrowserClient` configuré avec `lock: fn => fn()` pour désactiver `navigator.locks` (source des AbortError)
- `AuthProvider` : suppression de `getSession()` initial, `onAuthStateChange` seul gère la session initiale via `INITIAL_SESSION`

### Types Supabase

- `src/types/database.ts` régénéré — inclut désormais `articles`, `articles_categories` et toutes les tables créées depuis la dernière génération
- `createServiceRoleClientUntyped()` supprimé de `server.ts` et tous ses usages remplacés par `createServiceRoleClient()` dans `admin.ts` et les pages blog

### Callback PSC

- `psc-callback/route.ts` : nom/prénom/spécialité non écrasés si PSC renvoie `null` (protège les valeurs saisies manuellement)

---

## [2026-04-12] — Refonte page admin utilisateurs (pagination, colonnes, PSC)

### Admin — Gestion des utilisateurs (`/admin/utilisateurs`) — refonte complète

- **Pagination étendue** : boucle `.range()` côté serveur pour dépasser la limite Supabase de 1000 lignes (`getAllUsers` dans `page.tsx`)
- **Sélecteur de page directe** : champ numérique cliquable entre « Préc » et « Suiv » pour sauter directement à une page
- **Boutons première/dernière page** (« / »)
- **Lignes par page** : choix 50 / 100 / 200
- **Badge PSC** basé sur `!!user.rpps` (présence du numéro RPPS) et non plus sur l'email — fiable même si l'email n'est pas un placeholder
- **Colonne Pseudo** : affichée et modifiable inline (`EditableCell`) — sauvegardée via `updateUserField(..., 'pseudo', ...)`
- **Colonne Spécialité** : affichée en lecture seule
- **Colonne RPPS** : affiché en monospace, masqué sur petits écrans
- **Tri** par nom ou date d'inscription, avec direction toggle
- `updateUserField` : type `field` étendu à `'nom' | 'prenom' | 'email' | 'pseudo'`

---

## [2026-04-13] — Espace éditeur (rôles utilisateurs + mon compte)

### SQL requis (migration Supabase — à exécuter une seule fois)
```sql
ALTER TABLE editeurs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS editeurs_user_id_idx ON editeurs(user_id);
```

### Admin — Gestion des utilisateurs (`/admin/utilisateurs`)

- **Nouvelle page** `src/app/admin/utilisateurs/page.tsx` + composant `AdminUtilisateursClient.tsx`
- Liste paginable de tous les utilisateurs avec recherche (email, pseudo, nom)
- Chaque ligne permet de changer le **rôle** (`médecin` / `éditeur` / `admin`) via un select
- Si rôle `éditeur` : select secondaire pour associer un éditeur parmi ceux de la base
- Avertissement "(déjà assigné)" si un éditeur est lié à un autre compte
- Sauvegarde en un clic "Enregistrer" par ligne (confirmation visuelle)
- **Lien "Utilisateurs"** ajouté dans `AdminSidebar.tsx` (entre Éditeurs et Catégories)

### Auth — Exposition du rôle (`AuthProvider.tsx`)

- Ajout de `userRole: string | null` dans le contexte `AuthContext`
- Chargé depuis `public.users` après chaque connexion/changement de session
- Disponible partout via `useAuth().userRole`

### Mon compte — Espace éditeur (`/mon-compte/mon-espace-editeur`)

- **Visible uniquement** si `userRole === 'editeur'` (lien conditionnel dans le layout)
- Affiche toutes les solutions liées à l'éditeur associé au compte
- Chaque solution est un accordéon permettant de modifier :
  - **Logo éditeur** (URL + prévisualisation)
  - **Site web**
  - **Mot de l'éditeur** (texte avec support markdown `**bold**`, liens interdits)
  - **Galerie** : ajout/suppression/réordonnancement d'images et vidéos YouTube/Vimeo (même interface que l'admin)
- Lien "Voir la page solution →" vers la page publique
- Bouton "Enregistrer" par solution avec spinner + confirmation "Enregistré ✓"

### Server actions (`src/lib/actions/admin-users.ts`)

- `assignEditeurToUser(userId, role, editeurId)` — met à jour le rôle et l'association éditeur↔utilisateur
- `getEditeurDataForUser(userId)` — vérifie le rôle, retourne l'éditeur + ses solutions (avec galerie)
- `updateSolutionByEditeur(userId, solutionId, fields)` — vérifie l'appartenance avant toute écriture
- `syncGalerieByEditeur(userId, solutionId, items)` — même vérification, synchronise la galerie

### Sécurité

- Toutes les server actions vérifient côté serveur que la solution appartient bien à l'éditeur de l'utilisateur avant toute écriture (double vérification `editeur.user_id` + `solution.id_editeur`)
- La page `/mon-compte/mon-espace-editeur` vérifie `userRole === 'editeur'` côté client + `getEditeurDataForUser` vérifie le rôle côté serveur

---

## [2026-04-13] — Galerie vidéo, UX comparatif, flux évaluation, sécurité commentaires

### Sécurité

- **Fix XSS `PublisherWord.tsx`** : le champ `mot_editeur` était injecté dans `dangerouslySetInnerHTML` sans sanitisation — un script malveillant en base s'exécutait dans le navigateur. Ajout de `sanitizeHtml()` (déjà utilisée ailleurs) autour du contenu avant rendu. `<strong>` reste autorisé pour le markdown `**bold**`.
- **Blocage URLs dans les commentaires utilisateurs** :
  - Côté client (`/solution/noter/[...slug]/page.tsx`) : avertissement orange en temps réel sous le textarea dès qu'une URL (`http://`, `https://`, `www.`) est détectée — l'utilisateur est informé et peut corriger avant soumission
  - Côté serveur (`evaluation.ts`) : fonction `stripUrls()` appelée au début de `submitEvaluation` — supprime toutes les URLs du commentaire avant sauvegarde en base, même si l'avertissement client est ignoré

---

## [2026-04-13] — Galerie vidéo, UX comparatif, flux évaluation

### Comparatif (`ComparisonSection.tsx`)

- **Légende sticky** : bandeau collant au scroll affichant le nom de chaque solution au-dessus de sa colonne de barres, dans sa couleur, avec `position: sticky top-[72px]`
- **`[overflow:clip]`** sur la `<section>` (remplace `overflow-hidden`) pour autoriser les enfants sticky tout en conservant le clipping des coins arrondis
- **Barres plus grandes** : compact mode `w-16 → w-24` (longueur), `h-1 → h-2` (épaisseur)
- **Alignement** : noms de solution alignés à gauche (bord de la barre)
- **Dropdown de swap** : cliquer sur un nom de solution comparée ouvre un menu pour la remplacer par une autre (`handleSwap` — remplace en place, conserve la couleur)
- **Bouton ×** : suppression directe d'une solution depuis la légende sticky
- **Bouton +** : ajout d'une solution depuis la légende sticky (dropdown `availableSolutions`) — visible uniquement si `canAddMore`
- **Dropdown ancré à droite** (`right-0`) pour éviter le débordement hors du cadre

### Galerie solutions (`SolutionGallery.tsx`)

- **Padding** autour de l'image principale (`px-4 py-3` sur le conteneur) pour éviter que l'image lèche les bords de la card
- **Modale zoom** : clic sur l'image principale → modale plein écran `bg-black/85`, clic n'importe où → ferme ; curseur `cursor-zoom-in / cursor-zoom-out`
- **Support vidéo YouTube / Vimeo** :
  - Détection automatique par URL (`isVideoUrl`) — fonctionne même sans champ `type` renseigné
  - Helpers `getYoutubeId`, `getVimeoId`, `getVideoEmbed`
  - Vue principale : miniature YouTube avec bouton play rouge, clic → ouvre la modale
  - Vignettes : miniature + overlay play
  - Modale vidéo : `<iframe>` avec `autoplay=1` ; clic sur l'iframe ne ferme pas la modale (`stopPropagation`)

### Admin — Galerie éditeur (`SolutionForm.tsx`, `admin.ts`, `admin-solutions.ts`)

- **Bouton "Ajouter une vidéo YouTube / Vimeo"** (rouge pointillé) → crée un item `type: 'video'`
- **Rendu adaptatif** : items vidéo affichent badge "Vidéo", champ URL dédié, miniature YouTube automatique ; items image conservent le comportement upload existant
- **Titre section dynamique** : "Galerie (3 images, 1 vidéo)"
- **`syncGalerie`** (`admin.ts`) : persist le champ `type` en base
- **`getSolutionByIdAdmin`** (`admin-solutions.ts`) : inclut `type` dans le SELECT Supabase

### Flux évaluation

- **Redirection post-soumission** (`/solution/noter/[...slug]/page.tsx`) : après `submitEvaluation`, redirige vers `/mon-compte/mes-evaluations` (au lieu de la page solution)
- **Correction `getEvaluationCompletionMap`** (`solutions.ts`) : l'ancien check (comparaison exhaustive de tous les `identifiant_tech` de la catégorie) échouait systématiquement pour le nouveau format `detail_*`. Remplacé par `submitted.size > 0` — dès qu'une évaluation est soumise, le bouton affiche "Modifier mon évaluation" au lieu de "Compléter"
- **Nettoyage** : requête Supabase sur `criteres` (devenue inutile) supprimée de `getEvaluationCompletionMap` ; join `solution:solutions(categorie_id)` supprimé

---

## [2026-04-12] — Migration DB critères logiciels métier + refonte du comparatif

### Contexte
Les anciennes évaluations utilisaient un format Firebase hérité (5 critères principaux codés en dur : `interface`, `fonctionnalites`, `fiabilite`, `editeur`, `qualite_prix`, échelle 0-10). Les nouvelles évaluations collectées depuis le site utilisent 54 sous-critères `detail_*` (échelle 0-5). Ces nouvelles évaluations étaient **100% ignorées** dans le calcul des notes globales — bug critique silencieux. Ce chantier élimine la dette technique et branche les nouvelles évaluations sur toute la chaîne de calcul.

### Base de données (SQL — Supabase)

- **Bloc 1** — Sauvegardes préalables : `criteres_backup`, `evaluations_backup`, `resultats_backup`
- **Bloc 2** — Ajout de la colonne `parent_id` (text) sur `criteres` + insertion de 54 sous-critères `detail_*` avec `is_enfant = true`
- **Bloc 3** — Migration de 595 évaluations : scores JSONB transformés (ancien format clés snake_case 0-10 → nouveau `detail_*` 0-5) ; toutes les valeurs divisées par 2 ; valeurs `-1` (NC) supprimées ; fusions `detail_sav` et `detail_formation`
- **Bloc 4** — Insertion de 988 lignes dans `resultats` pour les sous-critères (trigger `trigger_update_evaluation_redac_note` désactivé temporairement — bug `uuid = text` dans sa clause WHERE, à corriger)
- **Bloc 5** — 43 anciens sous-critères passent à `type = 'archived'`

### TypeScript / Frontend

**`src/lib/db/evaluations.ts`**
- **Supprimé** : `CRITERES_PRINCIPAUX` hardcodé (ignorerait toujours les nouvelles évaluations)
- **Ajouté (exporté)** : `DETAIL_CRITERE_MAP` — mapping des 53 clés `detail_*` vers leur groupe (`interface`, `fonctionnalites`, `fiabilite`, `editeur`, `qualite_prix`)
- **Ajouté** : `computeEvalGroupAvg()` — détecte l'ancien/nouveau format par préfixe de clé `detail_`, calcule la note par groupe (ancien format ÷2, nouveau format tel quel)
- **Modifié** : `getAverageNoteUtilisateurs()` — utilise `computeEvalGroupAvg`, gère les deux formats d'évaluation
- **Modifié** : `computeAggregatedResultats()` — même logique, gère les deux formats ; recalcul de la synthèse depuis les groupes (sans dépendre du champ `moyenne_utilisateur` potentiellement périmé)
- **Corrigé** : `getAvisUtilisateursPaginated()` — remplacement du heuristique `v > 5` par détection par préfixe de clé pour identifier l'ancienne échelle (pour `moyenne` et `scores`)

**`src/lib/actions/comparison.ts`**
- **Supprimé** : ancienne `getDetailedComparisonData` (utilisait `identifiant_bis` inexistant) et `SubCritereItem` — causes d'erreurs de build Vercel
- **Ajouté** : interface exportée `DetailGroupItem`
- **Ajouté** : `getDetailedComparisonData(solutionId)` — fetche les sous-critères `is_enfant = true`, les groupe par critère principal via `DETAIL_CRITERE_MAP`, retourne les données pour l'accordéon

**`src/components/solutions/detail/ComparisonSection.tsx`**
- **Supprimé** : code mort lié à `identifiant_bis`, `bisToResultat`, `stepGroups`, `getCompValByBis`, props `allResultats` et `schemaEvaluation` — causes d'erreurs de build Vercel
- **Ajouté** : prop `solutionId: string`
- **Ajouté** : états `detailMain`, `detailComps`, `detailLoading` pour l'accordéon
- **Ajouté** : `handleDetailExpand()` — lazy-charge les données au premier clic (appel direct, sans `startTransition`, pour ne pas déclencher le spinner du radar)
- **Modifié** : `handleSelect()` — fetche en parallèle (`Promise.all`) les données radar et les données détaillées de la solution comparée
- **Modifié** : `handleRemove()` — nettoie aussi `detailComps`
- **Modifié** : accordéon "Comparatif détaillé" toujours visible (suppression du `{hasDetailedData && ...}`), mention explicite "(notes utilisateurs)" dans le titre, spinner de chargement, message si aucune donnée

**`src/components/solutions/SolutionDetailPage.tsx`**
- **Ajouté** : prop `solutionId={solution.id}` passée à `<ComparisonSection>`
- **Supprimé** : props `allResultats` et `schemaEvaluation` qui n'existent plus

**Bloc 6 — Reconstitution des clés majeures (620 évaluations)**
- Les évaluations avec `detail_*` mais sans clé `interface`/`fonctionnalites`/etc. (620 lignes) ont reçu leurs clés majeures recalculées par moyenne des sous-critères de chaque groupe
- `moyenne_utilisateur` recalculée sur l'échelle 0-5 pour ces évaluations
- Correction du trigger `trigger_update_evaluation_redac_note` : `v_solution_id TEXT` → `v_solution_id UUID` (résout le bug `uuid = text` dans la clause WHERE)

### Résultat final
- `evaluations.scores` est désormais uniforme : toutes les évaluations finalisées ont les 5 clés majeures + leurs `detail_*`
- `ConfrereTestimonials` affiche les barres par critère pour l'ensemble des 676 avis
- Aucun reliquat Firebase dans le code ou la base

---

## [2026-04-11] — Session UI/UX polish + correctifs admin

### Added
- **Composant `ScrollToSolution`** (`src/components/admin/ScrollToSolution.tsx`) : composant client qui lit le query param `?scroll={id}` après une redirection et fait défiler la page admin jusqu'à la ligne correspondante, avec un bref surlignage visuel.
- **Fil d'Ariane (Breadcrumb) généralisé** (`src/components/ui/Breadcrumb.tsx`) : ajout d'une prop `variant` (`"default"` | `"light"`) pour adapter les couleurs selon le fond de page. Mode `"light"` : texte blanc avec `drop-shadow` pour lisibilité sur gradients sombres.
- **Bouton "Mettre à jour et activer"** dans `SolutionForm.tsx` : affiché uniquement quand une solution est inactive, permet de mettre à jour et passer `actif: true` en un seul clic (pattern `<button name="_activer" value="true">`).

### Changed
- **Navbar** (`src/components/layout/Navbar.tsx`) :
  - Mobile : fond en dégradé sombre unifié (`linear-gradient(135deg, rgba(10,90,90,0.95)...)`) ; texte `text-white`
  - Desktop index : navbar transparente non-scrollée, fondue avec le hero
  - Mega menu : opacité augmentée (~0.97), même dégradé navy
- **Hero sections** — toutes les pages catégorie (`/solutions/[slug]`) utilisent `bg-hero-gradient` (identique à la homepage). Breadcrumb intégré directement dans le hero (suppression du bandeau gris intercalaire).
- **Espacement intro** (`/solutions/[slug]`) : paragraphes via `[&_p]:mb-3 [&_p:last-child]:mb-0` (note : `@tailwindcss/typography` n'est pas installé, `prose` n'a pas d'effet).
- **Page `/comparatifs`** : fond `#CDD5EA`, cartes `linear-gradient(135deg, #8BAFC4 → #C47A9A → #C9A06A)`, illustrations `h-[220px]`, emoji `text-[120px]`.
- **Page `/solution/noter`** : cartes catégories refaites (grille 2 col, `min-h-[140px]`, dégradé, état actif plus sombre, support illustrations).
- **Fil d'Ariane** ajouté sur toutes les pages : `/comparatifs`, `/solutions/[slug]`, `/blog`, `/blog/[slug]`, `/solution/noter`, `/qui-sommes-nous`, pages détail solution — intégré dans le hero pour les pages à fond sombre.
- **Filtres solutions mobile** (`SolutionFilters.tsx`) : accordéon par groupe de tags (séparateurs deviennent des boutons toggle), groupes avec filtres actifs ouverts par défaut, indicateur visuel (point bleu).
- **Barre de tri** (`SolutionSortBar.tsx`) : style arrondi sticky (`rounded-2xl shadow-card border`).
- **Logo partenaires** (`HeroSection.tsx`) : plus petits sur mobile (`h-5 max-w-[70px]`).
- **Admin — scroll après édition** (`src/lib/actions/admin.ts`) : `updateSolution` redirige vers `/admin/solutions?scroll={id}`.
- **Admin — IDs de ligne** (`src/app/admin/solutions/page.tsx`) : chaque `<tr>` a `id="solution-{id}"` + `<ScrollToSolution />` en `<Suspense>`.

### Fixed
- **Bug "Valide aussi" non persisté** (`src/lib/db/admin-solutions.ts`) : la colonne `parent_ids` était absente du SELECT Supabase → les cases s'affichaient toujours vides au rechargement. Ajout de `parent_ids` dans la requête.

---

## [2026-04-11] — Robustesse publication réseaux sociaux + persistance messages

### Added
- **Persistance des messages générés** (`src/components/admin/SocialPanel.tsx`) : les posts générés pour chaque article sont sauvegardés dans `localStorage` (clé `social_posts_{id}`). Ils sont rechargés automatiquement à la réouverture de la page, avec les textes modifiés et les dates choisies. "Regénérer les messages" efface le cache.

### Fixed
- **Erreur JSON sur envoi Make.com** (`src/app/api/social-publish/route.ts`, `src/components/admin/SocialPanel.tsx`) : ajout de try/catch autour du fetch Make.com et du `res.json()` côté client — les erreurs réseau ou timeouts affichent maintenant un message lisible dans le panneau au lieu de crasher la page.

---

## [2026-04-11] — Améliorations UI pages solutions

### Changed
- **Masquage "Edité par"** (`src/components/solutions/detail/SolutionHero.tsx`) : le sous-titre "Edité par" n'apparaît plus si aucun éditeur n'est associé à la solution.
- **Layout hero aligné sur le contenu** (`src/components/solutions/detail/SolutionHero.tsx`) : la carte héro utilise désormais la même grille `lg:grid-cols-[1fr_340px]` que le reste de la page — la carte principale a exactement la même largeur que les sections "Avis de la rédaction" en dessous, et les notes (utilisateurs + rédaction) s'affichent dans la sidebar droite.
- **Onglets de navigation conditionnels** (`src/components/solutions/detail/SolutionHero.tsx`, `src/components/solutions/SolutionDetailPage.tsx`) : les boutons d'ancrage n'apparaissent que si la section correspondante a du contenu :
  - "Galerie" → masqué si `galerie` est vide
  - "Evaluation détaillée" → masqué si aucune note de rédaction détaillée
  - "Mot éditeur" → masqué si `mot_editeur` non renseigné
  - "Notes utilisateurs" → toujours visible (invite à évaluer même sans avis existants)
- **Zone de commentaire redimensionnable** (`src/app/solution/noter/[...slug]/page.tsx`) : le textarea du commentaire utilisateur passe de `resize-none` à `resize-y` — l'utilisateur peut agrandir la zone verticalement pour plus de lisibilité.
- **Bouton "Modifier mon commentaire"** (`src/app/mon-compte/mes-evaluations/page.tsx`) : bouton ajouté sur chaque ligne d'évaluation, pointe vers `/solution/noter/[categorie]/[slug]#commentaire`. La page de notation scrolle automatiquement jusqu'au bloc commentaire après chargement des données (`useEffect` sur `loading`).
- **Page "Mes notifications"** (`src/app/mon-compte/mes-notifications/page.tsx`) : section "Études cliniques" enrichie avec badge "avec le Digital Medica Hub" et mention "Plus d'informations prochainement." ; même mention ajoutée sous "Questionnaires de recherche".

---

## [2026-04-09 → 2026-04-10] — Blog IA + publication réseaux sociaux via Make.com

### Added
- **Nouveau module Blog public** (`src/app/blog/page.tsx`, `src/app/blog/[slug]/page.tsx`) : page listing avec hero article mis en avant, grille en deux colonnes, filtres par catégorie (navigation par query param `?categorie=`). Revalidation ISR toutes les 5 minutes.
- **Gestion du blog en admin** (`src/app/admin/blog/page.tsx`, `/nouveau`, `/[id]/modifier`) : tableau de bord listant les articles avec statut (publié / brouillon), date, catégorie. Boutons Éditer et Supprimer inline.
- **Composant `ArticleForm`** avec WYSIWYG TipTap, champ titre, image de couverture (URL), chapeau, meta description SEO, catégorie, statut (brouillon/publié), date de publication planifiable. Champs en state React pour permettre la génération automatique.
- **Génération d'article par IA** (`src/app/api/generer-article/route.ts`) : endpoint POST appelant Claude (claude-sonnet-4-6) avec un system prompt incarnant le "Dr Azerty", président de l'association 100 000 Médecins. Retourne un objet JSON structuré `{ titre, chapeau, contenu_html, meta_description }`. L'article est en prose (pas de listes), 700–1000 mots, avec balises `<h2>`, `<p>`, `<strong>`, `<em>`. Ton à la 1ère personne du pluriel ("nous", "notre association").
- **Génération de posts sociaux par IA** (`src/app/api/generer-posts-sociaux/route.ts`) : endpoint POST générant simultanément trois posts (Instagram, LinkedIn, Facebook) adaptés au ton de chaque réseau, avec hashtags pour Instagram, à partir du titre + chapeau + URL de l'article.
- **Panneau "Publier sur les réseaux"** (`src/components/admin/SocialPanel.tsx`) : accessible depuis la page de modification d'article, avec toggle Immédiat / Programmer par réseau et avertissement si l'article n'est pas encore publié.
- **Recherche de visuels Unsplash** (`src/app/api/suggerer-image/route.ts`) : extrait les mots-clés pertinents du titre via Claude Haiku, lance une recherche Unsplash orientée paysage, retourne 8 suggestions avec thumbnails et crédits photographes.
- **Publication sur les réseaux sociaux via Make.com** (`src/app/api/social-publish/route.ts`) : webhook générique envoyant à Make.com un payload `{ network, text, scheduled_at, image_url, article_url }`. Supporte la publication immédiate ou planifiée pour LinkedIn, Facebook, Instagram. Buffer abandonné (tokens OIDC dépréciés côté tiers) au profit de Make.com.
- **Gestion des catégories d'articles** (`ArticleCategoriesManager`) : CRUD inline des catégories de blog avec champ nom et slug, positionnement par glisser-déposer.
- `createServiceRoleClientUntyped()` dans `server.ts` : client Supabase sans typage strict pour les tables `articles` et `articles_categories` absentes des types Supabase générés, en attendant la prochaine régénération.
- **Améliorations cosmétiques** (commit `97374f0`) : images de catégories sur les cartes de la page `/comparatifs`, corrections visuelles diverses.

### Changed
- Navigation admin étendue avec entrée "Blog" pointant vers `/admin/blog`.
- Page d'accueil admin (`/admin/index`) : ajout des clés `nav_blog_visible` et `nav_irritants_visible` dans `site_config` pour contrôler l'affichage des entrées de navigation.

---

## [2026-04-07 → 2026-04-08] — Page "Irritants e-santé" + relances mail PSC + tags agendas

### Added
- **Page `/irritants-esante`** (`src/app/irritants-esante/page.tsx`) : page statique dont le contenu est géré depuis l'admin via la table `pages_statiques` (slug `irritants-esante`). Rendu via le composant `PageStatique` avec breadcrumb.
- **Cron de relance PSC** (`src/app/api/cron/relance-psc/route.ts`) : job GET sécurisé par `CRON_SECRET`. Envoie jusqu'à 4 relances espacées de 7 jours aux évaluateurs dont l'évaluation est en statut `en_attente_psc`. Utilise le template `relance_psc` de la table `email_templates`, avec variables `{{solution_nom}}`, `{{psc_link}}`, `{{relance_num}}`, `{{max_relances}}`. Tracks `last_relance_psc_sent_at` et `relance_psc_count` sur la table `evaluations`.
- **Tags sur les agendas** (commit `3ad5d7c`) : système de tags spécifique à la catégorie "agendas médicaux", avec gestion admin.

### Changed
- Petites améliorations de l'admin (commit `fd78485`) : corrections d'affichage, navigation.

---

## [2026-04-06] — Questionnaires IA médicaux + index admin modifiable

### Added
- **Questionnaires spécialisés** (`src/app/admin/questionnaires/page.tsx`, `src/lib/actions/questionnaires.ts`) : interface admin pour éditer les questions détaillées du formulaire d'évaluation par catégorie. Quatre profils : logiciels métier (défaut), agenda médical, IA Scribes (`intelligence-artificielle-medecine`), IA Documentaires. L'éditeur de questionnaire (`QuestionnaireEditor`) sauvegarde les questions immédiatement (commit `ec879ba`).
- **Questionnaires IA Scribes** (commit `eda2130`) et **IA Documentaires** (commit `9b04202`) : sections de questions spécifiques à ces catégories ajoutées dans le formulaire d'évaluation step-by-step.
- **Index modifiable depuis l'admin** (`src/app/admin/index/page.tsx`, `AdminIndexEditor`) : l'admin peut configurer le contenu de la page d'accueil (titre hero, sous-titre, image hero, label partenaires, titre section articles, slugs d'articles mis en avant, visibilité des entrées de navigation irritants/blog). Commit `090ffde`/`efa5b78` : corrections et stabilisation.
- **Section `/comparatifs`** (`src/app/comparatifs/page.tsx`) : page publique regroupant toutes les catégories actives de solutions, organisées par groupes (`groupes_categories`) avec images.

### Fixed
- Sauvegarde immédiate des questions dans le questionnaire (commit `ec879ba`).
- Corrections diverses admin post-ajout des nouvelles catégories (commits `50b4187`, `7ebcc9d`, `090ffde`).

---

## [2026-04-05] — Recherche IA solutions + éditeurs + agendas médicaux et IA Scribes

### Added
- **Recherche IA solutions** (`src/lib/actions/searchSolution.ts`) : lors de la création/modification d'une solution en admin, bouton "Rechercher avec l'IA" qui appelle Tavily (recherche web FR + EN en parallèle) puis Claude Haiku avec function calling (`extraire_infos_logiciel`) pour générer une description ultra-concise et un avis éditorial factuel. Détecte le site officiel et récupère le logo via logo.dev.
- **Recherche IA éditeurs** (`src/lib/actions/searchEditeur.ts`) : même mécanique appliquée aux fiches éditeurs.
- **Catégorie "Agendas médicaux"** (commit `4710134`) : nouvelle catégorie avec formulaire d'import spécifique, critères de notation adaptés (prise de RDV patient, rappels SMS, interopérabilité), gestion admin complète.
- **Catégorie "IA Scribes"** (commit `eda2130`) : catégorie pour les logiciels d'aide à la rédaction médicale par IA.
- **Catégorie "IA Documentaires"** (commit `9b04202`) : catégorie pour les outils IA de gestion documentaire médicale.
- **Pages éditeurs** (`src/app/editeur/[idEditeur]/page.tsx`) : page publique de présentation d'un éditeur avec ses solutions associées.
- **Admin éditeurs** (`src/app/admin/editeurs/`, `EditeurForm`, `EditeurDiffPanel`, `EditeurWithSearch`) : CRUD complet des éditeurs avec recherche IA intégrée et panneau de diff affichant les champs avant/après modification.
- **Page "Qui sommes-nous"** (`src/components/QuiSommesNousPage.tsx`) : contenu éditorial et syndicats fondateurs avec accordéon glisser-déposer, correction d'affichage (commit `2d84398`).

### Fixed
- Fix import et gestion des catégories agendas (commits `dc73862`, `ad1b323`).
- Corrections diverses (commits `a191ac1`, `7124f61`, `5495e73`).

---

## [2026-04-04] — Emails de relance, centre de notifications, suppression de compte

### Added
- **Centre de notifications utilisateur** (`src/app/mon-compte/mes-notifications/page.tsx`) : page avec toggles pour 4 préférences : rappels de revalidation, annonces & nouveautés, études cliniques, questionnaires de recherche. Sauvegarde instantanée en base via `updateNotificationPreferences` (`src/lib/actions/notifications.ts`).
- **Cron de relance évaluations** (`src/app/api/cron/relance-evaluations/route.ts`) : job sécurisé envoyant :
  - Email `relance_1an` : 1 an après la dernière évaluation si jamais relancé.
  - Email `relance_3mois` : tous les 3 mois indéfiniment jusqu'à revalidation ou désabonnement.
  - Respecte la préférence `relance_emails` de l'utilisateur. Utilise des liens de réévaluation 1-clic signés (`src/lib/email/revalidation.ts`).
- **Cron de relance incomplets** (`src/app/api/cron/relance-incomplets/route.ts`) : relance les utilisateurs ayant commencé mais pas terminé leur profil.
- **Admin emails** (`src/app/admin/emails/page.tsx`) : interface accordion pour éditer 6 templates : lancement, relance_1an, relance_3mois, verification_psc, suppression_compte, réinitialisation_mot_de_passe. Support de l'envoi massif pour le mail de lancement via `/api/admin/send-lancement`.
- **Suppression de compte** (`src/components/mon-compte/DeleteAccountModal.tsx`, `src/lib/actions/account.ts`) : modal de confirmation double validation, suppression de toutes les données utilisateur, email de confirmation, enregistrement dans `compte_suppressions`.
- **Tableau de bord Statistiques admin** (`src/app/admin/statistiques/page.tsx`) : KPI cards (total avis, utilisateurs, solutions, note moyenne, comptes supprimés), graphiques SVG maison (line chart, bar chart horizontal, donut chart, distribution des notes), fraîcheur des avis (< 1 an vs > 1 an), top solutions par nb avis et par note, démographie utilisateurs (spécialités, mode d'exercice), inscriptions par mois.
- **Amélioration parcours nouvel utilisateur** (commit `fe51c32`) : onboarding plus fluide.

### Changed
- Page connexion : amélioration du flux de récupération de mot de passe.
- Page "Mon compte" (profil, layout) : comportement des boutons et changement d'email (commit `fa2601e`).
- Amélioration de la recherche par tags et de l'admin (commit `320233b`).

### Fixed
- Fix 1er login : correction de la redirection après authentification initiale (commit `904be4f`).
- Fix oubli de mot de passe (commit `904be4f`).
- Stabilisation des relances et de la suppression (commits `e21cb22`, `cbffea1`, `b3724a1`, `00dc231`).

---

## [2026-04-03] — Parcours de notation sans email + validation PSC stabilisée

### Added
- **Nouveau parcours de notation via URL signée** (`src/app/solution/noter/[...slug]/page.tsx`) : accès à la notation d'une solution directement via une URL signée sans être connecté. Formulaire multi-étapes : notes principales (5 critères sur 5 étoiles), questions détaillées par sections (Avant/Pendant/Après la consultation, subdivisées en sous-étapes), commentaire libre.
- **Évaluation anonyme avec vérification PSC** (`submitEvaluationAnonyme` dans `src/lib/actions/evaluation.ts`) : l'évaluateur non connecté fournit un email temporaire, reçoit un lien PSC par mail, valide son identité de professionnel de santé via Pro Santé Connect. L'évaluation reste en statut `en_attente_psc` jusqu'à validation.
- **Toggle actif/inactif sur solutions** (`src/components/admin/ToggleSolutionActif.tsx`) : interrupteur inline dans l'admin pour activer/désactiver une solution sans passer par le formulaire complet (commit `51df47a`).

### Fixed
- Nombreuses corrections de stabilité PSC et du parcours de notation (commits `344698f` → `f89881a`) : gestion des redirections, validation des tokens, états d'erreur, récupération de session.
- Fix changement d'email et comportement des boutons page "Mon compte" (commit `fa2601e`).
- Corrections antérieures liées aux modifications précédentes (commit `21f6855`).

---

## [2026-04-02] — Amélioration admin, filtres comparatif, corrections TypeScript et stabilité

### Added
- **Filtres comparatif** (`src/components/solutions/SolutionFilters.tsx`, commit `464ebbd`) : filtres latéraux pour les pages de listing solutions (catégorie, note minimale). Filtres optimisés pour les pages comparatifs (commit `06eac3e`).
- Améliorations admin (commits `53a77c4`, `c4b55e3`) : présentation des listes, navigation, formulaires.

### Fixed
- Fix Navbar : conversion en composant client (`'use client'`) pour supporter les hooks React (commit `c4b55e3`).
- Fix import nommé `TextStyle` depuis `@tiptap/extension-text-style` — était importé par défaut (commit `48e8ba0`).
- Fix erreurs TypeScript : suppression import inutilisé, ajout vérification null sur `categorie` (commit `21a5793`).
- Fix vérification null sur toutes les pages serveur pour éviter les erreurs 500 au runtime (commit `5163240`).
- Fix erreur 500 : ajout `export const dynamic = 'force-dynamic'` sur les pages solutions utilisant `searchParams` en conflit avec ISR (commit `a7c241c`).

---

## [2026-03-31 → 2026-04-01] — Ordre des catégories, header fixé, WYSIWYG amélioré

### Changed
- **Ordre des catégories** (commit `aa0c12d`) : gestion de l'ordre d'affichage des catégories en admin, avec déplacement par glisser-déposer et persistance en base.
- **Header fixé** (commit `ed7f030`) : la Navbar reste visible lors du scroll (position sticky).
- **Éditeur WYSIWYG TipTap** amélioré (commit `aa0c12d`) : ajout des contrôles couleur et taille de police dans la barre d'outils.

### Fixed
- Corrections sur les catégories après refonte de leur ordre (commit `7047725`).

---

## [2026-03-29 → 2026-03-30] — Fixes WYSIWYG, formulaire contact, récupération mot de passe

### Fixed
- Corrections successives du `RichTextEditor.tsx` (commits `0fc5e29`, `50eff59`) : stabilisation des extensions TipTap (police, couleur, image, tableau), résolution des conflits d'hydratation SSR.
- Fix formulaire de contact : l'email n'était pas envoyé via SendGrid (commit `2c44b6a`).
- Fix flux de récupération de mot de passe : le lien de réinitialisation ne fonctionnait pas correctement (commit `2c44b6a`).

### Changed
- Changement des credentials admin (commit `b988283`).

---

## [2026-03-28] — Éditeur WYSIWYG (TipTap), galerie images, migration vers Supabase Storage

### Added
- **Éditeur WYSIWYG TipTap** (`src/components/admin/RichTextEditor.tsx`, commit `3f8fff7`) pour le contenu des pages statiques et des solutions. Extensions intégrées : StarterKit, Underline, Link, Table (TableRow, TableCell, TableHeader), Image, Color, TextStyle, extension personnalisée `FontSize` (glisser sur liste de tailles prédéfinies), palette de 12 couleurs.
- **Upload d'images vers Supabase Storage** (`src/app/api/upload/route.ts`) : endpoint utilisé par le WYSIWYG et les galeries.
- **Bouton upload galeries** dans `SolutionForm` (commit `623f4f2`) : upload d'images dans la galerie d'une solution depuis l'admin.
- **Déplacement d'images dans la galerie** (commit `0fc5e29`) : réordonnancement par glisser-déposer.
- **Mise à jour `SolutionForm.tsx`** (commit `bb6c088`) : intégration du WYSIWYG et du gestionnaire de galerie.

### Changed
- Suppression des images locales migrées vers Supabase Storage (commit `6cba419`) : nettoyage du répertoire `public/` des assets déplacés en cloud.

---

## [2026-03-26] — Page Vidéos YouTube, intégration Premiocare

### Added
- **Page `/videos`** (`src/app/(static)/videos/page.tsx`, commit `d66b97d`) : grille de vidéos YouTube embed en format 9:16 (portrait), chargées depuis la table Supabase `videos`. Revalidation ISR toutes les heures. Regex de détection des IDs YouTube (watch, embed, shorts, youtu.be).
- **Bouton d'accès vidéos** depuis la homepage et mise à jour de la Navbar (commit `d66b97d`).
- **`.gitignore`** et **`README.md`** : fichiers de base du projet ajoutés (commit `d66b97d`).
- Intégration **Premiocare** (commit `8f8d5b2`) : solution partenaire ajoutée dans la base.

---

## [2026-03-24] — UI admin thème navy, spécialités PSC, tri des critères

### Changed
- **Admin UI thème navy** (`src/app/admin/layout.tsx`, `src/components/admin/AdminHeader.tsx`, commit `e303d5f`) : refonte visuelle complète de l'interface d'administration aux couleurs navy/blanc du site. Sidebar avec navigation claire par sections (Solutions, Catégories, Éditeurs, Pages, Emails, Statistiques…).
- **Mapping spécialités PSC** (`src/lib/auth/psc-specialites.ts`) : correspondance des codes de spécialités ANS (SM26, SM53, SM54 → médecine générale ; 50+ spécialités) vers leurs libellés lisibles pour les statistiques et le profil utilisateur.
- **Tri des critères** dans `SolutionForm` : les critères de notation sont organisés et triés par catégorie.
- Correction de la typo du nom du site (commit `e303d5f`).

---

## [2026-03-20] — Pages légales, formulaire de contact SendGrid, nettoyage UI

### Added
- **Page RGPD** (`src/app/(static)/rgpd/page.tsx`) : 17 articles couvrant la politique de confidentialité complète (définitions, données collectées, finalités, droits RGPD art. 15-22, cookies, sous-traitants Supabase/Vercel, transferts hors UE, mineurs). Contenu gérable depuis l'admin ou affiché en dur si absent de la DB.
- **Page CGU** (`src/app/(static)/cgu/page.tsx`) : conditions générales d'utilisation.
- **Page Transparence** (`src/app/(static)/transparence/page.tsx`) : charte de transparence sur la méthodologie de notation et l'indépendance éditoriale.
- **Formulaire de contact** (`src/app/(static)/contact/page.tsx`, `src/lib/actions/contact.ts`) : formulaire avec nom, email, sujet, message. Envoi via SendGrid vers contact@100000medecins.org.

### Changed
- Nettoyage UI général : suppression d'éléments visuels superflus, harmonisation des espacements sur les pages publiques.

---

## [2026-03-03] — Sidebar filtres, fix évaluation "plus utilisé", sanitize HTML

### Added
- **`src/lib/sanitize.ts`** : utilitaire `sanitizeHtml` filtrant les balises autorisées (`<br>`, `<u>`, `<b>`, `<strong>`, `<em>`, `<i>`, `<p>`) dans les avis utilisateurs pour prévenir les XSS.

### Changed
- **Layout sidebar filtres** : refonte du layout de la page de listing solutions avec sidebar de filtres latérale sticky (catégorie, note minimale, critères de tri) et grille solutions 3 colonnes à partir de `xl`.

### Fixed
- Fix évaluation "plus utilisé" : cocher "je n'utilise plus ce logiciel" n'enregistrait pas correctement la date de fin dans la table `evaluations`.
- Fix affichage des avis : les balises HTML (`<br>`, `<u>`, `<b>`) s'affichaient en texte brut au lieu d'être rendues.

---

## [2026-02-26] — Point de sauvegarde initial

### Context
Sauvegarde de référence documentant l'état du projet : admin blog fonctionnel (liste, création, modification d'articles avec WYSIWYG), système de pages statiques en place (CGU, RGPD, À propos, gestion depuis l'admin). Correspond à la base depuis laquelle toutes les évolutions suivantes ont été développées.

---

## Notes techniques d'architecture

### Stack et services externes

| Composant | Technologie |
|---|---|
| Framework | Next.js 14 (App Router, React Server Components + Client Components) |
| Base de données | Supabase (PostgreSQL, Row Level Security) |
| Authentification | Supabase Auth (email/password) + Pro Santé Connect (OIDC) |
| Storage | Supabase Storage (images galeries, logos) |
| Emails transactionnels | SendGrid avec templates HTML personnalisables depuis l'admin |
| Génération IA articles | Anthropic API — claude-sonnet-4-6 |
| Enrichissement IA fiches | Anthropic API — claude-haiku-4-5 (function calling) |
| Recherche web pour IA | Tavily API (recherche FR + EN, extraction contenu) |
| Publication réseaux sociaux | Make.com via webhook générique |
| Images stock blog | Unsplash API |
| Logos logiciels | logo.dev |
| Déploiement | Vercel (Edge Network) |

### Modèle de données principal (tables Supabase)

- `solutions` — logiciels comparés (nom, slug, description, logo, galerie, critères, notes)
- `categories` — catégories de solutions avec groupes, position, image
- `groupes_categories` — regroupement de catégories (ex : "Logiciels métier", "IA Médicale")
- `editeurs` — éditeurs de logiciels
- `evaluations` — avis des médecins (notes critères, commentaire, statut PSC, dates relances)
- `users` — profils médecins (spécialité PSC, mode exercice, densité pop., RPPS)
- `users_notification_preferences` — préférences email par utilisateur (relances, marketing, études, thèses)
- `pages_statiques` — contenu éditorial admin (RGPD, CGU, Transparence, Qui sommes-nous, Irritants…)
- `articles` — articles de blog (titre, slug, contenu HTML, statut, date publication, id_categorie)
- `articles_categories` — catégories du blog (nom, slug, position)
- `email_templates` — templates HTML des emails transactionnels et de relance (sujet + contenu_html avec variables `{{…}}`)
- `site_config` — configuration dynamique clé/valeur de la page d'accueil
- `videos` — vidéos YouTube embarquées
- `partenaires` — logos partenaires (position, url, image)
- `questionnaire_sections` — questions détaillées du formulaire d'évaluation par catégorie-slug
- `compte_suppressions` — log horodaté des suppressions de comptes

### Pro Santé Connect (PSC)

- Intégration OIDC manuelle : flow code → échange token côté serveur (`/api/auth/psc-initier`, `/api/auth/psc-callback`)
- Deux environnements configurables via `NEXT_PUBLIC_PSC_ENV` : `bas` (préproduction ANS, wallet.bas.psc.esante.gouv.fr) et `production` (wallet.esw.esante.gouv.fr)
- Extraction du RPPS depuis `preferred_username` ou `otherIds[{ origine: 'RPPS' }].identifiant`
- State + nonce stockés en cookies (durée 10 min) pour résister aux redirects cross-contexte

### Conventions de code

- `export const dynamic = 'force-dynamic'` obligatoire sur toutes les pages utilisant `searchParams` (conflit avec ISR Next.js 14)
- Client Supabase typé : `createServiceRoleClient()` (admin, service role) vs `createServerClient()` (pages publiques, user role)
- Crons sécurisés par header `Authorization: Bearer <CRON_SECRET>`
- Toutes les mutations sensibles passent par des Server Actions Next.js (`'use server'`)
- Tables `articles` et `articles_categories` utilisent `createServiceRoleClientUntyped()` en attendant la régénération des types TypeScript

### Migration Firebase → Supabase

Le projet a été migré depuis Firebase vers Supabase. Des colonnes héritées de Firebase peuvent être présentes dans le schéma mais inutilisées — nettoyage différé à la stabilisation du projet (voir `project_db_cleanup.md`).

Pour régénérer les types TypeScript Supabase après une migration de schéma :
```bash
npx supabase gen types typescript --project-id <PROJECT_ID> > src/types/database.ts
```
