'use client'

import { useEffect, useRef, useState } from 'react'
import { Mail, CheckCircle } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import { enregistrerEmailApresAvis, logCompleterProfilEvent } from '@/lib/actions/user'

const CLE_PLUS_TARD = 'demande-email-apres-avis-plus-tard'

/**
 * Demande d'email sur « Mes évaluations », pour un médecin qui n'en a pas laissé (compte PSC
 * sans adresse : 7 sur 10 quittent `/completer-profil` sans la saisir, lecture du 26/11).
 * Décision de David du 26/11 : la redemander après le dépôt d'un avis. Mesure dans
 * `psc_session_events` (`apres_avis_view` → `apres_avis_success`), comme l'entonnoir de
 * `/completer-profil`.
 */
export default function DemandeEmailApresAvis({ justeEvalue }: { justeEvalue: boolean }) {
  const [adresse, setAdresse] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  // « Plus tard » vaut pour la session du navigateur, sauf juste après un avis.
  // (Composant monté côté navigateur seulement : la page attend ses données avant de l'afficher.)
  const [etat, setEtat] = useState<'saisie' | 'enregistre' | 'fusion' | 'masque'>(() => {
    try {
      if (!justeEvalue && typeof window !== 'undefined' && sessionStorage.getItem(CLE_PLUS_TARD) === '1') return 'masque'
    } catch { /* stockage indisponible */ }
    return 'saisie'
  })
  const [visite] = useState(() => crypto.randomUUID())
  const vueNotee = useRef(false)

  useEffect(() => {
    if (etat !== 'saisie' || vueNotee.current) return
    vueNotee.current = true
    void logCompleterProfilEvent(visite, 'apres_avis_view', justeEvalue ? 'juste_evalue' : 'visite')
  }, [etat, justeEvalue, visite])

  if (etat === 'masque') return null

  if (etat === 'enregistre' || etat === 'fusion') {
    return (
      <Card padding="md" className="mb-4 flex items-start gap-3">
        <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
        <p className="text-sm text-gray-700">
          {etat === 'enregistre'
            ? <>C&apos;est noté : nous vous écrirons à <strong>{adresse.trim()}</strong>. Vous réglez ce que vous recevez dans Mon compte → Mes notifications.</>
            : <>L&apos;adresse <strong>{adresse.trim()}</strong> a déjà un compte. Nous venons d&apos;y envoyer un lien pour réunir vos deux comptes (valable 15 minutes).</>}
        </p>
      </Card>
    )
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault()
    setErreur(null)
    setEnvoi(true)
    try {
      const resultat = await enregistrerEmailApresAvis(adresse)
      if (resultat.status === 'ERREUR') { setErreur(resultat.message); return }
      void logCompleterProfilEvent(visite, 'apres_avis_success', resultat.status === 'FUSION_EMAIL_SENT' ? 'fusion' : undefined)
      setEtat(resultat.status === 'FUSION_EMAIL_SENT' ? 'fusion' : 'enregistre')
    } catch {
      setErreur('Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setEnvoi(false)
    }
  }

  function plusTard() {
    try { sessionStorage.setItem(CLE_PLUS_TARD, '1') } catch { /* stockage indisponible */ }
    setEtat('masque')
  }

  return (
    <Card padding="md" className="mb-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-accent-blue/10 flex items-center justify-center shrink-0">
          <Mail className="w-4 h-4 text-accent-blue" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-navy">
            {justeEvalue ? 'Merci pour votre avis ! Un dernier mot ?' : 'Laissez-nous votre email'}
          </h2>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Pour être prévenu quand votre avis devra être reconfirmé et recevoir les nouveautés du site.
            Jamais de spam, jamais transmis à un éditeur ; réglable à tout moment dans Mon compte.
          </p>
          <form onSubmit={enregistrer} className="mt-3 flex flex-col sm:flex-row sm:items-start gap-2">
            <Field error={erreur ?? undefined} className="flex-1">
              <Input
                type="email"
                size="sm"
                value={adresse}
                onChange={(e) => { setAdresse(e.target.value); setErreur(null) }}
                placeholder="votre@email.fr"
                autoComplete="email"
                required
                error={!!erreur}
              />
            </Field>
            <Button type="submit" variant="primary" size="sm" loading={envoi} disabled={!adresse.trim()}>
              Enregistrer
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={plusTard}>
              Plus tard
            </Button>
          </form>
        </div>
      </div>
    </Card>
  )
}
