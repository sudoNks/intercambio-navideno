const W = 1080
const H = 1350
const SERIF = '"Fraunces", Georgia, serif'
const SANS = '"Atkinson Hyperlegible", "Segoe UI", sans-serif'

export async function cargarFuentes() {
  if (!document.fonts?.load) return
  await Promise.allSettled([
    document.fonts.load(`italic 700 120px ${SERIF}`),
    document.fonts.load(`italic 500 60px ${SERIF}`),
    document.fonts.load(`700 30px ${SANS}`),
    document.fonts.load(`400 30px ${SANS}`)
  ])
}

const azarFijo = semilla => {
  let s = 0
  for (const ch of semilla) s = (s * 31 + ch.charCodeAt(0)) >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const redondo = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const espaciado = (ctx, texto, x, y, sep) => {
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = `${sep}px`
    ctx.fillText(texto, x + sep / 2, y)
    ctx.letterSpacing = '0px'
    return
  }
  const total = [...texto].reduce((s, c) => s + ctx.measureText(c).width + sep, -sep)
  let cx = x - total / 2
  const alin = ctx.textAlign
  ctx.textAlign = 'left'
  for (const c of texto) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + sep }
  ctx.textAlign = alin
}

const ajustar = (ctx, texto, estilo, maxTam, minTam, ancho) => {
  let tam = maxTam
  ctx.font = estilo(tam)
  while (ctx.measureText(texto).width > ancho && tam > minTam) { tam -= 2; ctx.font = estilo(tam) }
  let t = texto
  while (ctx.measureText(t).width > ancho && t.length > 3) t = t.slice(0, -2) + '…'
  return { tam, texto: t }
}

const oroLineal = (ctx, y0, y1) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, '#fff3d0')
  g.addColorStop(0.45, '#f1d293')
  g.addColorStop(0.8, '#d8b26e')
  g.addColorStop(1, '#a87d3c')
  return g
}

const esfera = (ctx, x, y, r, c1, c2, cuerda) => {
  ctx.strokeStyle = 'rgba(241, 210, 147, .7)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x, cuerda)
  ctx.lineTo(x, y - r - 14)
  ctx.stroke()
  const tapa = oroLineal(ctx, y - r - 18, y - r + 4)
  ctx.fillStyle = tapa
  redondo(ctx, x - r * 0.28, y - r - 18, r * 0.56, 22, 5)
  ctx.fill()
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  g.addColorStop(0, c1)
  g.addColorStop(1, c2)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 240, 200, .55)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(x, y, r * 0.98, r * 0.28, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  ctx.beginPath()
  ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2)
  ctx.fill()
}

