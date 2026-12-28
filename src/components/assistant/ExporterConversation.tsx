'use client'

import { useState } from 'react'
import { FileDown, FileText } from 'lucide-react'
import Button from '@/components/ui/Button'
import { telechargerPdf, telechargerTexte } from '@/lib/assistant/export'
import type { ConversationGardee } from '@/lib/assistant/modeles'

/** Boutons « PDF » et « Texte » d'une conversation. */
export default function ExporterConversation({ conversation }: { conversation: ConversationGardee }) {
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(false)

  async function pdf() {
    setEnCours(true)
    setErreur(false)
    try {
      await telechargerPdf(conversation)
    } catch (e) {
      console.error('[assistant] PDF', e)
      setErreur(true)
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button type="button" variant="ghost" size="sm" loading={enCours} leftIcon={<FileDown className="w-3.5 h-3.5" />} onClick={pdf}>PDF</Button>
      <Button type="button" variant="ghost" size="sm" leftIcon={<FileText className="w-3.5 h-3.5" />} onClick={() => telechargerTexte(conversation)}>Texte</Button>
      {erreur && <span role="alert" className="text-xs text-red-600">Le PDF n’a pas pu être créé. Réessayez.</span>}
    </div>
  )
}
