import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { getEditeurWithSolutions, type EditeurResume } from '@/lib/db/editeurs'
import { getCommunautesPubliques } from '@/lib/db/solution-communautes'
import { getDisplayPrixFront } from '@/lib/db/settings'
import { generateOrganizationJsonLd } from '@/lib/seo/jsonld'
import { ensureHttps } from '@/lib/url'
import SolutionList from '@/components/solutions/SolutionList'
import EditeurCommunautes, { type EditeurCommunautesGroup } from '@/components/solutions/detail/EditeurCommunautes'
import { sanitizeHtml } from '@/lib/sanitize'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { ExternalLink, ArrowRight } from 'lucide-react'
import Link from 'next/link'

export const revalidate = 3600 // ISR : 1 heure

type SolutionEditeur = Awaited<ReturnType<typeof getEditeurWithSolutions>>['solutions'][number]

function nomEditeur(e: Pick<EditeurResume, 'nom' | 'nom_commercial'>): string {
  return e.nom_commercial || e.nom || ''
}

function libelleNbSolutions(n: number): string {
  return n > 1 ? `${n} solutions` : `${n} solution`
}

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  try {
    const { editeur } = await getEditeurWithSolutions(params.slug)
    return {
      title: `${editeur.nom} — Éditeur de logiciels médicaux`,
      description: editeur.description || `Découvrez les solutions de ${editeur.nom} et les avis de médecins.`,
    }
  } catch {
    return { title: 'Éditeur' }
  }
}

// Retourne vide : les pages seront générées on-demand via ISR
// (generateStaticParams ne peut pas appeler cookies() au build time)
export async function generateStaticParams() {
  return []
}

