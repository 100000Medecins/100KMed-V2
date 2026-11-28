import { NextResponse } from 'next/server'
import { reecrireArticle, REECRITURE_MAX_CARACTERES } from '@/lib/ai/article'
import { estAdminOuContenu } from '@/lib/auth/admin-guard'
import { estSensReecriture } from '@/lib/longueurs-article'

/** Un dossier allongé peut prendre plus d'une minute à écrire. */
export const maxDuration = 300

/** Bouton « Plus court » / « Plus long » du formulaire d'article (admin blog). Rien n'est enregistré ici. */
export async function POST(req: Request) {
  if (!(await estAdminOuContenu())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const corps = await req.json().catch(() => null)
  const contenu: unknown = corps?.contenu
  const sens: unknown = corps?.sens
  if (typeof contenu !== 'string' || !contenu.trim() || !estSensReecriture(sens)) {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 })
  }
  if (contenu.length > REECRITURE_MAX_CARACTERES) {
    return NextResponse.json({ error: 'Texte trop long pour être réécrit.' }, { status: 400 })
  }

  const resultat = await reecrireArticle({
    contenu,
    sens,
    titre: typeof corps?.titre === 'string' ? corps.titre.slice(0, 500) : undefined,
    chapeau: typeof corps?.chapeau === 'string' ? corps.chapeau.slice(0, 1000) : undefined,
  })

  if (!resultat.ok) {
    return NextResponse.json({ error: resultat.error }, { status: 422 })
  }
  return NextResponse.json(resultat)
}
