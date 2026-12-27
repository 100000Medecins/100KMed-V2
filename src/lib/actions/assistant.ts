'use server'

import { revalidatePath } from 'next/cache'
import { assertAdmin } from '@/lib/auth/admin-guard'
import { assistantToujoursAffiche, setAppSetting } from '@/lib/db/settings'

/**
 * Ouvre ou ferme l'assistant sur le site en ligne. Refusé ailleurs : la base est commune, et les
 * pages en cache de la production ne seraient pas rafraîchies depuis un autre environnement.
 */
export async function setAssistantActif(value: boolean): Promise<{ error?: string } | undefined> {
  await assertAdmin()
  if (assistantToujoursAffiche()) return { error: "À régler depuis l'admin du site en ligne." }
  try {
    await setAppSetting('assistant_actif', value)
  } catch (e) {
    console.error('[assistant] réglage', e)
    return { error: 'Enregistrement impossible.' }
  }
  revalidatePath('/admin/assistant')
  revalidatePath('/assistant')
  revalidatePath('/solutions/[idCategorie]', 'page') // lien en haut des pages de catégorie
}
