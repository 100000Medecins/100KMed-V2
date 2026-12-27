import { NextResponse } from 'next/server'
import { repondreAssistant } from '@/lib/ai/assistant'
import { estAdmin } from '@/lib/auth/admin-guard'
import { ECHANGES_MAX, QUESTION_MAX, estModeleAssistant, type EchangeAssistant } from '@/lib/assistant/modeles'

/** Plusieurs recherches et appels au modèle peuvent s'enchaîner pour une question. */
export const maxDuration = 300

const estEchange = (e: unknown): e is EchangeAssistant =>
  !!e && typeof e === 'object'
  && typeof (e as EchangeAssistant).question === 'string' && !!(e as EchangeAssistant).question.trim()
  && typeof (e as EchangeAssistant).reponse === 'string' && !!(e as EchangeAssistant).reponse.trim()

/** Assistant sur les logiciels, version d'essai : admin complet seulement. Rien n'est enregistré. */
export async function POST(req: Request) {
  if (!(await estAdmin())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }
  const corps = await req.json().catch(() => null)
  const question = typeof corps?.question === 'string' ? corps.question.trim() : ''
  if (!question || !estModeleAssistant(corps?.modele)) {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 })
  }
  if (question.length > QUESTION_MAX) {
    return NextResponse.json({ error: `Question trop longue (${QUESTION_MAX} caractères au plus).` }, { status: 400 })
  }
  const recus: unknown[] = Array.isArray(corps.echanges) ? corps.echanges : []
  const echanges = recus.filter(estEchange).slice(-ECHANGES_MAX).map(({ question, reponse }) => ({ question, reponse }))

  const resultat = await repondreAssistant({ question, echanges, modele: corps.modele })
  if (!resultat.ok) return NextResponse.json({ error: resultat.error }, { status: 422 })
  return NextResponse.json(resultat)
}
