const TAU = Math.PI * 2
const ARRIBA = -Math.PI / 2
const norm = a => ((a % TAU) + TAU) % TAU

const PALETA = [
  { fondo: ['#8d1838', '#5e0c24'], texto: '#fbf3e4' },
  { fondo: ['#1b4d3a', '#0f2f23'], texto: '#fbf3e4' },
  { fondo: ['#f7efe0', '#e6d6b8'], texto: '#5a0e22' }
]

export function crearRuleta(canvas, nombres, { alTic } = {}) {
  const ctx = canvas.getContext('2d')
  const n = nombres.length
  const seg = TAU / n
  let angulo = ARRIBA - seg / 2
  let girando = false
  let lado = 0
  let ultimoIndice = -1

  const colorDe = i => {
    const k = PALETA.length
    if (i === n - 1 && n > 1 && i % k === 0) return PALETA[1]
    return PALETA[i % k]
  }

  const ajustar = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const css = canvas.getBoundingClientRect().width
    if (!css) return
    lado = Math.round(css * dpr)
    if (canvas.width !== lado) { canvas.width = lado; canvas.height = lado }
  }

  const indiceArriba = () => Math.floor(norm(ARRIBA - angulo) / seg) % n

  const dibujar = t => {
    if (!lado) return
    const r = lado / 2
    const rAro = r * 0.985
    const rRueda = r * 0.86
    ctx.clearRect(0, 0, lado, lado)

    const oro = ctx.createLinearGradient(0, 0, lado, lado)
    oro.addColorStop(0, '#fbe7b5')
    oro.addColorStop(0.35, '#d8b26e')
    oro.addColorStop(0.65, '#9c7434')
    oro.addColorStop(1, '#f1d293')
    ctx.beginPath()
    ctx.arc(r, r, rAro, 0, TAU)
    ctx.fillStyle = oro
    ctx.fill()

    ctx.beginPath()
    ctx.arc(r, r, rAro * 0.965, 0, TAU)
    ctx.fillStyle = '#2a0711'
    ctx.fill()

    ctx.beginPath()
    ctx.arc(r, r, rRueda + r * 0.012, 0, TAU)
    ctx.fillStyle = oro
    ctx.fill()

    for (let i = 0; i < n; i++) {
      const ini = angulo + i * seg
      const c = colorDe(i)
      const g = ctx.createRadialGradient(r, r, rRueda * 0.15, r, r, rRueda)
      g.addColorStop(0, c.fondo[0])
      g.addColorStop(1, c.fondo[1])
      ctx.beginPath()
      ctx.moveTo(r, r)
      ctx.arc(r, r, rRueda, ini, ini + seg)
      ctx.closePath()
      ctx.fillStyle = g
      ctx.fill()
    }

    ctx.lineWidth = Math.max(1, lado * 0.004)
    ctx.strokeStyle = 'rgba(246, 223, 168, .85)'
    for (let i = 0; i < n; i++) {
      const a = angulo + i * seg
      ctx.beginPath()
      ctx.moveTo(r, r)
      ctx.lineTo(r + Math.cos(a) * rRueda, r + Math.sin(a) * rRueda)
      ctx.stroke()
    }

    const brillo = ctx.createRadialGradient(r * 0.7, r * 0.55, 0, r, r, rRueda)
    brillo.addColorStop(0, 'rgba(255,255,255,.16)')
    brillo.addColorStop(0.5, 'rgba(255,255,255,0)')
    brillo.addColorStop(1, 'rgba(0,0,0,.28)')
    ctx.beginPath()
    ctx.arc(r, r, rRueda, 0, TAU)
    ctx.fillStyle = brillo
    ctx.fill()

    const desde = rRueda * 0.37
    const hasta = rRueda * 0.86
    const ancho = hasta - desde
    const cuerda = 2 * (rRueda * 0.62) * Math.sin(Math.min(seg, Math.PI) / 2)
    const base = Math.min(rRueda * 0.105, cuerda * 0.62)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    for (let i = 0; i < n; i++) {
      const c = colorDe(i)
      let tam = base
      ctx.font = `700 ${tam}px "Atkinson Hyperlegible", "Segoe UI", sans-serif`
      let texto = nombres[i]
      let w = ctx.measureText(texto).width
      if (w > ancho) {
        tam = Math.max(base * 0.62, tam * ancho / w)
        ctx.font = `700 ${tam}px "Atkinson Hyperlegible", "Segoe UI", sans-serif`
        while (ctx.measureText(texto).width > ancho && texto.length > 3) texto = texto.slice(0, -2) + '…'
      }
      ctx.save()
      ctx.translate(r, r)
      ctx.rotate(angulo + (i + 0.5) * seg)
      ctx.fillStyle = c.texto
      ctx.shadowColor = c.texto === '#5a0e22' ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.45)'
      ctx.shadowBlur = lado * 0.006
      ctx.fillText(texto, desde, 0)
      ctx.restore()
    }

    const focos = Math.max(16, Math.min(28, n * 3))
    const rFoco = (rAro * 0.965 + rRueda) / 2 + r * 0.006
    const paso = girando ? 70 : 520
    const fase = Math.floor(t / paso)
    for (let j = 0; j < focos; j++) {
      const a = (j / focos) * TAU
      const x = r + Math.cos(a) * rFoco
      const y = r + Math.sin(a) * rFoco
      const prendido = (j + fase) % 2 === 0
      ctx.beginPath()
      ctx.arc(x, y, r * 0.021, 0, TAU)
      if (prendido) {
        ctx.shadowColor = j % 4 < 2 ? 'rgba(255, 226, 150, 1)' : 'rgba(255, 120, 140, 1)'
        ctx.shadowBlur = r * 0.07
        ctx.fillStyle = j % 4 < 2 ? '#fff3cf' : '#ffd0d8'
      } else {
        ctx.shadowBlur = 0
        ctx.fillStyle = 'rgba(246, 223, 168, .35)'
      }
      ctx.fill()
      ctx.shadowBlur = 0
    }

    const idx = indiceArriba()
    if (girando && idx !== ultimoIndice) {
      ultimoIndice = idx
      alTic?.()
    }
  }

  let animando = true
  const bucle = t => {
    if (!animando) return
    dibujar(t)
    requestAnimationFrame(bucle)
  }

  ajustar()
  const observador = new ResizeObserver(() => { ajustar(); dibujar(performance.now()) })
  observador.observe(canvas)
  requestAnimationFrame(bucle)

  const anguloPara = (i, desvio = 0) => ARRIBA - (i + 0.5) * seg - desvio * seg

  return {
    get girando() { return girando },
    destruir() { animando = false; observador.disconnect() },
    fijar(i) { angulo = anguloPara(i) },
    girar(i, { duracion = 6800, vueltas = 7 } = {}) {
      if (girando) return Promise.resolve()
      girando = true
      ultimoIndice = indiceArriba()
      const desvio = (Math.random() * 2 - 1) * 0.3
      const destino = norm(anguloPara(i, desvio))
      let delta = destino - norm(angulo)
      if (delta < 0) delta += TAU
      const inicio = angulo
      const total = vueltas * TAU + delta
      const t0 = performance.now()
      const curva = p => 1 - Math.pow(1 - p, 4)
      return new Promise(listo => {
        const paso = t => {
          const p = Math.min(1, (t - t0) / duracion)
          angulo = inicio + total * curva(p)
          if (p < 1) requestAnimationFrame(paso)
          else { girando = false; listo() }
        }
        requestAnimationFrame(paso)
      })
    }
  }
}
