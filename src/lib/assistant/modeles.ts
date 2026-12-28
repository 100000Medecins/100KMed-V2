/**
 * Modèles proposés dans la version d'essai de l'assistant (admin), pour comparer qualité, délai et
 * coût. Sans dépendance serveur : lu aussi par la page.
 *
 * Prix en dollars par million de tokens (tarif public d'Anthropic, relevé en décembre 2026). Ils ne
 * servent qu'à l'estimation affichée : la facture fait foi.
 */
export const MODELES_ASSISTANT = [
  { id: 'claude-opus-5-6', nom: 'Opus 5.6 (le plus capable)', entree: 4, sortie: 20, lectureCache: 0.2 },
  { id: 'claude-sonnet-5-6', nom: 'Sonnet 5.6 (intermédiaire)', entree: 2, sortie: 10, lectureCache: 0.1 },
  // Au-delà de 100 000 tokens par appel, Haiku 5.5 passe à 0,50 / 2,50 : l'assistant reste bien en dessous.
  { id: 'claude-haiku-5-5', nom: 'Haiku 5.5 (le moins cher)', entree: 0.1, sortie: 0.5, lectureCache: 0.01 },
] as const

export type ModeleAssistant = (typeof MODELES_ASSISTANT)[number]['id']

export const MODELE_ASSISTANT_DEFAUT: ModeleAssistant = 'claude-sonnet-5-6'

export function estModeleAssistant(v: unknown): v is ModeleAssistant {
  return MODELES_ASSISTANT.some((m) => m.id === v)
}

export type ConsommationAssistant = { entree: number; ecritureCache: number; lectureCache: number; sortie: number; recherchesWeb: number }

/** 10 dollars les 1 000 recherches web. */
const PRIX_RECHERCHE_WEB = 0.01

/** Coût estimé en dollars (l'écriture du cache est facturée 1,25 fois l'entrée). */
export function coutEstime(modele: ModeleAssistant, c: ConsommationAssistant): number {
  const m = MODELES_ASSISTANT.find((x) => x.id === modele)!
  return (c.entree * m.entree + c.ecritureCache * m.entree * 1.25 + c.lectureCache * m.lectureCache + c.sortie * m.sortie) / 1e6 + c.recherchesWeb * PRIX_RECHERCHE_WEB
}

export const QUESTION_MAX = 1000
/** Taille des informations saisies dans l'admin, relues à chaque question. */
export const INFOS_MAX = 4000
/** Échanges précédents renvoyés au modèle pour les questions de suivi. */
export const ECHANGES_MAX = 6

/** Dernier avis publié d'un médecin. `recent` : il ouvre l'accès à l'assistant. */
export type DernierAvis = { solutionId: string; logiciel: string; date: string; recent: boolean }

export type EchangeAssistant = { question: string; reponse: string }

/** Conversation enregistrée, échanges dans l'ordre. `date` : celle de la première question. */
export type ConversationGardee = { id: string; date: string; echanges: (EchangeAssistant & { recherches?: unknown })[] }
