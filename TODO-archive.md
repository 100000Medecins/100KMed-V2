# TODO Archive — 100 000 Médecins

Historique des items terminés du projet.
Les items sont organisés par date (du plus récent au plus ancien).

---

**2026-11-26 — archivage**
- [CLOS] 2026-11-26 : Sitemap — statut GSC « Impossible de récupérer » collant (contournement déployé 2026-07-20) (SEO / Référencement)
  - **Clos par David le 26/11 : toujours « Impossible de récupérer » dans la Search Console, y compris sitemap-index.xml → blocage côté Google (critère d'arrêt). Serveur sain au 26/11 (3 adresses en 200, 252 pages). Rien d'autre à tenter côté code ; pages indexées par le parcours des liens. Les 3 entrées Sitemap de robots.ts restent (sans effet nuisible).**
  - **Serveur 100 % sain** (vérifié en Googlebot le 2026-07-20) : `/sitemap.xml` **et** `/sitemap-main.xml` = HTTP 200, `application/xml`, **240 URLs**, ~0,5 s, ISR (helper partagé `getSitemapEntries`, repli try/catch → jamais de 5xx). `robots.txt` déclare les deux.
  - **Problème = côté GSC, pas le site** : `/sitemap.xml` bloqué depuis > 2 mois sur « Impossible de récupérer » (« Dernière lecture » VIDE) = état collant hérité d'un échec initial (mi-juin). L'outil « Tester l'URL active » plante aussi chez GSC (« Un problème est survenu »). **Non bloquant** : les pages sont indexées par crawl direct.
  - **Contournement déployé (2026-07-20, commit `cc38782`)** : nouvelle URL `/sitemap-main.xml` (même contenu, **entité GSC vierge** sans historique d'échec) + déclarée dans `robots.txt`.
  - ✅ **`sitemap-main.xml` soumis dans GSC (2026-07-21)** → surveiller que l'entrée neuve passe « lu ». Optionnel : supprimer l'ancienne entrée `/sitemap.xml` bloquée. Patience (2-4 sem).
  - 🆕 **6ᵉ tentative déployée (~2026-08-16/17, commit `7da3424`)** : le statut traîne depuis le **27/05** et a survécu à 5 tentatives. Diagnostic verrouillé — serveur, DNS et réseau **hors de cause** (65/65 réponses 200 en Googlebot, XML sans BOM, 240 URLs identiques entre les deux sitemaps, gzip/304 OK, ni DNSSEC ni AAAA, pare-feu Vercel sans Bot Protection). **Seul paramètre jamais modifié en 5 tentatives : le TYPE de document** → nouvelle route `/sitemap-index.xml` servant un `<sitemapindex>` (les deux autres sont des `<urlset>`), déclarée en 3ᵉ entrée de `robots.ts`. Détail : [docs/2026-08-16-diagnostic-sitemap-gsc.md](docs/2026-08-16-diagnostic-sitemap-gsc.md).
  - 🔒 **Critère d'ARRÊT à appliquer à la prochaine lecture GSC** : index **lu** mais enfant en échec → le blocage vise le `<urlset>` ; index **en échec aussi** → blocage au niveau de la **propriété GSC**, plus rien à tenter côté code, **on clôt le sujet**. Élaguer les entrées `Sitemap` de `robots.ts` dès qu'une passe en « Réussite ».
  - ⚠️ **Trou de doc** : cette session n'a **pas d'entrée au CHANGELOG** (seulement le commit et le doc dédié).
  - ✅ **`dev.*` déréférencé (vérifié 2026-07-21)** : `site:dev.100000medecins.org` sur Google = « Aucun document ». Blocage durable en place (robots Disallow + noindex). Revérif passive occasionnelle.
- [OK] 2026-11-26 : Vidéo native sur les réseaux — en production depuis le 2026-10-12 ; reste l'essai d'un post programmé (posé le 2026-10-08) (En cours)
  - **essai d'un post vidéo programmé depuis la production, panneau ouvert avec l'accès de la community manager et tutoriel relu : fait par David (confirmé le 26/11)**
  - **Fait (CHANGELOG du 10/10)** : Supabase Pro, bucket privé `videos-reseaux`, table `videos_fichiers`, colonne `posts_reseaux.media`, dépôt des deux fichiers dans le panneau « Publier sur les réseaux » d'une vidéo, choix image / vidéo par post, envoi de `media` et `video_url` à Make, effacement automatique des fichiers. **En production depuis le 12/10** (`c1308f1`, code vidéo seul reporté sur `main`).
  - **Décisions de David (10/10)** :
  - **Aucun fichier ne passe par Make** (pas de formule Make payante : Free limite un fichier à 5 Mo, Core à 100 Mo, et les vidéos font 2-3 min, soit ~100-200 Mo).
  - **Instagram** : Reel avec le fichier **vertical** ; **Facebook** : vidéo avec le fichier **horizontal**. Les deux réseaux téléchargent eux-mêmes le fichier à l'adresse transmise : Make ne transmet que l'adresse.
  - **YouTube** : dépôt **à la main** dans YouTube Studio, en **public**, puis lien collé dans l'admin (existant). Pas d'envoi automatique (une vidéo envoyée par un projet Google non audité reste privée).
  - **LinkedIn** : post avec lien YouTube + vignette (existant) ; vidéo déposée à la main pour les plus importantes.
  - **Hébergement du fichier le temps de la publication : Supabase Pro** (25 $/mois ; apporte aussi les sauvegardes quotidiennes). La lecture sur le site reste YouTube.
  - **n8n sur le Synology écarté** : en auto-hébergé, il faut ses propres applications développeur, chacune soumise à validation (LinkedIn Community Management, App Review Meta, audit Google), plus un NAS exposé à internet.
  - **Essai réel du 12/10 (David, depuis `dev`)** : vidéo « Introduction », fichiers de 141 Mo (vertical) et 152 Mo (horizontal) ; Reel Instagram et vidéo Facebook publiés, « fonctionne parfaitement ». Facebook affiche « Publié par Make » : mention d'attribution que seuls les gestionnaires de la page voient d'après les éditeurs d'outils de publication (pas de source Meta), non retirable ; David l'accepte.
  - **Reste (David)** : programmer un post en vidéo depuis la production et vérifier qu'il part à l'heure en vidéo ; ouvrir le panneau avec l'accès « contenus » de la community manager ; relire le tutoriel (ajouter une ligne sur « Publié par Make » si souhaité).
  - **Make — état au 2026-10-11** (captures de David) : champs `media` et `video_url` détectés par le webhook (« Detect new values », nouveau nom de « Redetermine data structure », avec un envoi neutre de Claude) ; branche « Instagram reel » créée (« Create a reel post ») ; branche « Facebook Video » créée (« Upload a Video » en « download a video from URL », « Video caption » vide, puis « Update a Video » avec le « Video ID » du module précédent). **Confirmé par David le 11/10** : `text` dans « Video caption » de « Update a Video », filtre « Facebook Video » placé avant « Upload a Video », règle « `media` différent de `video` » sur les deux branches d'origine. **Reste l'essai réel, prévu par David le 12/10.**
  - **Tutoriel pour la community manager** (Claude Docs, 11/10, deux captures du panneau) : https://claude.ai/code/artifact/802932ef-93f1-4bdf-8f50-15908eb08078 — il décrit le parcours une fois en production ; à relire après l'essai réel.
  - **À faire (David, pas-à-pas donné par Claude le 10/10)** :
  - 1. ~~**Make, branches existantes Instagram et Facebook** : ajouter au filtre la condition « `media` différent de `video` » (un envoi sans champ `media`, comme ceux de la production actuelle, continue de passer).~~ ✅ fait par David le 11/10
  - 2. ~~**Make, branche Reel Instagram** : filtre `network` = `instagram` et `media` = `video` ; module « Create a Reel Post », adresse de la vidéo = `video_url`, légende = `text`.~~ ✅ fait par David le 11/10
  - 3. ~~**Make, branche vidéo Facebook** : filtre `network` = `facebook` et `media` = `video` ; module « Upload a Video » en mode « Download a video from URL » (adresse = `video_url`), **description laissée vide**, suivi du module « Update a Video » (description = `text`). Raison : la documentation de Make prévient qu'une description contenant des chiffres au moment de l'envoi fait masquer la vidéo par Facebook (« Your post goes against our community standards so only you can see it »), et nos textes en contiennent (nom de l'association, lien). Repli si le module télécharge lui-même le fichier (limite de 5 Mo) : « Make an API Call » (`POST /{id de la page}/videos`, `file_url` = `video_url`). Libellés relevés dans la documentation et des tutoriels, pas à l'écran : à confirmer à la mise en place.~~ ✅ fait par David le 11/10
     - ~~Au préalable, pour que `media` et `video_url` apparaissent dans Make : « Redetermine data structure » sur le webhook, puis un envoi neutre fait par Claude (réseau fictif, aucune branche ne publie).~~ ✅ fait par David le 11/10
  - 4. ~~**Essai par réseau** depuis `dev` (ouvrir une vidéo existante par le crayon, ou en créer une : on arrive désormais sur sa page, panneau ouvert) avec une vidéo courte, par **« Envoyer maintenant »** (pas « Programmer » : la tâche planifiée appelle la production, qui n'a pas encore ce code et enverrait le post en image).~~ ✅ fait par David le 12/10 (Instagram et Facebook)
  - 5. ~~**Mise en production**~~ ✅ faite le 12/10 (`c1308f1`) ; **reste l'essai d'un post programmé**.
  - **À savoir pour l'export des vidéos** : MP4 ou MOV, H.264 ou HEVC, option « démarrage rapide » (fast start) cochée, sinon Meta refuse le Reel ; Reel de 3 s à 15 min, 300 Mo au plus (référence de Meta) ; au-delà de ~90 s un Reel peut ne pas apparaître dans l'onglet Reels (non confirmé par Meta).
- [OK] 2026-11-26 : Studio des visuels Instagram — en production depuis le 13/11 (`2c9abe0`) (posé le 2026-11-12) (En cours)
  - **essai en production (ordinateur et téléphone) et tutoriel partagé avec la community manager : fait par David (confirmé le 26/11)**
  - **Contexte** : préparé dans le dépôt messagerie (`docs/studio-instagram/` : spécification, prompt, code de la maquette validée https://claude.ai/artifact/8onB9d4Q2ZhHR2Tv9hhDUq). Depuis la page d'un article de l'admin, recadrer la couverture en post 4:5 et story 9:16 avec l'habillage de la charte, choisir la tonalité, enregistrer ; le post Instagram de l'article part avec le visuel 4:5 (Make inchangé) ; la story se télécharge seulement.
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
- [ABANDONNÉ] 2026-11-26 : Informer l'ISNAR de la question e-CPF « médecins juniors » (2026-07-20) (Communication)
  - **abandonné par David le 26/11 (« oublie »)**
  - Envoyer un mail à l'**ISNAR** (syndicat des internes) pour les informer que 100 000 Médecins a **ajouté une question sur la gestion de la carte e-CPF** (Carte de Professionnel en Formation) dans les questionnaires, à destination des remplaçants/internes. Cf. question livrée le 2026-07-08 (`tt_ecpf_remplacant` / `detail_ecpf_junior`).
- [ABANDONNÉ] 2026-11-26 : Contacter les créateurs de contenu pour la section tutos / articles / vidéos (Communication)
  - **abandonné par David le 26/11 (« oublie »)**
  - **Whydoc** — intégration vidéos/stories
  - Objectif : associer ces créateurs à la section tutos, articles et vidéos stories de la plateforme
- [ABANDONNÉ] 2026-11-26 : Peupler les prix et coordonnées des éditeurs (2026-06-04) (Communication)
  - **abandonné par David le 26/11 (« oublie »), avec l'activation de l'affichage des prix**
  - **Contexte** : nouveau module tarification livré (cf CHANGELOG 2026-06-04) mais peu de prix renseignés en BDD pour le moment. Le toggle global « Afficher les prix sur le site » est OFF tant qu'une masse critique n'est pas atteinte.
  - **Coordonnées éditeurs** : le bloc « Contacts commerciaux » est désormais masqué par défaut (toggle OFF dans `/admin/parametres`) car beaucoup de coordonnées en BDD sont incorrectes ou inappropriées. À nettoyer + compléter pour pouvoir réactiver le toggle.
  - **À faire** : demander à Agathe si elle veut s'en charger (collecte auprès des éditeurs des prix officiels + coordonnées commerciales + support à jour). Une fois la base à jour, activer les 2 toggles dans `/admin/parametres`.
  - **MAJ 2026-07-22** : les contacts sont désormais **multiples** (plusieurs commerciaux/support par solution, cf CHANGELOG). ✅ **Toggle commercial réactivé (global, 2026-07-23)** — l'item « Contacts multiples — suites » est clos (archivé le 2026-07-26). Reste ici la **collecte** des coordonnées/prix à jour (Agathe, cf. ci-dessus).
- [OK] 2026-11-26 : `publishArticle` revalide la mauvaise URL (vu le 2026-09-30) (Nettoyage)
  - **corrigé le 26/11 (`publishArticle` relit le slug, revalide `/blog/<slug>` et `/`), en production avec `e5c2022`**
  - Le bouton « Publier » du panneau réseaux sociaux ([SocialPanel](src/components/admin/SocialPanel.tsx)) appelle `publishArticle`, qui revalide `/blog/${id}` (l'UUID) au lieu de `/blog/${slug}`, et pas l'accueil. Effet : la page de l'article et l'aperçu blog de l'accueil peuvent attendre jusqu'à 1 h (expiration ISR) avant de refléter la publication. Correctif de 2 lignes (relire le slug, revalider `/blog/${slug}` et `/`), comme `updateArticle` le fait depuis le 2026-09-30.
- [ABANDONNÉ] 2026-11-26 : Tooltip note globale — affiner après la livraison initiale (2026-05-30) (UX / UI)
  - **abandonné par David le 26/11 (« oublie ») ; la modale reste désactivable dans `/admin/pages`**
  - **Livré (2026-05-30)** : tooltip cliquable à côté de la note globale sur chaque fiche solution (popover au survol + modale au clic), éditable depuis `/admin/pages` → « Tooltip — Note globale des solutions ».
  - **À retravailler (2026-06-04)** : refaire le texte de la modale d'information (titre + corps) à côté de la note globale sur les pages solutions. Le texte actuel est à revoir avant éventuelle réactivation de la modale via le nouveau toggle `modale_active` dans l'admin (livré 2026-06-04). Pour rappel, la modale est désormais désactivable par défaut depuis `/admin/pages` → « Tooltip — Note globale des solutions ».
- [OK] 2026-11-26 : ⚠️ Passer Vercel Pro AVANT la campagne de rentrée (décidé le 2026-08-08) (Performance)
  - **passage à Vercel Pro fait par David (confirmé le 26/11)**
  - **Décision** : ne pas basculer maintenant (59 % projeté, marge confortable en régime normal), **mais basculer avant l'envoi aux syndicats**.
  - **Pourquoi** : sur Hobby, dépassement = **mise en pause du site**, pas un throttle. Une campagne réussie multiplie les **conversions** (inscriptions + évaluations = le chemin CPU coûteux ; les lectures de pages sont absorbées par l'ISR) → ×1,7 de marge ne suffit plus sur un pic de quelques jours.
  - **Coût** : 20 $/mois/siège. L'Active CPU on-demand `iad1` = 0,128 $/CPU-heure → ~0,40 $/mois de compute à ce volume, absorbé par le crédit d'usage Pro. **C'est une prime d'assurance anti-downtime, pas une facture de calcul.**
  - Réversible : on peut redescendre en Hobby après la campagne si le trafic retombe.
- [ABANDONNÉ] 2026-11-26 : Affichage des prix — plomberie livrée, remplissage en cours (Nouvelles catégories de solutions)
  - **abandonné par David le 26/11 (« oublie », avec la collecte des prix) ; l'interrupteur reste éteint et le badge « Bientôt affiché sur le site » reste dans l'espace éditeur**
  - **Plomberie livrée 2026-06-04** : helpers `src/lib/prix.ts`, table `app_settings` + toggle `/admin/parametres` (OFF par défaut), bloc Tarification fiche solution, indicateur €/€€/€€€/€€€€ + tri, colonne « Prix » + filtre admin, aperçu éditeur.
  - **En cours** : remplissage des prix par les éditeurs — **mails envoyés**. 24 solutions ont déjà un vrai prix au 2026-06-20 (scraping abandonné : sources tierces contradictoires/périmées).
  - **Reste** : une fois la masse critique atteinte, **activer le toggle** dans `/admin/parametres` + retirer le badge « Bientôt affiché sur le site » (`src/app/mon-compte/mon-espace-editeur/page.tsx`).

**2026-09-30 — archivage**
- [OK] 2026-08-19 : Terminer le branchement de la supervision des sauvegardes (2026-08-06) (En cours)
  - > _Ci-dessous : l'état au 2026-08-06, conservé pour la trace. Le bilan à jour est en bas de section._
  - Le code est livré et poussé (`df03fec` sur `dev`), la migration SQL est jouée et les types régénérés. Il reste **deux gestes**, et tant qu'ils ne sont pas faits la supervision ne tourne pas : aucun ping n'est émis, aucune alerte ne peut partir. Les sauvegardes elles-mêmes continuent normalement (ancien script sur le desktop), donc **la base reste protégée** — c'est la détection du silence qui manque encore.
  - **1. Repointer la tâche planifiée du desktop** — ⛔ bloqué : pas d'accès au poste au 2026-08-06.
  - D'abord `git pull` sur `dev` sur le desktop (sinon le script n'existe pas à ce chemin et le backup échouera), puis :
    ```powershell
    $a = New-ScheduledTaskAction -Execute "C:\Program Files\PowerShell\7\pwsh.exe" `
      -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\Users\david\Documents\100000Medecins_websiteV2\scripts\backup-supabase.ps1"'
    Set-ScheduledTask -TaskName "Backup Supabase 100KMed" -Action $a
    ```
  - Le déclencheur est conservé. Vérifier aussi que `BACKUP_PING_SECRET` est bien défini en variable utilisateur **sur ce poste-là** (c'est lui qui exécute la tâche). Ensuite, supprimer les copies hors repo `C:\Users\david\scripts\backup-supabase\` sur les deux postes — c'est leur divergence qui a masqué l'incident de juin-juillet.
  - **2. Merger `dev` → `main`** pour que `/api/backup-ping` et le cron `/api/cron/verif-backup` existent en production. ✅ **Fait 2026-08-08** (merge `--no-ff`, `main` = `475696d`) → la prod expose désormais `/api/backup-ping` et le cron `verif-backup` est enregistré.
  - ✅ **Geste 1 fait, chaîne vérifiée de bout en bout le 2026-08-19.** Les pings arrivent depuis **MSF-MG1** (desktop) à cadence régulière mardi/samedi 03:00 : 09/08, 12/08, 16/08, 19/08. **Preuve que c'est bien le script du repo qui tourne** : lui seul porte l'URL de ping, l'ancienne copie hors repo l'ignore. Côté fichiers, le dossier synchro `Documents\100 000 Médecins\Site\Dump BDD` contient **8 dumps** (~1,5 Mo) + l'archive mensuelle = exactement la rotation `KEEP_COUNT = 8`.
  - ⏳ **Reste un seul geste, sans urgence** : supprimer la copie périmée hors repo `C:\Users\david\scripts\backup-supabase\backup-supabase.ps1` — **encore présente sur le laptop** (datée du 03/05/2026), absente de toute tâche planifiée donc inerte, mais c'est ce type de divergence qui avait masqué l'incident de juin-juillet. À vérifier aussi sur le desktop.
  - ℹ️ Détail mineur : un `backup_MSF-MG1_..._Conflict.log` (05/08) traîne dans le dossier — conflit de synchro sur le fichier de log, sans conséquence.
- [OK] 2026-08-19 : Brancher la supervision des sauvegardes — les deux gestes (repointage de la tâche du desktop + merge `dev` → `main`) (Sauvegardes de la base)
  - Ligne d'origine, devenue périmée : ⏳ **Reste** : les deux gestes de branchement sont remontés en **URGENT** en haut de ce fichier (repointage de la tâche du desktop + merge `dev` → `main`).
- [OK] 2026-09-24 : ⏳ **Fusionner le journal de backup** (Sauvegardes de la base)
  - ✅ Fait 2026-09-24 : `backup.log` = 210 lignes (170 courantes + 40 récupérées de la copie de conflit, trou 28/06→05/08 comblé), copie `_Conflict.log` supprimée.
- [OK] 2026-09-24 : 🧹 **Nettoyage possible** : `ClientAvecBackupPings` (Sauvegardes de la base)
  - ✅ Fait 2026-09-24 : les deux routes utilisent les types générés.
- [OK] 2026-05-30 : **À améliorer — modale détaillée** : le rendu actuel utilise `prose-custom` + sanitize HTML par défaut. Travailler la lisibilité (hiérarchie typographique, aération des paragraphes, encadrés visuels pour les exemples chiffrés type « 4,2 sur 50 avis »). (UX / UI — Tooltip note globale)
  - [OK] Fait 2026-05-30 (styles Tailwind ciblés `[&_strong]`, `[&_a]`, `[&_ul]` + taille `lg` + `text-[15px] leading-relaxed`).
- [OK] 2026-05-30 : **Remplacer le `mailto:contact@…` par un lien vers `/contact`** dans le corps de la modale (le formulaire de contact existe déjà, c'est mieux que d'ouvrir le client mail du visiteur). (UX / UI — Tooltip note globale)
  - [OK] Fait 2026-05-30 (+ fix au passage de `sanitizeHtml` qui supprimait silencieusement les liens internes).
- [OK] 2026-05-31 : **À tester sur mobile** : le popover en position `absolute` peut déborder à droite de l'écran sur petit viewport. (UX / UI — Tooltip note globale)
  - [OK] Testé OK 2026-05-31 (pas de débordement constaté).
- [OK] 2026-08-01 : Rapatrier l'email transactionnel en Europe : SendGrid → Brevo (2026-07-25) — ⏸️ MIS EN VEILLE, NON FAIT (Mises à jour techniques)
  - **Décision (2026-08-01) : mis en veille, sans échéance.** Aucune urgence — c'est un **choix de principe** (souveraineté), pas une contrainte légale ni un problème constaté. SendGrid fonctionne, personne ne s'en plaint. **Déclencheur de réouverture** : une plainte/exigence explicite (adhérent, partenaire institutionnel, DPO), une évolution réglementaire, ou un problème réel de délivrabilité côté SendGrid.
  - **État de la pile (à conserver, toujours vrai)** : Supabase en **UE** (`eu-west-1` Irlande, vérifié) ; région Vercel **fixée en `cdg1`** (Paris 🇫🇷) dans `vercel.json` — avant, compute par défaut `iad1`/US → aller-retour transatlantique vers la DB. Compute à Paris + DB en Irlande : ~20 ms intra-UE, négligeable. **SendGrid (Twilio, US) = dernier maillon US** de la chaîne, et il le reste.
  - **Chantier Brevo** (société française, Sarcelles) — effort **faible/moyen (~1-2 j)** :
    - Réécrire le **transport** d'envoi (SDK/API Brevo) là où on utilise `@sendgrid/mail` (`src/lib/email/`, `EMAIL_SENDER`, les routes cron d'envoi).
    - Refaire l'authentification DNS de l'expéditeur côté Brevo : **SPF / DKIM / DMARC**.
    - Re-tester : rendu des **templates** (`email_templates`), le **tracking**, et les **liens de désinscription** (`generateUnsubscribeLink`).
    - Vérifier les quotas Brevo (gratuit 300 mails/j ; les crons campagnes/newsletter peuvent dépasser → plan payant ~9-18 €/mois).
  - **Ne PAS faire** (tranché en session 2026-07-25, toujours valable) : quitter Supabase (auto-hébergement = trop risqué en solo ; Postgres nu ailleurs = réécriture de l'Auth/PSC). Supabase = Postgres **+ Auth (GoTrue/PSC) + PostgREST/RLS + Storage** → ce n'est pas « juste une base » remplaçable à la volée.
- [OK] 2026-09-24 : Brancher les rapports DMARC (`rua`) sur un agrégateur lisible (2026-08-01) (Mises à jour techniques)
  - ✅ **Vérifié (David, 2026-09-24)** : le digest Postmark arrive **chaque lundi** dans `contact@`. Conformité **100 %** chaque semaine, sauf **une fois à 88 %** (3-4 mails mal passés). Rien à faire tant que ça reste ponctuel ; si un digest retombe sous 100 %, regarder quelle source échoue (légitime ou usurpation).
  - _Historique :_
  - **Constat d'origine** : le domaine était **déjà au maximum DMARC** (`p=reject; sp=reject; np=reject`, DKIM Gandi RSA 2048 — rien à durcir), mais `rua=mailto:david.azerad@100000medecins.org` → rapports d'agrégation en **XML brut dans une boîte perso**, illisibles et jamais lus = **rejet à l'aveugle**, aucune visibilité sur ce qui est bloqué en notre nom ni sur un service légitime rejeté au passage.
  - ✅ **Fait (2026-08-09)** : compte **Postmark DMARC Digests** (plan **gratuit**) créé sur `contact@100000medecins.org`, adresse **confirmée**. TXT `_dmarc` repointé chez **Gandi**. Valeur en ligne, vérifiée caractère par caractère sur les **3 NS autoritatifs Gandi + Google/Cloudflare/Quad9**, **un seul** enregistrement TXT :
    `v=DMARC1; p=reject; sp=reject; np=reject; adkim=r; aspf=r; fo=0; rua=mailto:re+fbhc07ckyap@dmarc.postmarkapp.com`
  - ⏳ **À vérifier le 2026-08-16 (J+7)** : arrivée du **1er digest hebdo** dans `contact@`. Seule question à la lecture : *y a-t-il une source **légitime** en échec ?* (les sources illégitimes en échec = fonctionnement normal, pas une alerte).
  - ⏳ **Si rien au 2026-08-18 (J+9)** : re-vérifier le DNS (`Resolve-DnsName -Name _dmarc.100000medecins.org -Type TXT -Server 8.8.8.8`) ; s'il est conforme, le problème est côté Postmark.
  - **Plan gratuit retenu** : 1 domaine, top 10 sources, historique 7 j, digest hebdo — très au-dessus de nos 2 sources réelles (SendGrid via `em1895`/`s1`-`s2._domainkey`, Gandi). Le payant (14 $/mois/domaine) n'ajoute qu'un dashboard web + 60 j d'historique. **Changer de plan ne touche pas le DNS** → upgradable 1 mois pendant la campagne syndicats, puis retour au gratuit. Conserver les digests dans un dossier de `contact@` = l'historique que le gratuit ne garde pas.
  - ⚠️ **Incident de manip à retenir** : la 1ʳᵉ sauvegarde Gandi a enregistré le TXT **vide** (`""`) → domaine **sans aucune politique DMARC** pendant ~1 h (envois non affectés : SPF/DKIM intacts ; seule la protection anti-usurpation était tombée). Cause : un **saut de ligne** collé dans la valeur (`newline in quoted string`), aggravé par le préfixe `_dmarc 3600 IN TXT` collé **à l'intérieur** des guillemets dans l'éditeur de zone. **Réflexe pour toute modif DNS** : contrôler sur les **NS autoritatifs** (`Resolve-DnsName ... -Server ns-68-b.gandi.net`) → réponse immédiate, sans attendre le TTL, et vérifier qu'il n'y a **qu'un seul** enregistrement.
  - ⚠️ **Ne PAS toucher au reste** : garder `adkim=r` / `aspf=r` (alignement *relaxed*). Passer en strict ne bloquerait rien de plus et casserait le jour où on enverrait depuis un sous-domaine ou via un routeur tiers avec return-path personnalisé.
  - **Lien avec la migration Brevo (en veille)** : les rapports sont branchés **avant** toute bascule d'expéditeur, ce qui était l'ordre souhaitable — si Brevo sort de veille, la ligne de base d'alignement sera déjà constituée. Idem avant la campagne syndicats.
  - **Origine (2026-07-30)** : deux mails à des adresses `@urps-med-idf.org` rejetés (Orange `501 OFR_515` + Yahoo `554 5.7.9`, deux opérateurs indépendants, même motif). Cause = **redirection automatique sans SRS côté URPS**, pas notre configuration ; le message était authentifié `spf=pass / dkim=pass / dmarc=pass` à l'entrée chez eux. Aucun réglage DMARC de notre côté n'y changerait quoi que ce soit (durcir = aggraver, desserrer = se découvrir). Courrier de signalement rédigé pour l'URPS IdF.
  - **Axes voisins non couverts, priorité basse** : `MTA-STS` + `TLS-RPT` absents (chiffrement du transport, complémentaire de DMARC) ; `BIMI` absent (logo affiché dans la boîte de réception — exige `p=reject`, déjà satisfait, mais certificat VMC ~1 000-1 500 €/an → hors budget asso).
- [OK] 2026-09-24 : **Note annexe** : le [CLAUDE.md](CLAUDE.md) dit « Next.js 14 » mais le projet est en **Next 16** — à corriger un jour. (Mises à jour techniques — cached egress Supabase)
  - ✅ Corrigé le 2026-09-24.
- [OK] 2026-06-06 : **1 high — `xlsx`** (Prototype Pollution + ReDoS) (Mises à jour techniques — Vulnérabilités npm)
  - **[OK] Fait 2026-06-06** : migration vers `exceljs` (4 scripts migrés via helper `scripts/lib/excel-helper.ts`). 5ᵉ script `export-catalogue-editeurs.ts` désactivé proprement (réutilisera `xlsx-js-style` au moment du besoin, à réinstaller ou à migrer alors).
- [OK] 2026-06-20 : Fix BDD préalable : `prix_ttc=0→NULL` + `prix_devise='€'→'EUR'` (Nouvelles catégories — Affichage des prix)
  - [OK] Fait — vérifié le 2026-06-20 (0 prix à 0, 0 devise `€`, 102 solutions en `EUR`).

**2026-09-02 — archivage**
- [OK] 2026-07-26 : Statuer sur le comparateur orphelin /solutions/comparer (Nettoyage)
  - **Décision : option (3) « nettoyer », poussée jusqu'à la suppression.** Page `/solutions/comparer` **supprimée**, état mort `comparaisonSolutionIds` + actions retirés de `useAppStore`. La redirection `slug-vs-slug` ne pointe plus vers le comparateur : elle envoie désormais vers la **fiche de la 1re solution ancrée sur `#comparaison`** ([idSolution]/page.tsx](src/app/solutions/[idCategorie]/[idSolution]/page.tsx)) — le radar de la fiche assure la comparaison, avec deux nouveaux points d'entrée (bouton « Comparer » dans le hero + lien discret au survol sur les cartes).
  - **Constat** : la page + l'état `comparaisonSolutionIds` (max 3) de `useAppStore` sont un **vestige du portage Quasar** (créés 2026-02-26, commit `af0ad69`) **jamais recâblés** — aucun composant n'appelle `addToComparaison`, aucun bouton « Comparer » actif. La page n'est atteignable que via la **redirection 301** des vieilles URLs `slug-vs-slug`.
  - **À trancher** : (1) **laisser** ; (2) **ré-activer** ; (3) **nettoyer**. ⚠️ Ne pas supprimer la page à l'aveugle → casserait les liens `slug-vs-slug`.
- [OK] 2026-08-19 : Réduire la CPU Vercel Fluid — passe 2 (extension ISR aux autres pages publiques) — CLOS (Performance)
  - **Contexte** : alerte Vercel Fluid Active CPU (~91 % des 4h Hobby → **risque de pause du site**). Cause : les pages publiques lisaient les cookies (via `createServerClient`) → rendues **dynamiquement à chaque requête**. Preuve + recette : [docs/2026-07-11-plan-isr-pages-publiques.md](docs/2026-07-11-plan-isr-pages-publiques.md).
  - ✅ **Passe 1 FAITE + déployée (2026-07-11)** : `createPublicClient()` (anon sans cookies, RLS conservée) + bascule des lectures publiques + `generateStaticParams` → **accueil `ƒ→○`** et **139 fiches solutions `ƒ→●`** (les 2 gros postes). Build + `tsc` OK. Cf CHANGELOG 2026-07-11.
  - **Passe 2 — plan détaillé (3 recettes, phasé ROI/risque)** : [docs/2026-07-11-plan-isr-passe-2.md](docs/2026-07-11-plan-isr-passe-2.md). Recette de base : bascule vers `createPublicClient` (+ `generateStaticParams() { return [] }` pour les segments dynamiques), **fichier par fichier avec build de vérif `ƒ→○/●`**.
    - ✅ **Phase 1 FAITE (2026-07-11, build vert)** : 10 pages éditoriales fixes `ƒ→○` — `/cgu`, `/rgpd`, `/transparence`, `/qui-sommes-nous`, `/tous-ensemble`, `/difficile-de-changer`, `/irritants-esante`, `/lancement-100k`, `/comparatifs`, `/videos`.
    - ✅ **Phase 1b FAITE (2026-07-11, build vert)** : `/glossaire` + `/stories-tutos` → `○` (email prérempli lu côté client via `useAuth`, `getUserEmail` serveur + `force-dynamic` retirés).
    - ✅ **Phase 2 FAITE (2026-07-11, build vert)** : `/blog/[slug]` → `●` (switch + `generateStaticParams`).
    - ✅ **Page catégorie `/solutions/[cat]` FAITE + EN PROD** (2026-07-11, vérifié dans `main` le 2026-07-25) : `ƒ→●` — filtrage/tri déportés côté client (`filterAndSortSolutions` + `SolutionsCategoryBrowser`/`useSearchParams`, fallback Suspense = vue serveur pour le SEO). C'était le plus gros poste CPU public restant. *(Parité tri/tags = simple QA passive en prod, sans échéance.)*
    - ✅ **`/blog` liste FAITE (2026-07-21, `ƒ→○`)** : `createPublicClient` + filtre catégorie déporté client (`BlogBrowser`/`BlogView` + `useSearchParams`, fallback Suspense = vue « Tous » serveur pour le SEO).
    - ✅ **Sous-page avis `/solutions/[cat]/[sol]/evaluations` SUPPRIMÉE (2026-07-22)** : c'était un **vestige Quasar orphelin** (seul `UserReviewsSidebar`, composant mort, y menait) **et cassé** (lecture anon → RLS → « 0 avis » alors que la base en a, ex. Premiocare 6). Redondant : la fiche solution affiche déjà les avis en ligne (`#avis-utilisateurs`). Route + composants `AvisUtilisateurs`/`UserReviewsSidebar` supprimés (`getAvisUtilisateurs` laissé en dead export).
    - Hors scope : `/recherche` (dynamique par nature) ; `/actualites` (route morte, cf. Nettoyage).
  - ✅ **Chantier CLOS — revérifié le 2026-08-19** : toutes les phases sont ✅, il ne reste **aucun reliquat**. Contrôle du jour : `/blog` est bien prérendue en **ISR 1 h** dans le manifeste de build, et la sous-page avis n'existe plus (supprimée le 22/07). Seule `/recherche` reste `ƒ`, **par nature**. Le levier CPU restant n'est plus l'ISR mais le **plan Vercel** (item ci-dessous).
  - ✅ **Fix fraîcheur des notes utilisateur sur la fiche (2026-07-25)** : à l'occasion de l'alerte Vercel Fluid CPU (~93 %), diag = l'ISR tient (pas de régression) ; la remontée = **croissance + cap 4h**, pas de correctif miracle. Au passage, bug découvert : les **nouvelles notes utilisateur ne s'affichaient sur la fiche qu'après ~1h** (le chemin évaluation `recalcResultatsPourSolution` revalidait en `'layout'`, pas via `revalidateSolution` comme le fix admin du 22/07). Corrigé → revalidation ciblée de la fiche. **⚠️ Ce n'est PAS un fix CPU** (1er diagnostic erroné corrigé : le `'layout'` ne re-rendait pas les 139 fiches). Fenêtres blog 30m→1h ; crons audités (RAS). Sur `dev` (`11f5357`), à déployer. Cf CHANGELOG 2026-07-25.
  - **Vrai levier CPU** : le cap gratuit (4h) est minuscule et le trafic grandit → surveiller le compteur, envisager **Vercel Pro** (fin de la pause auto), et/ou **alléger `recalcResultatsPourSolution`**.
    - ✅ **Point chiffré au 2026-08-08 (3ᵉ alerte, 3h05 / 4h)** : rythme retombé de ~8-10 min/jour (début juillet) à **~4,7 min/jour** → projection **~2h20 / 30 j = ~59 % du cap**, soit **×1,7 de marge** sur le trafic. Répartition function 2h48 (91 %) / middleware 16m45 (9 %, déjà borné à 5 routes d'auth). Pas de régression : c'est la croissance face à un cap minuscule. Cf CHANGELOG 2026-08-08.
- [OK] 2026-08-19 : Optimiser recalcResultatsPourSolution — batching — ÉCARTÉ sciemment (Performance)
  - **Constat initial** : lancé (via `after()`) à **chaque évaluation** = **des dizaines de requêtes BDD séquentielles** (boucle par critère : SELECT résultat existant + UPDATE/INSERT, puis la ligne `type='moyenne'`). Comme l'évaluation est l'action centrale, c'est un poste réel de **CPU Vercel Fluid** qui grandit avec le trafic.
  - ✅ **Fait le 2026-08-08 — le cas fréquent ne l'atteint plus** : quand une sauvegarde ne change **que** du texte (commentaire, dates), le recalcul est **sauté** au profit d'une simple revalidation (`notesInchangees()` + `revalidateSolutionById()`). Modifier un commentaire ne déclenche plus un recalcul complet des agrégats. Garde-fous : on ne saute que si l'éval était déjà `statut='publiee'` **et** que sa moyenne stockée est inchangée. Cf CHANGELOG 2026-08-08.
  - **Reste à faire** : le **batching de la boucle elle-même**, pour le cas où les notes changent vraiment. Pistes : (a) un `SELECT` groupé de tous les `resultats` de la solution + un `upsert` groupé au lieu d'une requête par critère ; (b) **recompute incrémental** — ne recalculer que le(s) critère(s) réellement touché(s).
  - ⚠️ **Garde-fous à préserver** : l'**ancrage Firebase figé** (`firebase_moyenne_base5`/`firebase_nb_notes` en Supabase, blend legacy pondéré) et la règle **« 0 = NC »**. C'est la logique délicate — indépendante du fait de « couper le cordon Firebase » (infra), qui reste un chantier séparé et sûr.
  - ❌ **Décision du 2026-08-19 : on ne fait pas le batching.** Chiffres du jour : la boucle parcourt **226 critères**, soit jusqu'à ~450 allers-retours BDD séquentiels par recalcul — le gain serait réel. Mais grouper ces requêtes veut dire **réécrire précisément le code qui porte l'ancrage Firebase figé** (**2 013** lignes de `resultats` en portent un, sur 24 solutions legacy) **et la règle « 0 = NC »**. Une erreur là ne planterait pas : elle **corromprait silencieusement les notes**. Face à ça, le gain restant est faible depuis le 08/08, puisque le cas fréquent (texte seul modifié) ne déclenche plus de recalcul du tout. **Mauvais rapport risque/bénéfice → item clos.**
  - 🔁 **Rouvrir seulement si** : le volume d'évaluations augmente au point que le recalcul redevienne un poste CPU visible, **ou** si on doit de toute façon toucher cette fonction pour une autre raison (le batching se greffe alors sur un travail déjà engagé, à coût marginal).
- [OK] 2026-08-09 : Surveiller l'intermittence bad_jwt de Supabase Auth — CLOS, aucun impact utilisateur (Mises à jour techniques)
  - Appels Auth rejetés **par intermittence** (`unrecognized JWT kid <nil> for algorithm ES256`, ~1 sur 12) — incohérence côté **infra Supabase** (projet en ECC P-256, clés `sb_secret_`, **aucune rotation récente** côté *JWT Signing Keys*). Filet en place : `retryTransientAuth` (cf. CHANGELOG 2026-07-24).
  - ✅ **Mesuré le 2026-08-09** sur `psc_session_events`, apparié par `correlation_id`, depuis le fix du 24/07 : **75 handoffs PSC → 73 aboutis, 2 en échec, 0 abandon silencieux**. Les 2 échecs ne sont **pas** des `bad_jwt` (`detail` = « Email link is invalid or has expired » = magic link expiré/rejoué). 55 comptes PSC créés sur la période → échantillon réel.
  - ⚠️ **Ce qui est prouvé et ce qui ne l'est pas** : c'est **« aucun impact utilisateur »**, pas **« l'erreur a disparu »**. `retryTransientAuth` retente **en silence** → une occurrence rattrapée au 1er essai apparaît ici comme un `verify_success`. Savoir si le hoquet persiste exigerait d'instrumenter (persister le signal en base) — **écarté sciemment** : sans conséquence actionnable, et même au taux d'origine (~1/12), épuiser les 4 tentatives suppose 4 échecs d'affilée (~1 sur 20 000 appels) sur un volume qui est celui des inscriptions/logins, pas du trafic de masse.
  - **Déclencheur de réouverture** : un `verify_error` dans `psc_session_events` dont le `detail` mentionne `JWT` / `kid`, ou une inscription qui échoue pour de bon. À ce moment-là → instrumenter puis **ticket Supabase support**.
  - **Ne jamais** revenir aux clés legacy (dépréciées). *(Note : la rétention des logs ne permet de toute façon aucun comptage rétrospectif — Vercel Hobby = 1 h de Runtime Logs, Supabase Free = fenêtre courte. Toute mesure future doit être persistée en base, pas cherchée dans des logs.)*

**2026-07-26**
- [OK] 2026-07-26 : Routes/tables mortes (vestiges Firebase) : /actualites + documents (Nettoyage)
  - Supprimés : route /actualites (src/app/(static)/actualites/), getActualites + getDocuments (misc.ts ; getDocuments était du code mort jamais appelé), types Actualite/DocumentRow (models.ts), re-exports (db/index.ts). Build vert. Aucune table à DROP (elles n'ont jamais existé — vestiges Firebase). Contenu déjà repris par le blog/articles.
- [OK] 2026-07-26 : Audit grants Supabase avant le 30 octobre 2026 (Mises à jour techniques) — sain
  - Audit via has_table_privilege : les 51 tables public ont toutes la RLS active ; aucune table exposée en écriture à anon sans RLS. Pattern « GRANT large à anon + RLS filtre les lignes » = défaut Supabase sain → rien à corriger.
  - Rappel deadline 30/10 : ne concerne QUE les nouvelles tables (les existantes gardent leurs grants). Réflexe GRANT explicite déjà dans CLAUDE.md. Re-vérif rapide via Security Advisor fin septembre par acquit de conscience.
- [OK] 2026-07-26 : Contacts multiples — suites (Espace éditeur) — entièrement clos
  - Lancer le SQL Medicab + HyperMed → Fait 2026-07-23.
  - Activer display_contacts_commerciaux dans /admin/parametres → Fait 2026-07-23.
  - Merger dev → main (fusion PSC serveur + contacts multiples + retry JWT) → Fait 2026-07-24 (683e088), en prod.
  - Merge dev → main SUIVANT (UI mobile, fix ISR fraîcheur notes, feat spécialité secondaire, docs) → Fait 2026-07-24 (ff96989), en prod ; dev et main synchronisés.
  - DROP colonnes scalaires contact_*/support_* de solutions → code nettoyé 2026-07-26 (fallbacks legacy retirés de SolutionForm / espace éditeur / admin-users.ts) + SQL ALTER TABLE ... DROP COLUMN exécuté 2026-07-26 (vérifié BDD : 0 colonne scalaire restante, 2 JSONB conservées) + types régénérés.
  - Purge session Supabase périmée client (Invalid Refresh Token) → abandonné 2026-07-26 (cosmétique, log gotrue-js avant le code app, pas de fix propre).

---

**2026-07-22**
- [OK] 2026-07-22 : Suivi PSC — bascule verifyOtp serveur (En attente / Idées)
  - Bascule mergée sur main le 2026-07-05 (b8ad50a), en prod. Validation stat (2026-07-20) : entonnoir sur psc_session_events → post-merge 85 handoffs, 0 abandon silencieux (0,0 %) vs 14,8 % avant (baseline 16,2 %). Fix confirmé.
  - Point de perte initial : le roundtrip verifyOtp côté client (/auth/psc-session) après le retour de l'app PSC (~16 % des handoffs perdus). Solution : verifyOtp déplacé côté serveur dans psc-callback/route.ts (client SSR + cookies), redirection directe vers next. Appliqué aux flux standard + association.
  - MOBILE testé OK 2026-07-11 (scénario cible du fix, retour de l'app e-CPS).
  - Sous-item merge.ts (fusion) : migré en session serveur + suppression de /auth/psc-session + /api/psc-session-event + nettoyage commentaires → Fait 2026-07-22 (vérifié code 2026-07-26 : fichiers supprimés, roundtrip retiré), validé mobile 2026-07-24, en prod. Item entièrement clos.
  - Enjeu : ~3 inscriptions/jour perdues au rythme d'avant.

---

**2026-07-21**
- [OK] 2026-07-21 : Système d'annonces sur l'index + section admin (Communication)
  - Livré & déployé : table annonces + /admin/annonces (CRUD) + bandeau piloté BDD (intégré à l'en-tête, glisse/disparaît au scroll, sobre navy, titre seul sur mobile) + page gagnants /jeu-concours (affiche WONCA, photos des lots, prénom+initiale, texte « prochain jeu », lien règlement PDF). Cf CHANGELOG 2026-07-21.
  - Besoin initial : publier une annonce sur la page d'accueil (jeu concours) + créer une page dédiée aux gagnants.
  - Système générique : section « Annonces » admin avec période d'affichage (début/fin), titre + contenu, CTA (libellé + lien). Table annonces (GRANTs + RLS), server actions CRUD, page /admin/annonces, composant d'affichage accueil.

---

**2026-07-14**
- [OK] 2026-07-14 : ⚠️ Notes utilisateurs faussées : critère à 0 (score « NC » compté + ancrage Firebase à 0) (Nettoyage)
  - Livré : règle « 0 = non noté ». Code — recalcResultatsPourSolution (src/lib/actions/evaluation.ts) exclut les scores ≤ 0, ancrage Firebase à 0 = « pas d'ancrage », critère sans note valide remis à NC. Données — scripts/fix-notes-zero-nc.ts (dry-run + backup) a corrigé 4 solutions : Med'Oc (fonctionnalités → NC, globale 2.47→3.09), Doctolib (editeur/qualité-prix remontés), MonMédecin.org (qualité-prix → NC), Tandem Health (5 critères orphelins → NC). Cf CHANGELOG 2026-07-14.
  - Décision ≠ plan initial : approche resserrée — les notes Firebase figées non nulles NE sont PAS recalculées depuis les sous-critères. Premiocare reste 4.34 (litige connu), Medistory / MLM inchangées. Plan « recalculer les 22 solutions depuis le JSONB » abandonné.

---

**2026-07-13**
- [OK] 2026-07-13 : Fiche de synthèse « pourquoi revendiquer sa fiche » pour les éditeurs (via FEIMA) (Communication)
  - Livré : fiche de synthèse (ce qu'est 100 000 Médecins + pourquoi/comment revendiquer sa fiche solution) rédigée et transmise via Francis Mambrini (FEIMA).
- [OK] 2026-07-13 : Flux d'activité + alertes admin (Supervision admin) — testé en conditions réelles, concluant
  - Besoin : que l'admin voie en quasi temps réel les inscriptions/évaluations et les modifs de contenu sensibles des éditeurs, sans fouiller.
  - Cadrage figé (2026-06-21) : événements sensibles uniquement, diff champ par champ, canaux in-app (/admin/activite + badge non-lus) + digest hebdo (pas de mail immédiat), rétention sans purge (~10 Mo/an, trace d'audit).
  - Implémenté (2026-06-21) : table activity_log (GRANTs + RLS), helper logActivity() (src/lib/activity/log.ts, ne fait jamais échouer l'action métier), 12 événements branchés, page /admin/activite (flux filtrable + « tout marquer comme lu »), digest hebdo /api/cron/digest-activite (lundi 7h30 → david.azerad@). Doc : docs/2026-06-21-supervision-activite.md.
  - Testé en conditions réelles (2026-07-13) — concluant.
- [OK] 2026-07-13 : Vérifier le domaine 100000médecins.org sur Gandi (Déploiement final)
  - Réglé : configuration corrigée sur Gandi ; le domaine accentué (IDN) 100000médecins.org pointe désormais vers www.100000medecins.org.

---

**2026-07-11**
- [OK] 2026-07-11 : Cartes de solutions — compteur d'avis + clic vers les avis (UX / UI)
  - (a) Nombre d'évaluations sur toutes les cartes (« X avis »), pas seulement l'index mais toutes les pages à cartes (comparatif catégorie, fiche éditeur, recherche, comparateur).
  - (b) Clic sur « X avis » / la note utilisateurs → ancre bas de fiche (#avis-utilisateurs, déjà présente dans SolutionDetailPage.tsx). Reste livré : rendre le « X avis » cliquable sur les cartes → lien /solutions/[cat]/[sol]#avis-utilisateurs.

---

**2026-07-08**
- [OK] 2026-07-08 : Question « user-friendly pour les médecins juniors avec e-CPF » (Contenu des questionnaires)
  - Livré : question e-CPF ajoutée via scripts/add-question-ecpf-junior.ts dans questionnaire_questions ET criteres — clés tt_ecpf_remplacant (télétransmission, critère fonctionnalites) et detail_ecpf_junior (logiciel-medical, critère interface). Cf CHANGELOG 2026-07-07.
- [OK] 2026-07-08 : Auditer le scoring des sous-critères sur toutes les catégories (Nettoyage)
  - Résultat : requête questionnaire_questions.key LEFT JOIN criteres.identifiant_tech → 0 orphelin (toutes catégories). Données 100 % synchro.
  - Cause racine (2026-07-07) : deux tables parallèles — questionnaire_questions (formulaire/admin) et criteres (scoring) ; l'admin (createQuestion) n'écrivait QUE dans questionnaire_questions → risque de désynchro. Correctif = l'item de synchro ci-dessous.
- [OK] 2026-07-08 : Synchroniser questionnaire_questions ↔ criteres — supprimer la désynchro à la source (Nettoyage)
  - Livré : miroir criteres dans createQuestion/updateQuestion/deleteQuestion/deleteSection (helper resolveCritereTwin) + colonne+input nom_court (Option A) + fix data tt_ecpf_remplacant. tsc OK + test d'intégration BDD 19/19 (0 orphelin). Cf CHANGELOG 2026-07-08 + docs/2026-07-08-plan-synchro-questionnaire-criteres.md.
  - Approche retenue : A — miroir dans les server actions (resolver parent trivial : 5 critères majeurs uniques, UUID stables) ; deleteSection gère la cascade FK. Alternatives écartées : C (trigger Postgres, plus opaque), B (unifier en 1 table, migration risquée touchant scoring/public).

---

**2026-07-03**
- [ABANDONNÉE] 2026-07-03 : Suivi PSC — piste A (correctif serveur verifyOtp) (En attente / Idées — PSC)
  - Verdict (entonnoir sur psc_session_events, 105 handoffs réels du 28/06 → 03/07) : verify_success 82,9 %, verify_error 1,0 % (1 seul cas « Email link is invalid or has expired »), abandon silencieux 16,2 %. Réparti régulièrement sur 6 jours → systématique, pas un incident.
  - Conclusion : le verifyOtp n'échoue quasiment jamais côté serveur → piste A sans objet. La perte réelle est un abandon avant l'issue (contexte navigateur perdu au retour de l'app mobile PSC). Détail chiffré dans docs/2026-06-16-diagnostic-emails-psc.md (§7).
- [OK] 2026-07-03 : Carrousel de citations — édition en admin (passage en base) (UX / UI)
  - Table Supabase citations (statut en_attente/publiee/refusee, propose_par) + GRANTs/RLS + seed. Lecture front getCitationsActives() (fallback constante). Admin /admin/citations (CRUD + modération + badge sidebar). Proposition médecin via onglet « Une citation » sur /mon-compte/proposer. Cf CHANGELOG 2026-07-03.
- [OK] 2026-07-03 : Upload de logo (fichier) au lieu du seul lien URL (Espace éditeur, commit 72906ae)
  - Constat : logo entreprise et logo solution ne se renseignaient que via <input type="url"> → friction + liens cassés pour les éditeurs sans URL publique.
  - Livré : upload d'un fichier image stocké côté Supabase Storage qui remplit logo_url ; option lien conservée. Appliqué à l'espace éditeur (entreprise + solution).
- [OK] 2026-07-03 : Lien vers la communauté de l'éditeur (Espace éditeur, commit 72906ae)
  - Besoin : renseigner un lien vers la communauté d'utilisateurs (groupe Facebook/LinkedIn, Discord, forum…), en plus de site web / site de support.
  - Livré : nouveau champ input type=url + rendu public. À articuler avec l'item « Favoriser l'entraide entre utilisateurs ».
- [OK] 2026-07-03 : Tester le parcours de notation (questionnaire) des 3 nouvelles catégories (Nouvelles catégories de solutions)
  - Parcours complet déroulé pour Télétransmission, Téléconsultation et Téléexpertise (étape 1 : 5 critères majeurs + étape 2 : questions détaillées BDD). Sous-questions affichées, skippables, note calculée. Testé via URL directe (le parcours ne vérifie pas actif).

---

**2026-06-27**
- [OK] 2026-06-27 : Résultats Google → 404 : plan de redirection (URGENT)
  - Diagnostic dans docs/2026-05-29-redirections-404-seo.md. Fait 2026-05-28/29 : sitemap corrigé (filtre actif + catégorie active + fix BASE_URL, éditeurs dédoublonnés, articles, force-dynamic), 10 redirections 301 dans next.config.mjs, comparaison slug-vs-slug → redirect /solutions/comparer, archive.* réparé, legacy.* en noindex, sitemap fantôme supprimé.
  - Suivi résiduel conservé dans la section SEO de TODO.md : vérifier sitemap.xml en « Réussite » + déréférencement legacy.*.
- [OK] 2026-06-27 : Télétransmission — finitions après seeding initial (Nouvelles catégories)
  - Seeding : 1 catégorie, 4 éditeurs, 23 tags, 20 solutions, 203 liaisons. Vérifié 2026-06-27 : catégorie active, 19 solutions actives, 0 sans logo/SEO, 4 éditeurs complets (Aatlantide, Olaqin, VITALONLINE, Calimed Santé).
- [OK] 2026-06-27 : Téléconsultation — finitions après seeding initial (Nouvelles catégories)
  - Seeding : 7 éditeurs, 19 tags, 15 solutions, 90 liaisons, 7 liens. Questionnaire (18 questions / 3 sections, tlc_*) fait. Vérifié 2026-06-27 : catégorie active, 15 solutions actives, 0 sans logo/SEO, 7 éditeurs complets (Qare, Livi, MEDADOM, Tessan, MédecinDirect, Globule, Solutions régionales).
- [OK] 2026-06-27 : Téléexpertise — finitions après seeding initial (Nouvelles catégories)
  - Seeding : 1 catégorie, 5 éditeurs, 22 tags, 10 solutions, 79 liaisons. Solution sans éditeur « Plateformes régionales (marchés GRADeS) » (volontaire). Questionnaire (17 questions / 3 sections, tle_*) fait 2026-06-21. Vérifié 2026-06-27 : catégorie active, 10 solutions actives, 0 sans logo/SEO, 5 éditeurs complets dont Avisdoc instruit.

---

**2026-06-25**
- [OK] 2026-06-25 : Passer DMARC de quarantine 50% → reject (Sécurité)
  - Progression : p=none → quarantine pct=10 (2026-05-03), pct=50 (2026-05-15), pct=100 (2026-06-04), p=reject (2026-06-25). Rapports clean (Google ×3, Outlook ×2, ~18-24/06) : 100 % du trafic légitime aligné DKIM+SPF (SendGrid s1/em1895 + Gandi gm1). Seul échec : 1 mail callibri.fr usurpant header_from, déjà quarantiné par Outlook. Enregistrement live : v=DMARC1; p=reject; sp=reject; np=reject; adkim=r; aspf=r; fo=0; rua=mailto:david.azerad@100000medecins.org. Item clos.

---

**2026-06-21**
- [OK] 2026-06-21 : Éditeurs orphelins (0 solution) — à conserver, fiches à créer (UX / UI)
  - 4 éditeurs sans aucune solution rattachée au 2026-05-28 : MediStory (fait 2026-06-12), Aatlantide (fait 2026-06-21), MEDEXT Group (fait 2026-06-21), Semble (fait 2026-06-12). Conservés volontairement — toutes les fiches solutions sont désormais créées.

---

**2026-06-20**
- [OK] 2026-06-20 : Migrer le flux « changement d'email » de Supabase Auth vers SendGrid (HMAC idempotent) (Sécurité)
  - Commit `8e21784` — token HMAC, page `/confirmer-changement-email`, sync `public.users.email`, 2 templates BDD (cf CHANGELOG).
  - Contexte (2026-06-08) : signup (`ff1ef31`) et reset mdp (`4589f20`) déjà migrés en mai vers liens HMAC maison via SendGrid pour résister au pré-scan anti-phishing (Outlook Safe Links / Gmail consommaient les tokens OTP single-use). Le changement d'adresse email était le seul flux résiduel utilisant encore `supabase.auth.updateUser({ email })` → email natif Supabase sans master_layout 3 lignes.
  - Décision : migrer pour appliquer le master_layout neuf, gagner l'idempotence, devenir indépendant de Supabase Auth pour les emails.
  - Étapes livrées : template `confirmation_changement_email` en BDD, helper `src/lib/email/email-change-token.ts`, server action `requestEmailChange(newEmail)`, page `/confirmer-changement-email?uid&iat&token` (re-vérif HMAC + `admin.updateUserById`), email de courtoisie à l'ancienne adresse, remplacement de `auth.updateUser({ email })` dans `profil/page.tsx`, mise à jour `docs/2026-04-27-email-architecture.md`.

---

**2026-06-13**
- [OK] 2026-06-13 : Nouveau pattern meta title des fiches solutions — reste 31 nom_seo à remplir (URGENT)
  - Plomberie livrée 2026-06-11 : nouveau pattern `Les avis de vos confrères sur <nom> - 100 000 Médecins` actif. Helper [src/lib/seo/title.ts](src/lib/seo/title.ts) source unique. API admin, script standalone, fallback runtime, server action (auto-recompute au save) tous alignés. Colonne `solutions.nom_seo` ajoutée pour les noms qui débordent. Migration de masse : 65/96 solutions migrées au nouveau pattern, backup `backups/meta-title-before-2026-06-11T22-12-58-926Z.json`.
  - Travail éditorial 2026-06-13 : les 31 solutions restantes ont leur champ `nom_seo` rempli manuellement via le filtre admin « Nom SEO à fixer ». Compteur ramené à 0 côté admin. Auto-recompute du `meta.title` côté server action. Cf CHANGELOG 2026-06-13.

- [OK] 2026-06-13 : Changer le logo en haut de la page `/completer-profil` (UX / UI)
  - Contexte : page affichée après login PSC quand le profil est incomplet (prénom/nom/spécialité/mode d'exercice à compléter). Le logo « 100 000 Médecins .org » actuel en haut à gauche était à revoir.
  - Résolu via ajout d'un prop `minimal` à `<Navbar />` (commit `812bab7`) : masque liens / mega-menus / CTAs / search, garde uniquement logo + bouton « Se déconnecter », logo non cliquable. Utilisé sur `/completer-profil` qui remplace son `<MinimalHeader>` custom (~40 lignes) par `<Navbar minimal />` → bénéficie automatiquement du logo 3 lignes débordant unifié livré le 2026-05-31.

**2026-06-12**
- [OK] 2026-06-12 : Cartes solutions sur fiche éditeur — « Pas encore de notes » alors qu'il y en a (URGENT — bug fix)
  - Symptôme : `/editeur/[slug]` listait toutes les solutions sans note alors que les évaluations existaient en BDD.
  - Cause : `getEditeurWithSolutions()` faisait `select('*, categorie:categories!inner(*)')` sans calculer les agrégats de notes. Le composant `SolutionList` attend `noteRedacBase5`, `noteUtilisateursBase5`, `nbNotesUtilisateurs` enrichis sur chaque solution → `displayNote = null` → fallback « Pas encore noté ».
  - Fix : `src/lib/db/editeurs.ts` enrichit avec `getNotesGlobalesRedac` + `getNotesUtilisateursGlobales` + `getNbNotesUtilisateurs` après le fetch. `src/app/editeur/[slug]/page.tsx` passe `tri="note_utilisateurs"` et `displayPrixFront` à `<SolutionList>`. Alignement total avec le rendu du comparatif catégorie. Cf CHANGELOG 2026-06-12.

- [OK] 2026-06-12 : Renommer la catégorie « Logiciels métier » → « Logiciel médical » + nouveau slug (URGENT)
  - Renommage de la catégorie de `Logiciels métier` → `Logiciel médical`, slug `logiciels-metiers` → `logiciel-medical` (singulier + nouveau mot).
  - Plan complet exécuté (BDD `categories`, label hardcodé `SoftwareCategories.tsx`, redirections `next.config.mjs`, scripts d'import, admin, docs).
  - Redirections SEO ajoutées (commit `62d3c44`) pour préserver l'ancien slug : `/solutions/logiciels-metiers` → `/solutions/logiciel-medical`.

**2026-06-07**
- [OK] 2026-06-07 : Supprimer les fallbacks silencieux des pages BDD (try/catch vide) (Nettoyage)
  - Contexte (2026-05-29) : les pages `(static)/` (cgu, rgpd, transparence, contact, actualites…) utilisaient un pattern `try { dbPage = await getPageBySlug(slug) } catch {}` qui avalait silencieusement toute erreur d'accès BDD (notamment l'absence de GRANT pour `anon` qui a pourri la situation pendant 2 mois). Conséquence : l'admin éditait, la BDD enregistrait, mais le front affichait toujours le fallback hardcodé de 2023.
  - Fait 2026-05-31 sur `cgu/page.tsx`, `rgpd/page.tsx`, `transparence/page.tsx` : suppression des fallbacks hardcodés (~768 lignes mortes retirées), seule la BDD est lue. Ajout d'un `error.tsx` dans `(static)/` qui couvre toutes les pages du groupe.
  - Audit complet 2026-06-07 : `(static)/actualites` et `(static)/videos` propagent l'erreur → `error.tsx`. `getVideos()` modifié pour `throw error` au lieu de `return []` (évitait de masquer une panne BDD derrière "Aucune vidéo"). 5 pages racine (`qui-sommes-nous`, `tous-ensemble`, `difficile-de-changer`, `lancement-100k`, `irritants-esante`) : remplacement de `try { getPageBySlug } catch { notFound() }` par `getPageBySlugOrNull` (distingue "page absente en BDD" → `null` → 404 légitime vs "erreur BDD" → `throw` → `error.tsx` avec log). `contact/page.tsx` : try/catch sur form submit (`sendContactMessage`), légitime.

- [OK] 2026-06-07 : Versioning/audit des contenus admin (pages_statiques, articles, etc.) (Nettoyage)
  - Contexte (2026-05-29) : écrasement involontaire de `pages_statiques.contenu` (slug=transparence) avait fait perdre ~1600 caractères. Aucune trace en base de l'historique.
  - Table d'audit `pages_statiques_history` : trigger PG livré 2026-06-03 (commit `e6fadee feat(admin): versioning pages_statiques`).
  - Autosave + brouillons : hook `useDraft` + composant `DraftBanner` livrés 2026-06-03.
  - Historique restaurable dans l'admin : composants `PageHistoryButton` + `PageHistoryModal` livrés. Intégrés dans `BlogForm` (pages_statiques) et `ArticleForm` (articles, commit `212ce90`).
  - Diff visuel avant sauvegarde : composant `DiffModal` livré 2026-06-07. Inline (vert/rouge), seuil 50 caractères modifiés. Intégré dans `BlogForm`, `ArticleForm`, `TooltipNoteGlobaleForm`. Bretelle anti-écrasement en amont de la sauvegarde, complémente l'historique restaurable.

**2026-06-01**
- [OK] 2026-06-01 : Mettre le logo 3 lignes dans les templates emails (UX / UI)
  - Contexte (2026-05-31) : la navbar utilise désormais le logo 3 lignes. Aligner les templates emails sur ce visuel.
  - Refonte complète du `master_layout` (logo 3 lignes débordant en haut à gauche + label à droite + footer simple avec logo 110px). 13 templates sur 14 migrés vers `<tr><td>` + master_layout. Nouvelle colonne BDD `email_templates.label` injectée via `{{label}}`. Bac à sable « 🧪 Master layout de test » ajouté dans `/admin/emails` pour itérer sur les layouts sans risque. Cf CHANGELOG 2026-06-01.

**2026-05-31**
- [OK] 2026-05-31 : Logo condensé sur l'index — nouvel essai (UX / UI)
  - Retenter une version condensée du logo sur la page d'accueil du site. Le logo 3 lignes débordant dans la navbar (livré 2026-05-31) couvre le besoin.

**2026-05-30**
- [OK] 2026-05-30 : URLs éditeurs en slug lisible (au lieu de l'UUID) (UX / UI)
  - Constat (2026-05-28) : les 55 éditeurs ont tous un `id` UUID → les URLs `/editeur/<uuid>` ne sont ni lisibles ni SEO-friendly.
  - Chantier : route `/editeur/[slug]` + redirections.
  - Pas de redirection 301 UUID→slug nécessaire : le format `/editeur/<uuid>` n'a quasiment jamais existé en prod (fenêtre courte entre la mise en ligne et la bascule en slug le 2026-05-30, peu de chances que des liens externes pointent dessus). Si Search Console signale des 404 dessus à l'avenir, on les ajoutera ponctuellement.

- [OK] 2026-05-30 : Référencement éditeurs — livré (UX / UI)
  - Nouvelle page publique `/editeurs/` (liste de tous les éditeurs) + composant `EditeursListClient`.
  - Formulaire public `EditeurReferencementForm` pour qu'un éditeur non référencé puisse demander son ajout au catalogue.
  - Côté admin : panneau `AdminEditeurDemandesRef` pour modérer les demandes + action server dans `src/lib/actions/admin.ts`.
  - Lien dans la Navbar vers `/editeurs`.

**2026-05-29**
- [OK] 2026-05-29 : Audit Firebase ↔ Supabase (Nettoyage)
  - Audit complet réalisé le 2026-05-28 ([docs/2026-05-28-audit-evaluations-firebase-vs-supabase.md](docs/2026-05-28-audit-evaluations-firebase-vs-supabase.md)). Fix #1 (378 évals), Fix #1bis (37 évals), Fix #2 (10 commentaires) appliqués.
  - Fix #3 FAIT (vérifié 2026-05-29 : 0 éval en ancien format restante). Script `scripts/fix-anciennes-evals-format.ts`. Mapping idTech→detail_* figé.
  - Fix #4 SANS OBJET (vérifié 2026-05-29 via le mapping Excel + dry-run du script). Sur les 718 évals Firebase : 656 déjà présentes, 15 sur des solutions non reprises au catalogue (Medaplix, OSOFT…), et 44 « absentes » qui sont en réalité des coquilles vides (49 scores tous à 0, aucune note/date/commentaire = formulaire ouvert jamais rempli). Le garde-fou `isEmpty` du script `scripts/fix-import-evals-manquantes.ts` les skip à juste titre.
  - 560 users Firebase non migrés = profils dormants (`isComplete=false`, pas d'email, jamais finalisés, dont 0 avec une vraie éval). Décision : ne PAS les importer.
  - Mapping de correspondance Firebase↔Supabase généré via `scripts/export-mapping-firebase-supabase.ts` (Excel local, non commité car données perso).

**2026-05-25**
- [OK] 2026-05-25 : Checklist technique passage en prod (www) (Déploiement final)
  - Vercel `NEXT_PUBLIC_SITE_URL` → `https://www.100000medecins.org` (Production redéployée).
  - Supabase Site URL + Redirect URLs mis à jour.
- [OK] 2026-05-25 : DNS — mise en prod (Déploiement final)
  - Apex et www basculés sur Vercel (avec les nouvelles IPs `216.198.79.1` + CNAME `c7aae8f426bf52ce.vercel-dns-017.com.` recommandées par Vercel).
  - 4 CNAME SSL sectigo/comodoca supprimés.
  - `_dmarc` restauré au passage (était vide).
  - Ancien site déplacé sur `archive.100000medecins.org` avec noindex + canonical.
  - Wildcard `* CNAME webredir.vip.gandi.net.` conservé (n'interfère pas, on l'avait laissé).

**2026-05-24**
- [OK] 2026-05-24 : Email de lancement par syndicat — finaliser le wording (Communication)
  - Base livrée le 2026-05-21 (template + admin + rendus versionnés). Wording finalisé le 2026-05-24.
- [OK] 2026-05-24 : Vider la table `evaluations_vides_supprimees` — DROP fait (Nettoyage)
  - 48 évaluations vides supprimées le 2026-05-23, backup `evaluations_vides_supprimees` droppé le 2026-05-24 (pas de rétention utile, données vides par définition).

**2026-05-23**
- [OK] 2026-05-23 : Clés Cloudflare Turnstile posées en production (Déploiement final)
  - `TURNSTILE_SECRET_KEY` + `NEXT_PUBLIC_TURNSTILE_SITE_KEY` créées côté Cloudflare et renseignées dans Vercel (env Production). Clés au format `0x4A...` (préfixe Cloudflare standard) également présentes dans `.env.local` pour dev.
  - Conséquence : le captcha Turnstile est maintenant **actif en production**, plus en mode no-op. Le formulaire `/inscription` vérifie réellement les soumissions humaines.

**2026-05-22**
- [OK] 2026-05-22 : Captcha anti-bots Cloudflare Turnstile à l'inscription (Sécurité)
  - Cloudflare Turnstile (invisible) intégré sur `/inscription` — widget `TurnstileWidget`, vérification serveur `verifyTurnstileToken` dans `registerWithEmail`. Dégradation gracieuse sans clés (`TURNSTILE_SECRET_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
  - Garde-fou temporel (soumission < 2,5 s = bot) maintenu en complément. Honeypot abandonné (faux positifs password managers).
  - Suite : clés Cloudflare créées et renseignées dans Vercel le 2026-05-23 (entrée du jour ci-dessus).

**2026-05-21**
- [OK] 2026-05-21 : Reset mot de passe via lien HMAC idempotent (Sécurité)
  - Module `src/lib/email/reset-token.ts` (HMAC `reset:uid:iat`, TTL 1h). `sendPasswordReset` génère un lien HMAC `/reinitialiser-mot-de-passe?uid&iat&token`. Réécriture de la page `/reinitialiser-mot-de-passe` (suppression du bricolage session/`access_token`/`sessionStorage`/bypass-lock). Server action `resetPasswordWithToken(uid, iat, token, newPassword)` → `admin.updateUserById`.
  - Idempotence naturelle : le GET du lien n'affiche que le formulaire, c'est le POST qui agit → le scanner ne consomme rien. Plus de bug de pré-scan.
- [OK] 2026-05-21 : Durcir la server action `generateAcronyme` (Sécurité)
  - `assertAdmin()` ajouté en tête de `generateAcronymeInfo` — l'endpoint n'est plus appelable sans cookie admin
- [OK] 2026-05-21 : Refacto questionnaires d'évaluation — sortir du fallback ambigu `default` (Mises à jour techniques)
  - Slug `default` renommé `logiciels-metiers`, fallback silencieux supprimé dans `getSectionsForSlug`, message UX « Questionnaire en cours d'élaboration », ~190 lignes de code mort supprimées (voir CHANGELOG 2026-05-21)

**2026-05-20**
- [OK] 2026-05-20 : Passer en main avec Next.js 16 (Mises à jour techniques)
  - Migration livrée et mergée `dev` → `main` (merge commit `e0cbd38`). Détail dans `docs/2026-05-14-migration-nextjs-16.md`

**2026-05-19**
- [OK] 2026-05-19 : Lien vers groupe WhatsApp/Telegram par solution (Communication, sous « Favoriser l'entraide »)
  - Couvert par le module Communautés livré le 2026-05-19

**2026-05-18**
- [OK] 2026-05-18 : Solutions liées — interopérabilités, suites produits (Idées)
  - Table `solution_liens` + UI sidebar `SolutionLiensCard` + admin `SolutionLiensManager` + seed initial 22 liens (voir CHANGELOG 2026-05-18)
  - Évolution future encore ouverte (conservée dans TODO.md) : permettre aux éditeurs de proposer un lien
- [OK] 2026-05-18 : Classer la catégorie Télétransmission dans la sur-catégorie « Logiciels médicaux » (Télétransmission)
- [OK] 2026-05-18 : Tooltip téléservices CNAM sur les libellés de tags (Télétransmission)
  - `<AcronymText>` appliqué sur les libellés de tags dans `SolutionFilters.tsx` ; 7 sigles ADRi/AATi/ALDi/DMTi/IMTi/HRi/INSi en BDD `acronymes`
- [OK] 2026-05-18 : Page admin `/admin/utilisateurs/avatars` — CRUD catalogue avec drag & drop (Avatars)
- [OK] 2026-05-18 : Génération d'avatar perso — bascule vers text-to-image (Avatars)
  - Génération photo→pixel art abandonnée ; remplacée par text-to-image basée sur description user (`RequestCustomAvatar` réécrit, `generatePersonalAvatar(description)`)

**2026-05-17**
- [OK] 2026-05-17 : Remplacer les avatars utilisateurs — couplé avec la migration technique (Avatars)
  - Voir `docs/2026-05-08-avatars_migration_plan.md`
  - Migration `users.portrait` text URL → uuid avec FK vers `avatars(id)` + nouveau catalogue de 67 avatars (50 médicaux + 17 décalés geek)
  - Plan en 4 étapes réalisé : migrer portrait vers UUID, modifier updateAvatar, adapter les requêtes d'affichage, puis remplacer les images
  - Pipeline scripté : `generate-avatars.ts` + `finalize-avatars.ts` + `upload-avatars-to-supabase.ts` (~10 USD pour 160 PNG via Retro Diffusion)
  - Plus de risque de UPDATE massif sur 5800+ utilisateurs pour changer les images (le portrait est maintenant une référence par UUID, plus une URL dénormalisée)
- [OK] 2026-05-17 : Questionnaire d'évaluation Télétransmission — conception + implémentation BDD (Télétransmission)
  - 3 sections, 20 questions mappées sur les 5 critères majeurs — voir `docs/2026-05-17-teletransmission-questionnaire.md`

**2026-05-16**
- [OK] 2026-05-16 : Affichage avatar cassé sur une page solution (Bugs à corriger)
  - Bug d'affichage d'un avatar sur une page solution (constaté pendant les tests Next 16)
  - Cause : 60 utilisateurs avaient `portrait = 'Avatars/avatar-XX.png'` (vestige Firebase) au lieu de `/images/portraits/avatar-XX.png`
  - Fix data-only : `UPDATE users SET portrait = REPLACE(portrait, 'Avatars/', '/images/portraits/') WHERE portrait LIKE 'Avatars/%'` → 60 lignes corrigées
- [OK] 2026-05-16 : Afficher la date de dernière connexion des utilisateurs en admin (UX / UI)
  - Niveau 1 : colonne « Dernière connexion » triable dans `/admin/utilisateurs` (relatif "il y a Xj/sem./mois", titre = date complète)
  - Niveau 2 : 3 cards Actifs 7/30/90 jours + LineChart "Dernière connexion par mois" (12 mois) + BarChart "Distribution de l'inactivité" (7 buckets) dans `/admin/statistiques`
  - Source : `auth.users.last_sign_in_at` lu via `supabase.auth.admin.listUsers` paginé
  - Limite documentée : Supabase ne stocke que la dernière connexion → pas un vrai MAU. Pour un MAU réel, il faudrait un cron quotidien snapshottant `last_sign_in_at` dans `user_login_history`. À planifier seulement si besoin avéré.
- [OK] 2026-05-16 : Permettre à un utilisateur inscrit de proposer (idée / correction / vidéo) (UX / UI)
  - Espace `/mon-compte/proposer` avec 3 onglets : Idée → Correction → Vidéo
  - Idée + Correction : nouvelle table `propositions_utilisateurs` (type `idee`/`correction`, statut `en_attente`/`traite`/`refuse`, RLS + GRANTs explicites). Champ `url_concernee` pré-rempli auto avec `document.referrer` same-origin (correction surtout)
  - Vidéo : utilise la table `videos` étendue, formulaire spécifique (URL YouTube + preview embed)
  - Email de notification admin envoyé à `contact@100000medecins.org` à chaque nouvelle proposition (best-effort, ne bloque pas si SendGrid down)
  - Admin `/admin/propositions` (idée + correction) avec filtres statut/type, actions Traiter / Refuser / Remettre en attente / Supprimer. Badge sidebar admin `propositions`
  - Admin `/admin/videos` : panel "Propositions à modérer" déjà en place (Plan B initial)
  - Sidebar `/mon-compte` : item "Proposer" avec icône Sparkles, actif sur tout le sous-arbre `/proposer/*`
- [OK] 2026-05-16 : Supprimer les anciens dossiers Frontend-V2-main (Nettoyage)
  - Laptop : sous-dossier `Claude IA\Frontend-V2-main` supprimé via `robocopy /MIR` (contournement path-too-long Windows) — 2026-05-15
  - Desktop / NAS : confirmé par David — 2026-05-16

**2026-05-15**
- [OK] 2026-05-15 : Vérifier le comportement d'un inscrit en tant qu'éditeur (IMPORTANT)
  - Inscription via le parcours éditeur (revendication d'une fiche solution)
  - Connexion éditeur, accès aux fiches revendiquées
  - Édition des champs autorisés, modération éventuelle
  - Cas limites : éditeur qui revendique une fiche déjà claim, suppression de compte éditeur
- [OK] 2026-05-15 : Fusion PSC sur compte email/MDP existant — doublon de compte (Bugs à corriger)
  - Scénario : compte email/MDP créé, déconnexion, connexion PSC fraîche → 2e compte `public.users` créé au lieu de fusionner
  - Root cause : PSC userInfo sans email → callback sans clé partagée (rpps absent du compte email, email PSC null) → création d'un compte séparé
  - Solution A implémentée : `/completer-profil` détecte le conflit email → déclenche le flux `/fusionner-compte` existant (token HMAC 15 min)
  - `mergeAccounts` enrichi : dedup `evaluations` sur UNIQUE(user_id, solution_id) en gardant la plus récente

**2026-05-14**
- [OK] 2026-05-14 : Point rouge admin sur catégories parent (sidebar) — étendu vidéos 2026-05-16 (UX / UI)
  - Implémenté dans `src/lib/db/admin-badges.ts` (`getAdminBadges()`) + `src/components/admin/AdminSidebar.tsx` : badges pour `editeur_claims`, `etudes_cliniques` + `questionnaires_these` en attente, `emails_campagnes` à envoyer
  - Étendu avec « videos en attente » + « propositions en attente » lors du parcours "Proposer une vidéo" (2026-05-16)

**2026-05-12**
- [OK] 2026-05-12 : Vérifier tous les comportements utilisateurs — tests end-to-end (IMPORTANT)
  - Connexion email/mot de passe, inscription, reset password
  - Changement d'email et de mot de passe depuis le profil
  - Connexion PSC, fusion PSC (compte existant), banner PSC post-fusion
  - Suppression de compte (avec et sans suppression des avis)
  - Suppression admin d'un utilisateur
- [OK] 2026-05-12 : Importer les utilisateurs Firebase tardifs (Nettoyage)
  - Fenêtre élargie à 2026-01-01 (au lieu du seul post-migration) : 1029 users scannés
  - 55 users créés + 18 évaluations importées + 10 solutions recalculées, 0 erreur
  - Détails dans CHANGELOG. Script conservé : `scripts/import-firebase-late-users.ts`

**2026-05-09**
- [OK] 2026-05-09 : Efficience du code — rapport Ben (Performance)
  - Tous les points du rapport efficience traités (voir aussi l'item "Alléger les pages du site" ci-dessous)
- [OK] 2026-05-09 : Fix — Note rédaction homepage fausse (IMPORTANT / Bugs)
  - `getNotesRedacGlobales` moyennait tous les critères `resultats` y compris les N/A à -0.50 → ~0.1 pour Premiocare
  - Fix : lit `solutions.evaluation_redac_note` (colonne stockée), aligné sur `getNotesGlobalesRedac`
- [OK] 2026-05-09 : Alléger les pages du site — bundle / code inspection (IMPORTANT)
  - Bundle size analysé selon la méthode Ben, points traités (rapport efficience du code)
  - Items à lazy-loader / tree-shaker / remplacer identifiés et traités

**2026-05-08**
- [OK] 2026-05-08 : Audit BDD complet (Nettoyage)
  - Corrections critiques et importantes appliquées (sécurité RLS, intégrité FK, index, types)
  - Rapport détaillé : `docs/2026-05-08-audit_bdd.md` — Schéma : `docs/2026-05-08-schema_bdd.md`
- [OK] 2026-05-08 : Architecture email PSC — email synthétique vs réel (Bugs à corriger)
  - Décision : ne rien changer tant que le fix `getUserById` avant `generateLink` couvre tous les cas

**2026-05-07**
- [OK] 2026-05-07 : URGENT — Vérifier les occurrences de l'ancien slug `agenda-medical` en BDD (URGENT)
  - Vérification MCP Supabase : `categories.slug` et `questionnaire_sections.categorie_slug` = `agendas-medicaux` ✅
- [OK] 2026-05-07 : Faire le mapping sous-critères → critères principaux pour IA et agendas (IMPORTANT)
  - `DETAIL_CRITERE_MAP` hardcodé remplacé par lookup dynamique via `critere.parent_id`
  - 65 sous-critères insérés en BDD (25 agenda, 18 IA documentaires, 22 IA scribes)
- [OK] 2026-05-07 : Réparer — questionnaires de notation entièrement hardcodés côté client (IMPORTANT)
  - Clé `agenda-medical` → `agendas-medicaux` dans `SECTIONS_PAR_CATEGORIE` + `defaultOpen={true}` toutes sections
- [OK] 2026-05-07 : Configurer le MCP Supabase en lecture seule dans Claude Code (Outillage)
  - Connexion MCP Supabase configurée dans `.claude/settings.local.json`
- [OK] 2026-05-07 : Changement d'email non fonctionnel (page mon-compte/profil) (Bugs à corriger)
  - Form → div + onClick explicite sur les boutons, fix submit silencieux
- [OK] 2026-05-07 : Questionnaires de notation repliés par défaut (Bugs à corriger)
  - `defaultOpen={true}` sur toutes les sections détaillées
- [OK] 2026-05-07 : Évaluation agenda — mauvais questionnaire affiché (Bugs à corriger)
  - Clé `agenda-medical` → `agendas-medicaux` dans `SECTIONS_PAR_CATEGORIE`

**2026-05-06**
- [OK] 2026-05-06 : Traiter les remarques de Ben (rapport efficience du code) (IMPORTANT)
  - Tous les points remontés dans la capture de Ben revus et traités

**2026-05-05**
- [OK] 2026-05-05 : Espace éditeur — accès limité aux éditeurs existants (Bugs à corriger)
  - Toutes les solutions peuvent désormais activer un espace éditeur, pas uniquement celles ayant un compte éditeur existant

**2026-05-03**
- [OK] 2026-05-03 : Sécuriser le mot de passe Supabase dans le script de backup (Sécurité)
  - Variable d'environnement `SUPABASE_DB_PASSWORD` définie au niveau "User" sur le desktop
- [OK] 2026-05-03 : Planifier le backup automatique dans Windows Task Scheduler (Infrastructure)
  - Tâche hebdomadaire dimanche 3h, pwsh.exe, desktop uniquement (allumé 24/7)
- [OK] 2026-05-03 : Synchroniser le script de backup sur le desktop (Infrastructure)
- [OK] 2026-05-03 : Planning éditorial — vue calendrier /admin/planning (Emails)
  - 3 mois côte à côte (grille CSS), dots articles/newsletters, section en retard rouge, EventRow
- [OK] 2026-05-03 : Articles blog — planification publication, heure de Paris (Blog)
  - Colonne scheduled_at, picker date+heure Paris, cron horaire Vercel, conversion Paris→UTC
- [OK] 2026-05-03 : Planification de la publication d'un article généré et relu (Blog)

**2026-05-02**
- [OK] 2026-05-02 : Footer des emails — lien de désabonnement cassé (Bugs)
  - Lien tokenisé HMAC /api/se-desabonner → connexion directe sur /mon-compte/mes-notifications
- [OK] 2026-05-02 : Uniformité des templates email (Emails)
  - Tous les fichiers migrés vers buildEmail()
- [OK] 2026-05-02 : MAJ templates Supabase natifs — cohérence visuelle (Emails)
  - Confirm signup, Change email address, Reset password mis à jour dans Supabase Dashboard
- [OK] 2026-05-02 : Médiia — association pour les vidéos/stories (Partenariats contenu)
- [OK] 2026-05-02 : La rhumatologue — contenu tutos/articles/vidéos (Partenariats contenu)

**2026-05-01**
- [OK] 2026-05-01 : Bug scores en_attente_psc inclus dans les moyennes publiques (Bugs)
  - recalcResultatsPourSolution() depuis evaluations WHERE statut='publiee' ; submitEvaluation() + PSC callback mis à jour
- [OK] 2026-05-01 : Audit données dynamiques vs. hardcodées — points résiduels (IMPORTANT)
  - SLUGS_UTILITE migré → colonne label_fonctionnalites en BDD ; criteres.ts + 4 call sites mis à jour
- [OK] 2026-05-01 : account.ts — email suppression compte migré vers buildEmail() (IMPORTANT)

**2026-04-30**
- [OK] 2026-04-30 : Documenter le flux de création utilisateur — dualité auth.users / public.users (IMPORTANT)
  - docs/2026-04-30-user-creation-flow.md : flux email/mdp + PSC, cas limites, schéma ASCII
- [OK] 2026-04-30 : Documenter le système questionnaire / scoring (IMPORTANT)
  - evaluation-scoring.md mis à jour — questionnaires multi-catégories, DETAIL_CRITERE_MAP, SLUGS_UTILITE
- [OK] 2026-04-30 : Activer le 2FA GitHub (IMPORTANT)
- [OK] 2026-04-30 : Mobile — cartes homepage : labels abrégés Util./Réd. + badge avant étoiles (Fait récemment)
- [OK] 2026-04-30 : Audit TODO — DETAIL_CRITERE_MAP, dev local, templates email inventoriés (Fait récemment)

**2026-04-29**
- [OK] 2026-04-29 : Améliorer le menu burger en mode mobile (UX/UI)
  - Redesign gradient + accordion Comparatifs/Communauté
- [OK] 2026-04-29 : Fond des pages solutions + DA générale (UX/UI)
  - Fond global #D8E6F8 + motif dots dans globals.css
- [OK] 2026-04-29 : Migrer les scripts PowerShell vers PowerShell 7 (Infrastructure)
  - Task Scheduler configuré avec pwsh.exe

**2026-04-28**
- [OK] 2026-04-28 : Auth — centralisation navigation post-auth (Fait récemment)
  - window.location partout, middleware /connexion + /inscription, docs/2026-04-28-auth-navigation.md
- [OK] 2026-04-28 : PSC session bloquée — router.replace → window.location.replace (Fait récemment)
- [OK] 2026-04-28 : Profil — bouton Enregistrer désactivé si aucun changement + étoiles champs obligatoires (Fait récemment)
- [OK] 2026-04-28 : Inscription — bouton "Se connecter" bloqué (email existant) corrigé (Fait récemment)

**2026-04-27**
- [OK] 2026-04-27 : Page solution — cadre note de droite hors du cadre titre (Bugs)
- [OK] 2026-04-27 : Fil d'Ariane — contraste insuffisant (Bugs)
  - Bande horizontale blanche translucide sous la navbar, variante dark
- [OK] 2026-04-27 : Visualiser les templates email depuis l'admin (Emails)
  - Sélecteur de template + prévisualisation + lien d'édition direct
- [OK] 2026-04-27 : Email — Master layout centralisé : buildEmail() unique, 8 routes migrées (Fait récemment)
- [OK] 2026-04-27 : UI mobile — Navbar accordion groupes, SolutionList/Filters/SortBar (Fait récemment)

**2026-04-26**
- [OK] 2026-04-26 : Étape 2 — Simplifier computeEvalGroupAvg (Consolidation BDD)
- [OK] 2026-04-26 : Étape 3 — Unifier la source de note partout (Consolidation BDD)
- [OK] 2026-04-26 : Étape 4 — Corriger solutions.evaluation_redac_note (Consolidation BDD)
- [OK] 2026-04-26 : Étape 5 — Admin solutions : supprimer section "Dates et publication" (Consolidation BDD)
- [OK] 2026-04-26 : Étape 6 — Listing catégorie : tri et affichage cohérents (Consolidation BDD)
- [OK] 2026-04-26 : Étape 7 — Ajouter le trigger aux migrations SQL (Consolidation BDD)
- [OK] 2026-04-26 : Note globale évaluations — incohérence (Bugs)
- [OK] 2026-04-26 : Phase 2 système de notation : unification sources de notes, simplification computeEvalGroupAvg (Fait récemment)

**2026-04-25**
- [OK] 2026-04-25 : URGENT — Relance cassée 23/04/2026 (URGENT)
  - Email d'excuse envoyé aux ~300 utilisateurs, last_relance_sent_at réinitialisé, code excuse supprimé
  - Clés excuse_draft_html et excuse_draft_sujet conservées (alimentent l'éditeur Admin → Emails → Systèmes)
- [OK] 2026-04-25 : Sortir les fichiers Office du repo Git (Hygiène projet)
- [OK] 2026-04-25 : Page /difficileDeChanger — images manquantes à réintégrer (Bugs)
- [OK] 2026-04-25 : Création de compte — email déjà existant en DB (Bugs)
- [OK] 2026-04-25 : Easter egg — Konami code + mini-jeu arcade
- [OK] 2026-04-25 : Migrer le développement en local — hors Synology (Nettoyage)
  - Projet sur c:\Users\david\Documents\100000Medecins_websiteV2

**2026-04-23**
- [OK] 2026-04-23 : PSC prod sur dev.100000medecins.org — test temporaire
  - Redirect URI https://dev.100000medecins.org/api/auth/psc-callback configurée dans l'application PSC production ANS
- [OK] 2026-04-23 : PSC BAS → production ANS (Déploiement)
  - Le relay /connexionPsc est en place — aucune action PSC le jour J

**Avant 2026-04-23 (dates inconnues)**
- [OK] : PSC — fix session cookies (verifyOtp client-side via /auth/psc-session)
- [OK] : PSC — fix utilisateur orphelin psc_create_error (generateLink recovery)
- [OK] : PSC — fix blocage "Enregistrement..." sur completer-profil (mot de passe via admin API)
- [OK] : PSC — fix domaine emails (headers() au lieu de NEXT_PUBLIC_SITE_URL dans server actions)
- [OK] : Admin utilisateurs — icône poubelle visible + scroll horizontal tableau
- [OK] : Admin emails — encart excuse éditable + prévisualisation, fix domaine affiché, fix destinataire test
- [OK] : Emails — liens 1-clic pointent vers le bon domaine (new URL(req.url).origin)
- [OK] : Page /avis-confirme publique après validation 1-clic
- [OK] : Index mobile — cartes : HTML brut dans descriptions questionnaires (stripHtml) + dépassement étoiles/badge corrigé
- [OK] : Index — filtre « par 100KMed » neutralisé via colonne has_note_redac en base
- [OK] : Navbar mobile — logo principal (3 lignes) sous 1150px, burger déplacé à droite d'Évaluer
- [OK] : Partenaires hero — logos non cliquables, fond plus clair (bg-white/75)
- [OK] : Questionnaires/études expirés — filtrés côté requête Supabase (date_fin >= aujourd'hui)
- [OK] : Glossaire — ancres inter-acronymes : sigles cliquables dans définitions/descriptions
- [OK] : Glossaire — intégration dans la recherche navbar (overlay + API)
- [OK] : Glossaire — suppression du système de catégories (formulaire, CRUD, types, affichage)
- [OK] : Tooltips acronymes sur zones texte (AcronymText, AcronymHtml)
- [OK] : Glossaire e-Santé /glossaire : page publique, ancres alphabétiques, recherche, formulaire de suggestion, admin CRUD + onglet propositions
- [OK] : Recherche navbar : overlay debounced, 3 sections, page /recherche?q=..., pg_trgm
- [OK] : Module Études & Thèses complet : dépôt questionnaires, pages mon-compte, admin validation, emails dédiés, centre de notifications
- [OK] : Email mensuel (newsletter) : génération auto le 22 du mois, brouillon éditable, envoi depuis admin, historique, page web /nl/[id]
- [OK] : Admin Emails restructuré (sous-sections études, questionnaires, notifications)
- [OK] : Page d'accueil : BlogPreview (3 derniers articles) + CommunautePreview
- [OK] : Vidéos accueil admin : sélection 4 vidéos drag & drop, expiration 30 jours, cron rappel
- [OK] : Menu Communauté navbar (Blog, Vidéos, Irritants, Études, Thèses)
- [OK] : Session admin étendue à 7 jours avec renouvellement automatique
- [OK] : Éditeur Sephira renommé en Orisha
- [OK] : SEO : correction prompt génération + script régénération masse hors LGC
- [OK] : Module vidéos : rubriques séparateurs glissables-déposables, drag-and-drop, toggle statut, miniatures YouTube
- [OK] : SEO automatique par IA (Claude Haiku) + génération en masse
- [OK] : ISR sur pages solutions + correctif generateStaticParams (erreur 500 prod)
- [OK] : Admin solutions : recherche textuelle temps réel
- [OK] : Admin utilisateurs : export CSV emails, pagination haut+bas, fix scroll horizontal
- [OK] : Filtre comparatifs ET au lieu de OU
- [OK] : Descriptions solutions : rendu HTML (dangerouslySetInnerHTML)
- [OK] : Blog IA + publication Make.com (LinkedIn, Facebook, Instagram)
- [OK] : Espace éditeur (rôles, mon-compte/mon-espace-editeur)
- [OK] : Admin utilisateurs : pagination >1000, badge PSC, colonnes RPPS
