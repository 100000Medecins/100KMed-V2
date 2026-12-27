'use client'

import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Card from '@/components/ui/Card'

/** Réglage oui / non de l'admin : bascule aussitôt, revient en arrière si l'enregistrement échoue. */
export function useReglage(initial: boolean, enregistrer: (value: boolean) => Promise<{ error?: string } | undefined>) {
  const [actif, setActif] = useState(initial)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function basculer() {
    const next = !actif
    setError(null)
    setActif(next) // optimistic
    startTransition(async () => {
      const res = await enregistrer(next)
      if (res?.error) {
        setError(res.error)
        setActif(!next)
      }
    })
  }

  return { actif, basculer, pending, error }
}

interface ReglageInterrupteurProps {
  icone: React.ReactNode
  couleurIcone: string
  titre: string
  description: React.ReactNode
  ariaLabel: string
  libelleActif: string
  libelleInactif: string
  reglage: ReturnType<typeof useReglage>
  note?: React.ReactNode
  /** Interrupteur visible mais bloqué. */
  verrouille?: boolean
}

export function ReglageInterrupteur({
  icone,
  couleurIcone,
  titre,
  description,
  ariaLabel,
  libelleActif,
  libelleInactif,
  reglage,
  note,
  verrouille = false,
}: ReglageInterrupteurProps) {
  const { actif, basculer, pending, error } = reglage
  return (
    <Card padding="lg">
      <div className="flex items-start gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${couleurIcone}`}>
          {icone}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-navy">{titre}</h2>
              <p className="text-sm text-gray-500 mt-1 max-w-xl">{description}</p>
            </div>

            <button
              type="button"
              onClick={basculer}
              disabled={pending || verrouille}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 ${
                actif ? 'bg-accent-blue' : 'bg-gray-300'
              } disabled:opacity-60 disabled:cursor-not-allowed`}
              role="switch"
              aria-checked={actif}
              aria-label={ariaLabel}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  actif ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs flex-wrap">
            <Badge variant={actif ? 'success' : 'neutral'} dot>
              {actif ? libelleActif : libelleInactif}
            </Badge>
            {pending && (
              <span className="inline-flex items-center gap-1 text-gray-400">
                <Loader2 className="w-3 h-3 animate-spin" />
                Enregistrement…
              </span>
            )}
          </div>

          {note && <p className="mt-3 text-xs text-amber-700">{note}</p>}

          {error && (
            <div className="mt-3 bg-red-50 text-red-600 text-sm p-3 rounded-xl">{error}</div>
          )}
        </div>
      </div>
    </Card>
  )
}
