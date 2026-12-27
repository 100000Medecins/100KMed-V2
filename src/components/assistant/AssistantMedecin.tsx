'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { LogIn, RotateCcw, Send } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Textarea from '@/components/ui/Textarea'
import { memoriserRetour } from '@/lib/auth/redirection'
import { ECHANGES_MAX, QUESTION_MAX, type EchangeAssistant } from '@/lib/assistant/modeles'
import { BulleAttente, BulleQuestion, BulleReponse } from './Bulles'

const EXEMPLES = [
  'Quel logiciel médical a le meilleur service après-vente ?',
  'Compare Weda et Medistory pour un généraliste.',
  'Je veux changer de logiciel : que disent les médecins de la reprise de leurs données ?',
  'Quelle IA scribe fait gagner le plus de temps ?',
  'Quel logiciel fonctionne bien sur Mac ?',
  'Comment toucher toute la prime DONUM ?',
]

/**
 * Question écrite avant de se connecter, retrouvée au retour. localStorage et non sessionStorage :
 * Pro Santé Connect passe par une application mobile, qui peut revenir dans un autre onglet.
 */
const CLE_QUESTION = 'assistant_question'
const QUESTION_GARDEE_MS = 60 * 60 * 1000
/** Conversation de l'onglet : ouvrir la fiche d'un logiciel cité ne la fait pas perdre. */
const CLE_ECHANGES = 'assistant_echanges'

type Etat = { connecte: boolean; medecin?: boolean; restantes?: { jour: number; mois: number } }

function lireQuestionGardee(): string {
  try {
    const garde = JSON.parse(localStorage.getItem(CLE_QUESTION) ?? 'null') as { texte?: unknown; quand?: unknown } | null
    if (garde) localStorage.removeItem(CLE_QUESTION)
    const recente = typeof garde?.quand === 'number' && Date.now() - garde.quand < QUESTION_GARDEE_MS
    return recente && typeof garde?.texte === 'string' ? garde.texte.slice(0, QUESTION_MAX) : ''
  } catch {
    return ''
  }
}

/** `id` tiré au hasard : relie une question à ses suites, pas au médecin. */
type Conversation = { id: string; echanges: EchangeAssistant[] }

function lireConversation(userId: string): Conversation {
  try {
    const garde = JSON.parse(sessionStorage.getItem(CLE_ECHANGES) ?? 'null') as ({ userId?: string } & Partial<Conversation>) | null
    if (garde?.userId === userId && garde.id && Array.isArray(garde.echanges)) return { id: garde.id, echanges: garde.echanges }
  } catch {
    // Contenu illisible : nouvelle conversation.
  }
  return { id: crypto.randomUUID(), echanges: [] }
}

function garderConversation(userId: string, conversation: Conversation) {
  try {
    sessionStorage.setItem(CLE_ECHANGES, JSON.stringify({ userId, ...conversation }))
  } catch {
    // Stockage refusé par le navigateur : la conversation vit seulement dans la page.
  }
}

