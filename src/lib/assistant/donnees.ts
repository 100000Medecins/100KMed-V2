/**
 * Données lues par l'assistant : le catalogue (toujours sous ses yeux) et les quatre recherches
 * qu'il peut lancer. Il n'écrit jamais de SQL : il choisit une recherche et ses paramètres.
 *
 * Règles tenues ici, et non laissées au modèle :
 *   - seulement les évaluations publiées, sans nom, pseudo, email ni RPPS ;
 *   - critères `archived` et `nps` exclus : leurs moyennes « base 5 » héritées de l'ancien site ne
 *     sont pas sur 5 (de -0,5 à 9,5) ;
 *   - une moyenne à 0 veut dire « non noté » ;
 *   - ni prix enregistrés en base (partiels, affichage abandonné le 2026-11-26) ni mot de l'éditeur.
 *     Les tarifs viennent du site de l'éditeur, au moment de la question (`lib/ai/assistant-web.ts`).
 */
import 'server-only'
import { createPublicClient, createServiceRoleClient } from '@/lib/supabase/server'
import { getNbNotesUtilisateurs, getNotesUtilisateursGlobales } from '@/lib/db/solutions'
import { resolveSpecialite } from '@/lib/constants/profil'
import { texteBrut } from '@/lib/ai/accroche-visuel'

/** En dessous, une moyenne n'est pas classée : elle est donnée à part, comme fragile. */
export const AVIS_MINIMUM = 5

const PAGE = 1000

type Categorie = { id: string; nom: string; slug: string }
type Logiciel = {
  id: string
  nom: string
  slug: string
  categorieId: string
  lien: string
  editeur: string | null
  /** Domaines du logiciel et de son éditeur, seuls sites où chercher son tarif. */
  sites: string[]
  note: number | null
  nbAvis: number
}
type Critere = { id: string; cle: string; nom: string; question: string | null; categorieId: string | null; majeur: boolean }
type ArticleResume = { titre: string; slug: string; extrait: string; date: string }

export type Catalogue = {
  categories: Categorie[]
  logiciels: Logiciel[]
  criteres: Critere[]
  etiquettes: { id: string; libelle: string; categorieId: string }[]
  articles: ArticleResume[]
}

/** Note telle qu'elle doit être citée : une décimale, à la française (« 4,9/5 »). */
const sur5 = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('fr-FR')}/5`

function normaliser(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Lit toutes les lignes d'une requête : Supabase s'arrête à 1 000 sans le dire. */
async function toutesLesLignes<T>(
  page: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const lignes: T[] = []
  for (let de = 0; ; de += PAGE) {
    const { data, error } = await page(de, de + PAGE - 1)
    if (error) throw new Error(error.message)
    lignes.push(...(data ?? []))
    if ((data ?? []).length < PAGE) return lignes
  }
}

function exiger<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error || !data) throw new Error(error?.message ?? 'Lecture vide')
  return data
}

// Hébergeurs partagés entre plusieurs sites ou sociétés : on garde alors le sous-domaine exact.
const DOMAINES_PARTAGES = ['google.com', 'microsoft.com', 'site.com', 'wixsite.com', 'corse-esante.fr', 'cnge.fr']

/** « https://info.doctolib.fr/tarifs » → « doctolib.fr » (tous ses sous-domaines sont alors couverts). */
function domaine(adresse: string | null | undefined): string | null {
  if (!adresse?.trim()) return null
  try {
    const hote = new URL(/^https?:\/\//i.test(adresse) ? adresse : `https://${adresse}`).hostname.replace(/^www\./, '')
    const principal = hote.split('.').slice(-2).join('.')
    if (!principal.includes('.')) return null
    return DOMAINES_PARTAGES.includes(principal) ? hote : principal
  } catch {
    return null
  }
}

