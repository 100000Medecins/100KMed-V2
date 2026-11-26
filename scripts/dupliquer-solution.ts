/**
 * Duplique la fiche d'une solution dans une autre catégorie (logiciel « frontière », ex. Wysor :
 * IA Scribes + IA Documentaires — demande de David du 26/11/2026). Solution d'attente tant
 * qu'une fiche ne peut pas appartenir à plusieurs catégories.
 *
 * Copié :
 * - la ligne `solutions` (description, logo, site, avis rédactionnel, prix, contacts, éditeur…),
 *   avec un nouveau slug (unique en base) et la catégorie cible ;
 * - les étiquettes : la catégorie cible a ses propres étiquettes, on reprend celles qui portent
 *   le même libellé (casse et accents ignorés) ; les autres sont listées, à cocher dans l'admin ;
 * - la galerie, les vidéos rattachées, les communautés approuvées, les solutions liées.
 * Non copié : avis, notes, favoris, « solutions utilisées », revendication éditeur, critères
 * actifs (propres à la catégorie).
 *
 * Relançable : si une fiche du même nom existe déjà dans la catégorie cible, rien n'est écrit.
 * Filets : dry-run par défaut, `--execute` requis, backup JSON (source + lignes créées),
 * relecture après écriture. Pas de revalidation : la fiche apparaît dans la liste de la
 * catégorie au plus tard 1 h après (ISR), ou tout de suite après un enregistrement dans l'admin.
 *
 * Usage : npx tsx scripts/dupliquer-solution.ts --source wysor --categorie ia-documentaires --slug wysor-documentaire
 *         (ajouter --execute pour écrire)
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as fs from 'fs'
import * as path from 'path'
import type { Database } from '../src/types/database'

dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const EXECUTE = process.argv.includes('--execute')
const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

function arg(nom: string): string {
  const i = process.argv.indexOf(`--${nom}`)
  const v = i >= 0 ? process.argv[i + 1] : undefined
  if (!v || v.startsWith('--')) throw new Error(`Argument --${nom} manquant`)
  return v
}

const cle = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

function omettre<T extends object, K extends keyof T>(o: T, ...cles: K[]): Omit<T, K> {
  const copie = { ...o }
  for (const k of cles) delete copie[k]
  return copie
}

async function main() {
  const slugSource = arg('source')
  const slugCategorie = arg('categorie')
  const slugCible = arg('slug')
  console.log(`\n=== Duplication de « ${slugSource} » vers « ${slugCategorie} » — ${EXECUTE ? 'EXECUTE (écriture)' : 'DRY-RUN (aucune écriture)'} ===`)

  const { data: source, error: e1 } = await supabase.from('solutions').select('*').eq('slug', slugSource).single()
  if (e1 || !source) throw new Error(`Solution source introuvable : ${slugSource}`)
  const { data: categorie, error: e2 } = await supabase.from('categories').select('id, nom, slug').eq('slug', slugCategorie).single()
  if (e2 || !categorie) throw new Error(`Catégorie cible introuvable : ${slugCategorie}`)
  const { data: catSource } = await supabase.from('categories').select('nom').eq('id', source.id_categorie ?? '').single()
  console.log(`Source : ${source.nom} (${catSource?.nom ?? '?'}, ${source.id})`)
  console.log(`Cible  : ${categorie.nom}, slug « ${slugCible} »`)

  if (source.id_categorie === categorie.id) throw new Error('La source est déjà dans cette catégorie')
  const { data: dejaLa } = await supabase.from('solutions').select('id, slug').eq('id_categorie', categorie.id).ilike('nom', source.nom)
  if (dejaLa && dejaLa.length > 0) {
    console.log(`Rien à faire : « ${source.nom} » existe déjà dans ${categorie.nom} (${dejaLa.map((s) => s.slug).join(', ')}).`)
    return
  }
  const { data: slugPris } = await supabase.from('solutions').select('id').eq('slug', slugCible)
  if (slugPris && slugPris.length > 0) throw new Error(`Slug déjà pris : ${slugCible}`)

  // Rattachements de la source
  const [tagsSrc, tagsCible, galerie, videos, communautes, liens, criteres, claims, evaluations] = await Promise.all([
    supabase.from('solutions_tags').select('id_tag, ordre, is_tag_principal, tag:tags(libelle)').eq('id_solution', source.id),
    supabase.from('tags').select('id, libelle').eq('id_categorie', categorie.id).eq('is_separator', false),
    supabase.from('solutions_galerie').select('*').eq('id_solution', source.id),
    supabase.from('video_solutions').select('*').eq('solution_id', source.id),
    supabase.from('solution_communautes').select('*').eq('solution_id', source.id).eq('statut', 'approuve'),
    supabase.from('solution_liens').select('*').or(`solution_a_id.eq.${source.id},solution_b_id.eq.${source.id}`),
    supabase.from('solutions_criteres_actifs').select('id', { count: 'exact', head: true }).eq('id_solution', source.id),
    supabase.from('editeur_claims').select('id', { count: 'exact', head: true }).eq('solution_id', source.id),
    supabase.from('evaluations').select('id', { count: 'exact', head: true }).eq('solution_id', source.id),
  ])
  for (const r of [tagsSrc, tagsCible, galerie, videos, communautes, liens, criteres, claims, evaluations]) {
    if (r.error) throw r.error
  }

  // Étiquettes : correspondance par libellé
  const parLibelle = new Map((tagsCible.data ?? []).map((t) => [cle(t.libelle ?? ''), t.id]))
  const tagsCopies: { id_tag: string; ordre: number | null; is_tag_principal: boolean | null; libelle: string }[] = []
  const tagsSansEquivalent: string[] = []
  for (const st of tagsSrc.data ?? []) {
    const libelle = (st.tag as { libelle: string | null } | null)?.libelle ?? '?'
    const idCible = parLibelle.get(cle(libelle))
    if (idCible) tagsCopies.push({ id_tag: idCible, ordre: st.ordre, is_tag_principal: st.is_tag_principal, libelle })
    else tagsSansEquivalent.push(libelle)
  }

  console.log(`\nÉtiquettes reprises (${tagsCopies.length}) : ${tagsCopies.map((t) => t.libelle).join(', ') || '—'}`)
  console.log(`Étiquettes sans équivalent dans ${categorie.nom} (${tagsSansEquivalent.length}) : ${tagsSansEquivalent.join(', ') || '—'}`)
  console.log(`Galerie : ${galerie.data?.length ?? 0} · vidéos : ${videos.data?.length ?? 0} · communautés approuvées : ${communautes.data?.length ?? 0} · solutions liées : ${liens.data?.length ?? 0}`)
  console.log(`Non copiés : ${evaluations.count ?? 0} avis, ${criteres.count ?? 0} critères actifs, ${claims.count ?? 0} revendication(s) éditeur`)

  if (!EXECUTE) {
    console.log('\nDry-run terminé. Relancer avec --execute pour écrire.')
    return
  }

  const horodatage = new Date().toISOString().replace(/[:.]/g, '-')
  const fichierBackup = path.resolve(__dirname, `../backups/dupliquer-solution-${slugSource}-${horodatage}.json`)
  fs.mkdirSync(path.dirname(fichierBackup), { recursive: true })
  const backup: Record<string, unknown> = {
    source, tags: tagsSrc.data, galerie: galerie.data, videos: videos.data, communautes: communautes.data, liens: liens.data,
  }
  fs.writeFileSync(fichierBackup, JSON.stringify(backup, null, 2))
  console.log(`\nBackup : ${fichierBackup}`)

  const champs = omettre(source, 'id', 'created_at', 'updated_at')
  const { data: copie, error: e3 } = await supabase
    .from('solutions')
    .insert({ ...champs, slug: slugCible, id_categorie: categorie.id, nb_discussions: 0, is_firebase_legacy: false })
    .select('id')
    .single()
  if (e3 || !copie) throw e3 ?? new Error('Insertion de la fiche refusée')
  console.log(`Fiche créée : ${copie.id}`)
  backup.copie_id = copie.id
  fs.writeFileSync(fichierBackup, JSON.stringify(backup, null, 2))

  const ecritures = []
  if (tagsCopies.length) {
    ecritures.push(supabase.from('solutions_tags').insert(
      tagsCopies.map((t) => ({ id_solution: copie.id, id_tag: t.id_tag, ordre: t.ordre ?? 0, is_tag_principal: t.is_tag_principal ?? false })),
    ))
  }
  if (galerie.data?.length) {
    ecritures.push(supabase.from('solutions_galerie').insert(
      galerie.data.map((g) => ({ ...omettre(g, 'id'), id_solution: copie.id })),
    ))
  }
  if (videos.data?.length) {
    ecritures.push(supabase.from('video_solutions').insert(
      videos.data.map((v) => ({ solution_id: copie.id, video_id: v.video_id, ordre: v.ordre })),
    ))
  }
  if (communautes.data?.length) {
    ecritures.push(supabase.from('solution_communautes').insert(
      communautes.data.map((k) => ({ ...omettre(k, 'id', 'created_at'), solution_id: copie.id })),
    ))
  }
  if (liens.data?.length) {
    ecritures.push(supabase.from('solution_liens').insert(
      liens.data.map((l) => ({
        solution_a_id: l.solution_a_id === source.id ? copie.id : l.solution_a_id,
        solution_b_id: l.solution_b_id === source.id ? copie.id : l.solution_b_id,
        type: l.type,
        description: l.description,
      })),
    ))
  }
  for (const r of await Promise.all(ecritures)) if (r.error) throw r.error

  // Relecture
  const { data: relue } = await supabase.from('solutions').select('id, nom, slug, id_categorie, actif').eq('id', copie.id).single()
  const { count: nbTags } = await supabase.from('solutions_tags').select('id', { count: 'exact', head: true }).eq('id_solution', copie.id)
  console.log(`Relecture : ${relue?.nom} / ${relue?.slug} / catégorie ${relue?.id_categorie === categorie.id ? 'OK' : 'ERREUR'} / actif ${relue?.actif} / ${nbTags} étiquette(s)`)
  console.log(`Adresse : /solutions/${categorie.slug}/${slugCible}`)
}

main().catch((e) => {
  console.error('\nÉCHEC :', e instanceof Error ? e.message : e)
  process.exit(1)
})
