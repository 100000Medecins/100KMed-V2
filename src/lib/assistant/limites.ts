/**
 * Limites de l'assistant ouvert aux médecins : 5 questions par jour et 30 par mois (calendrier de
 * Paris). Une ligne par question dans `assistant_questions` : qui, quand, coût estimé. Le texte est
 * gardé ailleurs (`echanges.ts`) : supprimer une conversation ne rend pas les questions posées.
 */
import 'server-only'
import { createServiceRoleClient } from '@/lib/supabase/server'

export const QUESTIONS_PAR_JOUR = 5
export const QUESTIONS_PAR_MOIS = 30

const jourParis = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' })

/** Instant où commence, à Paris, le jour `AAAA-MM-JJ` (heure d'été ou d'hiver). */
function minuitParis(jour: string): Date {
  const ete = new Date(`${jour}T00:00:00+02:00`)
  return jourParis.format(ete) === jour ? ete : new Date(`${jour}T00:00:00+01:00`)
}

export type QuestionsRestantes = { jour: number; mois: number }

async function compter(userId: string): Promise<QuestionsRestantes> {
  const aujourdhui = jourParis.format(new Date())
  const debutJour = minuitParis(aujourdhui)
  const debutMois = minuitParis(`${aujourdhui.slice(0, 7)}-01`)
  const { data, error } = await createServiceRoleClient()
    .from('assistant_questions')
    .select('created_at')
    .eq('user_id', userId)
    .neq('statut', 'echec')
    .gte('created_at', debutMois.toISOString())
  if (error) throw new Error(`assistant_questions : ${error.message}`)
  const duJour = data.filter((q) => new Date(q.created_at) >= debutJour).length
  return { jour: QUESTIONS_PAR_JOUR - duJour, mois: QUESTIONS_PAR_MOIS - data.length }
}

const borner = (r: QuestionsRestantes): QuestionsRestantes => ({ jour: Math.max(0, r.jour), mois: Math.max(0, r.mois) })

export async function questionsRestantes(userId: string): Promise<QuestionsRestantes> {
  return borner(await compter(userId))
}

/**
 * Compte la question AVANT de la poser, puis vérifie : des envois simultanés ne peuvent pas
 * dépasser la limite. `id` absent : limite atteinte, rien n'est gardé.
 */
export async function reserverQuestion(userId: string): Promise<{ id: string | null; restantes: QuestionsRestantes }> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.from('assistant_questions').insert({ user_id: userId }).select('id').single()
  if (error) throw new Error(`assistant_questions : ${error.message}`)
  const restantes = await compter(userId)
  if (restantes.jour >= 0 && restantes.mois >= 0) return { id: data.id, restantes }
  const { error: erreurRetrait } = await supabase.from('assistant_questions').delete().eq('id', data.id)
  if (erreurRetrait) console.error('[assistant] réservation non retirée', erreurRetrait.message)
  return { id: null, restantes: borner(restantes) }
}

/** Fin de la question. En échec, elle n'est pas décomptée au médecin. */
export async function cloturerQuestion(
  id: string,
  fin: { statut: 'repondue'; cout_dollars: number; recherches_web: number } | { statut: 'echec' },
): Promise<void> {
  const { error } = await createServiceRoleClient().from('assistant_questions').update(fin).eq('id', id)
  if (error) console.error('[assistant] clôture impossible', error.message)
}
