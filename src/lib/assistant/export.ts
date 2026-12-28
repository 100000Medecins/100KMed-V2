/**
 * Conversation avec l'assistant exportée en texte seul ou en PDF à la charte (en-tête et pied de page
 * du gabarit « courrier » de `brand-templates/`). Tout se passe dans le navigateur ; pdfmake n'est
 * chargé qu'au premier PDF demandé.
 */
import type { Content, ContentText, TDocumentDefinitions } from 'pdfmake/interfaces'
import { sanitizeHtml } from '@/lib/sanitize'
import type { ConversationGardee } from './modeles'

const SITE = 'https://www.100000medecins.org'
const AVERTISSEMENT = 'Réponses rédigées par une intelligence artificielle (Claude, de la société Anthropic) à partir des avis publiés sur 100000medecins.org à cette date. Elle peut se tromper : vérifiez avant de décider.'

const NAVY = '#1B2A4A'
const BLEU = '#4A90D9'
const GRIS = '#6B7280'
const DEGRADE = ['#4A90D9', '#8A5CF6', '#E8734A', '#F5A623']

const dateLongue = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })
const nomFichier = (c: ConversationGardee, extension: string) =>
  `assistant-100000medecins-${new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(c.date))}.${extension}`

const lireHtml = (html: string) => new DOMParser().parseFromString(sanitizeHtml(html), 'text/html').body
const estListe = (n: Node): n is HTMLElement => n instanceof HTMLElement && (n.tagName === 'UL' || n.tagName === 'OL')
const espaces = (s: string) => s.replace(/[ \t\r\n]+/g, ' ')
const adresse = (a: Element) => new URL(a.getAttribute('href') ?? '/', SITE).href

// ─── Texte seul ──────────────────────────────────────────────────────────────

function texteDe(n: Node): string {
  if (n.nodeType === Node.TEXT_NODE) return espaces(n.textContent ?? '')
  if (!(n instanceof HTMLElement)) return ''
  if (n.tagName === 'BR') return '\n'
  const contenu = [...n.childNodes].map(texteDe).join('')
  // L'adresse d'une source extérieure compte ; celle d'une fiche du site se retrouve par le nom.
  return n.tagName === 'A' && !adresse(n).startsWith(SITE) ? `${contenu} (${adresse(n)})` : contenu
}

export function conversationEnTexte(c: ConversationGardee): string {
  const echanges = c.echanges.map((e) => {
    const blocs = [...lireHtml(e.reponse).childNodes]
      .map((n) => (estListe(n) ? [...n.children].map((li) => `- ${texteDe(li).trim()}`).join('\n') : texteDe(n).trim()))
      .filter(Boolean)
    return `QUESTION\n${e.question}\n\nRÉPONSE\n${blocs.join('\n\n')}`
  })
  return [`100 000 Médecins, assistant sur les logiciels médicaux\n${dateLongue(c.date)}`, ...echanges, AVERTISSEMENT].join('\n\n')
}

export function telechargerTexte(c: ConversationGardee) {
  // Marque d'encodage et fins de ligne Windows : le Bloc-notes affiche alors les accents et les paragraphes.
  const url = URL.createObjectURL(new Blob(['\uFEFF' + conversationEnTexte(c).replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nomFichier(c, 'txt')
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

// ─── PDF ─────────────────────────────────────────────────────────────────────

type Style = Pick<ContentText, 'bold' | 'italics' | 'link' | 'color' | 'decoration'>

function morceaux(n: Node, style: Style = {}): ContentText[] {
  if (n.nodeType === Node.TEXT_NODE) return n.textContent ? [{ text: espaces(n.textContent), ...style }] : []
  if (!(n instanceof HTMLElement)) return []
  if (n.tagName === 'BR') return [{ text: '\n' }]
  const suite: Style =
    n.tagName === 'STRONG' || n.tagName === 'B' ? { ...style, bold: true }
    : n.tagName === 'EM' || n.tagName === 'I' ? { ...style, italics: true }
    : n.tagName === 'A' ? { ...style, link: adresse(n), color: BLEU, decoration: 'underline' }
    : style
  return [...n.childNodes].flatMap((x) => morceaux(x, suite))
}

function reponseEnPdf(html: string): Content[] {
  return [...lireHtml(html).childNodes].flatMap((n): Content[] => {
    if (estListe(n)) return [{ ul: [...n.children].map((li) => ({ text: morceaux(li), margin: [0, 0, 0, 4] })), markerColor: BLEU, margin: [6, 0, 0, 6] }]
    const text = morceaux(n)
    return text.some((m) => typeof m.text === 'string' && m.text.trim()) ? [{ text, margin: [0, 0, 0, 8] }] : []
  })
}

function definition(c: ConversationGardee): TDocumentDefinitions {
  return {
    info: { title: 'Assistant 100 000 Médecins', author: '100 000 Médecins' },
    pageSize: 'A4',
    pageMargins: [56, 112, 56, 60],
    images: { logo: `${window.location.origin}/logos/logo-principal-couleur-trimmed.png` },
    defaultStyle: { font: 'Poppins', fontSize: 10, lineHeight: 1.25, color: '#222222' },
    header: {
      margin: [56, 30, 56, 0],
      stack: [
        {
          columns: [
            { image: 'logo', fit: [160, 46], width: 160 },
            { width: '*', alignment: 'right', margin: [0, 10, 0, 0], stack: [
              { text: 'contact@100000medecins.org', fontSize: 8, bold: true, color: '#2A3F66' },
              { text: '100000medecins.org', fontSize: 7.5, color: GRIS, link: SITE },
            ] },
          ],
        },
        { canvas: [{ type: 'rect', x: 0, y: 0, w: 483, h: 3, linearGradient: DEGRADE }], margin: [0, 8, 0, 0] },
      ],
    },
    footer: (page, total) => ({
      margin: [56, 14, 56, 0],
      columns: [
        { text: '100000Médecins · contact@100000medecins.org · 100000medecins.org', fontSize: 7.5, color: GRIS },
        { text: `Page ${page} / ${total}`, fontSize: 7.5, color: GRIS, alignment: 'right', width: 60 },
      ],
    }),
    content: [
      { text: 'Assistant sur les logiciels médicaux', fontSize: 17, bold: true, color: NAVY },
      { text: dateLongue(c.date), color: GRIS, margin: [0, 0, 0, 14] },
      ...c.echanges.flatMap((e): Content[] => [
        {
          table: { widths: ['*'], body: [[{ text: e.question, bold: true, color: NAVY, fillColor: '#EEF4FC', margin: [8, 6, 8, 6] }]] },
          layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 0 ? 3 : 0), vLineColor: () => '#F5A623' },
          margin: [0, 8, 0, 10],
        },
        ...reponseEnPdf(e.reponse),
      ]),
      { text: AVERTISSEMENT, fontSize: 8, italics: true, color: GRIS, margin: [0, 14, 0, 0] },
    ],
  }
}

export async function telechargerPdf(c: ConversationGardee): Promise<void> {
  const pdfMake = (await import('pdfmake/build/pdfmake')).default
  const police = (nom: string) => `${window.location.origin}/fonts/Poppins-${nom}.ttf`
  pdfMake.addFonts({ Poppins: { normal: police('Regular'), bold: police('SemiBold'), italics: police('Italic'), bolditalics: police('SemiBold') } })
  await pdfMake.createPdf(definition(c)).download(nomFichier(c, 'pdf'))
}
