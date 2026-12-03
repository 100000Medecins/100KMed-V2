import { revalidatePath } from 'next/cache'
import { createServiceRoleClient } from '@/lib/supabase/server'

/**
 * Revalide la page publique `/editeur/[slug]` d'un éditeur et celles de son groupe
 * (`editeurs.parent_id`) :
 * - toujours sa **maison-mère**, dont la page reprend les solutions, les communautés,
 *   le nom et le logo de ses marques ;
 * - avec `marques: true`, ses **marques**, dont l'encadré « Fait partie du groupe »
 *   montre son nom et son logo — à demander quand la fiche de l'éditeur change
 *   (nom, logo, rattachement), inutile pour une solution ;
 * - `autresIds` : éditeurs à revalider en plus (ex. l'ancienne maison-mère quand
 *   le rattachement change).
 *
 * Appelé seulement sur des chemins rares (enregistrements admin et espace éditeur),
 * jamais sur celui des évaluations : `revalidatePath` ne fait que poser un marqueur,
 * le re-rendu est payé à la visite suivante.
 */
export async function revalidatePagesEditeurEtGroupe(
  editeurId: string | null | undefined,
  options: { marques?: boolean; autresIds?: (string | null | undefined)[] } = {},
  supabase: ReturnType<typeof createServiceRoleClient> = createServiceRoleClient()
): Promise<void> {
  if (!editeurId) return

  const { data: ed } = await supabase
    .from('editeurs')
    .select('slug, parent_id')
    .eq('id', editeurId)
    .maybeSingle()

  const autresIds = [ed?.parent_id, ...(options.autresIds ?? [])].filter(
    (id): id is string => !!id && id !== editeurId
  )
  const [autres, marques] = await Promise.all([
    autresIds.length > 0
      ? supabase.from('editeurs').select('slug').in('id', autresIds)
      : Promise.resolve({ data: [] as { slug: string }[] }),
    options.marques
      ? supabase.from('editeurs').select('slug').eq('parent_id', editeurId)
      : Promise.resolve({ data: [] as { slug: string }[] }),
  ])

  const slugs = new Set<string>()
  if (ed?.slug) slugs.add(ed.slug)
  for (const e of [...(autres.data ?? []), ...(marques.data ?? [])]) {
    if (e.slug) slugs.add(e.slug)
  }
  for (const slug of slugs) revalidatePath(`/editeur/${slug}`)
}
