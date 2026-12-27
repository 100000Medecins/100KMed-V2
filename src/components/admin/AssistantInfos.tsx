'use client'

import { useState, useTransition } from 'react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Field from '@/components/ui/Field'
import Textarea from '@/components/ui/Textarea'
import { setAssistantInfos } from '@/lib/actions/assistant'
import { INFOS_MAX } from '@/lib/assistant/modeles'

/** Ce que le site ne dit pas et que l'assistant doit savoir : offre d'un éditeur, label en cours… */
export default function AssistantInfos({ initial }: { initial: string }) {
  const [texte, setTexte] = useState(initial)
  const [enregistre, setEnregistre] = useState(initial)
  const [erreur, setErreur] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function enregistrer() {
    setErreur(null)
    startTransition(async () => {
      const res = await setAssistantInfos(texte)
      if (res?.error) setErreur(res.error)
      else setEnregistre(texte)
    })
  }

  return (
    <Card padding="lg">
      <Field
        label="Informations à connaître"
        hint="Une par ligne, avec sa date. L'assistant les utilise quand elles répondent à la question. Elles peuvent être citées aux médecins : rien de confidentiel."
        error={erreur ?? undefined}
      >
        <Textarea rows={6} maxLength={INFOS_MAX} value={texte} onChange={(e) => setTexte(e.target.value)} />
      </Field>
      <div className="mt-3 flex items-center justify-end gap-3">
        {texte === enregistre && enregistre !== initial && <span className="text-xs text-gray-500">Enregistré</span>}
        <Button type="button" size="md" loading={pending} disabled={texte === enregistre} onClick={enregistrer}>Enregistrer</Button>
      </div>
    </Card>
  )
}
