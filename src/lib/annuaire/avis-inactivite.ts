import sgMail from '@sendgrid/mail'
import { EMAIL_SENDER } from '@/lib/email/sender'
import type { AvisInactivite, EnvoyerAvis } from '@/lib/annuaire/purge-fiches'

/**
 * E-mails de préavis de la purge des fiches d'annuaire (masquage à 24 mois, effacement à 36).
 * Modèles en base (`email_templates`), modifiables dans Admin → Emails ; versés par
 * `scripts/verser-modeles-annuaire-inactivite.ts`. Variables : `{{salutation}}`, `{{date}}`,
 * `{{lien_fiche}}`.
 */
export const MODELES_AVIS_INACTIVITE = {
  masquage: 'annuaire_inactivite_masquage',
  effacement: 'annuaire_inactivite_effacement',
} as const

function echapper(texte: string): string {
  return texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function variablesAvis(avis: Pick<AvisInactivite, 'prenom' | 'nom' | 'date'>, siteUrl: string): Record<string, string> {
  const nomComplet = [avis.prenom, avis.nom].filter(Boolean).join(' ').trim()
  return {
    salutation: nomComplet ? `Bonjour ${echapper(nomComplet)},` : 'Bonjour,',
    date: avis.date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }),
    lien_fiche: `${siteUrl}/mon-compte/annuaire`,
  }
}

/** Envoi par SendGrid avec le modèle de l'étape. */
export function envoyeurAvisInactivite(siteUrl: string): EnvoyerAvis {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY!)
  return async (avis) => {
    // Chargé à l'envoi seulement : le module des modèles tire `server-only`, que les essais hors
    // Next (tsx) ne savent pas charger ; l'admin n'importe ici que les noms des modèles.
    const { buildEmail } = await import('@/lib/actions/emailTemplates')
    const modele = MODELES_AVIS_INACTIVITE[avis.type]
    const email = await buildEmail(modele, variablesAvis(avis, siteUrl), siteUrl)
    if (!email) return `modèle « ${modele} » introuvable`
    try {
      await sgMail.send({ to: avis.adresse, from: EMAIL_SENDER, subject: email.sujet, html: email.html })
      return null
    } catch (e) {
      return e instanceof Error ? e.message : String(e)
    }
  }
}
