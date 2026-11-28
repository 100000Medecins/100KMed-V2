'use client'

import { useState, useTransition, useRef, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Sparkles, ChevronDown, ChevronUp, Images, Instagram, Minimize2, Maximize2, Undo2 } from 'lucide-react'
import RichTextEditor from '@/components/admin/RichTextEditor'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import Select from '@/components/ui/Select'
import Modal from '@/components/ui/Modal'
import DraftBanner from '@/components/admin/DraftBanner'
import DiffModal, { countDiffChars, MIN_DIFF_CHARS } from '@/components/admin/DiffModal'
import { useDraft } from '@/lib/hooks/useDraft'
import { updateArticleImageCouverture } from '@/lib/actions/admin'
import type { UnsplashPhoto } from '@/app/api/suggerer-image/route'
import {
  LONGUEURS_ARTICLE,
  compterMots,
  reecritureIndisponible,
  type LongueurArticle,
  type SensReecriture,
} from '@/lib/longueurs-article'

// Chargé à l'ouverture seulement (canvas, police Space Grotesk).
const StudioVisuel = dynamic(() => import('@/components/admin/StudioVisuel'), { ssr: false })

type Cat = { id: string; nom: string }

type Article = {
  id?: string
  titre?: string
  slug?: string
  extrait?: string | null
  contenu?: string | null
  image_couverture?: string | null
  meta_description?: string | null
  id_categorie?: string | null
  statut?: string
  scheduled_at?: string | null
  date_publication?: string | null
}

// Extrait la date locale Paris (YYYY-MM-DD) depuis un ISO UTC
function toParisDate(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(iso))
}

// Extrait l'heure locale Paris (0-23) depuis un ISO UTC
function toParisHour(iso: string | null | undefined): number | null {
  if (!iso) return null
  const h = parseInt(new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Paris', hour: 'numeric', hour12: false,
  }).format(new Date(iso)))
  return isNaN(h) ? null : h % 24
}

// Convertit une date Paris (YYYY-MM-DD) + heure Paris → ISO UTC
function parisToUTC(dateStr: string, hour: number): string {
  // Offset Paris sur ce jour : on compare midi UTC avec midi Paris
  const noonUTC = new Date(`${dateStr}T12:00:00Z`)
  const parisNoon = parseInt(new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Paris', hour: 'numeric', hour12: false,
  }).format(noonUTC))
  const offset = parisNoon - 12 // +1 hiver, +2 été

  let utcHour = hour - offset
  let d = dateStr
  if (utcHour < 0)  { utcHour += 24; const t = new Date(`${dateStr}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - 1); d = t.toISOString().slice(0, 10) }
  if (utcHour >= 24) { utcHour -= 24; const t = new Date(`${dateStr}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + 1); d = t.toISOString().slice(0, 10) }
  return `${d}T${String(utcHour).padStart(2, '0')}:00:00.000Z`
}

interface ArticleFormProps {
  article?: Article | null
  categories: Cat[]
  action: (formData: FormData) => Promise<{ error?: string } | void>
  /** Brief pré-rempli depuis une proposition de sujet (admin blog). */
  initialBrief?: string
  initialLongueur?: LongueurArticle
  /** Proposition à marquer « développée » une fois l'article créé. */
  propositionId?: string
}

function slugify(str: string) {
  return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-')
}

const labelClass = 'block text-sm font-medium text-navy mb-1.5'