export default async function EditeurPage(props: PageProps) {
  const params = await props.params;
  let result: Awaited<ReturnType<typeof getEditeurWithSolutions>>
  try {
    result = await getEditeurWithSolutions(params.slug)
  } catch {
    notFound()
  }
  const { editeur, solutions, parent, marques } = result
  const estMaisonMere = marques.length > 0

  // Maison-mère : solutions regroupées par marque — d'abord les siennes, puis celles
  // de chaque marque (ordre alphabétique). Une marque sans solution n'a pas de bloc :
  // elle n'apparaît que dans l'encadré « Marques du groupe ».
  const solutionsDe = (editeurId: string) => solutions.filter((s) => s.id_editeur === editeurId)
  const blocs: { editeur: EditeurResume; solutions: SolutionEditeur[] }[] = [editeur, ...marques]
    .map((e) => ({ editeur: e, solutions: solutionsDe(e.id) }))
    .filter((b) => b.solutions.length > 0)

  const displayPrixFront = await getDisplayPrixFront()

  // Communautés d'utilisateurs agrégées depuis le module solution_communautes
  // (communautés approuvées de chaque solution de l'éditeur, et de ses marques
  // pour une maison-mère), dans l'ordre des blocs de solutions.
  const communautesGroups: EditeurCommunautesGroup[] = await Promise.all(
    blocs.flatMap((bloc) =>
      bloc.solutions.map(async (sol) => {
        const communautes = await getCommunautesPubliques(sol.id)
        const catSlug = sol.categorie?.slug
        const solutionNom = sol.nom || 'Solution'
        const marque = nomEditeur(bloc.editeur)
        return {
          solutionNom,
          solutionHref: catSlug && sol.slug ? `/solutions/${catSlug}/${sol.slug}` : null,
          // Sur une maison-mère, on rappelle la marque (sauf si la solution porte déjà son nom).
          marqueNom: estMaisonMere && marque.toLowerCase() !== solutionNom.toLowerCase() ? marque : null,
          communautes,
        }
      })
    )
  )

  const jsonLd = generateOrganizationJsonLd(editeur)
  const editeurWebsite = ensureHttps(editeur.website)

  return (
    <>
      <Navbar />
      <main className="pt-[72px]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        {/* Header éditeur */}
        <section className="bg-surface-light py-12 md:py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
              {/* Bloc texte */}
              <div className="flex items-start gap-6 lg:flex-1">
                {editeur.logo_url && (
                  <img
                    src={editeur.logo_url}
                    alt={editeur.logo_titre || editeur.nom || ''}
                    className="w-20 h-20 rounded-2xl object-contain bg-white shadow-card p-2 shrink-0"
                  />
                )}
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-navy">
                    {editeur.nom_commercial || editeur.nom}
                  </h1>
                  {editeur.description && (
                    <div
                      className="prose-custom mt-5 max-w-2xl text-gray-600"
                      dangerouslySetInnerHTML={{ __html: editeur.description }}
                    />
                  )}
                  {editeurWebsite && (
                    <Button
                      href={editeurWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="outline"
                      size="md"
                      rightIcon={<ExternalLink className="w-4 h-4" />}
                      className="mt-6"
                    >
                      Visiter le site web
                    </Button>
                  )}
                </div>
              </div>

              {(parent || estMaisonMere) && (
                <div className="flex w-full shrink-0 flex-col gap-4 lg:w-80">
                  {/* Carte maison-mère (groupe) */}
                  {parent && (
                    <Link href={`/editeur/${parent.slug}`} className="group block">
                      <Card hoverable>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Fait partie du groupe
                        </p>
                        <div className="mt-4 flex items-center gap-4">
                          {parent.logo_url && (
                            <img
                              src={parent.logo_url}
                              alt={parent.logo_titre || parent.nom || ''}
                              className="h-14 w-14 shrink-0 rounded-xl object-contain bg-white ring-1 ring-gray-100 p-1.5"
                            />
                          )}
                          <span className="text-lg font-bold text-navy">{nomEditeur(parent)}</span>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-blue group-hover:gap-2.5 transition-all">
                          Voir la maison-mère
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </Card>
                    </Link>
                  )}

                  {/* Marques du groupe (cet éditeur est une maison-mère) */}
                  {estMaisonMere && (
                    <Card padding="none">
                      <p className="px-6 pt-6 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                        Marques du groupe
                      </p>
                      <ul className="pb-3">
                        {marques.map((m) => {
                          const nb = solutionsDe(m.id).length
                          return (
                            <li key={m.id}>
                              <Link
                                href={`/editeur/${m.slug}`}
                                className="group flex items-center gap-3 px-6 py-2.5 transition-colors hover:bg-surface-light"
                              >
                                {m.logo_url ? (
                                  <img
                                    src={m.logo_url}
                                    alt={m.logo_titre || m.nom || ''}
                                    className="h-10 w-10 shrink-0 rounded-lg object-contain bg-white ring-1 ring-gray-100 p-1"
                                  />
                                ) : (
                                  <span className="h-10 w-10 shrink-0 rounded-lg bg-surface-light" aria-hidden="true" />
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-semibold text-navy group-hover:text-accent-blue transition-colors">
                                    {nomEditeur(m)}
                                  </span>
                                  {nb > 0 && (
                                    <span className="block text-xs text-gray-400">{libelleNbSolutions(nb)}</span>
                                  )}
                                </span>
                                <ArrowRight className="h-4 w-4 shrink-0 text-gray-300 group-hover:text-accent-blue transition-colors" />
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Mot de l'éditeur */}
        {editeur.mot_editeur && (
          <section className="max-w-7xl mx-auto px-6 py-10">
            <h2 className="text-lg font-semibold text-navy mb-4">Mot de l&apos;éditeur</h2>
            <Card>
              <div
                className="prose-custom text-gray-600"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(editeur.mot_editeur) }}
              />
            </Card>
          </section>
        )}

        {/* Solutions de l'éditeur (et de ses marques pour une maison-mère, par marque) */}
        <section className="max-w-7xl mx-auto px-6 py-10">
          <h2 className="text-lg font-semibold text-navy mb-6">
            {estMaisonMere ? 'Solutions du groupe' : 'Solutions'} ({solutions.length})
          </h2>
          {estMaisonMere && blocs.length > 0 ? (
            <div className="space-y-10">
              {blocs.map((bloc) => {
                const estCetEditeur = bloc.editeur.id === editeur.id
                return (
                  <div key={bloc.editeur.id}>
                    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <div className="flex items-center gap-3">
                        {bloc.editeur.logo_url && (
                          <img
                            src={bloc.editeur.logo_url}
                            alt={bloc.editeur.logo_titre || bloc.editeur.nom || ''}
                            className="h-9 w-9 shrink-0 rounded-lg object-contain bg-white ring-1 ring-gray-100 p-1"
                          />
                        )}
                        <h3 className="text-base font-semibold text-navy">{nomEditeur(bloc.editeur)}</h3>
                      </div>
                      {!estCetEditeur && (
                        <Link
                          href={`/editeur/${bloc.editeur.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-blue hover:gap-2.5 transition-all"
                        >
                          Voir la page de l&apos;éditeur
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                    <SolutionList solutions={bloc.solutions} tri="note_utilisateurs" displayPrixFront={displayPrixFront} />
                  </div>
                )
              })}
            </div>
          ) : (
            <SolutionList solutions={solutions} tri="note_utilisateurs" displayPrixFront={displayPrixFront} />
          )}
        </section>

        {/* Communautés d'utilisateurs (agrégées des solutions de l'éditeur et de ses marques) */}
        <EditeurCommunautes groups={communautesGroups} />
      </main>
      <Footer />
    </>
  )
}