export async function chargerCatalogue(): Promise<Catalogue> {
  const supabase = createPublicClient()
  const [categoriesR, solutionsR, criteresR, etiquettesR, articlesR] = await Promise.all([
    supabase.from('categories').select('id, nom, slug').eq('actif', true).order('position').order('id'),
    supabase.from('solutions').select('id, nom, slug, id_categorie, website, editeur:editeurs(nom, nom_commercial, website)').eq('actif', true).order('nom').order('id'),
    supabase.from('criteres').select('id, identifiant_tech, nom_court, nom_long, question, type, id_categorie, parent_id').order('identifiant_tech').order('id'),
    supabase.from('tags').select('id, libelle, id_categorie, is_separator').order('ordre').order('id'),
    supabase.from('articles').select('titre, slug, extrait, meta_description, date_publication').eq('statut', 'publié').order('date_publication', { ascending: false }),
  ])

  const solutions = exiger(solutionsR)
  const ids = solutions.map((s) => s.id)
  const [notes, nbAvis] = await Promise.all([getNotesUtilisateursGlobales(ids), getNbNotesUtilisateurs(ids)])

  const toutes = exiger(categoriesR).flatMap((c) => (c.slug ? [{ id: c.id, nom: c.nom ?? c.slug, slug: c.slug }] : []))
  const parId = new Map(toutes.map((c) => [c.id, c]))

  const logiciels = solutions.flatMap((s): Logiciel[] => {
    const cat = s.id_categorie ? parId.get(s.id_categorie) : undefined
    if (!cat || !s.slug) return []
    return [{
      id: s.id,
      nom: s.nom,
      slug: s.slug,
      categorieId: cat.id,
      lien: `/solutions/${cat.slug}/${s.slug}`,
      editeur: s.editeur?.nom_commercial || s.editeur?.nom || null,
      sites: [...new Set([s.website, s.editeur?.website].flatMap((u) => domaine(u) ?? []))],
      note: notes[s.id] || null,
      nbAvis: nbAvis[s.id] ?? 0,
    }]
  })
  const categories = toutes.filter((c) => logiciels.some((l) => l.categorieId === c.id))

  const criteres = exiger(criteresR).flatMap((c): Critere[] => {
    // `note` = les 5 critères majeurs, communs à toutes les catégories (enregistrés sous « logiciel
    // médical ») ; les questions détaillées ont le type `detail` ou, hors logiciels médicaux, aucun.
    const majeur = c.type === 'note'
    const detail = c.type === 'detail' || (c.type === null && c.parent_id !== null)
    if (!c.identifiant_tech || (!majeur && !detail)) return []
    return [{
      id: c.id,
      cle: c.identifiant_tech,
      nom: c.nom_court || c.nom_long || c.identifiant_tech,
      question: c.question,
      categorieId: majeur ? null : c.id_categorie,
      majeur,
    }]
  })

  return {
    categories,
    logiciels,
    criteres,
    etiquettes: exiger(etiquettesR).flatMap((t) =>
      t.libelle && t.id_categorie && !t.is_separator ? [{ id: t.id, libelle: t.libelle, categorieId: t.id_categorie }] : []),
    articles: exiger(articlesR).flatMap((a) =>
      a.slug ? [{ titre: a.titre, slug: a.slug, extrait: texteBrut(a.extrait || a.meta_description || ''), date: (a.date_publication ?? '').slice(0, 10) }] : []),
  }
}

/** Catalogue en texte, placé dans les consignes. Ordre stable : c'est ce qui permet sa mise en cache. */
export function decrireCatalogue(c: Catalogue): string {
  const blocs = c.categories.map((cat) => {
    const logiciels = c.logiciels
      .filter((l) => l.categorieId === cat.id)
      .map((l) => `- ${l.nom} (${l.slug})${l.editeur && l.editeur !== l.nom ? `, éditeur ${l.editeur}` : ''} : ${l.note != null && l.nbAvis > 0 ? `${sur5(l.note)}, ${l.nbAvis} avis` : 'aucun avis'}`)
    const criteres = c.criteres.filter((x) => x.categorieId === cat.id).map((x) => `${x.cle} = ${x.nom}`)
    const etiquettes = c.etiquettes.filter((t) => t.categorieId === cat.id).map((t) => t.libelle)
    return [
      `## ${cat.nom} (catégorie : ${cat.slug}, page : /solutions/${cat.slug})`,
      ...logiciels,
      `Critères détaillés : ${criteres.join(' ; ') || 'aucun'}`,
      `Étiquettes : ${etiquettes.join(' ; ') || 'aucune'}`,
    ].join('\n')
  })
  const majeurs = c.criteres.filter((x) => x.majeur).map((x) => `${x.cle} = ${x.nom}`).join(' ; ')
  const articles = c.articles.map((a) => `- ${a.titre} (${a.slug}, ${a.date}) : ${a.extrait}`)
  return [
    `# Critères communs à toutes les catégories\nglobale = note globale ; ${majeurs}`,
    `# Logiciels par catégorie : nom (identifiant), éditeur, note globale des médecins, nombre d'avis\n${blocs.join('\n\n')}`,
    `# Articles du blog : titre (identifiant, date) : résumé\n${articles.join('\n')}`,
  ].join('\n\n')
}

