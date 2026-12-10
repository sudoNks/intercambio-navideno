const W = 1080
const H = 1350
const MANO = '"Caveat", "Segoe Print", cursive'
const SANS = '"Atkinson Hyperlegible", "Segoe UI", sans-serif'

export async function cargarFuentes() {
  if (!document.fonts?.load) return
  await Promise.allSettled([
    document.fonts.load(`700 120px ${MANO}`),
    document.fonts.load(`600 60px ${MANO}`),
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
  g.addColorStop(0, '#fff4d6')
  g.addColorStop(0.45, '#ffd98a')
  g.addColorStop(0.8, '#f2b84b')
  g.addColorStop(1, '#c98a2a')
  return g
}

const regalo = (ctx, cx, base, w, h, color, cinta) => {
  const x = cx - w / 2
  const y = base - h
  ctx.save()
  ctx.shadowColor = 'rgba(4, 8, 30, .5)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 10
  ctx.fillStyle = color
  redondo(ctx, x, y, w, h, 10)
  ctx.fill()
  ctx.restore()
  const luz = ctx.createLinearGradient(x, y, x + w, y + h)
  luz.addColorStop(0, 'rgba(255,255,255,.22)')
  luz.addColorStop(0.5, 'rgba(255,255,255,0)')
  luz.addColorStop(1, 'rgba(0,0,0,.18)')
  ctx.fillStyle = luz
  redondo(ctx, x, y, w, h, 10)
  ctx.fill()
  ctx.fillStyle = color
  redondo(ctx, x - 8, y - 4, w + 16, h * 0.22, 8)
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.12)'
  ctx.fillRect(x, y + h * 0.18 - 4, w, 6)
  ctx.fillStyle = cinta
  ctx.fillRect(cx - w * 0.08, y - 4, w * 0.16, h + 4)
  ctx.fillRect(x - 8, y + h * 0.04, w + 16, h * 0.1)
  ctx.strokeStyle = cinta
  ctx.lineWidth = Math.max(8, w * 0.07)
  ctx.lineCap = 'round'
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(cx, y - 6)
    ctx.bezierCurveTo(cx + s * w * 0.12, y - h * 0.5, cx + s * w * 0.42, y - h * 0.38, cx + s * 6, y - 6)
    ctx.stroke()
  }
  ctx.lineCap = 'butt'
  ctx.fillStyle = cinta
  ctx.beginPath()
  ctx.arc(cx, y - 6, w * 0.07, 0, Math.PI * 2)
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

const colinas = (ctx, azar) => {
  ctx.save()
  redondo(ctx, 58, 58, W - 116, H - 116, 24)
  ctx.clip()
  const capas = [[1190, 'rgba(155, 175, 232, .55)'], [1225, 'rgba(214, 224, 250, .85)'], [1265, '#eef2fc']]
  capas.forEach(([y0, color], k) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y0 + Math.sin(x / (150 + k * 40) + k * 2) * (24 - k * 5))
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fill()
    if (k === 1) {
      for (let i = 0; i < 9; i++) {
        const x = 90 + i * 110 + (azar() - 0.5) * 40
        const h = 50 + azar() * 50
        const b = y0 + Math.sin(x / 150 + 2) * 19 + 6
        ctx.fillStyle = '#1f6447'
        ctx.beginPath()
        ctx.moveTo(x, b - h)
        ctx.lineTo(x + h * 0.32, b)
        ctx.lineTo(x - h * 0.32, b)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#eef2fc'
        ctx.beginPath()
        ctx.moveTo(x, b - h)
        ctx.lineTo(x + h * 0.12, b - h * 0.62)
        ctx.lineTo(x - h * 0.12, b - h * 0.62)
        ctx.closePath()
        ctx.fill()
      }
    }
  })
  ctx.restore()
  ctx.fillStyle = 'rgba(244, 247, 255, .9)'
}

