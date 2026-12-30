'use client'

import { MessageCircleQuestion } from 'lucide-react'
import { setAssistantActif } from '@/lib/actions/assistant'
import { ReglageInterrupteur, useReglage } from './ReglageInterrupteur'

/** Ouverture de l'assistant aux médecins sur le site en ligne. */
export default function AssistantInterrupteur({ initial, toujoursAfficheIci }: { initial: boolean; toujoursAfficheIci: boolean }) {
  const reglage = useReglage(initial, setAssistantActif)
  return (
    <ReglageInterrupteur
      icone={<MessageCircleQuestion className="w-5 h-5" />}
      couleurIcone="bg-accent-blue/10 text-accent-blue"
      titre="Ouvrir l'assistant aux médecins"
      description={
        <>
          Affiche la page <a href="/assistant" className="text-accent-blue underline">/assistant</a>, le lien du menu « Comparatifs »
          et celui des pages de catégorie. Réservé aux médecins connectés avec un RPPS
          qui ont publié, modifié ou confirmé un avis depuis moins d’un an ; 5 questions par jour et 30 par mois. À la première ouverture, les textes sur l’assistant
          s’ajoutent à la charte de confidentialité, à la charte de transparence et aux CGU ; ils y restent si vous le fermez.
        </>
      }
      ariaLabel="Ouvrir l'assistant aux médecins"
      libelleActif="Activé — assistant visible sur le site en ligne"
      libelleInactif="Désactivé — assistant masqué sur le site en ligne"
      reglage={reglage}
      verrouille={toujoursAfficheIci}
      note={toujoursAfficheIci
        ? "Ici, sur la version de développement, l'assistant est toujours affiché. L'interrupteur se manœuvre depuis l'admin du site en ligne."
        : undefined}
    />
  )
}
