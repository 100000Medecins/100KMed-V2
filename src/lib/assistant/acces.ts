import 'server-only'
import { createServerClient, createServiceRoleClient } from '@/lib/supabase/server'

/** Qui appelle ? `medecin` : compte actif avec RPPS, seul autorisé à poser des questions. */
export async function lireAcces(): Promise<{ userId: string; medecin: boolean } | null> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await createServiceRoleClient().from('users').select('rpps, is_actif').eq('id', user.id).maybeSingle()
  if (error) throw new Error(`users : ${error.message}`)
  return { userId: user.id, medecin: !!data?.rpps && data.is_actif !== false }
}
