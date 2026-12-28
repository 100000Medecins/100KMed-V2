'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CheckCircle, LogIn, Pencil, RotateCcw, Send } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Textarea from '@/components/ui/Textarea'
import { reconfirmerEvaluation } from '@/lib/actions/evaluation'
import { memoriserRetour } from '@/lib/auth/redirection'
import { ECHANGES_MAX, QUESTION_MAX, type ConversationGardee, type DernierAvis, type EchangeAssistant } from '@/lib/assistant/modeles'
import { garderQuestion, reprendreQuestion } from '@/lib/assistant/question-gardee'
import { BulleAttente, BulleQuestion, BulleReponse } from './Bulles'
import Historique from './Historique'

const EXEMPLES = [
  'Quel logiciel médical a le meilleur service après-vente ?',
  'Compare Weda et Medistory pour un généraliste.',
  'Je veux changer de logiciel : que disent les médecins de la reprise de leurs données ?',
  'Quelle IA scribe fait gagner le plus de temps ?',
  'Quel logiciel fonctionne bien sur Mac ?',
  'Comment toucher toute la prime DONUM ?',
]

/** Conversation de l'onglet : ouvrir la fiche d'un logiciel cité ne la fait pas perdre. */
const CLE_ECHANGES = 'assistant_echanges'

type Etat = { connecte: boolean; medecin?: boolean; avis?: DernierAvis | null; restantes?: { jour: number; mois: number } }

/** Conversation affichée. `id` tiré au hasard : relie une question à ses suites dans l'historique. */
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

/** Vide en cas d'échec : l'historique ne doit pas gêner la question en cours. */
async function lireHistorique(): Promise<ConversationGardee[]> {
  const res = await fetch('/api/assistant/historique').catch(() => null)
  const recu = res?.ok ? ((await res.json().catch(() => null)) as { conversations?: ConversationGardee[] } | null) : null
  return recu?.conversations ?? []
}

