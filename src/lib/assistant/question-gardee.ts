/**
 * Question écrite avant de pouvoir l'envoyer (connexion, évaluation à faire), retrouvée au retour.
 * Côté navigateur, 1 heure. localStorage et non sessionStorage : Pro Santé Connect passe par une
 * application mobile, qui peut revenir dans un autre onglet.
 */
import { QUESTION_MAX } from './modeles'

const CLE = 'assistant_question'
const DUREE_MS = 60 * 60 * 1000

/** Texte gardé, vide s'il n'y avait pas encore de question ; `null` si rien n'est en attente. */
function lire(): string | null {
  try {
    const garde = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { texte?: unknown; quand?: unknown } | null
    const recente = typeof garde?.quand === 'number' && Date.now() - garde.quand < DUREE_MS
    return recente && typeof garde?.texte === 'string' ? garde.texte.slice(0, QUESTION_MAX) : null
  } catch {
    return null
  }
}

export function garderQuestion(texte: string) {
  try {
    localStorage.setItem(CLE, JSON.stringify({ texte, quand: Date.now() }))
  } catch {
    // Stockage refusé : la question sera à réécrire.
  }
}

/** Le médecin est-il parti de l'assistant pour y revenir ? */
export const retourAttendu = () => lire() !== null

export function reprendreQuestion(): string {
  const texte = lire()
  try {
    localStorage.removeItem(CLE)
  } catch {
    // Stockage refusé : rien à effacer.
  }
  return texte ?? ''
}
