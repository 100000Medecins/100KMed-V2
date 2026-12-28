import { ECHANGES_MAX, QUESTION_MAX, type EchangeAssistant } from './modeles'

/** Une réponse de l'assistant fait 120 mots : au-delà de cette taille, l'échange reçu n'en est pas une. */
const REPONSE_MAX = 6000

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export const estUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

function estEchange(e: unknown): e is EchangeAssistant {
  if (!e || typeof e !== 'object') return false
  const { question, reponse } = e as Partial<EchangeAssistant>
  return typeof question === 'string' && !!question.trim() && question.length <= QUESTION_MAX
    && typeof reponse === 'string' && !!reponse.trim() && reponse.length <= REPONSE_MAX
}

/** Question et échanges précédents envoyés par la page (admin ou médecins), tailles bornées : tout est facturé. */
export function lireDemande(corps: unknown): { question: string; echanges: EchangeAssistant[] } | { error: string } {
  const { question: q, echanges: e } = (corps ?? {}) as { question?: unknown; echanges?: unknown }
  const question = typeof q === 'string' ? q.trim() : ''
  if (!question) return { error: 'Requête invalide' }
  if (question.length > QUESTION_MAX) return { error: `Question trop longue (${QUESTION_MAX} caractères au plus).` }
  const recus: unknown[] = Array.isArray(e) ? e : []
  return {
    question,
    echanges: recus.filter(estEchange).slice(-ECHANGES_MAX).map(({ question, reponse }) => ({ question, reponse })),
  }
}
