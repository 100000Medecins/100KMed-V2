'use client'

import { useState } from 'react'
import { RotateCcw, Send } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { sanitizeHtml } from '@/lib/sanitize'
import {
  ECHANGES_MAX, MODELE_ASSISTANT_DEFAUT, MODELES_ASSISTANT, QUESTION_MAX, estModeleAssistant,
  type ConsommationAssistant, type ModeleAssistant,
} from '@/lib/assistant/modeles'

const EXEMPLES = [
  'Quel logiciel médical a le meilleur service après-vente ?',
  'Compare Weda et Medistory pour un généraliste.',
  'Que reprochent les médecins à HelloDoc ?',
  'Quels logiciels médicaux sont les plus stables, avec le moins de bugs ?',
  'Je veux changer de logiciel : que disent les médecins de la reprise de leurs données ?',
  'Quelle IA scribe fait gagner le plus de temps ?',
  'Quel logiciel fonctionne bien sur Mac ?',
  'Comment toucher toute la prime DONUM ?',
  'Combien coûte Weda ?',
  'Que doit apporter le Ségur vague 2 à mon logiciel, et pour quand ?',
]

const NOMS_RECHERCHES: Record<string, string> = {
  classer_logiciels: 'Classement par critères',
  lire_fiches: 'Lecture de fiches',
  chercher_commentaires: 'Commentaires des médecins',
  lire_articles: 'Articles du blog',
  chercher_tarif: 'Web : site de l’éditeur',
  chercher_regles: 'Web : ANS, Assurance Maladie, Légifrance',
}

type Reponse = {
  reponse: string
  recherches: { nom: string; parametres: unknown; erreur?: string }[]
  liensRetires: string[]
  consommation: ConsommationAssistant
  coutDollars: number
  dureeMs: number
}
type Echange = { question: string; modele: ModeleAssistant } & Reponse

const nombre = (n: number, decimales = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: decimales })

export default function AssistantEssai() {
  const [echanges, setEchanges] = useState<Echange[]>([])
  const [question, setQuestion] = useState('')
  const [modele, setModele] = useState<ModeleAssistant>(MODELE_ASSISTANT_DEFAUT)
  const [enCours, setEnCours] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  async function envoyer(texte: string) {
    const q = texte.trim()
    if (!q || enCours) return
    setEnCours(q)
    setErreur(null)
    setQuestion('')
    try {
      const res = await fetch('/api/admin/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          modele,
          echanges: echanges.slice(-ECHANGES_MAX).map(({ question, reponse }) => ({ question, reponse })),
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) throw new Error(data?.error ?? `Erreur ${res.status}`)
      setEchanges((prev) => [...prev, { ...(data as Reponse), question: q, modele }])
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Erreur inconnue')
      setQuestion(q)
    } finally {
      setEnCours(null)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {echanges.length === 0 && !enCours && (
        <Card>
          <p className="text-sm font-semibold text-navy mb-3">Exemples de questions</p>
          <div className="flex flex-wrap gap-2">
            {EXEMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => envoyer(ex)}
                className="text-left text-sm text-navy bg-surface-light hover:bg-accent-blue/10 rounded-button px-3 py-2 transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        </Card>
      )}

      {echanges.map((e, i) => (
        <div key={i} className="space-y-3">
          <Question texte={e.question} />
          <Card>
            <div
              className="text-sm text-gray-700 leading-relaxed space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:text-accent-blue [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(e.reponse) }}
            />
            <details className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-500">
              <summary className="cursor-pointer">
                {MODELES_ASSISTANT.find((m) => m.id === e.modele)?.nom} · {nombre(e.dureeMs / 1000)} s · environ{' '}
                {nombre(e.coutDollars * 100, 2)} centime(s) de dollar · {e.recherches.length} recherche(s)
              </summary>
              <ul className="mt-2 space-y-1.5">
                {e.recherches.map((r, j) => (
                  <li key={j} className="break-words">
                    <span className="font-medium text-navy">{NOMS_RECHERCHES[r.nom] ?? r.nom}</span>{' '}
                    {JSON.stringify(r.parametres)}
                    {r.erreur && <span className="text-red-600"> {r.erreur}</span>}
                  </li>
                ))}
                {e.liensRetires.length > 0 && (
                  <li className="text-red-600 break-words">Liens inconnus retirés : {e.liensRetires.join(', ')}</li>
                )}
                <li>
                  Tokens : {nombre(e.consommation.entree + e.consommation.ecritureCache)} lus,{' '}
                  {nombre(e.consommation.lectureCache)} relus en cache, {nombre(e.consommation.sortie)} écrits
                  {e.consommation.recherchesWeb > 0 && ` · ${e.consommation.recherchesWeb} recherche(s) web`}
                </li>
              </ul>
            </details>
          </Card>
        </div>
      ))}

      {enCours && (
        <div className="space-y-3" aria-live="polite">
          <Question texte={enCours} />
          <Card><p className="text-sm text-gray-500 animate-pulse">Recherche dans les avis…</p></Card>
        </div>
      )}
      {erreur && <p role="alert" className="text-sm text-red-600">{erreur}</p>}

      <Card>
        <form onSubmit={(ev) => { ev.preventDefault(); envoyer(question) }} className="space-y-3">
          <Textarea
            aria-label="Votre question"
            rows={3}
            maxLength={QUESTION_MAX}
            placeholder={echanges.length ? 'Une question de suivi ?' : 'Votre question sur les logiciels…'}
            value={question}
            onChange={(ev) => setQuestion(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) {
                ev.preventDefault()
                envoyer(question)
              }
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Select
              aria-label="Modèle"
              size="sm"
              fullWidth={false}
              value={modele}
              onChange={(ev) => { if (estModeleAssistant(ev.target.value)) setModele(ev.target.value) }}
            >
              {MODELES_ASSISTANT.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
            </Select>
            <div className="ml-auto flex gap-2">
              {echanges.length > 0 && (
                <Button type="button" variant="ghost" size="md" disabled={!!enCours} leftIcon={<RotateCcw className="w-4 h-4" />}
                  onClick={() => { setEchanges([]); setErreur(null) }}>
                  Nouvelle conversation
                </Button>
              )}
              <Button size="md" loading={!!enCours} disabled={!question.trim()} leftIcon={<Send className="w-4 h-4" />}>
                Envoyer
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  )
}

function Question({ texte }: { texte: string }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] bg-navy text-white text-sm rounded-card px-4 py-3 whitespace-pre-wrap break-words">
      {texte}
    </div>
  )
}
