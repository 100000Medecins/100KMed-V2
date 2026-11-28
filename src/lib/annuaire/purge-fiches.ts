import type { createServiceRoleClient } from '@/lib/supabase/server'
import { adresseEnvoi } from '@/lib/email/destinataire'

/**
 * Fiche d'annuaire d'un professionnel qui ne se connecte plus (charte de l'annuaire, décision de
 * David du 2026-11-28) : masquée après 24 mois sans connexion, effacée après 36, avec un e-mail
 * 30 jours avant chaque étape si le compte lié a une adresse vérifiée.
 *
 * - **Connexion** : connexion Pro Santé Connect au site ou à l'application
 *   (`identites_psc.derniere_connexion_psc`), ou enregistrement de la fiche (`mise_a_jour`). Les
 *   écritures de cette purge ne touchent pas `mise_a_jour` (déclencheur `annuaire_horodater_fiche`,
 *   SQL du 2026-11-28).
 * - **Masquage** : `publiee = false`, comme si le professionnel dépubliait (le déclencheur efface
 *   l'accord : republier vaut nouvel accord) ; `inactivite_masquee_le` garde la date.
 * - **Effacement** : la fiche (portable et compétences en cascade) et ses propositions en attente,
 *   comme `supprimerFiche`. Une fiche publiée est d'abord masquée : l'effacement ne commence
 *   qu'une fois la fiche hors ligne.
 * - **Préavis** : un e-mail n'est valable que s'il a été envoyé après la dernière connexion. Tant
 *   qu'il n'est pas parti (panne, modèle absent), rien n'est masqué ni effacé ; sans adresse
 *   vérifiée (professionnel de l'application sans compte, adresse fictive PSC ou non vérifiée),
 *   l'étape a lieu à sa date, sans e-mail.
 */

type Admin = ReturnType<typeof createServiceRoleClient>

export const MOIS_MASQUAGE_FICHE = 24
export const MOIS_EFFACEMENT_FICHE = 36
export const JOURS_PREAVIS = 30

const PAGE = 1000

export interface AvisInactivite {
  type: 'masquage' | 'effacement'
  adresse: string
  prenom: string | null
  nom: string | null
  /** Date à partir de laquelle la fiche sera masquée ou effacée */
  date: Date
}

/** Envoie l'e-mail ; rend `null` s'il est parti, sinon le motif de l'échec. */
export type EnvoyerAvis = (avis: AvisInactivite) => Promise<string | null>

export interface BilanFiches {
  avis_masquage: number
  masquees: number
  avis_effacement: number
  effacees: number
  erreurs: string[]
}

// Une seule chaîne littérale : supabase-js en déduit le type des lignes
const COLONNES = 'rpps, publiee, mise_a_jour, inactivite_avis_masquage_le, inactivite_avis_effacement_le, identite:identites_psc(derniere_connexion_psc, nom, prenom, compte:users(email, contact_email, email_non_verifie, nom, prenom))'

function decaler(date: Date, { mois = 0, jours = 0 }: { mois?: number; jours?: number }): Date {
  const d = new Date(date)
  d.setMonth(d.getMonth() + mois)
  d.setDate(d.getDate() + jours)
  return d
}

function plusTard(a: Date, b: Date): Date {
  return a > b ? a : b
}

/**
 * Un passage de la purge hebdomadaire. `maintenant` et `seulement` (liste de RPPS) servent aux
 * essais : simuler une date future sans toucher aux vraies fiches.
 */
