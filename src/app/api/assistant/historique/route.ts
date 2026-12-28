import { NextResponse } from 'next/server'
import { lireAcces } from '@/lib/assistant/acces'
import { conversationsDuMedecin, supprimerConversation } from '@/lib/assistant/echanges'
import { estUuid } from '@/lib/assistant/requete'

/**
 * Historique du médecin connecté : le lire, en supprimer une conversation. Ne dépend pas de
 * l'interrupteur : assistant fermé, chacun peut encore supprimer ce qu'il a écrit.
 */
const erreur = (status: number, error: string) => NextResponse.json({ error }, { status })

export async function GET() {
  try {
    const acces = await lireAcces()
    if (!acces) return erreur(401, 'Connectez-vous.')
    return NextResponse.json({ conversations: await conversationsDuMedecin(acces.userId) })
  } catch (e) {
    console.error('[api:assistant/historique]', e)
    return erreur(503, 'Historique momentanément indisponible.')
  }
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get('conversation')
  if (!estUuid(id)) return erreur(400, 'Requête invalide')
  try {
    const acces = await lireAcces()
    if (!acces) return erreur(401, 'Connectez-vous.')
    await supprimerConversation(acces.userId, id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[api:assistant/historique]', e)
    return erreur(503, 'Suppression impossible pour le moment. Réessayez.')
  }
}
