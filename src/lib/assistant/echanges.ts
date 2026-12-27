/**
 * Questions des médecins et réponses données, gardées pour améliorer l'assistant. Table à part de
 * `assistant_questions` (les limites) : aucun lien avec le médecin, le jour sans l'heure.
 */
import 'server-only'
import { createServiceRoleClient } from '@/lib/supabase/server'
import type { Json } from '@/types/database'

/** Durée annoncée aux médecins sur la page de l'assistant. */
const MOIS_GARDES = 12

export type EchangeGarde = { id: string; jour: string; conversation: string | null; rang: number; question: string; reponse: string; recherches: Json }

/** Ne lève jamais : la réponse du médecin passe avant l'enregistrement. */
export async function garderEchange(e: { conversation: string | null; rang: number; question: string; reponse: string; recherches: Json }): Promise<void> {
  const supabase = createServiceRoleClient()
  const limite = new Date()
  limite.setMonth(limite.getMonth() - MOIS_GARDES)
  const [ajout, purge] = await Promise.all([
    supabase.from('assistant_echanges').insert(e),
    supabase.from('assistant_echanges').delete().lt('jour', limite.toISOString().slice(0, 10)),
  ])
  const erreur = ajout.error ?? purge.error
  if (erreur) console.error('[assistant] échange non gardé', erreur.message)
}

export async function derniersEchanges(nombre: number): Promise<EchangeGarde[]> {
  const { data, error } = await createServiceRoleClient()
    .from('assistant_echanges')
    .select('id, jour, conversation, rang, question, reponse, recherches')
    .order('jour', { ascending: false }).order('conversation').order('rang')
    .limit(nombre)
  if (error) throw new Error(`assistant_echanges : ${error.message}`)
  return data
}