/** Adresses que l'assistant a le droit de citer : tout autre lien est retiré de sa réponse. */
export function liensAutorises(c: Catalogue): Set<string> {
  return new Set([
    ...c.categories.map((x) => `/solutions/${x.slug}`),
    ...c.logiciels.map((l) => l.lien),
    ...c.articles.map((a) => `/blog/${a.slug}`),
    '/blog',
  ])
}

/** Paramètre inconnu : le message revient au modèle, qui corrige et relance. */
export class ParametreInvalide extends Error {}

const texte = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const liste = (v: unknown, max: number): string[] =>
  (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && !!x.trim()).slice(0, max)

function trouverCategorie(c: Catalogue, slug: unknown): Categorie {
  const cat = c.categories.find((x) => x.slug === texte(slug))
  if (!cat) throw new ParametreInvalide(`Catégorie inconnue. Catégories possibles : ${c.categories.map((x) => x.slug).join(', ')}`)
  return cat
}

export function trouverLogiciel(c: Catalogue, slug: string): Logiciel {
  const l = c.logiciels.find((x) => x.slug === slug) ?? c.logiciels.find((x) => normaliser(x.nom) === normaliser(slug))
  if (!l) throw new ParametreInvalide(`Logiciel inconnu : ${slug}. Utilise l'identifiant entre parenthèses du catalogue.`)
  return l
}

// ─── Recherche 1 : classer ───────────────────────────────────────────────────

