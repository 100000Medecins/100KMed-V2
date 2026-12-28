import { NextResponse } from 'next/server'
import { repondreAssistant } from '@/lib/ai/assistant'
import { lireAcces } from '@/lib/assistant/acces'
import { garderEchange } from '@/lib/assistant/echanges'
import { cloturerQuestion, questionsRestantes, reserverQuestion, QUESTIONS_PAR_JOUR, QUESTIONS_PAR_MOIS } from '@/lib/assistant/limites'
import { MODELE_ASSISTANT_DEFAUT } from '@/lib/assistant/modeles'
import { estUuid, lireDemande } from '@/lib/assistant/requete'
import { getAssistantActif } from '@/lib/db/settings'
import type { Json } from '@/types/database'

/**
 * Assistant sur les logiciels, ouvert aux médecins : compte avec RPPS, limites par jour et par mois,
 * et interrupteur de l'admin (`assistant_actif`).
 */
export const maxDuration = 300

const INDISPONIBLE = "L'assistant est momentanément indisponible. Réessayez dans quelques minutes."

const refus = (status: number, code: string, error: string) => NextResponse.json({ code, error }, { status })

/** État affiché par la page : connecté ou non, médecin identifié, questions restantes. */
export async function GET() {
  if (!(await getAssistantActif())) return refus(404, 'ferme', "L'assistant n'est pas ouvert.")
  try {
    const acces = await lireAcces()
    if (!acces) return NextResponse.json({ connecte: false })
    if (!acces.medecin) return NextResponse.json({ connecte: true, medecin: false })
    return NextResponse.json({ connecte: true, medecin: true, restantes: await questionsRestantes(acces.userId) })
  } catch (e) {
    console.error('[api:assistant]', e)
    return refus(503, 'indisponible', INDISPONIBLE)
  }
}

export async function POST(req: Request) {
  if (!(await getAssistantActif())) return refus(404, 'ferme', "L'assistant n'est pas ouvert.")
  // Sans sa clé à part, la dépense ne serait pas plafonnée : jamais en production.
  if (process.env.VERCEL_ENV === 'production' && !process.env.ANTHROPIC_API_KEY_ASSISTANT) {
    console.error('[api:assistant] ANTHROPIC_API_KEY_ASSISTANT manquante')
    return refus(503, 'indisponible', INDISPONIBLE)
  }
  const corps = await req.json().catch(() => null)
  const demande = lireDemande(corps)
  if ('error' in demande) return refus(400, 'invalide', demande.error)

  let userId: string
  let reservation: Awaited<ReturnType<typeof reserverQuestion>>
  try {
    const acces = await lireAcces()
    if (!acces) return refus(401, 'connexion', 'Connectez-vous pour poser votre question.')
    if (!acces.medecin) return refus(403, 'rpps', "L'assistant est réservé aux médecins identifiés par Pro Santé Connect.")
    userId = acces.userId
    reservation = await reserverQuestion(userId)
  } catch (e) {
    console.error('[api:assistant]', e)
    return refus(503, 'indisponible', INDISPONIBLE)
  }
  const { id, restantes } = reservation
  if (!id) {
    return refus(429, 'limite', restantes.mois === 0
      ? `Vous avez posé vos ${QUESTIONS_PAR_MOIS} questions du mois. L'assistant vous répondra de nouveau le 1er du mois prochain.`
      : `Vous avez posé vos ${QUESTIONS_PAR_JOUR} questions du jour. Revenez demain.`)
  }

  const r = await repondreAssistant({ ...demande, modele: MODELE_ASSISTANT_DEFAUT })
    .catch((e: unknown) => {
      console.error('[api:assistant]', e)
      return { ok: false as const, cause: 'technique' as const, error: '' }
    })
  if (!r.ok) {
    await cloturerQuestion(id, { statut: 'echec' })
    if (r.cause === 'question') return refus(422, 'question', r.error)
    if (r.cause === 'plafond') return refus(503, 'plafond', "L'assistant a atteint son budget du mois. Il sera de retour au début du mois prochain.")
    return refus(503, 'indisponible', INDISPONIBLE)
  }
  await Promise.all([
    cloturerQuestion(id, {
      statut: 'repondue',
      cout_dollars: Math.round(r.coutDollars * 1e4) / 1e4,
      recherches_web: r.consommation.recherchesWeb,
    }),
    garderEchange({
      user_id: userId,
      conversation: estUuid(corps?.conversation) ? corps.conversation : crypto.randomUUID(),
      question: demande.question,
      reponse: r.reponse,
      recherches: r.recherches as Json,
    }),
  ])
  return NextResponse.json({ reponse: r.reponse, restantes })
}
