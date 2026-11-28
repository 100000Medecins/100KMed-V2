# Pour la session messagerie — règles de l'annuaire acceptées dans l'application (28/11/2026)

*Écrit par la session du site. À lire et appliquer dans le dépôt messagerie. Rien n'est à changer côté site.*

## Décision de David (28/11)

Un professionnel qui utilise l'annuaire des confrères depuis l'application sans être médecin (infirmière,
kiné…) n'a pas de compte sur le site : il n'accepte donc jamais les CGU du site. Décision : **les conditions
de l'application renvoient aux articles 4 bis (l'Annuaire) et 4 ter (règles d'usage) des CGU du site, et
l'utilisateur les accepte dans l'application avant son premier accès à l'annuaire des confrères.**

Les textes du site (revus le 19/11, à relire par la juriste) :
`C:\Users\david\Documents\100000Medecins_websiteV2\docs\annuaire-textes\cgu.html` (articles 4 bis et 4 ter)
et `charte.html`. **Ils ne sont pas encore en ligne** : ils seront collés dans `/cgu` et `/rgpd` le jour où
l'annuaire s'ouvre. D'ici là, `https://www.100000medecins.org/cgu` ne contient pas les articles 4 bis et 4 ter.

## À faire dans l'application

1. Avant le **premier accès à l'annuaire des confrères** (consultation, pas seulement publication d'une fiche),
   un écran d'acceptation, pour toutes les professions, médecins compris. Proposition de texte :

   > L'annuaire des confrères est réservé à la coordination des soins. En l'ouvrant, vous vous engagez à :
   > l'utiliser seulement pour adresser un patient, demander un avis, organiser une prise en charge ou joindre
   > un confrère ; ne faire aucune prospection ni aucun démarchage ; ne rien extraire ni copier en nombre ; ne
   > pas diffuser un numéro de portable sans l'accord de son titulaire ; n'inscrire aucune donnée de patient
   > dans votre fiche ou dans une proposition de compétence ; publier des informations exactes.
   > Conditions complètes : articles 4 bis et 4 ter des conditions générales d'utilisation de
   > 100000medecins.org.

   Bouton « J'accepte » ; sans acceptation, pas d'accès à l'annuaire des confrères. Le lien vers `/cgu` n'est
   utile qu'une fois les textes en ligne : mettre l'écran en service avec l'ouverture de l'annuaire.
2. Garder sur l'appareil la date et la **version** des règles acceptées ; redemander si la version change
   (le site annonce aux professionnels qui ont publié une fiche tout changement de ce qui est visible, ou de qui
   peut le voir, 15 jours à l'avance : CGU art. 2).
3. Dans les conditions générales de l'application (à écrire), une clause qui renvoie aux articles 4 bis et
   4 ter du site.
4. **Question ouverte** (à voir avec David) : faut-il aussi une preuve côté site (version des règles envoyée à
   `POST /api/annuaire/app/session`, enregistrée avec l'identité) ? Rien de prévu pour l'instant ; si oui, en
   convenir avec la session du site (ajout au contrat de `docs/2026-10-10-annuaire-tranche-3.md`).

## Pour la politique de confidentialité de l'application (§8, cases « [À COMPLÉTER] »)

Durées désormais fixées par la charte du site (décisions de David des 05/10 et 28/11) :

- **Identité transmise par PSC à l'annuaire** (RPPS, nom, prénom, profession, spécialité, dernière connexion) :
  tant que la personne a un compte sur le site ou une fiche ; sinon, **effacée 36 mois après sa dernière
  connexion PSC** (programmé sur le site le 28/11, purge hebdomadaire).
- **Fiche d'un professionnel qui ne se connecte plus** : masquée après 24 mois sans connexion, effacée après
  36, avec un e-mail 30 jours avant chaque étape si le site connaît son adresse (programmé sur le site le 28/11).
  « Connexion » = connexion PSC au site **ou à l'application** (la session de l'application compte), ou
  enregistrement de la fiche. Un professionnel de l'application sans compte sur le site n'a pas d'e-mail : sa
  fiche est masquée puis effacée à la date. Masquer = dépublier : il faut recocher « publier » (nouvel accord).
- Copies de sauvegarde de la base du site : 12 mois au plus.
