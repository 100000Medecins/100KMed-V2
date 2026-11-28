/**
 * Verse en base (`email_templates`) les 2 e-mails de préavis de la purge des fiches d'annuaire
 * (masquage à 24 mois sans connexion, effacement à 36 — décision de David du 28/11/2026), envoyés
 * par `src/lib/annuaire/avis-inactivite.ts`. Modifiables ensuite dans Admin → Emails.
 *
 * N'écrase jamais un modèle existant (une version retouchée dans l'admin reste) : rien à
 * sauvegarder. Filets : dry-run par défaut, `--execute` requis, relecture après écriture.
 *
 * Usage : npx tsx scripts/verser-modeles-annuaire-inactivite.ts   (ajouter --execute pour écrire)
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'
import type { Database } from '../src/types/database'

dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const EXECUTE = process.argv.includes('--execute')
const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const H1 = 'margin:0 0 20px;font-size:22px;font-weight:800;color:#0f1e38;line-height:1.25;letter-spacing:-0.4px;'
const SALUT = 'margin:0 0 14px;font-size:15px;font-weight:600;color:#0f1e38;'
const P = 'margin:0 0 14px;font-size:14px;color:#4A5568;line-height:1.8;'
const P_FIN = 'margin:0 0 26px;font-size:14px;color:#4A5568;line-height:1.8;'
const FORT = 'color:#0f1e38;'

const RECONNEXION =
  'Pour la garder, il vous suffit, avant cette date, de vous connecter avec Pro Santé Connect sur 100 000 Médecins ' +
  'ou dans l’application 100 000 Messages, ou d’enregistrer votre fiche.'

function corps(titre: string, paragraphes: string[]): string {
  const derniers = paragraphes.length - 1
  return [
    '<tr><td style="padding:0 40px 36px;">',
    `  <h1 style="${H1}">${titre}</h1>`,
    `  <p style="${SALUT}">{{salutation}}</p>`,
    ...paragraphes.map((p, i) => `  <p style="${i === derniers ? P_FIN : P}">${p}</p>`),
    '  <table cellpadding="0" cellspacing="0"><tr>',
    '    <td style="background:#0f1e38;border-radius:12px;">',
    '      <a href="{{lien_fiche}}" style="display:inline-block;padding:14px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;white-space:nowrap;">Voir ma fiche &#8594;</a>',
    '    </td>',
    '  </tr></table>',
    '</td></tr>',
  ].join('\n')
}

const MODELES: Database['public']['Tables']['email_templates']['Insert'][] = [
  {
    id: 'annuaire_inactivite_masquage',
    label: 'Annuaire des confrères',
    sujet: 'Votre fiche dans l’annuaire des confrères sera bientôt masquée',
    contenu_html: corps('Votre fiche d’annuaire sera bientôt masquée', [
      'Nous n’avons enregistré aucune connexion de votre part à l’annuaire des confrères depuis près de deux ans. ' +
        'Comme l’annonce notre charte de confidentialité, votre fiche ne sera plus visible de vos confrères à partir du ' +
        `<strong style="${FORT}">{{date}}</strong>.`,
      RECONNEXION,
      'Sans action de votre part, elle sera masquée mais conservée : vous pourrez la republier à tout moment. ' +
        'Après trois ans sans connexion, elle sera effacée.',
    ]),
  },
  {
    id: 'annuaire_inactivite_effacement',
    label: 'Annuaire des confrères',
    sujet: 'Votre fiche dans l’annuaire des confrères sera bientôt effacée',
    contenu_html: corps('Votre fiche d’annuaire sera bientôt effacée', [
      'Nous n’avons enregistré aucune connexion de votre part à l’annuaire des confrères depuis près de trois ans. ' +
        'Comme l’annonce notre charte de confidentialité, votre fiche (coordonnées, compétences, numéro de portable) ' +
        `sera effacée à partir du <strong style="${FORT}">{{date}}</strong>.`,
      RECONNEXION,
      'Votre compte sur 100 000 Médecins et vos avis sur les logiciels ne sont pas concernés.',
    ]),
  },
]

async function main() {
  console.log(EXECUTE ? '=== EXÉCUTION ===' : '=== DRY-RUN (ajouter --execute pour écrire) ===')
  const ids = MODELES.map((m) => m.id)
  const { data: existants, error } = await supabase.from('email_templates').select('id').in('id', ids)
  if (error) throw new Error(`lecture : ${error.message}`)
  const deja = new Set((existants ?? []).map((e) => e.id))

  const aVerser = MODELES.filter((m) => !deja.has(m.id))
  for (const id of deja) console.log(`- ${id} : déjà en base, laissé tel quel`)
  for (const m of aVerser) console.log(`- ${m.id} : à verser — « ${m.sujet} » (${m.contenu_html.length} caractères)`)
  if (!aVerser.length) return console.log('Rien à faire.')
  if (!EXECUTE) return

  const { error: errIns } = await supabase.from('email_templates').insert(aVerser.map((m) => ({ ...m, updated_at: new Date().toISOString() })))
  if (errIns) throw new Error(`écriture : ${errIns.message}`)

  const { data: relus, error: errRelu } = await supabase.from('email_templates').select('id, sujet, contenu_html').in('id', ids)
  if (errRelu) throw new Error(`relecture : ${errRelu.message}`)
  for (const m of aVerser) {
    const r = relus?.find((x) => x.id === m.id)
    console.log(`${r && r.contenu_html === m.contenu_html && r.sujet === m.sujet ? 'OK' : 'KO'} ${m.id}`)
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