export async function purgerFichesInactives(
  supabase: Admin,
  envoyerAvis: EnvoyerAvis,
  options: { maintenant?: Date; seulement?: string[] } = {},
): Promise<BilanFiches> {
  const maintenant = options.maintenant ?? new Date()
  const iso = maintenant.toISOString()
  const bilan: BilanFiches = { avis_masquage: 0, masquees: 0, avis_effacement: 0, effacees: 0, erreurs: [] }

  // Une fiche enregistrée depuis ce seuil n'a rien à craindre (la dernière connexion est au moins aussi récente)
  const seuil = decaler(maintenant, { mois: -MOIS_MASQUAGE_FICHE, jours: JOURS_PREAVIS }).toISOString()
  const lireFiches = async (de: number) => {
    let requete = supabase.from('fiches_annuaire').select(COLONNES).lt('mise_a_jour', seuil)
    if (options.seulement) requete = requete.in('rpps', options.seulement)
    return requete.order('rpps').range(de, de + PAGE - 1)
  }
  const fiches: NonNullable<Awaited<ReturnType<typeof lireFiches>>['data']> = []
  for (let de = 0; ; de += PAGE) {
    const { data, error } = await lireFiches(de)
    if (error) {
      bilan.erreurs.push(`fiches : ${error.message}`)
      return bilan
    }
    fiches.push(...data)
    if (data.length < PAGE) break
  }

  for (const f of fiches) {
    try {
      const identite = f.identite
      const compte = identite?.compte ?? null
      const activite = new Date(
        Math.max(Date.parse(f.mise_a_jour), identite ? Date.parse(identite.derniere_connexion_psc) : 0),
      )
      const adresse = compte && !compte.email_non_verifie ? adresseEnvoi(compte) : null
      const avisValide = (le: string | null) => (le && Date.parse(le) > activite.getTime() ? new Date(le) : null)

      const avertir = async (type: AvisInactivite['type'], date: Date) => {
        const echec = await envoyerAvis({
          type,
          adresse: adresse!,
          prenom: identite?.prenom || compte?.prenom || null,
          nom: identite?.nom || compte?.nom || null,
          date,
        })
        if (echec) {
          bilan.erreurs.push(`${f.rpps} : e-mail de ${type} non envoyé (${echec})`)
          return
        }
        const { error } = await supabase
          .from('fiches_annuaire')
          .update(type === 'masquage' ? { inactivite_avis_masquage_le: iso } : { inactivite_avis_effacement_le: iso })
          .eq('rpps', f.rpps)
        if (error) bilan.erreurs.push(`${f.rpps} : e-mail de ${type} parti, date non enregistrée (${error.message})`)
        else if (type === 'masquage') bilan.avis_masquage++
        else bilan.avis_effacement++
      }

      if (f.publiee) {
        const dateMasquage = decaler(activite, { mois: MOIS_MASQUAGE_FICHE })
        if (maintenant < decaler(dateMasquage, { jours: -JOURS_PREAVIS })) continue
        const avis = avisValide(f.inactivite_avis_masquage_le)
        if (adresse && !avis) {
          await avertir('masquage', plusTard(dateMasquage, decaler(maintenant, { jours: JOURS_PREAVIS })))
          continue
        }
        if (maintenant < dateMasquage || (adresse && avis && maintenant < decaler(avis, { jours: JOURS_PREAVIS }))) continue
        // Conditions reprises : une fiche enregistrée entre-temps reste en ligne
        const { count, error } = await supabase
          .from('fiches_annuaire')
          .update({ publiee: false, inactivite_masquee_le: iso }, { count: 'exact' })
          .eq('rpps', f.rpps)
          .eq('publiee', true)
          .eq('mise_a_jour', f.mise_a_jour)
        if (error) bilan.erreurs.push(`${f.rpps} : masquage impossible (${error.message})`)
        else if (count) bilan.masquees++
        continue
      }

      const dateEffacement = decaler(activite, { mois: MOIS_EFFACEMENT_FICHE })
      if (maintenant < decaler(dateEffacement, { jours: -JOURS_PREAVIS })) continue
      const avis = avisValide(f.inactivite_avis_effacement_le)
      if (adresse && !avis) {
        await avertir('effacement', plusTard(dateEffacement, decaler(maintenant, { jours: JOURS_PREAVIS })))
        continue
      }
      if (maintenant < dateEffacement || (adresse && avis && maintenant < decaler(avis, { jours: JOURS_PREAVIS }))) continue
      const { count, error } = await supabase
        .from('fiches_annuaire')
        .delete({ count: 'exact' })
        .eq('rpps', f.rpps)
        .eq('publiee', false)
        .eq('mise_a_jour', f.mise_a_jour)
      if (error) {
        bilan.erreurs.push(`${f.rpps} : effacement impossible (${error.message})`)
        continue
      }
      if (!count) continue
      bilan.effacees++
      const { error: errProp } = await supabase
        .from('intitules')
        .delete()
        .eq('propose_par_rpps', f.rpps)
        .eq('statut', 'propose')
      if (errProp) bilan.erreurs.push(`${f.rpps} : fiche effacée, propositions en attente restées (${errProp.message})`)
    } catch (e) {
      bilan.erreurs.push(`${f.rpps} : ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  return bilan
}