const estrella = (ctx, x, y, r) => {
  ctx.beginPath()
  for (let k = 0; k < 10; k++) {
    const rr = k % 2 ? r * 0.42 : r
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
}

const floritura = (ctx, y, color, ancho = 300) => {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  for (const s of [-1, 1]) {
    const g = ctx.createLinearGradient(W / 2 + s * 30, 0, W / 2 + s * ancho, 0)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.strokeStyle = g
    ctx.beginPath()
    ctx.moveTo(W / 2 + s * 34, y)
    ctx.lineTo(W / 2 + s * ancho, y)
    ctx.stroke()
  }
  ctx.fillStyle = color
  estrella(ctx, W / 2, y, 16)
}

function dibujarTarjeta(ctx, { de, para, evento }) {
  const azar = azarFijo(de + para)
  const fondo = ctx.createLinearGradient(0, 0, 0, H)
  fondo.addColorStop(0, '#13291f')
  fondo.addColorStop(1, '#0a1512')
  ctx.fillStyle = fondo
  ctx.fillRect(0, 0, W, H)
  const halo = ctx.createRadialGradient(W / 2, 120, 40, W / 2, 200, 760)
  halo.addColorStop(0, 'rgba(141, 24, 56, .65)')
  halo.addColorStop(1, 'rgba(141, 24, 56, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, W, H)

  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(247, 240, 227, ${0.12 + azar() * 0.4})`
    ctx.beginPath()
    ctx.arc(azar() * W, azar() * H, 0.8 + azar() * 2.6, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = oroLineal(ctx, 0, H)
  ctx.lineWidth = 4
  redondo(ctx, 40, 40, W - 80, H - 80, 34)
  ctx.stroke()
  ctx.lineWidth = 1.5
  redondo(ctx, 58, 58, W - 116, H - 116, 24)
  ctx.stroke()

  esfera(ctx, 300, 250, 50, '#d2405c', '#5e0c24', 58)
  esfera(ctx, 540, 320, 66, '#f6dfa8', '#9c7434', 58)
  esfera(ctx, 780, 230, 44, '#3c8a66', '#0f2f23', 58)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#f1d293'
  ctx.font = `700 28px ${SANS}`
  espaciado(ctx, `${evento.titulo} ${evento.anio}`.toUpperCase(), W / 2, 500, 7)

  ctx.fillStyle = '#fbf3e4'
  let a = ajustar(ctx, `${de},`, t => `italic 500 ${t}px ${SERIF}`, 74, 40, 860)
  ctx.font = `italic 500 ${a.tam}px ${SERIF}`
  ctx.fillText(a.texto, W / 2, 610)

  ctx.fillStyle = 'rgba(247, 240, 227, .8)'
  ctx.font = `400 40px ${SANS}`
  ctx.fillText('te toca regalarle a', W / 2, 680)

  a = ajustar(ctx, para, t => `italic 700 ${t}px ${SERIF}`, 160, 64, 880)
  ctx.font = `italic 700 ${a.tam}px ${SERIF}`
  ctx.shadowColor = 'rgba(216, 178, 110, .45)'
  ctx.shadowBlur = 30
  ctx.fillStyle = oroLineal(ctx, 820 - a.tam * 0.8, 820)
  ctx.fillText(a.texto, W / 2, 830)
  ctx.shadowBlur = 0

  floritura(ctx, 920, '#d8b26e')

  const lineas = []
  if (evento.fecha) lineas.push(['Fecha', evento.fecha])
  if (evento.monto) lineas.push(['Monto', evento.monto])
  let y = 990
  for (const [k, v] of lineas) {
    ctx.font = `700 26px ${SANS}`
    ctx.fillStyle = '#d8b26e'
    espaciado(ctx, k.toUpperCase(), W / 2, y, 5)
    ctx.font = `400 38px ${SANS}`
    ctx.fillStyle = '#fbf3e4'
    const b = ajustar(ctx, v, t => `400 ${t}px ${SANS}`, 38, 24, 860)
    ctx.font = `400 ${b.tam}px ${SANS}`
    ctx.fillText(b.texto, W / 2, y + 48)
    y += 100
  }

  ctx.font = `italic 500 42px ${SERIF}`
  ctx.fillStyle = 'rgba(247, 240, 227, .85)'
  ctx.fillText('Shh… es secreto', W / 2, H - 100)
}

function dibujarEtiqueta(ctx, { para, evento }) {
  const azar = azarFijo('etiqueta' + para)
  ctx.fillStyle = '#7b1230'
  ctx.fillRect(0, 0, W, H)
  const halo = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 900)
  halo.addColorStop(0, 'rgba(179, 33, 59, .9)')
  halo.addColorStop(1, 'rgba(60, 6, 22, 1)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(246, 223, 168, .18)'
  for (let i = 0; i < 70; i++) estrella(ctx, azar() * W, azar() * H, 4 + azar() * 7)

  const x = 110, y = 150, w = W - 220, h = H - 260
  ctx.shadowColor = 'rgba(0,0,0,.45)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 16
  ctx.fillStyle = '#f7efe0'
  ctx.beginPath()
  ctx.moveTo(x + w / 2, y - 60)
  ctx.lineTo(x + w, y + 70)
  ctx.lineTo(x + w, y + h - 40)
  ctx.arcTo(x + w, y + h, x + w - 40, y + h, 40)
  ctx.lineTo(x + 40, y + h)
  ctx.arcTo(x, y + h, x, y + h - 40, 40)
  ctx.lineTo(x, y + 70)
  ctx.closePath()
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  ctx.strokeStyle = '#c9a35e'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x + w / 2, y - 30)
  ctx.lineTo(x + w - 26, y + 82)
  ctx.lineTo(x + w - 26, y + h - 50)
  ctx.arcTo(x + w - 26, y + h - 26, x + w - 50, y + h - 26, 24)
  ctx.lineTo(x + 50, y + h - 26)
  ctx.arcTo(x + 26, y + h - 26, x + 26, y + h - 50, 24)
  ctx.lineTo(x + 26, y + 82)
  ctx.closePath()
  ctx.stroke()

  ctx.fillStyle = '#3c0616'
  ctx.beginPath()
  ctx.arc(x + w / 2, y + 40, 26, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#c9a35e'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(x + w / 2, y + 40, 30, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#d8b26e'
  ctx.lineWidth = 9
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x + w / 2, y + 40)
  ctx.bezierCurveTo(x + w / 2 - 60, y - 90, x + w / 2 - 260, y - 40, x + w / 2 - 330, y - 160)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + w / 2, y + 40)
  ctx.bezierCurveTo(x + w / 2 + 80, y - 60, x + w / 2 + 220, y - 120, x + w / 2 + 300, y - 170)
  ctx.stroke()
  ctx.lineCap = 'butt'

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#9c7434'
  ctx.font = `700 30px ${SANS}`
  espaciado(ctx, 'PARA', W / 2, 400, 10)

  const a = ajustar(ctx, para, t => `italic 700 ${t}px ${SERIF}`, 150, 60, w - 120)
  ctx.font = `italic 700 ${a.tam}px ${SERIF}`
  ctx.fillStyle = '#7b1230'
  ctx.fillText(a.texto, W / 2, 560)

  floritura(ctx, 650, '#c9a35e', 260)

  ctx.fillStyle = '#9c7434'
  ctx.font = `700 30px ${SANS}`
  espaciado(ctx, 'DE', W / 2, 770, 10)
  ctx.font = `italic 500 76px ${SERIF}`
  ctx.fillStyle = '#143d2e'
  ctx.fillText('Tu Santa secreto', W / 2, 870)

  ctx.font = `italic 500 44px ${SERIF}`
  ctx.fillStyle = '#7b1230'
  ctx.fillText(`Feliz Navidad ${evento.anio}`, W / 2, 1040)
  ctx.fillStyle = '#c9a35e'
  estrella(ctx, W / 2 - 250, 1026, 12)
  estrella(ctx, W / 2 + 250, 1026, 12)
}

export async function crearImagenes(info) {
  await cargarFuentes()
  const hacer = dibujo => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    dibujo(c.getContext('2d'), info)
    return c
  }
  return { tarjeta: hacer(dibujarTarjeta), etiqueta: hacer(dibujarEtiqueta) }
}

export function descargar(canvas, nombre) {
  return new Promise(listo => {
    canvas.toBlob(blob => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = nombre
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 4000)
      listo()
    }, 'image/png')
  })
}
