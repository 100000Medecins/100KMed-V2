'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/AuthProvider'
import { updateProfile, cancelEmailChange, requestEmailChange, getEditeurClaimOptions, createEditeurClaim, rattacherEvalsAnonymes, getAvatars, removeAvatar, deletePersonalAvatar } from '@/lib/actions/user'
import type { EditeurClaimOption } from '@/lib/actions/user'
import { SPECIALITES, MODES_EXERCICE, LIEUX_EXERCICE, SM_SPECIALITES, modeExerciceReel } from '@/lib/constants/profil'
import { getDisplayName } from '@/lib/displayName'
import Button from '@/components/ui/Button'
import PasswordInput from '@/components/ui/PasswordInput'
import DeleteAccountModal from '@/components/mon-compte/DeleteAccountModal'
import RequestCustomAvatar from '@/components/mon-compte/RequestCustomAvatar'
import { Check, Lock, Mail, Trash2, KeyRound, ShieldCheck, Ban } from 'lucide-react'
import { useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { connectWithPsc } from '@/lib/auth/psc'

export default function ProfilPage() {
  const { user, loading: authLoading, resetPassword } = useAuth()
  const searchParams = useSearchParams()
  const pscAssociationOk = searchParams.get('psc') === 'associe'
  const fusionOk = searchParams.get('fusion') === 'ok'

  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [pseudo, setPseudo] = useState('')
  const [specialite, setSpecialite] = useState('')
  const [modeExercice, setModeExercice] = useState('')
  // Champs secondaires (facultatifs, saisis à la main) — s'ajoutent aux champs
  // primaires figés par PSC (ex. exercice mixte libéral/salarié inexprimable via PSC).
  const [specialiteSecondaire, setSpecialiteSecondaire] = useState('')
  const [modeExerciceSecondaire, setModeExerciceSecondaire] = useState('')
  const [lieuExercice, setLieuExercice] = useState('')
  const [secSpecOpen, setSecSpecOpen] = useState(false)
  const [secModeOpen, setSecModeOpen] = useState(false)
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null)
  const [hasNoAvatar, setHasNoAvatar] = useState(false)
  const [avatars, setAvatars] = useState<Array<{ id: string; url: string; isPersonal: boolean }>>([])
  const selectedAvatarUrl = selectedAvatar ? avatars.find(a => a.id === selectedAvatar)?.url ?? null : null
  const [isFromPsc, setIsFromPsc] = useState(false)
  const [contactEmail, setContactEmail] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [needsPassword, setNeedsPassword] = useState(false)
  const [initPassword, setInitPassword] = useState('')
  const [initPasswordSubmitting, setInitPasswordSubmitting] = useState(false)
  const [initPasswordError, setInitPasswordError] = useState<string | null>(null)

  // Éditeur claim
  const LIBRE_TEXTE_VALUE = '__libre_texte__'
  const [claimOptions, setClaimOptions] = useState<EditeurClaimOption[]>([])
  const [claimValue, setClaimValue] = useState('')
  const [libreTexte, setLibreTexte] = useState('')
  const [roleMessage, setRoleMessage] = useState('')
  const isEditeur = modeExercice === 'Éditeur'
  const showLibreTexte = claimValue === LIBRE_TEXTE_VALUE
  const claimFilled = showLibreTexte ? libreTexte.trim().length > 0 : claimValue.length > 0
  // État du claim existant (verrouille le sélecteur si une demande est en cours ou approuvée)
  const [existingClaim, setExistingClaim] = useState<{
    statut: 'en_attente' | 'approuve' | 'rejete'
    label: string
    noteAdmin: string | null
  } | null>(null)

  // Email
  const [showEmailForm, setShowEmailForm] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [emailSubmitting, setEmailSubmitting] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const [cancellingEmail, setCancellingEmail] = useState(false)

  // Mot de passe
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)
  const currentPasswordRef = useRef<HTMLInputElement>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSubmitting, setPasswordSubmitting] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)

  const supabaseRef = useRef(createClient())
  const initialValuesRef = useRef({ nom: '', prenom: '', pseudo: '', specialite: '', specialiteSecondaire: '', modeExercice: '', modeExerciceSecondaire: '', lieuExercice: '', selectedAvatar: null as string | null })

  // Charger le profil existant
  useEffect(() => {
    if (authLoading) return
    if (!user) { setLoading(false); return }
    const supabase = createClient()
    const load = async () => {
      try {
        // Catalogue avatars (UUID → URL) — chargé en parallèle du profil
        getAvatars().then(setAvatars).catch(() => {})

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data } = await (supabase as any)
          .from('users')
          .select('nom, prenom, pseudo, specialite, specialite_secondaire, mode_exercice, mode_exercice_secondaire, lieu_exercice, portrait, rpps, contact_email')
          .eq('id', user.id)
          .single()

        // Récupérer le claim éditeur le plus récent (en_attente / approuve / rejete)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: claimRow } = await (supabase as any)
          .from('editeur_claims')
          .select('statut, libre_texte, note_admin, editeur:editeurs(nom, nom_commercial), solution:solutions(nom)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (claimRow) {
          const label = claimRow.editeur?.nom_commercial
            || claimRow.editeur?.nom
            || claimRow.solution?.nom
            || claimRow.libre_texte
            || 'Demande en cours'
          setExistingClaim({
            statut: claimRow.statut,
            label,
            noteAdmin: claimRow.note_admin || null,
          })
        }

        if (data) {
          const loadedNom = data.nom || ''
          const loadedPrenom = data.prenom || ''
          const sp = data.specialite || ''
          const resolved = SM_SPECIALITES[sp] ?? sp
          const loadedSpecialite = SPECIALITES.includes(resolved) ? resolved : sp
          const loadedModeExercice = modeExerciceReel(data.mode_exercice) || ''
          const loadedSpecialiteSecondaire = data.specialite_secondaire || ''
          const loadedModeExerciceSecondaire = data.mode_exercice_secondaire || ''
          const loadedLieuExercice = data.lieu_exercice || ''
          const loadedAvatar = data.portrait || null

          const loadedPseudo = data.pseudo || ''
          setNom(loadedNom)
          setPrenom(loadedPrenom)
          setPseudo(loadedPseudo)
          setContactEmail(data.contact_email || null)
          setSpecialite(loadedSpecialite)
          setModeExercice(loadedModeExercice)
          setSpecialiteSecondaire(loadedSpecialiteSecondaire)
          setModeExerciceSecondaire(loadedModeExerciceSecondaire)
          setLieuExercice(loadedLieuExercice)
          setSelectedAvatar(loadedAvatar)
          initialValuesRef.current = { nom: loadedNom, prenom: loadedPrenom, pseudo: loadedPseudo, specialite: loadedSpecialite, specialiteSecondaire: loadedSpecialiteSecondaire, modeExercice: loadedModeExercice, modeExerciceSecondaire: loadedModeExerciceSecondaire, lieuExercice: loadedLieuExercice, selectedAvatar: loadedAvatar }

          const fromPsc = !!data.rpps
          setIsFromPsc(fromPsc)
          // Utilisateur PSC sans mot de passe = aucune identité "email" dans Supabase
          if (fromPsc) {
            const hasEmailIdentity = user?.identities?.some(
              (i: { provider: string }) => i.provider === 'email'
            )
            setNeedsPassword(!hasEmailIdentity)
          }
        }
      } catch {
        // ignore
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, authLoading])

  useEffect(() => {
    if (authLoading || !user) return
    rattacherEvalsAnonymes().catch(() => {})
  }, [user, authLoading])

  useEffect(() => {
    if (isEditeur && claimOptions.length === 0) {
      getEditeurClaimOptions().then(setClaimOptions)
    }
  }, [isEditeur, claimOptions.length])

  // Charger/vérifier le changement d'email en attente
  useEffect(() => {
    if (!user) return
    const key = `pendingEmail_${user.id}`
    const stored = localStorage.getItem(key)
    if (!stored) return
    // Changement appliqué dès que l'email RÉEL (contact_email, lu frais en BDD) OU la
    // session reflète l'adresse en attente → on nettoie la bannière. On compare avec
    // contact_email pour être indépendant de la fraîcheur du JWT de session (souvent en
    // retard après un changement d'email côté serveur).
    if (stored === contactEmail || user.email === stored) {
      localStorage.removeItem(key)
      setPendingEmail(null)
    } else {
      setPendingEmail(stored)
    }
  }, [user, contactEmail])

  // Retour depuis /confirmer-changement-email : le changement vient d'être confirmé.
  // On retire IMMÉDIATEMENT la bannière « en attente » (sans attendre la synchro
  // session/BDD), on rafraîchit la session pour l'affichage, on montre un message, puis on
  // nettoie l'URL. On attend que `user` soit chargé pour nettoyer le hint localStorage, et
  // un ref garantit un seul passage (refreshSession change `user` → sinon boucle).
  const emailFlowHandledRef = useRef(false)
  useEffect(() => {
    if (!user || emailFlowHandledRef.current) return
    const changed = searchParams.get('email_changed')
    const errCode = searchParams.get('email_error')
    if (changed !== '1' && !errCode) return
    emailFlowHandledRef.current = true
    if (changed === '1') {
      localStorage.removeItem(`pendingEmail_${user.id}`)
      setPendingEmail(null)
      setSuccess('Votre adresse email a été mise à jour.')
      setTimeout(() => setSuccess(null), 5000)
      createClient().auth.refreshSession().finally(() => {
        window.history.replaceState({}, '', '/mon-compte/profil')
      })
    } else {
      setError(
        errCode === 'expired' ? 'Le lien de changement d\'email a expiré. Relancez la demande.'
          : errCode === 'taken' ? 'Cette adresse email est déjà utilisée par un autre compte.'
          : 'Le changement d\'email a échoué. Veuillez réessayer.'
      )
      window.history.replaceState({}, '', '/mon-compte/profil')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // Écoute les changements d'avatar effectués depuis d'autres composants (ex: bannière en haut de page)
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ avatarId?: string }>).detail
      if (detail?.avatarId) {
        setSelectedAvatar(detail.avatarId)
        setHasNoAvatar(false)
        setShowAvatarPicker(false)
        initialValuesRef.current.selectedAvatar = detail.avatarId
      }
    }
    window.addEventListener('avatar-changed', handler)
    return () => window.removeEventListener('avatar-changed', handler)
  }, [])

  const handleInitPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (initPassword.length < 6) {
      setInitPasswordError('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    setInitPasswordError(null)
    setInitPasswordSubmitting(true)
    const { error } = await supabaseRef.current.auth.updateUser({ password: initPassword })
    setInitPasswordSubmitting(false)
    if (error) {
      setInitPasswordError(error.message)
    } else {
      setNeedsPassword(false)
      setInitPassword('')
      setSuccess('Mot de passe défini avec succès. Vous pouvez maintenant vous connecter par email.')
      document.documentElement.scrollTop = 0
      setTimeout(() => setSuccess(null), 5000)
    }
  }

  // Si un claim approuvé ou en attente existe, le champ éditeur est considéré rempli (verrouillé en lecture seule)
  const hasLockedClaim = !!existingClaim && existingClaim.statut !== 'rejete'
  const isValid = nom.trim() && prenom.trim() && modeExercice && (isEditeur ? (hasLockedClaim || claimFilled) : !!specialite)
  const isDirty = nom !== initialValuesRef.current.nom ||
    prenom !== initialValuesRef.current.prenom ||
    pseudo !== initialValuesRef.current.pseudo ||
    specialite !== initialValuesRef.current.specialite ||
    specialiteSecondaire !== initialValuesRef.current.specialiteSecondaire ||
    modeExercice !== initialValuesRef.current.modeExercice ||
    modeExerciceSecondaire !== initialValuesRef.current.modeExerciceSecondaire ||
    lieuExercice !== initialValuesRef.current.lieuExercice ||
    selectedAvatar !== initialValuesRef.current.selectedAvatar

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValid || !isDirty) return
    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await updateProfile({
        nom: nom.trim(),
        prenom: prenom.trim(),
        pseudo: pseudo.trim() || null,
        specialite: isEditeur ? '' : specialite,
        specialite_secondaire: isEditeur ? null : (specialiteSecondaire || null),
        mode_exercice: modeExercice,
        mode_exercice_secondaire: isEditeur ? null : (modeExerciceSecondaire || null),
        lieu_exercice: isEditeur ? null : (lieuExercice || null),
      })

      // Ne créer un nouveau claim que si aucun claim verrouillé (approuvé ou en attente) n'existe
      if (isEditeur && !hasLockedClaim && claimFilled) {
        let editeur_id: string | undefined
        let solution_id: string | undefined
        if (claimValue.startsWith('editeur:')) editeur_id = claimValue.replace('editeur:', '')
        else if (claimValue.startsWith('solution:')) solution_id = claimValue.replace('solution:', '')
        const finalLibreTexte = showLibreTexte
          ? libreTexte.trim()
          : (roleMessage.trim() || undefined)
        await createEditeurClaim({
          editeur_id,
          solution_id,
          libre_texte: finalLibreTexte,
        })
      }

      if (selectedAvatar) {
        const supabase = createClient()
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any).from('users').update({ portrait: selectedAvatar }).eq('id', user!.id)
      }
      // Notifie la bannière (et tout autre composant qui écoute) qu'un avatar vient d'être choisi
      if (selectedAvatar !== initialValuesRef.current.selectedAvatar) {
        window.dispatchEvent(new Event('avatar-changed'))
      }
      initialValuesRef.current = { nom: nom.trim(), prenom: prenom.trim(), pseudo: pseudo.trim(), specialite, specialiteSecondaire, modeExercice, modeExerciceSecondaire, lieuExercice, selectedAvatar }
      setSuccess('Profil mis à jour avec succès.')
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
      setTimeout(() => setSuccess(null), 4000)
    } catch (err) {
      console.error('Erreur mise à jour profil:', err)
      setError('Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelEmailChange = async () => {
    setCancellingEmail(true)
    try {
      await cancelEmailChange()
      localStorage.removeItem(`pendingEmail_${user!.id}`)
      setPendingEmail(null)
      setSuccess('Changement d\'email annulé.')
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
      setTimeout(() => setSuccess(null), 4000)
    } catch {
      setError('Impossible d\'annuler le changement d\'email. Veuillez réessayer.')
    } finally {
      setCancellingEmail(false)
    }
  }

  const handleEmailChange = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault()
    if (!newEmail) return
    setEmailError(null)
    setSuccess(null)
    setEmailSubmitting(true)
    // Lien HMAC idempotent via SendGrid (plus d'email natif Supabase). Le changement
    // n'est appliqué qu'au clic depuis la nouvelle boîte (cf /confirmer-changement-email).
    const { error } = await requestEmailChange(newEmail)
    setEmailSubmitting(false)
    if (error) {
      setEmailError(error)
    } else {
      localStorage.setItem(`pendingEmail_${user!.id}`, newEmail)
      setPendingEmail(newEmail)
      setNewEmail('')
      setShowEmailForm(false)
      setSuccess('Un email de confirmation a été envoyé à votre nouvelle adresse.')
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
      setTimeout(() => setSuccess(null), 4000)
    }
  }

  const handlePasswordChange = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault()
    setPasswordError(null)
    setSuccess(null)

    if (newPassword !== confirmPassword) {
      setPasswordError('Les mots de passe ne correspondent pas.')
      return
    }

    const currentPasswordValue = currentPasswordRef.current?.value || ''
    if (!currentPasswordValue) {
      setPasswordError('Veuillez saisir votre mot de passe actuel.')
      return
    }

    setPasswordSubmitting(true)
    // Vérifier le mot de passe actuel en tentant une reconnexion
    const { error: signInError } = await supabaseRef.current.auth.signInWithPassword({
      email: user!.email!,
      password: currentPasswordValue,
    })
    if (signInError) {
      setPasswordError('Mot de passe actuel incorrect.')
      setPasswordSubmitting(false)
      return
    }

    const { error } = await supabaseRef.current.auth.updateUser({ password: newPassword })
    setPasswordSubmitting(false)
    if (error) {
      if (error.message.includes('different from the old password'))
        setPasswordError('Le nouveau mot de passe doit être différent de l\'ancien.')
      else
        setPasswordError(error.message)
    } else {
      if (currentPasswordRef.current) currentPasswordRef.current.value = ''
      setNewPassword('')
      setConfirmPassword('')
      setShowPasswordForm(false)
      setSuccess('Mot de passe mis à jour avec succès.')
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
      setTimeout(() => setSuccess(null), 4000)
    }
  }

  if (loading) {
    return <div className="animate-pulse text-gray-400 py-8">Chargement du profil...</div>
  }

  // L'email @psc.sante.fr est un placeholder technique fabriqué côté code (compte PSC sans
  // email réel renvoyé par PSC) — jamais une vraie boîte mail → on ne l'affiche JAMAIS à
  // l'utilisateur. emailReel = le vrai email s'il existe (contact_email puis auth non
  // synthétique), sinon null (→ « Non renseignée »).
  const emailReel = contactEmail || (user?.email?.endsWith('@psc.sante.fr') ? null : user?.email) || null

  // Style pill des champs secondaires — accent-blue (vs navy des primaires) pour
  // signaler visuellement qu'il s'agit d'un exercice/spécialité complémentaire.
  const secondaryPillClass = (selected: boolean) =>
    `px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
      selected
        ? 'bg-accent-blue text-white border-accent-blue'
        : 'bg-white text-gray-600 border-gray-200 hover:border-accent-blue'
    }`

  // Déclencheurs « + Ajouter… » — placés à droite du label du champ primaire (inline),
  // pas sous le champ. Le sélecteur correspondant s'ouvre juste sous ce champ.
  const renderModeSecondaireTrigger = () => {
    if (isEditeur || !modeExercice || modeExerciceSecondaire || secModeOpen) return null
    return (
      <button
        type="button"
        onClick={() => setSecModeOpen(true)}
        className="text-xs font-medium text-accent-blue hover:underline text-left"
      >
        + Ajouter un mode d&apos;exercice secondaire
      </button>
    )
  }

  const renderSpecialiteSecondaireTrigger = () => {
    if (isEditeur || !specialite || specialiteSecondaire || secSpecOpen) return null
    return (
      <button
        type="button"
        onClick={() => setSecSpecOpen(true)}
        className="text-xs font-medium text-accent-blue hover:underline text-left"
      >
        + Ajouter une autre spécialité
      </button>
    )
  }

  // Sélecteur du mode d'exercice secondaire — rendu juste sous le champ primaire,
  // seulement une fois déplié (ou déjà renseigné). Hors éditeurs.
  const renderModeSecondaire = () => {
    if (isEditeur || !modeExercice || (!modeExerciceSecondaire && !secModeOpen)) return null
    return (
      <div className="mt-3">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Mode d&apos;exercice secondaire <span className="text-gray-400 font-normal">(facultatif)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {MODES_EXERCICE.filter((mode) => mode !== 'Éditeur' && mode !== modeExercice).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setModeExerciceSecondaire(mode === modeExerciceSecondaire ? '' : mode)}
              className={secondaryPillClass(modeExerciceSecondaire === mode)}
            >
              {mode}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => { setModeExerciceSecondaire(''); setSecModeOpen(false) }}
          className="text-xs text-gray-400 hover:text-gray-600 mt-2"
        >
          Retirer
        </button>
      </div>
    )
  }

  // Lieu d'exercice : facultatif, modifiable aussi par les comptes PSC. Un second clic le retire.
  const renderLieuExercice = () => {
    if (isEditeur) return null
    return (
      <div className="sm:col-span-2">
        <p className="block text-xs font-medium text-gray-600 mb-1">
          Lieu d&apos;exercice <span className="text-gray-400 font-normal">(facultatif)</span>
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lieu d'exercice">
          {LIEUX_EXERCICE.map((lieu) => (
            <button
              key={lieu}
              type="button"
              aria-pressed={lieuExercice === lieu}
              onClick={() => setLieuExercice(lieu === lieuExercice ? '' : lieu)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                lieuExercice === lieu
                  ? 'bg-navy text-white border-navy'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-navy'
              }`}
            >
              {lieu}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1">Affiché à côté de vos avis publiés.</p>
      </div>
    )
  }

  // Sélecteur de la spécialité secondaire — même logique, via un <select> filtré.
  const renderSpecialiteSecondaire = () => {
    if (isEditeur || !specialite || (!specialiteSecondaire && !secSpecOpen)) return null
    return (
      <div className="mt-3">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Autre spécialité <span className="text-gray-400 font-normal">(facultatif)</span>
        </label>
        <select
          value={specialiteSecondaire}
          onChange={(e) => setSpecialiteSecondaire(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue bg-white"
        >
          <option value="">Sélectionnez une autre spécialité</option>
          {SPECIALITES.filter((s) => s !== specialite).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => { setSpecialiteSecondaire(''); setSecSpecOpen(false) }}
          className="text-xs text-gray-400 hover:text-gray-600 mt-2"
        >
          Retirer
        </button>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-navy mb-6">Mon compte</h1>

      {success && (
        <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-6 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 text-red-600 text-sm p-4 rounded-xl mb-6">{error}</div>
      )}

      {pscAssociationOk && (
        <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-6 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          Votre identité médicale a été vérifiée via Pro Santé Connect. Vos évaluations sont maintenant publiées.
        </div>
      )}
      {fusionOk && (
        <div className="bg-green-50 text-green-700 text-sm p-4 rounded-xl mb-6 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          Vos deux comptes ont été fusionnés avec succès.
        </div>
      )}

      {/* Bannière PSC — vérification identité médicale (utilisateurs email/mdp sans RPPS, hors éditeurs) */}
      {!isFromPsc && !isEditeur && !loading && (
        <div className="bg-blue-50 border border-blue-200 rounded-card p-5 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-blue-900 text-sm">Vérifiez votre identité médicale</p>
              <p className="text-xs text-blue-700 mt-0.5 leading-relaxed">
                La connexion via Pro Santé Connect valide votre RPPS et publie immédiatement vos évaluations. Sans cette validation, vos notes restent en attente de vérification et ne sont pas visibles sur la plateforme.
              </p>
              <button
                type="button"
                onClick={() => connectWithPsc({ userId: user?.id })}
                className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Se connecter via Pro Santé Connect
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingEmail && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl mb-6 flex items-start gap-3">
          <Mail className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          <div className="flex-1">
            <p className="font-medium">Changement d&apos;email en attente</p>
            <p className="text-amber-700 mt-0.5">
              Un lien de confirmation a été envoyé à <span className="font-medium">{pendingEmail}</span>. En attendant, votre ancien email reste utilisé pour la connexion et toutes les communications.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancelEmailChange}
            disabled={cancellingEmail}
            className="shrink-0 text-xs font-medium text-amber-700 hover:text-amber-900 underline disabled:opacity-50"
          >
            {cancellingEmail ? 'Annulation...' : 'Annuler'}
          </button>
        </div>
      )}

      {/* Bannière définition de mot de passe — PSC sans password */}
      {needsPassword && (
        <div className="bg-amber-50 border border-amber-200 rounded-card p-6 mb-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className="font-semibold text-amber-900 text-sm">Définissez un mot de passe</p>
              <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                Vous vous êtes connecté via Pro Santé Connect. Pour pouvoir vous reconnecter par email à l&apos;avenir, définissez un mot de passe dès maintenant.
              </p>
            </div>
          </div>
          <form onSubmit={handleInitPassword} className="flex items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-amber-800 mb-1">
                Choisissez un mot de passe <span className="text-amber-500">(6 caractères min.)</span>
              </label>
              <PasswordInput
                value={initPassword}
                onChange={(e) => setInitPassword(e.target.value)}
                required
                minLength={6}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 border border-amber-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-300/40 focus:border-amber-400 bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={initPasswordSubmitting}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-50 rounded-xl transition-colors shrink-0"
            >
              {initPasswordSubmitting ? 'Enregistrement...' : 'Définir'}
            </button>
          </form>
          {initPasswordError && (
            <p className="text-xs text-red-600 mt-2">{initPasswordError}</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Identité professionnelle (fusionné) */}
        <div className="bg-white rounded-card shadow-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-navy">Identité professionnelle</h2>
            {isFromPsc && (
              <span className="flex items-center gap-1 text-xs text-gray-400 bg-surface-light px-2 py-0.5 rounded-full">
                <Lock className="w-3 h-3" />
                Fourni par Pro Santé Connect
              </span>
            )}
          </div>

          {isFromPsc ? (
            /* Champs grisés en lecture seule pour les utilisateurs PSC */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {prenom && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Prénom</label>
                  <input
                    type="text"
                    value={prenom}
                    readOnly
                    className="w-full px-3 py-2.5 border border-gray-100 rounded-xl text-sm bg-surface-light text-gray-500 cursor-not-allowed"
                  />
                </div>
              )}
              {nom && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Nom</label>
                  <input
                    type="text"
                    value={nom}
                    readOnly
                    className="w-full px-3 py-2.5 border border-gray-100 rounded-xl text-sm bg-surface-light text-gray-500 cursor-not-allowed"
                  />
                </div>
              )}
              {/* Spécialité : lecture seule si fournie par PSC, éditable sinon (ex. interne
                  via CPF sans spécialité renvoyée) — sinon champ requis invisible = blocage. */}
              {specialite ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1">
                    <label className="block text-xs font-medium text-gray-600">Spécialité</label>
                    {renderSpecialiteSecondaireTrigger()}
                  </div>
                  <input
                    type="text"
                    value={specialite}
                    readOnly
                    className="w-full px-3 py-2.5 border border-gray-100 rounded-xl text-sm bg-surface-light text-gray-500 cursor-not-allowed"
                  />
                  {renderSpecialiteSecondaire()}
                </div>
              ) : !isEditeur && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Spécialité <span className="text-red-500 font-bold">*</span></label>
                  <select
                    value={specialite}
                    onChange={(e) => setSpecialite(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue bg-white"
                  >
                    <option value="">Sélectionnez votre spécialité</option>
                    {SPECIALITES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}
              {/* Mode d'exercice : idem — éditable si PSC ne l'a pas fourni (Éditeur exclu). */}
              {modeExercice ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1">
                    <label className="block text-xs font-medium text-gray-600">Mode d&apos;exercice</label>
                    {renderModeSecondaireTrigger()}
                  </div>
                  <input
                    type="text"
                    value={modeExercice}
                    readOnly
                    className="w-full px-3 py-2.5 border border-gray-100 rounded-xl text-sm bg-surface-light text-gray-500 cursor-not-allowed"
                  />
                  {renderModeSecondaire()}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Mode d&apos;exercice <span className="text-red-500 font-bold">*</span></label>
                  <div className="flex flex-wrap gap-2">
                    {MODES_EXERCICE.filter((mode) => mode !== 'Éditeur').map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setModeExercice(mode)}
                        className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                          modeExercice === mode
                            ? 'bg-navy text-white border-navy'
                            : 'bg-white text-gray-600 border-gray-200 hover:border-navy'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {renderLieuExercice()}
              {/* Pseudo — éditable même pour les comptes PSC */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1">Pseudo</label>
                <input
                  type="text"
                  value={pseudo}
                  onChange={(e) => setPseudo(e.target.value)}
                  maxLength={50}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                  placeholder="Votre pseudo (optionnel)"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Si laissé vide, vos avis publiés afficheront <span className="font-semibold text-navy">{getDisplayName({ prenom, nom })}</span>
                </p>
              </div>

            </div>
          ) : (
            /* Formulaire éditable pour les non-PSC */
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Prénom <span className="text-red-500 font-bold">*</span></label>
                  <input
                    type="text"
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                    placeholder="Jean"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Nom <span className="text-red-500 font-bold">*</span></label>
                  <input
                    type="text"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                    placeholder="Dupont"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Pseudo</label>
                <input
                  type="text"
                  value={pseudo}
                  onChange={(e) => setPseudo(e.target.value)}
                  maxLength={50}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                  placeholder="Votre pseudo (optionnel)"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Si laissé vide, vos avis publiés afficheront <span className="font-semibold text-navy">{getDisplayName({ prenom, nom })}</span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {!isEditeur && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1">
                      <label className="block text-xs font-medium text-gray-600">Spécialité <span className="text-red-500 font-bold">*</span></label>
                      {renderSpecialiteSecondaireTrigger()}
                    </div>
                    <select
                      value={specialite}
                      onChange={(e) => setSpecialite(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue bg-white"
                    >
                      <option value="">Sélectionnez votre spécialité</option>
                      {SPECIALITES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {renderSpecialiteSecondaire()}
                  </div>
                )}
                <div className={isEditeur ? 'sm:col-span-2' : ''}>
                  <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1">
                    <label className="block text-xs font-medium text-gray-600">Mode d&apos;exercice <span className="text-red-500 font-bold">*</span></label>
                    {renderModeSecondaireTrigger()}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {MODES_EXERCICE.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setModeExercice(mode)}
                        className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                          modeExercice === mode
                            ? 'bg-navy text-white border-navy'
                            : 'bg-white text-gray-600 border-gray-200 hover:border-navy'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                  {renderModeSecondaire()}
                </div>
              </div>

              {renderLieuExercice()}

              {isEditeur && (
                <div className="pt-2 border-t border-gray-100 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Votre solution ou éditeur <span className="text-red-500">*</span>
                    </label>

                    {/* Si un claim existe (en_attente / approuve / rejete) → afficher verrouillé */}
                    {existingClaim && existingClaim.statut !== 'rejete' ? (
                      <div className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 text-gray-500 flex items-center justify-between">
                        <span>{existingClaim.label}</span>
                        {existingClaim.statut === 'approuve' ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <Check className="w-3 h-3" /> Approuvé
                          </span>
                        ) : (
                          <span className="text-xs text-orange-600 font-medium">En attente</span>
                        )}
                      </div>
                    ) : (
                      <>
                        <select
                          value={claimValue}
                          onChange={(e) => setClaimValue(e.target.value)}
                          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue bg-white"
                        >
                          <option value="">Sélectionnez votre solution ou éditeur</option>
                          <option value={LIBRE_TEXTE_VALUE}>Je ne trouve pas dans la liste</option>
                          {claimOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                        <p className="text-xs text-gray-400 mt-1">
                          {existingClaim?.statut === 'rejete'
                            ? `Demande précédente refusée${existingClaim.noteAdmin ? ` : ${existingClaim.noteAdmin}` : ''}. Vous pouvez en soumettre une nouvelle.`
                            : 'Votre demande sera examinée par notre équipe avant validation.'}
                        </p>
                      </>
                    )}
                  </div>
                  {showLibreTexte && !hasLockedClaim && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Nom de votre solution ou éditeur <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={libreTexte}
                        onChange={(e) => setLibreTexte(e.target.value)}
                        placeholder="Ex : MonLogiciel, Éditeur XYZ..."
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                      />
                    </div>
                  )}
                  {claimValue && !showLibreTexte && !hasLockedClaim && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Précisez votre rôle / fonction chez cet éditeur <span className="text-gray-400 font-normal">(facultatif)</span>
                      </label>
                      <textarea
                        value={roleMessage}
                        onChange={(e) => setRoleMessage(e.target.value)}
                        placeholder="Ex : responsable produit, CTO, support utilisateur, etc."
                        rows={3}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue resize-y overflow-y-auto min-h-[72px]"
                      />
                    </div>
                  )}
                </div>
              )}

            </>
          )}
        </div>

        {/* Identifiants de connexion */}
        <div className="bg-white rounded-card shadow-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-navy">Identifiants de connexion</h2>

          {/* Email */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-gray-500">
                Email : {emailReel
                  ? <span className="font-semibold text-navy">{emailReel}</span>
                  : <span className="italic text-gray-400">Non renseignée</span>}
              </p>
              {!showEmailForm && (
                <button
                  type="button"
                  onClick={() => { setShowEmailForm(true); setEmailError(null) }}
                  className="shrink-0 text-xs font-medium text-accent-blue hover:underline"
                >
                  Changer
                </button>
              )}
            </div>
            {showEmailForm && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Nouvel email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => { if (e.key === 'Enter') handleEmailChange() }}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                    placeholder="nouveau@email.com"
                  />
                </div>
                {emailError && <p className="text-xs text-red-600">{emailError}</p>}
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => { setShowEmailForm(false); setNewEmail(''); setEmailError(null) }}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >
                    Annuler
                  </button>
                  <Button
                    variant="primary"
                    type="button"
                    onClick={() => handleEmailChange()}
                    className={emailSubmitting ? 'opacity-50 pointer-events-none' : ''}
                  >
                    {emailSubmitting ? 'Envoi...' : 'Confirmer'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-gray-100" />

          {/* Mot de passe */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-gray-500">
                Mot de passe : <span className="font-semibold text-navy tracking-widest">••••••••</span>
              </p>
              {!showPasswordForm && (
                <button
                  type="button"
                  onClick={() => { setShowPasswordForm(true); setPasswordError(null) }}
                  className="shrink-0 text-xs font-medium text-accent-blue hover:underline"
                >
                  Changer
                </button>
              )}
            </div>
            {showPasswordForm && (
              isFromPsc ? (
                /* Utilisateurs PSC : pas d'ancien mot de passe → envoyer un lien de réinitialisation */
                <div className="space-y-3">
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Vous vous êtes connecté via Pro Santé Connect. Pour définir ou modifier votre mot de passe, nous vous envoyons un lien par email.
                  </p>
                  {resetSent ? (
                    <p className="text-xs text-green-600">
                      Email envoyé à <span className="font-medium">{emailReel}</span>. Vérifiez votre boîte mail.
                    </p>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={async () => {
                          const email = emailReel
                          if (!email) return
                          await resetPassword(email)
                          setResetSent(true)
                          setTimeout(() => setResetSent(false), 10000)
                        }}
                        className="text-xs font-semibold text-white bg-accent-blue hover:bg-accent-blue/90 px-4 py-2 rounded-xl transition-colors"
                      >
                        Envoyer le lien de réinitialisation
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPasswordForm(false); setResetSent(false) }}
                        className="text-xs text-gray-400 hover:text-gray-600"
                      >
                        Annuler
                      </button>
                    </div>
                  )}
                  {resetSent && (
                    <button
                      type="button"
                      onClick={() => { setShowPasswordForm(false); setResetSent(false) }}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      Fermer
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Mot de passe actuel</label>
                    <input
                      ref={currentPasswordRef}
                      type="password"
                      autoComplete="current-password"
                      autoFocus
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                      placeholder="••••••••"
                    />
                    {resetSent ? (
                      <p className="text-xs text-green-600 mt-1.5">
                        Email de réinitialisation envoyé à <span className="font-medium">{emailReel}</span>.
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          const email = emailReel
                          if (!email) return
                          await resetPassword(email)
                          setResetSent(true)
                          setTimeout(() => setResetSent(false), 10000)
                        }}
                        className="text-xs text-gray-400 hover:text-accent-blue hover:underline mt-1.5 block"
                      >
                        Mot de passe oublié ?
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Nouveau mot de passe</label>
                    <PasswordInput
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                      placeholder="6 caractères minimum"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Confirmer le nouveau mot de passe</label>
                    <PasswordInput
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue/20 focus:border-accent-blue"
                      placeholder="6 caractères minimum"
                    />
                  </div>
                  {passwordError && <p className="text-xs text-red-600">{passwordError}</p>}
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => { setShowPasswordForm(false); setNewPassword(''); setConfirmPassword(''); setPasswordError(null); setResetSent(false) }}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      Annuler
                    </button>
                    <Button
                      variant="primary"
                      type="button"
                      onClick={() => handlePasswordChange()}
                      className={passwordSubmitting ? 'opacity-50 pointer-events-none' : ''}
                    >
                      {passwordSubmitting ? 'Mise à jour...' : 'Confirmer'}
                    </Button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* Avatar */}
        <div className="bg-white rounded-card shadow-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-navy">Mon avatar</h2>

          {(selectedAvatar || hasNoAvatar) && !showAvatarPicker ? (
            /* Mode compact — avatar choisi OU pas d'avatar explicite */
            <div className="flex items-center gap-3">
              {selectedAvatar ? (
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(true)}
                  className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-accent-blue ring-2 ring-accent-blue/30 hover:opacity-80 transition-opacity bg-surface-light"
                  title="Changer d'avatar"
                >
                  {selectedAvatarUrl && <img src={selectedAvatarUrl} alt="Mon avatar" className="w-full h-full object-cover" />}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(true)}
                  className="relative w-16 h-16 rounded-full bg-accent-blue/10 flex items-center justify-center text-accent-blue text-xl font-bold border-2 border-gray-200 hover:border-accent-blue transition-colors"
                  title="Choisir un avatar"
                >
                  {(pseudo?.[0] || prenom?.[0] || nom?.[0] || 'U').toUpperCase()}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAvatarPicker(true)}
                className="text-xs font-medium text-accent-blue hover:underline ml-2"
              >
                Changer
              </button>
              {selectedAvatar && (
                <button
                  type="button"
                  onClick={async () => {
                    await removeAvatar()
                    setSelectedAvatar(null)
                    setHasNoAvatar(true)
                    initialValuesRef.current.selectedAvatar = null
                  }}
                  className="text-xs font-medium text-gray-400 hover:text-red-500 hover:underline ml-2"
                  title="Supprimer mon avatar — afficher juste mon initiale à la place"
                >
                  Supprimer
                </button>
              )}
            </div>
          ) : (
            /* Grille de sélection */
            <>
              {!selectedAvatar && (
                <p className="text-xs text-gray-500">Sélectionnez une image qui vous représente sur la plateforme.</p>
              )}

              {avatars.some((a) => a.isPersonal) && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-navy uppercase tracking-wide">Mes avatars personnels</h3>
                  <div className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-10 gap-3">
                    {avatars.filter((a) => a.isPersonal).map((avatar) => (
                      <div key={avatar.id} className="relative group">
                        <button
                          type="button"
                          onClick={() => { setSelectedAvatar(avatar.id); setHasNoAvatar(false); setShowAvatarPicker(false) }}
                          className={`relative rounded-full overflow-hidden border-2 transition-all aspect-square bg-surface-light w-full ${
                            selectedAvatar === avatar.id
                              ? 'border-accent-blue ring-2 ring-accent-blue/30 scale-110'
                              : 'border-transparent hover:border-gray-300'
                          }`}
                        >
                          <img src={avatar.url} alt="" className="w-full h-full object-cover" />
                          {selectedAvatar === avatar.id && (
                            <div className="absolute inset-0 bg-accent-blue/20 flex items-center justify-center">
                              <Check className="w-4 h-4 text-white drop-shadow" />
                            </div>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm('Supprimer définitivement cet avatar personnel ?')) return
                            await deletePersonalAvatar(avatar.id)
                            if (selectedAvatar === avatar.id) {
                              setSelectedAvatar(null)
                              initialValuesRef.current.selectedAvatar = null
                            }
                            getAvatars().then(setAvatars).catch(() => {})
                          }}
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs leading-none shadow"
                          title="Supprimer cet avatar"
                          aria-label="Supprimer cet avatar"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {avatars.some((a) => a.isPersonal) && (
                  <h3 className="text-xs font-semibold text-navy uppercase tracking-wide">Catalogue</h3>
                )}
                <div className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-10 gap-3">
                  {/* Médaillon "Aucun avatar" en première position */}
                  <button
                    type="button"
                    onClick={async () => {
                      await removeAvatar()
                      setSelectedAvatar(null)
                      setHasNoAvatar(true)
                      setShowAvatarPicker(false)
                      initialValuesRef.current.selectedAvatar = null
                    }}
                    className={`relative rounded-full overflow-hidden border-2 transition-all aspect-square bg-gray-50 flex items-center justify-center ${
                      !selectedAvatar && hasNoAvatar
                        ? 'border-accent-blue ring-2 ring-accent-blue/30 scale-110'
                        : 'border-gray-300 hover:border-red-300'
                    }`}
                    title="Aucun avatar — afficher juste mon initiale à la place"
                  >
                    <Ban className="w-1/2 h-1/2 text-gray-400" />
                    {!selectedAvatar && hasNoAvatar && (
                      <div className="absolute inset-0 bg-accent-blue/20 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white drop-shadow" />
                      </div>
                    )}
                  </button>
                  {avatars.filter((a) => !a.isPersonal).map((avatar) => (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => { setSelectedAvatar(avatar.id); setHasNoAvatar(false); setShowAvatarPicker(false) }}
                      className={`relative rounded-full overflow-hidden border-2 transition-all aspect-square bg-surface-light ${
                        selectedAvatar === avatar.id
                          ? 'border-accent-blue ring-2 ring-accent-blue/30 scale-110'
                          : 'border-transparent hover:border-gray-300'
                      }`}
                    >
                      <img src={avatar.url} alt="" className="w-full h-full object-cover" />
                      {selectedAvatar === avatar.id && (
                        <div className="absolute inset-0 bg-accent-blue/20 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white drop-shadow" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
              {showAvatarPicker && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker(false)}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >
                    Annuler
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-gray-100">
                <RequestCustomAvatar
                  onSelected={(avatarId) => {
                    setSelectedAvatar(avatarId)
                    setHasNoAvatar(false)
                    setShowAvatarPicker(false)
                    initialValuesRef.current.selectedAvatar = avatarId
                    getAvatars().then(setAvatars).catch(() => {})
                  }}
                />
              </div>
            </>
          )}
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <Button
            variant="primary"
            className={!isValid || !isDirty || submitting ? 'opacity-50 pointer-events-none' : ''}
          >
            {submitting ? 'Enregistrement...' : 'Enregistrer les modifications'}
          </Button>
        </div>
      </form>

      {/* Zone de danger */}
      <div className="mt-8 border border-red-200 rounded-card p-5">
        <h2 className="text-sm font-semibold text-red-600 mb-1">Zone de danger</h2>
        <p className="text-xs text-gray-500 mb-4">
          La suppression de votre compte est définitive et irréversible.
        </p>
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="flex items-center gap-2 text-sm font-medium text-red-500 hover:text-white hover:bg-red-500 border border-red-300 hover:border-red-500 px-4 py-2 rounded-xl transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Supprimer mon compte
        </button>
      </div>

      {showDeleteModal && (
        <DeleteAccountModal onClose={() => setShowDeleteModal(false)} />
      )}
    </div>
  )
}