async function classerLogiciels(c: Catalogue, p: Record<string, unknown>) {
  const cat = trouverCategorie(c, p.categorie)
  const cles = liste(p.criteres, 5)
  if (!cles.length) cles.push('globale')

  const criteres = cles.filter((k) => k !== 'globale').map((k) => {
    const crit = c.criteres.find((x) => x.cle === k && (x.majeur || x.categorieId === cat.id))
    if (!crit) throw new ParametreInvalide(`Critère inconnu dans ${cat.slug} : ${k}. Reprends une clé du catalogue.`)
    return crit
  })

  let logiciels = c.logiciels.filter((l) => l.categorieId === cat.id)

  const libelles = liste(p.etiquettes, 5)
  if (libelles.length) {
    const voulues = libelles.map((lib) => {
      const t = c.etiquettes.find((x) => x.categorieId === cat.id && normaliser(x.libelle) === normaliser(lib))
      if (!t) throw new ParametreInvalide(`Étiquette inconnue dans ${cat.slug} : ${lib}`)
      return t.id
    })
    const poses = exiger(await createPublicClient().from('solutions_tags').select('id_solution, id_tag').in('id_tag', voulues))
    const porte = (l: Logiciel, id: string) => poses.some((x) => x.id_tag === id && x.id_solution === l.id)
    logiciels = logiciels.filter((l) => (p.etiquettes_au_choix === true ? voulues.some((id) => porte(l, id)) : voulues.every((id) => porte(l, id))))
  }

  const notes = new Map<string, { note: number; nb_avis: number }>()
  if (criteres.length && logiciels.length) {
    // Au plus 5 critères × les logiciels d'une catégorie : loin des 1 000 lignes.
    const lignes = exiger(await createPublicClient()
      .from('resultats')
      .select('solution_id, critere_id, moyenne_utilisateurs_base5, nb_notes')
      .in('critere_id', criteres.map((x) => x.id))
      .in('solution_id', logiciels.map((l) => l.id)))
    for (const r of lignes) {
      const note = Number(r.moyenne_utilisateurs_base5)
      if (note > 0 && (r.nb_notes ?? 0) > 0) notes.set(`${r.solution_id}|${r.critere_id}`, { note, nb_avis: r.nb_notes ?? 0 })
    }
  }

  const lignes = logiciels.map((l) => {
    const detail = cles.map((cle) => {
      if (cle === 'globale') return l.note != null && l.nbAvis > 0 ? { cle, note: l.note, nb_avis: l.nbAvis } : { cle, note: null, nb_avis: 0 }
      const crit = criteres.find((x) => x.cle === cle)!
      const n = notes.get(`${l.id}|${crit.id}`)
      return { cle, note: n?.note ?? null, nb_avis: n?.nb_avis ?? 0 }
    })
    const complet = detail.every((d) => d.note != null)
    return {
      l,
      complet,
      fiable: complet && detail.every((d) => d.nb_avis >= AVIS_MINIMUM),
      moyenne: complet ? detail.reduce((s, d) => s + d.note!, 0) / detail.length : null,
      note_sur_au_moins_un_critere: detail.some((d) => d.note != null),
      detail,
    }
  })
  const sens = p.ordre === 'croissant' ? 1 : -1
  // Tri sur la valeur exacte, arrondi seulement à la sortie : deux « 4,1 » peuvent se départager.
  const trier = (xs: typeof lignes) => [...xs].sort((a, b) => sens * ((a.moyenne ?? 0) - (b.moyenne ?? 0)) || b.l.nbAvis - a.l.nbAvis)
  const sortir = (x: (typeof lignes)[number]) => ({
    nom: x.l.nom,
    lien: x.l.lien,
    ...(cles.length > 1 && x.moyenne != null ? { moyenne_des_criteres: sur5(x.moyenne) } : {}),
    notes: Object.fromEntries(x.detail.map((d) => [d.cle, d.note == null ? 'non noté' : `${sur5(d.note)} (${d.nb_avis} avis)`])),
  })

  const classes = trier(lignes.filter((x) => x.fiable))

  // Étiquettes et points faibles à côté des notes : un logiciel bien noté peut ne pas convenir
  // (maison de santé, Mac…), et le modèle ne va pas toujours ouvrir la fiche pour le voir.
  const idsClasses = classes.map((x) => x.l.id)
  const supabase = createPublicClient()
  const [posees, avisRedac] = idsClasses.length
    ? await Promise.all([
        toutesLesLignes((de, a) => supabase.from('solutions_tags').select('id_solution, id_tag').in('id_solution', idsClasses).order('id').range(de, a)),
        supabase.from('solutions').select('id, evaluation_redac_points_faibles').in('id', idsClasses).then(exiger),
      ])
    : [[], []]
  const contexte = (l: Logiciel) => ({
    etiquettes: posees.filter((t) => t.id_solution === l.id).flatMap((t) => c.etiquettes.find((e) => e.id === t.id_tag)?.libelle ?? []),
    points_faibles_selon_la_redaction: avisRedac.find((s) => s.id === l.id)?.evaluation_redac_points_faibles ?? undefined,
  })

  const fragiles = trier(lignes.filter((x) => !x.fiable && x.note_sur_au_moins_un_critere))
  const muets = lignes.filter((x) => !x.note_sur_au_moins_un_critere)
  return {
    categorie: cat.nom,
    criteres: cles.map((cle) => {
      const crit = criteres.find((x) => x.cle === cle)
      return { cle, question: crit ? crit.question || crit.nom : 'note globale' }
    }),
    classement: classes.map((x, i) => ({ rang: i + 1, ...sortir(x), ...contexte(x.l) })),
    trop_peu_d_avis_pour_classer: fragiles.map(sortir),
    sans_aucune_note_sur_ces_criteres: muets.map((x) => x.l.nom),
    seuil: `classement à partir de ${AVIS_MINIMUM} avis sur chaque critère demandé`,
  }
}