export default function AssistantMedecin() {
  const { user, loading } = useAuth()
  const userId = user?.id ?? null
  const [etat, setEtat] = useState<Etat | null>(null)
  const [{ id: conversation, echanges }, setConversation] = useState<Conversation>({ id: '', echanges: [] })
  const [question, setQuestion] = useState('')
  const [enCours, setEnCours] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const champ = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (loading) return
    let annule = false
    async function charger() {
      const res = userId ? await fetch('/api/assistant').catch(() => null) : null
      const recu = res?.ok ? ((await res.json().catch(() => null)) as Etat | null) : null
      if (annule) return
      setEtat(recu ?? { connecte: !!userId })
      setConversation(userId ? lireConversation(userId) : { id: '', echanges: [] })
      if (userId) {
        const gardee = lireQuestionGardee()
        if (gardee) setQuestion((q) => q || gardee)
      }
    }
    charger()
    return () => { annule = true }
  }, [loading, userId])

  function seConnecter(texte: string) {
    try {
      localStorage.setItem(CLE_QUESTION, JSON.stringify({ texte, quand: Date.now() }))
    } catch {
      // Stockage refusé : la question sera à réécrire.
    }
    memoriserRetour('/assistant')
    window.location.href = '/connexion?redirect=/assistant'
  }

  async function envoyer() {
    const q = question.trim()
    if (!q || enCours || !etat) return
    if (!userId || !etat.connecte) return seConnecter(q)
    setEnCours(q)
    setErreur(null)
    setQuestion('')
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, conversation, echanges: echanges.slice(-ECHANGES_MAX) }),
      })
      const data = await res.json().catch(() => null)
      if (res.status === 401) return seConnecter(q)
      if (data?.code === 'limite') setEtat((e) => e && { ...e, restantes: { jour: 0, mois: e.restantes?.mois ?? 0 } })
      if (!res.ok || !data?.reponse) throw new Error(data?.error ?? 'La réponse n’est pas arrivée. Réessayez.')
      const suite: Conversation = { id: conversation, echanges: [...echanges, { question: q, reponse: data.reponse as string }] }
      setConversation(suite)
      garderConversation(userId, suite)
      setEtat((e) => e && { ...e, restantes: data.restantes })
    } catch (e) {
      setErreur(e instanceof TypeError ? 'Connexion interrompue. Réessayez.' : e instanceof Error ? e.message : 'Erreur inconnue')
      setQuestion(q)
    } finally {
      setEnCours(null)
    }
  }

  const sansRpps = etat?.connecte && etat.medecin === false
  const restantes = etat?.restantes ? Math.min(etat.restantes.jour, etat.restantes.mois) : null
  const epuise = restantes === 0

  return (
    <div className="space-y-6">
      {echanges.length === 0 && !enCours && (
        <Card>
          <h2 className="text-sm font-semibold text-navy mb-3">Exemples de questions</h2>
          <div className="flex flex-wrap gap-2">
            {EXEMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => { setQuestion(ex); champ.current?.focus() }}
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
          <BulleQuestion texte={e.question} />
          <BulleReponse html={e.reponse} />
        </div>
      ))}

      {enCours && (
        <div className="space-y-3" aria-live="polite">
          <BulleQuestion texte={enCours} />
          <BulleAttente />
        </div>
      )}
      {erreur && <p role="alert" className="text-sm text-red-600">{erreur}</p>}

      <Card>
        <form onSubmit={(ev) => { ev.preventDefault(); envoyer() }} className="space-y-3">
          <Textarea
            ref={champ}
            aria-label="Votre question"
            rows={3}
            maxLength={QUESTION_MAX}
            placeholder={echanges.length ? 'Une question de suivi ?' : 'Votre question sur les logiciels…'}
            value={question}
            onChange={(ev) => setQuestion(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) {
                ev.preventDefault()
                if (!sansRpps && !epuise) envoyer()
              }
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-gray-500">
              {sansRpps ? (
                <>
                  Réservé aux médecins identifiés par Pro Santé Connect :{' '}
                  <Link href="/mon-compte/profil" className="text-accent-blue underline">associez-le à votre compte</Link>.
                </>
              ) : epuise ? (
                etat?.restantes?.mois === 0 ? 'Vos questions du mois sont utilisées.' : 'Vos questions du jour sont utilisées. Revenez demain.'
              ) : restantes !== null ? (
                `Il vous reste ${restantes} question${restantes > 1 ? 's' : ''} aujourd’hui.`
              ) : etat && !etat.connecte ? (
                'Réservé aux médecins inscrits. Votre question vous attendra après la connexion.'
              ) : null}
            </p>
            <div className="ml-auto flex flex-wrap gap-2">
              {echanges.length > 0 && userId && (
                <Button type="button" variant="ghost" size="md" disabled={!!enCours} leftIcon={<RotateCcw className="w-4 h-4" />}
                  onClick={() => {
                    const vide = { id: crypto.randomUUID(), echanges: [] }
                    setConversation(vide)
                    garderConversation(userId, vide)
                    setErreur(null)
                  }}>
                  Nouvelle conversation
                </Button>
              )}
              {etat && !etat.connecte ? (
                <Button size="md" disabled={!question.trim()} leftIcon={<LogIn className="w-4 h-4" />}>Me connecter pour envoyer</Button>
              ) : (
                <Button size="md" loading={!!enCours} disabled={!etat || !question.trim() || sansRpps || epuise} leftIcon={<Send className="w-4 h-4" />}>
                  Envoyer
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>

      <p className="text-xs text-gray-500 leading-relaxed">
        Les réponses sont rédigées par une intelligence artificielle (Claude, de la société Anthropic) à partir des avis publiés
        sur le site : elle peut se tromper, vérifiez avant de décider. Votre question lui est transmise sans votre nom ;
        n’y mettez aucun nom ni donnée de patient. Nous gardons les questions et les réponses 12 mois, sans votre nom, pour
        améliorer l’outil.
      </p>
    </div>
  )
}
