import 'server-only'
import { createServerClient, createServiceRoleClient } from '@/lib/supabase/server'
import type { DernierAvis } from './modeles'

/** Qui appelle ? `medecin` : compte actif avec RPPS, première condition pour poser des questions. */
export async function lireAcces(): Promise<{ userId: string; medecin: boolean } | null> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await createServiceRoleClient().from('users').select('rpps, is_actif').eq('id', user.id).maybeSingle()
  if (error) throw new Error(`users : ${error.message}`)
  return { userId: user.id, medecin: !!data?.rpps && data.is_actif !== false }
}

/** Même durée que la demande de reconfirmation (« Mes évaluations », emails de relance). */
const AVIS_RECENT_MS = 365 * 24 * 60 * 60 * 1000

/**
 * Seconde condition : un avis publié, modifié ou reconfirmé depuis moins d'un an, quel que soit le
 * logiciel. `last_date_note` porte la plus récente de ces dates. `null` : aucun avis publié.
 */
export async function dernierAvis(userId: string): Promise<DernierAvis | null> {
  const { data, error } = await createServiceRoleClient()
    .from('evaluations')
    .select('solution_id, last_date_note, solution:solutions!inner(nom)')
    .eq('user_id', userId)
    .eq('statut', 'publiee')
    .not('moyenne_utilisateur', 'is', null)
    .not('last_date_note', 'is', null)
    .order('last_date_note', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`evaluations : ${error.message}`)
  if (!data?.solution_id || !data.last_date_note) return null
  return {
    solutionId: data.solution_id,
    logiciel: data.solution.nom,
    date: data.last_date_note,
    recent: Date.now() - new Date(data.last_date_note).getTime() < AVIS_RECENT_MS,
  }
}
