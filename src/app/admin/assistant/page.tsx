export const dynamic = 'force-dynamic'

import AssistantEssai from '@/components/admin/AssistantEssai'
import AssistantInterrupteur from '@/components/admin/AssistantInterrupteur'
import { assistantToujoursAffiche, getAssistantActifEnBase } from '@/lib/db/settings'

export default async function AdminAssistantPage() {
  const actif = await getAssistantActifEnBase()
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy">Assistant</h1>
        <p className="text-sm text-gray-500 mt-1">
          La réponse s&apos;appuie sur les avis publiés et les articles du blog, et cherche sur le web les tarifs (site de
          l&apos;éditeur) et les règles officielles (ANS, Assurance Maladie, Légifrance).
        </p>
      </div>
      <div className="max-w-3xl mb-10">
        <AssistantInterrupteur initial={actif} toujoursAfficheIci={assistantToujoursAffiche()} />
      </div>
      <div className="mb-4">
        <h2 className="text-lg font-bold text-navy">Essayer</h2>
        <p className="text-sm text-gray-500 mt-1">
          Sans limite de questions, avec le choix du modèle et le coût de chaque réponse. Rien n&apos;est enregistré.
        </p>
      </div>
      <AssistantEssai />
    </div>
  )
}
