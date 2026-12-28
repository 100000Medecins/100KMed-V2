'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Modal from '@/components/ui/Modal'
import type { ConversationGardee } from '@/lib/assistant/modeles'
import ExporterConversation from './ExporterConversation'

const VISIBLES = 5

const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })

/** Conversations passées du médecin : rouvrir (et poursuivre), exporter, supprimer. */
export default function Historique({ conversations, ouverte, bloque, onRouvrir, onSupprimee }: {
  conversations: ConversationGardee[]
  /** Conversation affichée au-dessus. */
  ouverte: string
  bloque: boolean
  onRouvrir: (c: ConversationGardee) => void
  onSupprimee: (id: string) => void
}) {
  const [toutes, setToutes] = useState(false)
  const [aSupprimer, setASupprimer] = useState<ConversationGardee | null>(null)
  const [suppression, setSuppression] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  if (!conversations.length) return null

  async function supprimer(id: string) {
    setSuppression(true)
    setErreur(null)
    const res = await fetch(`/api/assistant/historique?conversation=${id}`, { method: 'DELETE' }).catch(() => null)
    setSuppression(false)
    if (!res?.ok) return setErreur('Suppression impossible pour le moment. Réessayez.')
    setASupprimer(null)
    onSupprimee(id)
  }

  return (
    <section>
      <h2 className="text-lg font-bold text-navy mb-3">Mes conversations</h2>
      <ul className="space-y-2">
        {(toutes ? conversations : conversations.slice(0, VISIBLES)).map((c) => (
          <li key={c.id}>
            <Card padding="none" className="px-5 py-4">
              <button
                type="button"
                disabled={bloque || c.id === ouverte}
                onClick={() => onRouvrir(c)}
                className="block w-full text-left text-sm font-medium text-navy enabled:hover:text-accent-blue transition-colors line-clamp-2 break-words"
              >
                {c.echanges[0].question}
              </button>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-gray-500">
                  {jour(c.date)}
                  {c.echanges.length > 1 && ` · ${c.echanges.length} questions`}
                  {c.id === ouverte && ' · affichée ci-dessus'}
                </p>
                <div className="flex flex-wrap items-center gap-1">
                  <ExporterConversation conversation={c} />
                  <Button type="button" variant="ghost" size="sm" disabled={bloque} leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => { setErreur(null); setASupprimer(c) }}>
                    Supprimer
                  </Button>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {!toutes && conversations.length > VISIBLES && (
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setToutes(true)}>
          Tout afficher ({conversations.length})
        </Button>
      )}

      <Modal open={!!aSupprimer} onClose={() => setASupprimer(null)}>
        <Modal.Header icon={<Trash2 className="w-4 h-4" />} variant="danger">Supprimer cette conversation ?</Modal.Header>
        <Modal.Body>
          <p className="text-sm text-gray-600 break-words">« {aSupprimer?.echanges[0].question} » et sa réponse seront effacées définitivement.</p>
          {erreur && <p role="alert" className="mt-3 text-sm text-red-600">{erreur}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="ghost" size="md" onClick={() => setASupprimer(null)}>Annuler</Button>
          <Button type="button" variant="danger" size="md" loading={suppression} onClick={() => aSupprimer && supprimer(aSupprimer.id)}>Supprimer</Button>
        </Modal.Footer>
      </Modal>
    </section>
  )
}
