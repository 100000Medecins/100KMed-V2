import AssistantEssai from '@/components/admin/AssistantEssai'

export default function AdminAssistantPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy">Assistant</h1>
        <p className="text-sm text-gray-500 mt-1">
          Version d&apos;essai, visible seulement dans l&apos;admin : posez une question sur les logiciels, la réponse
          s&apos;appuie sur les avis publiés et les articles du blog, et cherche sur le web les tarifs (site de l&apos;éditeur)
          et les règles officielles (ANS, Assurance Maladie, Légifrance). Rien n&apos;est enregistré.
        </p>
      </div>
      <AssistantEssai />
    </div>
  )
}
