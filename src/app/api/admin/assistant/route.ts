import { NextResponse } from 'next/server'
import { repondreAssistant } from '@/lib/ai/assistant'
import { estAdmin } from '@/lib/auth/admin-guard'
import { estModeleAssistant } from '@/lib/assistant/modeles'
import { lireDemande } from '@/lib/assistant/requete'

/** Plusieurs recherches et appels au modèle peuvent s'enchaîner pour une question. */
export const maxDuration = 300

/** Assistant sur les logiciels, version d'essai : admin complet seulement. Rien n'est enregistré. */
export async function POST(req: Request) {
  if (!(await estAdmin())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }
  const corps = await req.json().catch(() => null)
  const demande = lireDemande(corps)
  if ('error' in demande) return NextResponse.json(demande, { status: 400 })
  if (!estModeleAssistant(corps?.modele)) return NextResponse.json({ error: 'Requête invalide' }, { status: 400 })

  const resultat = await repondreAssistant({ ...demande, modele: corps.modele })
  if (!resultat.ok) return NextResponse.json({ error: resultat.error }, { status: 422 })
  return NextResponse.json(resultat)
}
