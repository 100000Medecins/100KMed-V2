/**
 * Tailles d'article de la rédaction par IA, compte de mots et cibles de réécriture.
 *
 * Module neutre (ni `'use server'`, ni SDK Anthropic) : importable par les
 * composants client (formulaire d'article, propositions de sujets) comme par le
 * serveur. `src/lib/ai/article.ts` importe le SDK : un composant client qui y
 * prendrait ces constantes l'embarquerait dans le navigateur.
 */

export type LongueurArticle = 'breve' | 'article' | 'dossier'

export const LONGUEURS_ARTICLE: { value: LongueurArticle; label: string; hint: string }[] = [
  { value: 'breve', label: 'Brève', hint: '~400 mots' },
  { value: 'article', label: 'Article', hint: '~800 mots' },
  { value: 'dossier', label: 'Dossier', hint: '~1500 mots' },
]

/** Contrôle d'une valeur reçue du navigateur (action serveur, paramètre d'URL). */
export function estLongueurArticle(v: unknown): v is LongueurArticle {
  return LONGUEURS_ARTICLE.some((l) => l.value === v)
}

/** Nombre de mots du texte visible d'un contenu HTML (approximatif : « l'article » compte pour un). */
export function compterMots(html: string): number {
  const texte = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, 'x')
  return texte.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length
}

export type SensReecriture = 'plus_court' | 'plus_long'

export function estSensReecriture(v: unknown): v is SensReecriture {
  return v === 'plus_court' || v === 'plus_long'
}

/** Bornes de la réécriture : en dessous, il n'y a pas de quoi raccourcir ; au-delà, l'article devient un livre. */
export const REECRITURE_MOTS = {
  minPlusCourt: 250,
  minPlusLong: 50,
  maxPlusLong: 3000,
  /** Plancher de la version courte. */
  plancher: 150,
} as const

/** Raison d'indisponibilité d'un sens de réécriture pour ce nombre de mots, ou `null` s'il est possible. */
export function reecritureIndisponible(mots: number, sens: SensReecriture): string | null {
  if (sens === 'plus_court' && mots < REECRITURE_MOTS.minPlusCourt) {
    return `Texte trop court pour être raccourci (moins de ${REECRITURE_MOTS.minPlusCourt} mots).`
  }
  if (sens === 'plus_long' && mots < REECRITURE_MOTS.minPlusLong) {
    return `Texte trop court pour servir de base (moins de ${REECRITURE_MOTS.minPlusLong} mots).`
  }
  if (sens === 'plus_long' && mots >= REECRITURE_MOTS.maxPlusLong) {
    return `Texte déjà long (${REECRITURE_MOTS.maxPlusLong} mots ou plus).`
  }
  return null
}

/** Longueur visée : environ 40 % de moins, ou 50 % de plus, dans les bornes. */
export function cibleReecriture(mots: number, sens: SensReecriture): number {
  const brute = sens === 'plus_court' ? mots * 0.6 : mots * 1.5
  const bornee = sens === 'plus_court'
    ? Math.max(REECRITURE_MOTS.plancher, brute)
    : Math.min(REECRITURE_MOTS.maxPlusLong, brute)
  return Math.round(bornee / 10) * 10
}
