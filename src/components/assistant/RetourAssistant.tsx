'use client'

import { useSyncExternalStore } from 'react'
import { ArrowRight } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { retourAttendu } from '@/lib/assistant/question-gardee'

const sansAbonnement = () => () => {}

/** Pour le médecin parti de l'assistant donner son avis : le chemin du retour. */
export default function RetourAssistant() {
  const attendu = useSyncExternalStore(sansAbonnement, retourAttendu, () => false)
  if (!attendu) return null
  return (
    <Card padding="sm" className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-navy">Une fois votre avis donné ou mis à jour, l&apos;assistant vous est ouvert.</p>
      <Button size="sm" href="/assistant" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>Retourner à l&apos;assistant</Button>
    </Card>
  )
}