export default function ArticleForm({
  article,
  categories,
  action,
  initialBrief,
  initialLongueur,
  propositionId,
}: ArticleFormProps) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const [statut, setStatut] = useState(article?.statut ?? 'brouillon')
  const [scheduledDate, setScheduledDate] = useState(() => toParisDate(article?.scheduled_at))
  const [scheduledHour, setScheduledHour] = useState<number | null>(() => toParisHour(article?.scheduled_at))
  const aujourdhuiParis = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())

  // Date de publication affichée sur le site (article publié uniquement).
  // Jour inchangé → on renvoie l'horodatage d'origine tel quel ; jour modifié → midi, heure de Paris.
  // Vide → le serveur conserve la date existante, ou prend la date du jour à la première publication.
  const [datePublicationJour, setDatePublicationJour] = useState(() => toParisDate(article?.date_publication))
  const datePublicationEnvoyee =
    statut !== 'publié' || !datePublicationJour ? ''
    : datePublicationJour === toParisDate(article?.date_publication) ? (article?.date_publication ?? '')
    : parisToUTC(datePublicationJour, 12)

  // Champs contrôlés (pour pouvoir les peupler depuis la génération)
  const [titre, setTitre] = useState(article?.titre ?? '')
  const [extrait, setExtrait] = useState(article?.extrait ?? '')
  const [metaDescription, setMetaDescription] = useState(article?.meta_description ?? '')
  const [contenu, setContenu] = useState(article?.contenu ?? '')
  const [slug, setSlug] = useState(article?.slug ?? '')
  const [slugManual, setSlugManual] = useState(!!article?.slug)
  const [editorKey, setEditorKey] = useState(0)

  // Image
  const [imageUrl, setImageUrl] = useState(article?.image_couverture ?? '')
  const [imageUploading, setImageUploading] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const [studioOuvert, setStudioOuvert] = useState(false)

  // Génération article
  const [showGenerer, setShowGenerer] = useState(!article?.id)
  const [brief, setBrief] = useState(initialBrief ?? '')
  const [longueur, setLongueur] = useState<LongueurArticle>(initialLongueur ?? 'article')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)

  // Réécriture du contenu en place (plus court / plus long). Rien n'est enregistré :
  // le résultat remplace le texte du formulaire, les versions remplacées sont empilées.
  const [reecritureEnCours, setReecritureEnCours] = useState<SensReecriture | null>(null)
  const [versionsPrecedentes, setVersionsPrecedentes] = useState<string[]>([])
  const [reecritureInfo, setReecritureInfo] = useState<{ texte: string; avertissements: string[] } | null>(null)
  const [reecritureErreur, setReecritureErreur] = useState<string | null>(null)
  const motsContenu = useMemo(() => compterMots(contenu), [contenu])

  // ────────────────────────────────────────────
  // Autosave / brouillon (localStorage)
  // ────────────────────────────────────────────
  const draftKey = useMemo(
    () => `draft:articles:${article?.id ?? 'new'}`,
    [article?.id]
  )
  const draftValues = useMemo(
    () => ({ titre, slug, extrait, metaDescription, contenu, imageUrl }),
    [titre, slug, extrait, metaDescription, contenu, imageUrl]
  )
  // Dernière modif côté BDD (utilisée pour décider si le brouillon local est plus récent).
  const articleUpdatedAtMs = useMemo(() => {
    const raw = (article as unknown as { updated_at?: string | null } | null)?.updated_at
    return raw ? new Date(raw).getTime() : 0
  }, [article])

  const { getDraft, clearDraft, lastSavedAt } = useDraft({
    key: draftKey,
    values: draftValues,
    enabled: !isPending && !isGenerating && !reecritureEnCours, // ne pas écraser pendant la génération IA ou la sauvegarde
  })

  // Au montage : si un brouillon plus récent que la BDD existe, on propose de le restaurer.
  const [pendingDraft, setPendingDraft] = useState<number | null>(null)
  useEffect(() => {
    const d = getDraft()
    if (d && d.savedAt > articleUpdatedAtMs) setPendingDraft(d.savedAt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function restoreDraft() {
    const d = getDraft()
    if (!d) return
    setTitre(d.values.titre as string)
    setSlug(d.values.slug as string)
    setSlugManual(true) // on respecte le slug du brouillon, ne pas le réécraser par slugify(titre)
    setExtrait(d.values.extrait as string)
    setMetaDescription(d.values.metaDescription as string)
    setContenu(d.values.contenu as string)
    setImageUrl(d.values.imageUrl as string)
    setEditorKey((k) => k + 1) // force le rechargement du RichTextEditor avec le contenu restauré
    setVersionsPrecedentes([])
    setReecritureInfo(null)
    setPendingDraft(null)
  }

  function discardDraft() {
    clearDraft()
    setPendingDraft(null)
  }

  // Suggestions d'images
  const [imageSuggestions, setImageSuggestions] = useState<UnsplashPhoto[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestionQuery, setSuggestionQuery] = useState(titre)
  const [suggestionProvider, setSuggestionProvider] = useState<'unsplash' | 'pexels'>('unsplash')
  const [usedKeywords, setUsedKeywords] = useState<string | null>(null)
  const [previewPhoto, setPreviewPhoto] = useState<UnsplashPhoto | null>(null)

  async function handleSuggestImages(providerOverride?: 'unsplash' | 'pexels') {
    const query = suggestionQuery.trim() || titre.trim()
    if (!query) return
    const provider = providerOverride ?? suggestionProvider
    setIsLoadingSuggestions(true)
    setSuggestionsError(null)
    setShowSuggestions(true)
    setUsedKeywords(null)
    try {
      const res = await fetch('/api/suggerer-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titre: query, provider }),
      })
      const data = await res.json()
      if (!res.ok) { setSuggestionsError(data.error ?? 'Erreur'); return }
      setImageSuggestions(data.photos ?? [])
      setUsedKeywords(data.keywords ?? null)
    } catch {
      setSuggestionsError('Erreur réseau')
    } finally {
      setIsLoadingSuggestions(false)
    }
  }

  async function handleSelectUnsplashPhoto(photo: UnsplashPhoto) {
    setImageUrl(photo.regular_url)
    setShowSuggestions(false)
    if (article?.id) await updateArticleImageCouverture(article.id, photo.regular_url)
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImageUploading(true)
    setImageError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) { setImageError(json.error ?? 'Erreur upload'); return }
      setImageUrl(json.url)
      if (article?.id) await updateArticleImageCouverture(article.id, json.url)
    } catch { setImageError('Erreur réseau') }
    finally { setImageUploading(false); if (imageRef.current) imageRef.current.value = '' }
  }

  async function handleGenerate() {
    if (!brief.trim()) return
    setIsGenerating(true)
    setGenerateError(null)
    try {
      const res = await fetch('/api/generer-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sujet: brief, longueur }),
      })
      const data = await res.json()
      if (!res.ok) { setGenerateError(data.error ?? 'Erreur lors de la génération'); return }

      setTitre(data.titre ?? '')
      if (!slugManual) setSlug(slugify(data.titre ?? ''))
      setExtrait(data.chapeau ?? '')
      setMetaDescription(data.meta_description ?? '')
      setContenu(data.contenu_html ?? '')
      setEditorKey((k) => k + 1) // force le rechargement du RichTextEditor
      // Nouveau texte : « revenir à la version précédente » ne doit pas ressortir une version d'avant la génération.
      setVersionsPrecedentes([])
      setReecritureInfo(null)
    } catch {
      setGenerateError('Erreur réseau')
    } finally {
      setIsGenerating(false)
    }
  }

  async function handleReecrire(sens: SensReecriture) {
    const avant = contenu
    setReecritureEnCours(sens)
    setReecritureErreur(null)
    setReecritureInfo(null)
    try {
      const res = await fetch('/api/reecrire-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenu: avant, sens, titre, chapeau: extrait }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || typeof data?.contenu_html !== 'string') {
        setReecritureErreur(data?.error ?? 'Erreur lors de la réécriture')
        return
      }
      setVersionsPrecedentes((v) => [...v, avant])
      setContenu(data.contenu_html)
      setEditorKey((k) => k + 1) // force le rechargement du RichTextEditor
      setReecritureInfo({
        texte: `Texte réécrit en plus ${sens === 'plus_court' ? 'court' : 'long'} : ${data.motsAvant} → ${data.motsApres} mots.`,
        avertissements: Array.isArray(data.avertissements) ? data.avertissements : [],
      })
    } catch {
      setReecritureErreur('Erreur réseau')
    } finally {
      setReecritureEnCours(null)
    }
  }

  function revenirVersionPrecedente() {
    const precedente = versionsPrecedentes[versionsPrecedentes.length - 1]
    if (precedente === undefined) return
    setVersionsPrecedentes((v) => v.slice(0, -1))
    setContenu(precedente)
    setEditorKey((k) => k + 1)
    setReecritureInfo(null)
    setReecritureErreur(null)
  }

  // Diff modal — confirmation avant écrasement si grosse modification.
  const [pendingFormData, setPendingFormData] = useState<FormData | null>(null)
  const oldContenu = article?.contenu ?? ''

  function submitToServer(formData: FormData) {
    startTransition(async () => {
      const result = await action(formData)
      if (result?.error) {
        setError(result.error)
        return
      }
      // Sauvegarde serveur réussie → on efface le brouillon local
      clearDraft()
    })
  }

  function handleSubmit(formData: FormData) {
    formData.set('titre', titre)
    formData.set('extrait', extrait)
    formData.set('meta_description', metaDescription)
    formData.set('contenu', contenu)
    formData.set('slug', slug)
    formData.set('image_couverture', imageUrl)
    // Si modification existante (article?.id) ET contenu HTML changé significativement,
    // demander confirmation via DiffModal (bretelle anti-écrasement). Sur création
    // d'un nouvel article (pas d'article.id), pas de diff possible.
    if (article?.id && countDiffChars(oldContenu, contenu) >= MIN_DIFF_CHARS) {
      setPendingFormData(formData)
      return
    }
    submitToServer(formData)
  }

  return (
    <>
    <DiffModal
      open={pendingFormData !== null}
      oldContent={oldContenu}
      newContent={contenu}
      onCancel={() => setPendingFormData(null)}
      onConfirm={() => {
        if (pendingFormData) {
          submitToServer(pendingFormData)
          setPendingFormData(null)
        }
      }}
      title={`Confirmer les modifications — ${titre || 'article'}`}
      pending={isPending}
    />
    <form action={handleSubmit} className="space-y-6">
      {/* Proposition de sujet à l'origine de cet article — marquée développée à la création. */}
      {propositionId && <input type="hidden" name="proposition_id" value={propositionId} />}

      {pendingDraft !== null && (
        <DraftBanner
          draftSavedAt={pendingDraft}
          onRestore={restoreDraft}
          onDiscard={discardDraft}
        />
      )}

      {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl">{error}</div>}

      {/* ── Panneau Générer avec Claude ── */}
      <div className="bg-gradient-to-r from-accent-blue/5 to-accent-pink/5 border border-accent-blue/20 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGenerer((v) => !v)}
          className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/40 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-blue" />
            <span className="text-sm font-semibold text-navy">Générer avec Claude</span>
            {article?.id && <span className="text-xs text-gray-400">(remplacera le contenu actuel)</span>}
          </div>
          {showGenerer ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>

        {showGenerer && (
          <div className="px-5 pb-5 space-y-3 border-t border-accent-blue/10">
            <p className="text-xs text-gray-500 mt-3">
              Décrivez le sujet, l&apos;angle ou les points clés à aborder. Claude générera le titre, le chapeau, le contenu et la méta description.
            </p>
            <Textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              rows={3}
              placeholder="Ex : L'impact de l'IA sur la consultation de médecine générale — focus sur les outils d'aide à la prescription et les risques de dépendance algorithmique..."
            />
            {generateError && (
              <p className="text-xs text-red-600">{generateError}</p>
            )}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex gap-1 p-1 bg-white border border-gray-200 rounded-button">
                {LONGUEURS_ARTICLE.map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant={longueur === opt.value ? 'secondary' : 'ghost'}
                    aria-pressed={longueur === opt.value}
                    onClick={() => setLongueur(opt.value)}
                  >
                    {opt.label}
                    <span className="opacity-60 font-normal">{opt.hint}</span>
                  </Button>
                ))}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="md"
                leftIcon={<Sparkles className="w-4 h-4" />}
                onClick={handleGenerate}
                loading={isGenerating}
                disabled={!brief.trim()}
              >
                {isGenerating ? 'Génération en cours…' : 'Générer l\'article'}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Colonne principale */}
        <div className="md:col-span-2 space-y-5">

          {/* Titre */}
          <div>
            <label htmlFor="titre" className={labelClass}>Titre *</label>
            <Input
              id="titre" type="text" required
              value={titre}
              onChange={(e) => {
                setTitre(e.target.value)
                if (!slugManual) setSlug(slugify(e.target.value))
              }}
              placeholder="Titre de l'article"
            />
          </div>

          {/* Slug */}
          <div>
            <label className={labelClass}>Slug (URL)</label>
            <div className="flex gap-2 items-center">
              <span className="text-sm text-gray-400 shrink-0">/blog/</span>
              <Input
                type="text" value={slug}
                onChange={(e) => { setSlug(e.target.value); setSlugManual(true) }}
                placeholder="url-de-larticle"
              />
            </div>
          </div>

          {/* Extrait / Chapeau */}
          <div>
            <label htmlFor="extrait" className={labelClass}>Extrait / Chapeau</label>
            <Textarea
              id="extrait" rows={3}
              value={extrait}
              onChange={(e) => setExtrait(e.target.value)}
              placeholder="Résumé court affiché sur la carte et en intro de l'article"
            />
          </div>

          {/* Contenu WYSIWYG */}
          <div>
            <div className="flex flex-wrap items-end justify-between gap-2 mb-1.5">
              <label className="block text-sm font-medium text-navy">
                Contenu
                {motsContenu > 0 && <span className="ml-2 text-xs font-normal text-gray-400">≈ {motsContenu} mots</span>}
              </label>
              {motsContenu > 0 && (
                <div className="flex items-center gap-1.5">
                  {([
                    { sens: 'plus_court', label: 'Plus court', icone: <Minimize2 className="w-3.5 h-3.5" /> },
                    { sens: 'plus_long', label: 'Plus long', icone: <Maximize2 className="w-3.5 h-3.5" /> },
                  ] as const).map((b) => {
                    const indisponible = reecritureIndisponible(motsContenu, b.sens)
                    return (
                      <Button
                        key={b.sens}
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={b.icone}
                        onClick={() => handleReecrire(b.sens)}
                        loading={reecritureEnCours === b.sens}
                        disabled={!!indisponible || reecritureEnCours !== null || isGenerating}
                        title={indisponible ?? `Réécrire le texte en place, en version plus ${b.sens === 'plus_court' ? 'courte' : 'longue'} (Claude)`}
                      >
                        {reecritureEnCours === b.sens ? 'Réécriture…' : b.label}
                      </Button>
                    )
                  })}
                </div>
              )}
            </div>
            {reecritureErreur && (
              <p className="mb-2 text-xs text-red-600 bg-red-50 rounded-button px-3 py-2">{reecritureErreur}</p>
            )}
            {(reecritureInfo || versionsPrecedentes.length > 0) && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs bg-accent-blue/5 border border-accent-blue/20 rounded-button px-3 py-2">
                <div className="space-y-0.5">
                  {reecritureInfo && <p className="text-navy">{reecritureInfo.texte}</p>}
                  {reecritureInfo?.avertissements.map((a) => (
                    <p key={a} className="text-amber-700">{a}</p>
                  ))}
                  <p className="text-gray-500">Rien n&apos;est enregistré tant que vous ne cliquez pas sur « {article?.id ? 'Mettre à jour' : 'Créer l\'article'} ».</p>
                </div>
                {versionsPrecedentes.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<Undo2 className="w-3.5 h-3.5" />}
                    onClick={revenirVersionPrecedente}
                    disabled={reecritureEnCours !== null}
                  >
                    Revenir à la version précédente
                  </Button>
                )}
              </div>
            )}
            <RichTextEditor key={editorKey} initialContent={contenu} onChange={setContenu} minHeight={320} />
          </div>
        </div>

        {/* Colonne latérale */}
        <div className="space-y-5">

          {/* Statut */}
          <div className="bg-white border border-gray-200 rounded-card p-4 space-y-3">
            <label className={labelClass}>Publication</label>
            <Select
              name="statut"
              value={statut}
              onChange={(e) => {
                setStatut(e.target.value)
                if (e.target.value === 'publié') { setScheduledDate(''); setScheduledHour(null) }
              }}
            >
              <option value="brouillon">Brouillon</option>
              <option value="publié">Publié</option>
            </Select>
            {statut === 'publié' && (
              <div>
                <label htmlFor="date_publication_jour" className="block text-xs text-gray-500 mb-1.5">
                  Date de publication affichée
                </label>
                <Input
                  id="date_publication_jour"
                  type="date"
                  value={datePublicationJour}
                  onChange={(e) => setDatePublicationJour(e.target.value)}
                  max={aujourdhuiParis}
                />
                {!datePublicationJour && (
                  <p className="mt-1 text-xs text-gray-400">
                    {article?.date_publication
                      ? 'Laissez vide pour conserver la date actuelle.'
                      : 'Laissez vide pour publier à la date du jour.'}
                  </p>
                )}
              </div>
            )}
            <input type="hidden" name="date_publication" value={datePublicationEnvoyee} />
            {statut === 'brouillon' && (
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">
                  Programmer la publication <span className="text-gray-400">(heure de Paris)</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    min={aujourdhuiParis}
                    className="flex-1"
                  />
                  <Select
                    value={scheduledHour ?? ''}
                    onChange={(e) => setScheduledHour(e.target.value !== '' ? parseInt(e.target.value) : null)}
                    fullWidth={false}
                    className="w-28"
                  >
                    <option value="">--h--</option>
                    {Array.from({ length: 24 }, (_, i) => (
                      <option key={i} value={i}>{String(i).padStart(2, '0')}h00</option>
                    ))}
                  </Select>
                </div>
                {(scheduledDate || scheduledHour !== null) && (
                  <button
                    type="button"
                    onClick={() => { setScheduledDate(''); setScheduledHour(null) }}
                    className="mt-1 text-xs text-gray-400 hover:text-red-400 transition-colors"
                  >
                    Annuler la programmation
                  </button>
                )}
              </div>
            )}
            <input
              type="hidden"
              name="scheduled_at"
              value={(scheduledDate && scheduledHour !== null) ? parisToUTC(scheduledDate, scheduledHour) : ''}
            />
          </div>

          {/* Catégorie */}
          <div className="bg-white border border-gray-200 rounded-card p-4 space-y-3">
            <label className={labelClass}>Catégorie</label>
            <Select name="id_categorie" defaultValue={article?.id_categorie ?? ''}>
              <option value="">— Aucune —</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.nom}</option>
              ))}
            </Select>
          </div>

          {/* Image de couverture */}
          <div className="bg-white border border-gray-200 rounded-card p-4 space-y-3">
            <label className={labelClass}>Image de couverture</label>
            <input type="hidden" name="image_couverture" value={imageUrl} />
            <input ref={imageRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageChange} />
            {imageUrl && (
              <img src={imageUrl} alt="Couverture" className="w-full h-32 object-cover rounded-xl border border-gray-100" />
            )}
            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              loading={imageUploading}
              onClick={() => imageRef.current?.click()}
            >
              {imageUploading ? 'Upload...' : imageUrl ? 'Changer l\'image' : 'Uploader une image'}
            </Button>
            <div className="space-y-1.5">
              <div className="flex gap-1 p-1 border border-gray-200 rounded-button w-fit">
                {(['unsplash', 'pexels'] as const).map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={suggestionProvider === p ? 'primary' : 'ghost'}
                    aria-pressed={suggestionProvider === p}
                    onClick={() => setSuggestionProvider(p)}
                  >
                    {p === 'unsplash' ? 'Unsplash' : 'Pexels'}
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  type="text"
                  value={suggestionQuery}
                  onChange={(e) => setSuggestionQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSuggestImages() } }}
                  placeholder={titre || 'Mots-clés pour la recherche…'}
                  className="flex-1 min-w-0"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  className="flex-shrink-0"
                  leftIcon={<Images className="w-4 h-4" />}
                  onClick={() => handleSuggestImages()}
                  disabled={isLoadingSuggestions || (!suggestionQuery.trim() && !titre.trim())}
                  title="Suggérer des images"
                >
                  {isLoadingSuggestions ? 'Recherche…' : 'Suggérer'}
                </Button>
              </div>
            </div>
            {imageUrl && (
              <Button
                type="button"
                variant="danger"
                size="md"
                fullWidth
                onClick={async () => { setImageUrl(''); setShowSuggestions(false); if (article?.id) await updateArticleImageCouverture(article.id, null) }}
              >
                Supprimer l&apos;image
              </Button>
            )}
            {imageError && <p className="text-xs text-red-600">{imageError}</p>}

            {/* Visuel Instagram (post 4:5 et story 9:16) tiré de la couverture */}
            <div className="space-y-1.5 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="md"
                fullWidth
                leftIcon={<Instagram className="w-4 h-4" />}
                disabled={!article?.id || !imageUrl}
                onClick={() => setStudioOuvert(true)}
              >
                Visuel Instagram
              </Button>
              {!article?.id ? (
                <p className="text-xs text-gray-400">Enregistrez d&apos;abord l&apos;article.</p>
              ) : !imageUrl ? (
                <p className="text-xs text-gray-400">Choisissez d&apos;abord une couverture.</p>
              ) : null}
            </div>

            {/* Grille de suggestions Unsplash */}
            {showSuggestions && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">Cliquez sur une photo pour la prévisualiser</p>
                    {usedKeywords && (
                      <p className="text-[10px] text-gray-400 mt-0.5 truncate">Recherche : <span className="font-mono">{usedKeywords}</span></p>
                    )}
                  </div>
                  <button type="button" onClick={() => setShowSuggestions(false)} className="text-xs text-gray-400 hover:text-gray-600 flex-shrink-0">Fermer</button>
                </div>
                {suggestionsError && <p className="text-xs text-red-600">{suggestionsError}</p>}
                {isLoadingSuggestions && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                )}
                {!isLoadingSuggestions && imageSuggestions.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {imageSuggestions.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setPreviewPhoto(photo)}
                        className="relative group h-16 overflow-hidden rounded-lg border-2 border-transparent hover:border-accent-blue transition-all"
                        title={`Prévisualiser — ${photo.photographer}`}
                      >
                        <img src={photo.thumb_url} alt={photo.alt} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                          <span className="opacity-0 group-hover:opacity-100 text-white text-[10px] font-medium bg-black/50 rounded px-1.5 py-0.5 transition-opacity">Voir</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-[10px] text-gray-400 text-center">
                  {suggestionProvider === 'pexels'
                    ? <>Photos via <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-600">Pexels</a></>
                    : <>Photos via <a href="https://unsplash.com?utm_source=100000medecins&utm_medium=referral" target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-600">Unsplash</a></>
                  }
                </p>
              </div>
            )}

            {/* Modal prévisualisation */}
            <Modal open={previewPhoto !== null} onClose={() => setPreviewPhoto(null)} size="xl">
              {previewPhoto && (
                <>
                  <img src={previewPhoto.small_url} alt={previewPhoto.alt} className="w-full object-contain max-h-[60vh]" />
                  <Modal.Footer className="justify-between">
                    <p className="text-xs text-gray-400">
                      Photo par <a href={previewPhoto.photographer_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-600">{previewPhoto.photographer}</a> · {previewPhoto.source === 'pexels' ? 'Pexels' : 'Unsplash'}
                    </p>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button type="button" variant="ghost" size="md" onClick={() => setPreviewPhoto(null)}>Annuler</Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={() => { handleSelectUnsplashPhoto(previewPhoto); setPreviewPhoto(null) }}
                      >
                        Sélectionner cette photo
                      </Button>
                    </div>
                  </Modal.Footer>
                </>
              )}
            </Modal>
          </div>

          {/* Meta description */}
          <div className="bg-white border border-gray-200 rounded-card p-4 space-y-3">
            <label htmlFor="meta_description" className={labelClass}>Meta description (SEO)</label>
            <Textarea
              id="meta_description" rows={3}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Description pour les moteurs de recherche..."
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-4 pt-6 border-t border-gray-100">
        <Button loading={isPending}>
          {isPending ? 'Enregistrement...' : article?.id ? 'Mettre à jour' : 'Créer l\'article'}
        </Button>
        <Button variant="outline" href="/admin/blog">Annuler</Button>
        {lastSavedAt && (
          <span className="text-xs text-gray-400">
            Brouillon enregistré automatiquement{' '}
            {new Date(lastSavedAt).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        )}
      </div>
    </form>
    {/* Hors du formulaire : aucun de ses boutons ne doit l'envoyer. */}
    {studioOuvert && article?.id && imageUrl && (
      <StudioVisuel
        open
        onClose={() => setStudioOuvert(false)}
        articleId={article.id}
        photoUrl={imageUrl}
        titre={titre}
        nomFichier={slug || 'article'}
      />
    )}
    </>
  )
}