// ─── Recherche 2 : fiches ────────────────────────────────────────────────────

async function lireFiches(c: Catalogue, p: Record<string, unknown>) {
  const logiciels = liste(p.logiciels, 4).map((s) => trouverLogiciel(c, s))
  if (!logiciels.length) throw new ParametreInvalide('Indique au moins un logiciel.')
  const ids = logiciels.map((l) => l.id)
  const supabase = createPublicClient()
  const parCritere = new Map(c.criteres.map((x) => [x.id, x]))
  const [solutions, tags, resultats] = await Promise.all([
    supabase.from('solutions').select('id, description, pays_origine, evaluation_redac_avis, evaluation_redac_note, evaluation_redac_points_forts, evaluation_redac_points_faibles').in('id', ids).then(exiger),
    supabase.from('solutions_tags').select('id_solution, id_tag').in('id_solution', ids).then(exiger),
    toutesLesLignes((de, a) => supabase.from('resultats')
      .select('solution_id, critere_id, moyenne_utilisateurs_base5, nb_notes, note_redac_base5, avis_redac')
      .in('solution_id', ids).order('id').range(de, a)),
  ])

  return logiciels.map((l) => {
    const s = solutions.find((x) => x.id === l.id)
    const lignes = resultats.flatMap((r) => {
      const critere = r.solution_id === l.id && r.critere_id ? parCritere.get(r.critere_id) : undefined
      return critere ? [{ r, critere }] : []
    })
    const notes = (majeur: boolean) => Object.fromEntries(lignes
      .filter(({ r, critere }) => critere.majeur === majeur && Number(r.moyenne_utilisateurs_base5) > 0 && (r.nb_notes ?? 0) > 0)
      .sort((x, y) => Number(y.r.moyenne_utilisateurs_base5) - Number(x.r.moyenne_utilisateurs_base5))
      .map(({ r, critere }) => [critere.nom, `${sur5(Number(r.moyenne_utilisateurs_base5))} (${r.nb_notes} avis)`]))
    return {
      nom: l.nom,
      lien: l.lien,
      categorie: c.categories.find((x) => x.id === l.categorieId)?.nom,
      editeur: l.editeur,
      pays_origine: s?.pays_origine || undefined,
      description: s?.description ? texteBrut(s.description) : undefined,
      etiquettes: tags.filter((t) => t.id_solution === l.id).flatMap((t) => c.etiquettes.find((e) => e.id === t.id_tag)?.libelle ?? []),
      avis_des_medecins: {
        note_globale: l.note != null && l.nbAvis > 0 ? `${sur5(l.note)} (${l.nbAvis} avis)` : 'aucun avis',
        criteres_principaux: notes(true),
        criteres_detailles: notes(false),
      },
      avis_de_la_redaction: {
        note: s?.evaluation_redac_note != null ? sur5(Number(s.evaluation_redac_note)) : undefined,
        texte: s?.evaluation_redac_avis ? texteBrut(s.evaluation_redac_avis) : undefined,
        points_forts: s?.evaluation_redac_points_forts ?? undefined,
        points_faibles: s?.evaluation_redac_points_faibles ?? undefined,
        par_critere: lignes.filter(({ r, critere }) => critere.majeur && (r.avis_redac || r.note_redac_base5 != null)).map(({ r, critere }) => ({
          critere: critere.nom,
          note: r.note_redac_base5 != null ? sur5(Number(r.note_redac_base5)) : undefined,
          avis: r.avis_redac ? texteBrut(r.avis_redac) : undefined,
        })),
      },
    }
  })
}

// ─── Recherche 3 : commentaires des médecins ─────────────────────────────────

const COMMENTAIRES_MAX = 40

