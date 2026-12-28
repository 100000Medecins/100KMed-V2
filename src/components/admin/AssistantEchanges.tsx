import { BulleReponse } from '@/components/assistant/Bulles'
import Card from '@/components/ui/Card'
import type { ConversationGardee } from '@/lib/assistant/modeles'

const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })

/** Dernières questions des médecins ; un clic ouvre la réponse donnée et les recherches faites. */
export default function AssistantEchanges({ conversations }: { conversations: ConversationGardee[] }) {
  if (!conversations.length) return <Card><p className="text-sm text-gray-500">Aucune question pour l&apos;instant.</p></Card>
  return (
    <div className="space-y-2">
      {conversations.flatMap((c) => c.echanges.map((e, i) => (
        <details key={`${c.id}-${i}`} className={`bg-white rounded-card shadow-card px-5 py-4 ${i > 0 ? 'ml-6' : ''}`}>
          <summary className="cursor-pointer text-sm text-navy break-words">
            {e.question}
            <span className="block mt-1 text-xs text-gray-500">{i > 0 ? 'Question de suivi' : jour(c.date)}</span>
          </summary>
          <div className="mt-3">
            <BulleReponse html={e.reponse} />
            <p className="mt-2 text-xs text-gray-500 break-words">Recherches : {JSON.stringify(e.recherches)}</p>
          </div>
        </details>
      )))}
    </div>
  )
}
