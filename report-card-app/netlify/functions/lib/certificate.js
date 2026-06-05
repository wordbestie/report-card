const { PDFDocument, StandardFonts, rgb } = require('pdf-lib')

// ====== POSITIONING — tune these numbers if the code isn't sitting right ======
const PAGE_WIDTH = 1123
const PAGE_HEIGHT = 794
const CODE_CENTER_X = 561.5    // horizontal centre of the code box
const CODE_TOP = 515           // distance from the TOP of the page down to the code
const CODE_FONT_SIZE = 30
const CODE_COLOR = rgb(14 / 255, 95 / 255, 97 / 255)  // brand teal
const BG_IMAGE_URL = 'https://reportcardautopilot.com/gift-certificate-bg.png'
// ==============================================================================

function makeGiftCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return 'GIFT-' + s.slice(0, 4) + '-' + s.slice(4)
}

async function buildCertificatePdf(code) {
  const res = await fetch(BG_IMAGE_URL)
  if (!res.ok) throw new Error('Could not load certificate background image')
  const bgBytes = new Uint8Array(await res.arrayBuffer())

  const pdf = await PDFDocument.create()
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  const bg = await pdf.embedPng(bgBytes)
  page.drawImage(bg, { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT })

  const font = await pdf.embedFont(StandardFonts.HelveticaBold)
  const textWidth = font.widthOfTextAtSize(code, CODE_FONT_SIZE)
  page.drawText(code, {
    x: CODE_CENTER_X - textWidth / 2,
    y: PAGE_HEIGHT - CODE_TOP - CODE_FONT_SIZE,
    size: CODE_FONT_SIZE,
    font: font,
    color: CODE_COLOR
  })

  const bytes = await pdf.save()
  return Buffer.from(bytes)
}

module.exports = { buildCertificatePdf, makeGiftCode }
