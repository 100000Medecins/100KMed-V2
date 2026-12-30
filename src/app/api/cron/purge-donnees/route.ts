import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { ilYA, purgerIdentitesSansCompteNiFiche } from '@/lib/annuaire/purge-identites'
import { purgerFichesInactives } from '@/lib/annuaire/purge-fiches'
import { envoyeurAvisInactivite } from '@/lib/annuaire/avis-inactivite'
import { getAssistantDejaOuvert } from '@/lib/db/settings'

/**
 * Purge hebdomadaire des données à durée de conservation limitée, telles qu'annoncées
 * dans la Charte de confidentialité (/rgpd, rédigée le 2026-09-30, durées validées par David) :
 *  - journaux techniques (psc_session_events, activity_log) : 12 mois ;
 *  - journal des affichages de portables de l'annuaire (annuaire_affichages_portables) : 12 mois ;
 *  - trace des comptes supprimés (compte_suppressions : nom, prénom, spécialité, motif) : 3 ans ;
 *  - fiche d'annuaire sans connexion : masquée à 24 mois, effacée à 36, e-mail 30 jours avant
 *    chaque étape (charte de l'annuaire, décision de David du 2026-11-28) ;
 *  - identité PSC sans compte ni fiche d'annuaire (identites_psc) : 36 mois après la dernière
 *    connexion PSC (charte de l'annuaire, décision de David du 2026-11-28).
 *  - assistant : conversations (assistant_echanges) et décompte des questions (assistant_questions),
 *    12 mois, dès que l'assistant a été ouvert une première fois (décision de David du 2026-12-30).
 * Si ces durées changent, mettre à jour la charte en même temps.
 *
 * Non gaté par `crons_routiniers_actifs` : ce drapeau coupe les envois automatiques aux
 * utilisateurs ; les seuls e-mails de ce cron sont les préavis promis par la charte, et sans eux
 * la fiche n'est ni masquée ni effacée (couper le drapeau repousserait les effacements).
 */

export const dynamic = 'force-dynamic'

const PURGES = [
  { table: 'psc_session_events', colonne: 'created_at', mois: 12 },
  { table: 'activity_log', colonne: 'created_at', mois: 12 },
  { table: 'annuaire_affichages_portables', colonne: 'affiche_le', mois: 12 },
  { table: 'compte_suppressions', colonne: 'deleted_at', mois: 36 },
] as const

const PURGES_ASSISTANT = [
  { table: 'assistant_echanges', colonne: 'created_at', mois: 12 },
  { table: 'assistant_questions', colonne: 'created_at', mois: 12 },
] as const

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  return req.headers.get('authorization') === `Bearer ${secret}`
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    return NextResponse.json({ skipped: true, env: process.env.VERCEL_ENV })
  }

  const supabase = createServiceRoleClient()
  const resultats: Record<string, number | string> = {}

  const purges = (await getAssistantDejaOuvert()) ? [...PURGES, ...PURGES_ASSISTANT] : PURGES
  for (const { table, colonne, mois } of purges) {
    const { count, error } = await supabase
      .from(table)
      .delete({ count: 'exact' })
      .lt(colonne, ilYA(mois))
    resultats[table] = error ? `erreur : ${error.message}` : (count ?? 0)
  }

  // Les fiches d'abord : une identité dont la fiche vient d'être effacée part au même passage
  const fiches = await purgerFichesInactives(supabase, envoyeurAvisInactivite(new URL(req.url).origin))
  resultats.fiches_avis_masquage = fiches.avis_masquage
  resultats.fiches_masquees = fiches.masquees
  resultats.fiches_avis_effacement = fiches.avis_effacement
  resultats.fiches_effacees = fiches.effacees
  if (fiches.erreurs.length) resultats.fiches_erreurs = fiches.erreurs.join(' ; ')

  resultats.identites_psc_sans_compte_ni_fiche = await purgerIdentitesSansCompteNiFiche(supabase)

  const enErreur = Object.values(resultats).some((v) => typeof v === 'string')
  return NextResponse.json({ resultats }, { status: enErreur ? 500 : 200 })
}
