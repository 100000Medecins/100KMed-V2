import { BulleReponse } from '@/components/assistant/Bulles'
import Card from '@/components/ui/Card'
import type { EchangeGarde } from '@/lib/assistant/echanges'

const jourLong = (jour: string) =>
  new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

/** Dernières questions des médecins ; un clic ouvre la réponse donnée et les recherches faites. */
export default function AssistantEchanges({ echanges }: { echanges: EchangeGarde[] }) {
  if (!echanges.length) return <Card><p className="text-sm text-gray-500">Aucune question pour l&apos;instant.</p></Card>
  return (
    <div className="space-y-2">
      {echanges.map((e) => (
        <details key={e.id} className={`bg-white rounded-card shadow-card px-5 py-4 ${e.rang > 1 ? 'ml-6' : ''}`}>
          <summary className="cursor-pointer text-sm text-navy break-words">
            {e.question}
            <span className="block mt-1 text-xs text-gray-500">{jourLong(e.jour)}{e.rang > 1 && ' · question de suivi'}</span>
          </summary>
          <div className="mt-3">
            <BulleReponse html={e.reponse} />
            <p className="mt-2 text-xs text-gray-500 break-words">Recherches : {JSON.stringify(e.recherches)}</p>
          </div>
        </details>
      ))}
    </div>
  )
}
