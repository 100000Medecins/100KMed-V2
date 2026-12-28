export const dynamic = 'force-dynamic'

import AssistantEchanges from '@/components/admin/AssistantEchanges'
import AssistantEssai from '@/components/admin/AssistantEssai'
import AssistantInfos from '@/components/admin/AssistantInfos'
import AssistantInterrupteur from '@/components/admin/AssistantInterrupteur'
import Card from '@/components/ui/Card'
import { dernieresConversations } from '@/lib/assistant/echanges'
import { assistantToujoursAffiche, getAssistantActifEnBase, getAssistantInfos } from '@/lib/db/settings'

export default async function AdminAssistantPage() {
  const [actif, infos, conversations] = await Promise.all([
    getAssistantActifEnBase(),
    getAssistantInfos(),
    dernieresConversations(100).catch((e: unknown) => { console.error('[admin/assistant]', e); return null }),
  ])
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy">Assistant</h1>
        <p className="text-sm text-gray-500 mt-1">
          La réponse s&apos;appuie sur les avis publiés et les articles du blog, et cherche sur le web les tarifs (site de
          l&apos;éditeur) et les règles officielles (ANS, Assurance Maladie, Légifrance).
        </p>
      </div>
      <div className="max-w-3xl mb-10 space-y-6">
        <AssistantInterrupteur initial={actif} toujoursAfficheIci={assistantToujoursAffiche()} />
        <AssistantInfos initial={infos} />
      </div>
      <div className="mb-4">
        <h2 className="text-lg font-bold text-navy">Essayer</h2>
        <p className="text-sm text-gray-500 mt-1">
          Sans limite de questions, avec le choix du modèle et le coût de chaque réponse. Rien n&apos;est enregistré.
        </p>
      </div>
      <AssistantEssai />
      <div className="max-w-3xl mt-10">
        <h2 className="text-lg font-bold text-navy">Questions des médecins</h2>
        <p className="text-sm text-gray-500 mt-1 mb-4">Les 100 dernières, sans le nom du médecin, gardées 12 mois.</p>
        {conversations
          ? <AssistantEchanges conversations={conversations} />
          : <Card><p className="text-sm text-red-600">Lecture impossible : la table assistant_echanges est-elle à jour ?</p></Card>}
      </div>
    </div>
  )
}
