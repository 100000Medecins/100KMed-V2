/**
 * Questions des médecins et réponses données : l'historique de chacun, et de quoi améliorer
 * l'assistant. L'admin les lit sans savoir de qui elles viennent (`dernieresConversations` ne lit
 * pas `user_id`). Un compte supprimé emporte les siennes.
 */
import 'server-only'
import { createServiceRoleClient } from '@/lib/supabase/server'
import type { ConversationGardee } from '@/lib/assistant/modeles'
import type { Json } from '@/types/database'

/** Durée annoncée aux médecins sur la page de l'assistant. */
const MOIS_GARDES = 12

function limite(): string {
  const d = new Date()
  d.setMonth(d.getMonth() - MOIS_GARDES)
  return d.toISOString()
}

type Ligne = { conversation: string; created_at: string; question: string; reponse: string; recherches?: Json }

/** Des lignes, les plus récentes d'abord, aux conversations dans le même ordre, chacune du début à la fin. */
function grouper(lignes: Ligne[]): ConversationGardee[] {
  const parId = new Map<string, ConversationGardee>()
  for (const { conversation: id, created_at: date, ...echange } of lignes) {
    const c = parId.get(id)
    if (c) {
      c.echanges.unshift(echange)
      c.date = date
    } else parId.set(id, { id, date, echanges: [echange] })
  }
  return [...parId.values()]
}

/** Ne lève jamais : la réponse du médecin passe avant l'enregistrement. */
export async function garderEchange(e: { user_id: string; conversation: string; question: string; reponse: string; recherches: Json }): Promise<void> {
  const supabase = createServiceRoleClient()
  const [ajout, purge] = await Promise.all([
    supabase.from('assistant_echanges').insert(e),
    supabase.from('assistant_echanges').delete().lt('created_at', limite()),
  ])
  const erreur = ajout.error ?? purge.error
  if (erreur) console.error('[assistant] échange non gardé', erreur.message)
}

/** Historique d'un médecin (30 questions par mois sur 12 mois : loin des 1 000 lignes). */
export async function conversationsDuMedecin(userId: string): Promise<ConversationGardee[]> {
  const { data, error } = await createServiceRoleClient()
    .from('assistant_echanges')
    .select('conversation, created_at, question, reponse')
    .eq('user_id', userId)
    .gte('created_at', limite())
    .order('created_at', { ascending: false })
  if (error) throw new Error(`assistant_echanges : ${error.message}`)
  return grouper(data)
}

export async function supprimerConversation(userId: string, conversation: string): Promise<void> {
  const { error } = await createServiceRoleClient()
    .from('assistant_echanges').delete().eq('user_id', userId).eq('conversation', conversation)
  if (error) throw new Error(`assistant_echanges : ${error.message}`)
}

/** Pour l'admin : les derniers échanges, sans leur auteur. */
export async function dernieresConversations(nombre: number): Promise<ConversationGardee[]> {
  const { data, error } = await createServiceRoleClient()
    .from('assistant_echanges')
    .select('conversation, created_at, question, reponse, recherches')
    .order('created_at', { ascending: false })
    .limit(nombre)
  if (error) throw new Error(`assistant_echanges : ${error.message}`)
  return grouper(data)
}