export default function AssistantMedecin() {
  const { user, loading } = useAuth()
  const userId = user?.id ?? null
  const [etat, setEtat] = useState<Etat | null>(null)
  const [{ id: conversation, echanges }, setConversation] = useState<Conversation>({ id: '', echanges: [] })
  const [historique, setHistorique] = useState<ConversationGardee[]>([])
  const [question, setQuestion] = useState('')
  const [enCours, setEnCours] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState(false)
  const champ = useRef<HTMLTextAreaElement>(null)
  const haut = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (loading) return
    let annule = false
    async function charger() {
      const [res, passees] = userId
        ? await Promise.all([fetch('/api/assistant').catch(() => null), lireHistorique()])
        : [null, []]
      const recu = res?.ok ? ((await res.json().catch(() => null)) as Etat | null) : null
      if (annule) return
      setEtat(recu ?? { connecte: !!userId })
      setHistorique(passees)
      setConversation(userId ? lireConversation(userId) : { id: '', echanges: [] })
      if (userId) {
        const gardee = reprendreQuestion()
        if (gardee) setQuestion((q) => q || gardee)
      }
    }
    charger()
    return () => { annule = true }
  }, [loading, userId])

  function seConnecter(texte: string) {
    garderQuestion(texte)
    memoriserRetour('/assistant')
    window.location.href = '/connexion?redirect=/assistant'
  }

  function allerDonnerAvis(page: string) {
    garderQuestion(question.trim())
    window.location.href = page
  }

  async function confirmerAvis(avis: DernierAvis) {
    setConfirmation(true)
    setErreur(null)
    try {
      await reconfirmerEvaluation(avis.solutionId)
      setEtat((e) => e && { ...e, avis: { ...avis, recent: true } })
    } catch {
      setErreur('Votre avis n’a pas pu être confirmé. Réessayez.')
    } finally {
      setConfirmation(false)
    }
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
      lireHistorique().then(setHistorique)
    } catch (e) {
      setErreur(e instanceof TypeError ? 'Connexion interrompue. Réessayez.' : e instanceof Error ? e.message : 'Erreur inconnue')
      setQuestion(q)
    } finally {
      setEnCours(null)
    }
  }

  /** Affiche une conversation à la place de la conversation en cours (une nouvelle, par défaut). */
  function ouvrir(suite: Conversation = { id: crypto.randomUUID(), echanges: [] }) {
    if (!userId) return
    setConversation(suite)
    garderConversation(userId, suite)
    setErreur(null)
  }

  const sansRpps = etat?.connecte && etat.medecin === false
  const restantes = etat?.restantes ? Math.min(etat.restantes.jour, etat.restantes.mois) : null
  const epuise = restantes === 0
  /** Médecin identifié, mais sans avis de moins d'un an : l'assistant lui en demande un. */
  const avisDemande = !!etat?.medecin && !etat.avis?.recent
  const bloque = sansRpps || avisDemande || epuise

  return (
    <div ref={haut} className="space-y-6 scroll-mt-24">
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

      {avisDemande && (
        <Card>
          <h2 className="text-sm font-semibold text-navy">
            {etat.avis ? `Votre avis sur ${etat.avis.logiciel} est-il toujours valable ?` : 'Donnez votre avis pour ouvrir l’assistant'}
          </h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            Les réponses viennent des avis des médecins : l’assistant est réservé à ceux qui ont donné ou confirmé le leur depuis
            moins d’un an.{' '}
            {etat.avis
              ? `Le vôtre date du ${new Date(etat.avis.date).toLocaleDateString('fr-FR', { dateStyle: 'long' })}.`
              : 'Évaluez le logiciel de votre choix, votre question vous attendra ici.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {etat.avis ? (
              <>
                <Button type="button" size="md" loading={confirmation} leftIcon={<CheckCircle className="w-4 h-4" />}
                  onClick={() => etat.avis && confirmerAvis(etat.avis)}>
                  Oui, je le confirme
                </Button>
                <Button type="button" variant="ghost" size="md" disabled={confirmation} leftIcon={<Pencil className="w-4 h-4" />}
                  onClick={() => allerDonnerAvis('/mon-compte/mes-evaluations')}>
                  Le mettre à jour
                </Button>
              </>
            ) : (
              <Button type="button" size="md" leftIcon={<Pencil className="w-4 h-4" />} onClick={() => allerDonnerAvis('/solution/noter')}>
                Évaluer un logiciel
              </Button>
            )}
          </div>
        </Card>
      )}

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
                if (!bloque) envoyer()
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
              ) : avisDemande ? null : epuise ? (
                etat?.restantes?.mois === 0 ? 'Vos questions du mois sont utilisées.' : 'Vos questions du jour sont utilisées. Revenez demain.'
              ) : restantes !== null ? (
                `Il vous reste ${restantes} question${restantes > 1 ? 's' : ''} aujourd’hui.`
              ) : etat && !etat.connecte ? (
                'Réservé aux médecins qui ont donné leur avis sur un logiciel depuis moins d’un an. Votre question vous attendra après la connexion.'
              ) : null}
            </p>
            <div className="ml-auto flex flex-wrap gap-2">
              {echanges.length > 0 && userId && (
                <Button type="button" variant="ghost" size="md" disabled={!!enCours} leftIcon={<RotateCcw className="w-4 h-4" />}
                  onClick={() => ouvrir()}>
                  Nouvelle conversation
                </Button>
              )}
              {etat && !etat.connecte ? (
                <Button size="md" disabled={!question.trim()} leftIcon={<LogIn className="w-4 h-4" />}>Me connecter pour envoyer</Button>
              ) : (
                <Button size="md" loading={!!enCours} disabled={!etat || !question.trim() || bloque} leftIcon={<Send className="w-4 h-4" />}>
                  Envoyer
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>

      <Historique
        conversations={historique}
        ouverte={conversation}
        bloque={!!enCours}
        onRouvrir={(c) => {
          ouvrir({ id: c.id, echanges: c.echanges.map(({ question, reponse }) => ({ question, reponse })) })
          haut.current?.scrollIntoView({ behavior: 'smooth' })
        }}
        onSupprimee={(id) => {
          setHistorique((h) => h.filter((c) => c.id !== id))
          if (id === conversation) ouvrir()
        }}
      />

      <p className="text-xs text-gray-500 leading-relaxed">
        Les réponses sont rédigées par une intelligence artificielle (Claude, de la société Anthropic) à partir des avis publiés
        sur le site : elle peut se tromper, vérifiez avant de décider. Votre question lui est transmise sans votre nom ;
        n’y mettez aucun nom ni donnée de patient. Vos questions et les réponses restent 12 mois dans votre historique, où
        vous pouvez les supprimer. Nous les relisons, sans voir votre nom, pour améliorer l’outil.
      </p>
    </div>
  )
}
