'use client'

import { Euro, Briefcase, BookUser } from 'lucide-react'
import { setDisplayPrixFront, setDisplayContactsCommerciaux, setAnnuaireActif } from '@/lib/actions/admin'
import { ReglageInterrupteur, useReglage } from './ReglageInterrupteur'

interface ParametresClientProps {
  initialDisplayPrixFront: boolean
  initialDisplayContactsCommerciaux: boolean
  initialAnnuaireActif: boolean
  annuaireForceIci: boolean
}

export default function ParametresClient({
  initialDisplayPrixFront,
  initialDisplayContactsCommerciaux,
  initialAnnuaireActif,
  annuaireForceIci,
}: ParametresClientProps) {
  const prix = useReglage(initialDisplayPrixFront, setDisplayPrixFront)
  const contacts = useReglage(initialDisplayContactsCommerciaux, setDisplayContactsCommerciaux)
  const annuaire = useReglage(initialAnnuaireActif, setAnnuaireActif)

  return (
    <div className="space-y-6">
      <ReglageInterrupteur
        icone={<Euro className="w-5 h-5" />}
        couleurIcone="bg-amber-50 text-amber-600"
        titre="Afficher les prix sur le site public"
        description={
          <>
            Quand ce réglage est activé, les prix renseignés par les éditeurs apparaissent sur les fiches solutions
            (« À partir de … €/mois TTC ») et l&apos;indicateur €/€€/€€€/€€€€ s&apos;affiche sur les cartes du comparatif.
            Laisser sur OFF tant qu&apos;une masse critique de prix n&apos;est pas renseignée — un affichage partiel
            pourrait donner l&apos;impression que les solutions sans prix sont louches.
          </>
        }
        ariaLabel="Afficher les prix sur le front"
        libelleActif="Activé — prix visibles sur le site"
        libelleInactif="Désactivé — prix masqués"
        reglage={prix}
      />

      <ReglageInterrupteur
        icone={<Briefcase className="w-5 h-5" />}
        couleurIcone="bg-accent-blue/10 text-accent-blue"
        titre="Afficher les contacts commerciaux des éditeurs"
        description={
          <>
            Affiche sur chaque fiche solution le bloc « Contacts commerciaux » (email et téléphone pour demande de démo/devis) si l&apos;éditeur les a renseignés.
            Masqué par défaut : beaucoup de coordonnées en BDD sont incorrectes ou inappropriées. Le bloc « Contacts support » (SAV) reste toujours affiché s&apos;il est renseigné.
          </>
        }
        ariaLabel="Afficher les contacts commerciaux"
        libelleActif="Activé — contacts commerciaux visibles"
        libelleInactif="Désactivé — contacts commerciaux masqués"
        reglage={contacts}
      />

      <ReglageInterrupteur
        icone={<BookUser className="w-5 h-5" />}
        couleurIcone="bg-green-50 text-green-600"
        titre="Ouvrir l'annuaire mutualisé"
        description={
          <>
            Fait apparaître « Ma fiche annuaire » dans Mon compte et enregistre la preuve de connexion Pro Santé Connect
            des médecins. Laisser sur OFF jusqu&apos;à la sortie de l&apos;application mobile et la mise en ligne des CGU
            et de la charte de l&apos;annuaire (voir la TODO).
          </>
        }
        ariaLabel="Ouvrir l'annuaire mutualisé"
        libelleActif="Activé — annuaire ouvert aux médecins"
        libelleInactif="Désactivé — annuaire invisible"
        reglage={annuaire}
        note={
          annuaireForceIci
            ? "Dans cet environnement, l'annuaire est allumé quoi qu'il arrive (variable ANNUAIRE_FORCER_ACTIF) : ce réglage ne pilote que la production."
            : undefined
        }
      />
    </div>
  )
}
