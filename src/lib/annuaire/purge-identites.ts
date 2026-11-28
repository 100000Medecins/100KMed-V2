import type { createServiceRoleClient } from '@/lib/supabase/server'

/** Durée annoncée dans la charte de l'annuaire (décision de David du 2026-11-28) */
export const MOIS_IDENTITE_PSC = 36

/** Taille des lots (liste de RPPS dans l'adresse de la requête) */
const LOT = 200

/** Date d'il y a `mois` mois, au format ISO */
export function ilYA(mois: number): string {
  const d = new Date()
  d.setMonth(d.getMonth() - mois)
  return d.toISOString()
}

/**
 * Efface les identités PSC d'un professionnel qui n'a ni compte sur le site ni fiche d'annuaire
 * (par exemple une infirmière qui consulte l'annuaire depuis l'application sans publier), sans
 * connexion PSC depuis 36 mois. Celles liées à un compte suivent le compte (clé étrangère en
 * cascade) ; celles qui portent une fiche suivent les règles de la fiche. L'effacement emporte, en
 * cascade, leurs lignes du journal des affichages ; une proposition de compétence encore en
 * attente perd son auteur. 1 000 candidates au plus par passage : le reste part au suivant.
 *
 * Rend le nombre d'identités effacées, ou le message d'erreur.
 */
export async function purgerIdentitesSansCompteNiFiche(
  supabase: ReturnType<typeof createServiceRoleClient>,
  limite: string = ilYA(MOIS_IDENTITE_PSC),
): Promise<number | string> {
  const { data: candidates, error } = await supabase
    .from('identites_psc')
    .select('rpps')
    .is('user_id', null)
    .lt('derniere_connexion_psc', limite)
    .limit(1000)
  if (error) return `erreur : ${error.message}`
  if (!candidates.length) return 0

  const rpps = candidates.map((c) => c.rpps)
  const avecFiche = new Set<string>()
  for (let i = 0; i < rpps.length; i += LOT) {
    const { data: fiches, error: errFiches } = await supabase
      .from('fiches_annuaire')
      .select('rpps')
      .in('rpps', rpps.slice(i, i + LOT))
    if (errFiches) return `erreur : ${errFiches.message}`
    for (const f of fiches) avecFiche.add(f.rpps)
  }

  const aEffacer = rpps.filter((r) => !avecFiche.has(r))
  let total = 0
  for (let i = 0; i < aEffacer.length; i += LOT) {
    // Conditions reprises dans la suppression : une identité rattachée ou reconnectée entre-temps reste
    const { count, error: errSuppr } = await supabase
      .from('identites_psc')
      .delete({ count: 'exact' })
      .in('rpps', aEffacer.slice(i, i + LOT))
      .is('user_id', null)
      .lt('derniere_connexion_psc', limite)
    if (errSuppr) return `erreur : ${errSuppr.message}`
    total += count ?? 0
  }
  return total
}
