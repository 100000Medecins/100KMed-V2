/**
 * Ce que l'assistant ajoute à la charte de confidentialité, à la charte de transparence et aux CGU
 * (textes validés par David le 2026-12-30). Écrit dans `pages_statiques` à la première ouverture de
 * l'assistant : les pages restent ensuite modifiables dans l'admin, et l'ancienne version est dans
 * leur historique. Durées et données annoncées ici : à tenir d'accord avec `echanges.ts`,
 * `limites.ts` et le cron `purge-donnees`.
 */
import 'server-only'
import { createServiceRoleClient } from '@/lib/supabase/server'

/** Passage de la page → ce qui le remplace. Le passage doit y être une fois et une seule. */
type Retouche = [passage: string | RegExp, remplacement: string]

const ajouterApres = (passage: string, ajout: string): Retouche => [passage, passage + ajout]
const ajouterAvant = (passage: string, ajout: string): Retouche => [passage, ajout + passage]

interface PageLegale {
  slug: string
  nom: string
  /** Présent dans la page : les textes y sont déjà. */
  marque: string
  retouches: (aujourdhui: string) => Retouche[]
}

const PAGES: PageLegale[] = [
  {
    slug: 'rgpd',
    nom: 'charte de confidentialité',
    marque: '<h2>Assistant sur les logiciels</h2>',
    retouches: (aujourdhui) => [
      [/Dernière mise à jour : [^<]+/, `Dernière mise à jour : ${aujourdhui}`],
      ajouterApres(
        '<li>Préférences de notification.</li>',
        '\n<li>Assistant sur les logiciels : vos questions, les réponses reçues, la date et le coût de chaque question.</li>',
      ),
      ajouterAvant(
        '<li>Assurer la sécurité et le bon fonctionnement du site : intérêt légitime.</li>',
        `<li>Répondre à vos questions sur les logiciels et vous redonner accès à vos conversations avec l'assistant : exécution des <a href="/cgu">conditions générales d'utilisation</a>.</li>
<li>Relire les questions et les réponses pour améliorer l'assistant, et limiter le nombre de questions pour en maîtriser le coût : intérêt légitime de l'association.</li>
`,
      ),
      ajouterAvant(
        '<h2>Destinataires</h2>',
        `<h2>Assistant sur les logiciels</h2>
<p>Les réponses de l'assistant sont rédigées par une intelligence artificielle (Claude, de la société Anthropic). Elles peuvent comporter des erreurs : vérifiez-les avant de prendre une décision.</p>
<p>Pour vous répondre, nous transmettons à Anthropic votre question, les échanges précédents de la même conversation et des contenus du site, dont des avis publiés, avec la spécialité de leur auteur et l'année. Nous ne transmettons ni votre nom, ni votre adresse e-mail, ni votre numéro RPPS, ni ceux des auteurs des avis. N'écrivez dans vos questions aucun nom ni aucune information sur un patient.</p>
<p>Anthropic n'utilise pas ces échanges pour entraîner ses modèles. Elle les supprime sous 30 jours, sauf obligation légale ou contrôle d'un usage contraire à ses règles.</p>
<p>Vos conversations sont enregistrées dans votre compte. Vous pouvez les exporter ou les supprimer à tout moment. L'association les relit pour améliorer l'outil, sans que votre identité soit affichée.</p>
`,
      ),
      [
        "serveurs situés en Irlande) et Twilio SendGrid (envoi des e-mails, États-Unis).",
        "serveurs situés en Irlande), Twilio SendGrid (envoi des e-mails, États-Unis) et Anthropic (réponses de l'assistant, États-Unis).",
      ],
      ajouterApres(
        '<li>Journaux techniques : 12 mois.</li>',
        "\n<li>Conversations avec l'assistant : 12 mois, ou moins si vous les supprimez. Date et coût de chaque question, sans son texte : 12 mois.</li>",
      ),
      [
        'maintien de votre session de connexion et sécurisation de la connexion Pro Santé Connect (10 minutes).</li>',
        `maintien de votre session de connexion, sécurisation de la connexion Pro Santé Connect (10 minutes) et retour à la page que vous consultiez avant de vous connecter (15 minutes).</li>
<li>Assistant : une question écrite avant de vous connecter est enregistrée dans votre navigateur, pour vous la rendre à votre retour.</li>`,
      ],
    ],
  },
  {
    slug: 'transparence',
    nom: 'charte de transparence',
    marque: "sont transmis à Anthropic pour l'assistant",
    retouches: () => [
      [
        "administrée par l'Association : aucune personne ou société tierce n'y a eu, a ou aura accès.",
        "administrée par l'Association, et aucun éditeur de logiciel n'y a accès. Des données d'évaluation, sans information permettant d'identifier leur auteur, ont été confiées à Bayes Impact pour un essai, puis effacées. Des extraits d'avis publiés, sans le nom de leur auteur, sont transmis à Anthropic pour l'assistant.",
      ],
    ],
  },
  {
    slug: 'cgu',
    nom: 'page des conditions générales d’utilisation',
    marque: '<li>Interroger un assistant sur les logiciels',
    retouches: () => [
      ajouterApres(
        '<li>Accéder à des contenus éditoriaux (articles, vidéos, analyses)</li>',
        "\r\n<li>Interroger un assistant sur les logiciels référencés, dans la limite d'un nombre de questions et à condition d'avoir publié ou confirmé un avis depuis moins d'un an</li>",
      ),
    ],
  },
]

/** Pages publiques à rafraîchir après publication. */
export const CHEMINS_LEGAUX = PAGES.map((p) => `/${p.slug}`)

function dateFrancaise(): string {
  return new Date().toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' }).replace(/^1 /, '1er ')
}

/**
 * Ajoute les textes aux trois pages. Tout est préparé avant la première écriture : si une page a été
 * modifiée entre-temps et ne se laisse plus compléter, rien n'est écrit et le motif est renvoyé.
 */
export async function publierTextesLegaux(): Promise<{ error?: string }> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.from('pages_statiques').select('id, slug, contenu').in('slug', PAGES.map((p) => p.slug))
  if (error) throw new Error(`pages_statiques : ${error.message}`)

  const aEcrire: { id: string; contenu: string }[] = []
  for (const { slug, nom, marque, retouches } of PAGES) {
    const page = data.find((p) => p.slug === slug)
    if (!page) throw new Error(`pages_statiques : ${slug} absente`)
    let contenu = page.contenu ?? ''
    if (contenu.includes(marque)) continue
    for (const [passage, remplacement] of retouches(dateFrancaise())) {
      const morceaux = contenu.split(passage)
      if (morceaux.length !== 2) {
        console.error('[assistant] textes légaux : passage introuvable', slug, String(passage).slice(0, 80))
        return { error: `L'assistant n'a pas été ouvert : la ${nom} a changé, ses textes sur l'assistant sont à replacer. Rien n'a été modifié.` }
      }
      contenu = morceaux.join(remplacement)
    }
    aEcrire.push({ id: page.id, contenu })
  }

  for (const { id, contenu } of aEcrire) {
    const { error: erreur } = await supabase.from('pages_statiques').update({ contenu }).eq('id', id)
    if (erreur) throw new Error(`pages_statiques : ${erreur.message}`)
  }
  return {}
}
