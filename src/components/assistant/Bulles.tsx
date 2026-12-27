import Card from '@/components/ui/Card'
import { sanitizeHtml } from '@/lib/sanitize'

export function BulleQuestion({ texte }: { texte: string }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] bg-navy text-white text-sm rounded-card px-4 py-3 whitespace-pre-wrap break-words">
      {texte}
    </div>
  )
}

/** Réponse de l'assistant (HTML nettoyé). `children` : détails affichés sous la réponse. */
export function BulleReponse({ html, children }: { html: string; children?: React.ReactNode }) {
  return (
    <Card>
      <div
        className="text-sm text-gray-700 leading-relaxed space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:text-accent-blue [&_a]:underline"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
      />
      {children}
    </Card>
  )
}

export function BulleAttente() {
  return <Card><p className="text-sm text-gray-500 animate-pulse">Recherche dans les avis…</p></Card>
}