async function chercherCommentaires(c: Catalogue, p: Record<string, unknown>) {
  const slugs = liste(p.logiciels, 4)
  const cibles = slugs.length
    ? slugs.map((s) => trouverLogiciel(c, s))
    : c.logiciels.filter((l) => l.categorieId === trouverCategorie(c, p.categorie).id)
  const parId = new Map(cibles.map((l) => [l.id, l]))

  // `service_role` : la spécialité vient de `users`, fermée au public. Aucune autre colonne n'en est lue.
  const supabase = createServiceRoleClient()
  const lignes = await toutesLesLignes((de, a) => supabase
    .from('evaluations')
    .select('id, solution_id, moyenne_utilisateur, last_date_note, commentaire:scores->>commentaire, user:users(specialite)')
    .in('solution_id', [...parId.keys()])
    .eq('statut', 'publiee')
    .not('last_date_note', 'is', null)
    .order('last_date_note', { ascending: false }).order('id')
    .range(de, a))

  const commentes = lignes.flatMap((e) => {
    const commentaire = typeof e.commentaire === 'string' ? e.commentaire.trim() : ''
    const logiciel = e.solution_id ? parId.get(e.solution_id) : undefined
    if (!commentaire || !logiciel) return []
    return [{
      logiciel,
      note: e.moyenne_utilisateur != null ? Number(e.moyenne_utilisateur) : null,
      annee: (e.last_date_note ?? '').slice(0, 4),
      specialite: resolveSpecialite(e.user?.specialite || null) ?? undefined,
      commentaire,
    }]
  })

  // Début de mot : « plant » trouve « plante » et « plantages » ; un seul des mots suffit.
  const mots = liste(p.mots, 12).map(normaliser).filter((m) => m.length >= 2)
  const motifs = mots.map((m) => new RegExp(`(^|[^\\p{L}\\p{N}])${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u'))
  const trouves = commentes.filter((x) => {
    if (motifs.length && !motifs.some((re) => re.test(normaliser(x.commentaire)))) return false
    if (p.avis === 'negatifs') return x.note != null && x.note < 3
    if (p.avis === 'positifs') return x.note != null && x.note >= 4
    return true
  })

  const parLogiciel: Record<string, string> = {}
  for (const l of cibles) {
    const n = trouves.filter((x) => x.logiciel.id === l.id).length
    if (n) parLogiciel[l.nom] = `${n} sur ${commentes.filter((x) => x.logiciel.id === l.id).length} commentaires`
  }
  return {
    commentaires_trouves: trouves.length,
    commentaires_examines: commentes.length,
    repartition: parLogiciel,
    ...(trouves.length > COMMENTAIRES_MAX ? { attention: `Seuls les ${COMMENTAIRES_MAX} plus récents sont donnés ci-dessous.` } : {}),
    commentaires: trouves.slice(0, COMMENTAIRES_MAX).map((x) => ({
      logiciel: x.logiciel.nom,
      lien: x.logiciel.lien,
      note: x.note != null ? sur5(x.note) : undefined,
      annee: x.annee,
      specialite: x.specialite,
      commentaire: x.commentaire,
    })),
  }
}

// ─── Recherche 4 : articles du blog ──────────────────────────────────────────

async function lireArticles(c: Catalogue, p: Record<string, unknown>) {
  const slugs = liste(p.articles, 3)
  const connus = slugs.filter((s) => c.articles.some((a) => a.slug === s))
  if (!connus.length) throw new ParametreInvalide("Article inconnu : reprends l'identifiant du catalogue.")
  const lignes = exiger(await createPublicClient().from('articles').select('titre, slug, contenu, date_publication').eq('statut', 'publié').in('slug', connus))
  return lignes.map((a) => ({
    titre: a.titre,
    lien: `/blog/${a.slug}`,
    date: (a.date_publication ?? '').slice(0, 10),
    texte: texteBrut(a.contenu ?? ''),
  }))
}

// ─── Aiguillage ──────────────────────────────────────────────────────────────

export async function executerRecherche(c: Catalogue, nom: string, entree: unknown): Promise<unknown> {
  const p = (entree && typeof entree === 'object' ? entree : {}) as Record<string, unknown>
  switch (nom) {
    case 'classer_logiciels': return classerLogiciels(c, p)
    case 'lire_fiches': return lireFiches(c, p)
    case 'chercher_commentaires': return chercherCommentaires(c, p)
    case 'lire_articles': return lireArticles(c, p)
    default: throw new ParametreInvalide(`Recherche inconnue : ${nom}`)
  }
}
