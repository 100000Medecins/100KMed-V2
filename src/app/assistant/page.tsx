export const revalidate = 3600 // page statique ; l'interrupteur de l'admin la rafraîchit aussitôt

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AssistantMedecin from '@/components/assistant/AssistantMedecin'
import Footer from '@/components/layout/Footer'
import Navbar from '@/components/layout/Navbar'
import Breadcrumb from '@/components/ui/Breadcrumb'
import { getAssistantActif } from '@/lib/db/settings'

const TITRE = 'Posez votre question sur les logiciels médicaux'
const DESCRIPTION = 'Une réponse courte, appuyée sur les avis des médecins qui utilisent ces logiciels et sur les articles de 100 000 Médecins.'

export const metadata: Metadata = {
  title: TITRE,
  description: DESCRIPTION,
  alternates: { canonical: '/assistant' },
}

export default async function AssistantPage() {
  if (!(await getAssistantActif())) notFound()
  return (
    <>
      <Navbar />
      <main className="pt-[72px]">
        <section className="bg-hero-gradient pb-8 md:pb-12">
          <div className="max-w-7xl mx-auto px-6 pt-4 pb-3 md:pb-10 min-[1150px]:pl-[200px]">
            <Breadcrumb variant="light" items={[{ label: 'Accueil', href: '/' }, { label: 'Assistant' }]} />
          </div>
          <div className="max-w-3xl mx-auto px-6">
            <h1 className="text-2xl md:text-3xl font-bold text-white">{TITRE}</h1>
            <p className="mt-3 text-sm md:text-base text-white/75 leading-relaxed">{DESCRIPTION}</p>
          </div>
        </section>
        <section className="max-w-3xl mx-auto px-6 py-8 md:py-10">
          <AssistantMedecin />
        </section>
      </main>
      <Footer />
    </>
  )
}