function dibujarTarjeta(ctx, { de, para, evento }) {
  const azar = azarFijo(de + para)
  const fondo = ctx.createLinearGradient(0, 0, 0, H)
  fondo.addColorStop(0, '#1a2766')
  fondo.addColorStop(1, '#0a1033')
  ctx.fillStyle = fondo
  ctx.fillRect(0, 0, W, H)
  const halo = ctx.createRadialGradient(W * 0.3, 80, 40, W * 0.3, 160, 720)
  halo.addColorStop(0, 'rgba(127, 240, 204, .38)')
  halo.addColorStop(1, 'rgba(127, 240, 204, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, W, H)
  const halo2 = ctx.createRadialGradient(W * 0.78, 120, 40, W * 0.78, 200, 680)
  halo2.addColorStop(0, 'rgba(169, 152, 255, .36)')
  halo2.addColorStop(1, 'rgba(169, 152, 255, 0)')
  ctx.fillStyle = halo2
  ctx.fillRect(0, 0, W, H)

  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(244, 247, 255, ${0.14 + azar() * 0.45})`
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

  regalo(ctx, 300, 420, 150, 120, '#2f8f74', '#fff4d6')
  regalo(ctx, 540, 420, 190, 170, '#e2474f', '#ffd27a')
  regalo(ctx, 780, 420, 140, 100, '#f2c14e', '#e2474f')

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#ffd27a'
  ctx.font = `700 28px ${SANS}`
  espaciado(ctx, `${evento.titulo} ${evento.anio}`.toUpperCase(), W / 2, 560, 7)

  ctx.fillStyle = '#f4f7ff'
  let a = ajustar(ctx, `${de},`, t => `600 ${t}px ${MANO}`, 96, 50, 860)
  ctx.font = `600 ${a.tam}px ${MANO}`
  ctx.fillText(a.texto, W / 2, 680)

  ctx.fillStyle = 'rgba(232, 238, 255, .86)'
  ctx.font = `400 40px ${SANS}`
  ctx.fillText('te toca regalarle a', W / 2, 750)

  a = ajustar(ctx, para, t => `700 ${t}px ${MANO}`, 200, 80, 880)
  ctx.font = `700 ${a.tam}px ${MANO}`
  ctx.shadowColor = 'rgba(255, 210, 122, .45)'
  ctx.shadowBlur = 30
  ctx.fillStyle = oroLineal(ctx, 900 - a.tam * 0.8, 900)
  ctx.fillText(a.texto, W / 2, 910)
  ctx.shadowBlur = 0

  floritura(ctx, 990, '#ffd27a')

  const lineas = []
  if (evento.fecha) lineas.push(['Fecha', evento.fecha])
  if (evento.monto) lineas.push(['Monto', evento.monto])
  let y = 1050
  for (const [k, v] of lineas) {
    ctx.font = `700 26px ${SANS}`
    ctx.fillStyle = '#ffd27a'
    espaciado(ctx, k.toUpperCase(), W / 2, y, 5)
    ctx.font = `400 38px ${SANS}`
    ctx.fillStyle = '#f4f7ff'
    const b = ajustar(ctx, v, t => `400 ${t}px ${SANS}`, 38, 24, 860)
    ctx.font = `400 ${b.tam}px ${SANS}`
    ctx.fillText(b.texto, W / 2, y + 48)
    y += 100
  }

  ctx.font = `600 58px ${MANO}`
  ctx.fillStyle = 'rgba(244, 247, 255, .9)'
  colinas(ctx, azar)
  ctx.fillText('Shh… es secreto', W / 2, 1110)
}

function dibujarEtiqueta(ctx, { para, evento }) {
  const azar = azarFijo('etiqueta' + para)
  ctx.fillStyle = '#1a2766'
  ctx.fillRect(0, 0, W, H)
  const halo = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 900)
  halo.addColorStop(0, 'rgba(52, 72, 160, .95)')
  halo.addColorStop(1, 'rgba(10, 16, 51, 1)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(255, 233, 180, .2)'
  for (let i = 0; i < 70; i++) estrella(ctx, azar() * W, azar() * H, 4 + azar() * 7)

  const x = 110, y = 150, w = W - 220, h = H - 260
  ctx.shadowColor = 'rgba(0,0,0,.45)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 16
  ctx.fillStyle = '#fffaf0'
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

  ctx.strokeStyle = '#e0b25c'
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

  ctx.fillStyle = '#1a2766'
  ctx.beginPath()
  ctx.arc(x + w / 2, y + 40, 26, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#e0b25c'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(x + w / 2, y + 40, 30, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#e2474f'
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
  ctx.fillStyle = '#b07a2a'
  ctx.font = `700 30px ${SANS}`
  espaciado(ctx, 'PARA', W / 2, 400, 10)

  const a = ajustar(ctx, para, t => `700 ${t}px ${MANO}`, 190, 80, w - 120)
  ctx.font = `700 ${a.tam}px ${MANO}`
  ctx.fillStyle = '#c4303f'
  ctx.fillText(a.texto, W / 2, 560)

  floritura(ctx, 650, '#e0b25c', 260)

  ctx.fillStyle = '#b07a2a'
  ctx.font = `700 30px ${SANS}`
  espaciado(ctx, 'DE', W / 2, 770, 10)
  ctx.font = `600 96px ${MANO}`
  ctx.fillStyle = '#1f6b55'
  ctx.fillText('Tu Santa secreto', W / 2, 870)

  ctx.font = `600 62px ${MANO}`
  ctx.fillStyle = '#c4303f'
  ctx.fillText(`Feliz Navidad ${evento.anio}`, W / 2, 1040)
  ctx.fillStyle = '#e0b25c'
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
