'use server'

import { revalidatePath } from 'next/cache'
import { assertAdmin } from '@/lib/auth/admin-guard'
import { INFOS_MAX } from '@/lib/assistant/modeles'
import { CHEMINS_LEGAUX, publierTextesLegaux } from '@/lib/assistant/textes-legaux'
import { assistantToujoursAffiche, getAssistantDejaOuvert, setAppSetting } from '@/lib/db/settings'

/**
 * Ouvre ou ferme l'assistant sur le site en ligne. Refusé ailleurs : la base est commune, et les
 * pages en cache de la production ne seraient pas rafraîchies depuis un autre environnement.
 * À la première ouverture, les chartes et les CGU sont complétées d'abord ; sinon l'assistant reste fermé.
 */
export async function setAssistantActif(value: boolean): Promise<{ error?: string } | undefined> {
  await assertAdmin()
  if (assistantToujoursAffiche()) return { error: "À régler depuis l'admin du site en ligne." }
  try {
    if (value && !(await getAssistantDejaOuvert())) {
      const { error } = await publierTextesLegaux()
      if (error) return { error }
      CHEMINS_LEGAUX.forEach((chemin) => revalidatePath(chemin))
      revalidatePath('/admin/pages')
    }
    await setAppSetting('assistant_actif', value)
  } catch (e) {
    console.error('[assistant] réglage', e)
    return { error: 'Enregistrement impossible.' }
  }
  revalidatePath('/admin/assistant')
  revalidatePath('/assistant')
  revalidatePath('/solutions/[idCategorie]', 'page') // lien en haut des pages de catégorie
}

/** Informations que l'assistant doit connaître. Communes à tous les environnements : aucune page en cache n'en dépend. */
export async function setAssistantInfos(texte: string): Promise<{ error?: string } | undefined> {
  await assertAdmin()
  if (typeof texte !== 'string' || texte.length > INFOS_MAX) return { error: `Texte trop long (${INFOS_MAX} caractères au plus).` }
  try {
    await setAppSetting('assistant_infos', texte.trim())
  } catch (e) {
    console.error('[assistant] informations', e)
    return { error: 'Enregistrement impossible.' }
  }
  revalidatePath('/admin/assistant')
}
