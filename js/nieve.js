const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function iniciarNieve(canvas) {
  const ctx = canvas.getContext('2d')
  let w = 0, h = 0, dpr = 1
  const copos = []
  const confeti = []

  const medir = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    w = window.innerWidth
    h = window.innerHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const meta = quieto ? 0 : Math.round(Math.min(110, (w * h) / 14000))
    while (copos.length < meta) copos.push(nuevoCopo(true))
    copos.length = meta
  }

  const nuevoCopo = alAzar => ({
    x: Math.random() * w,
    y: alAzar ? Math.random() * h : -10,
    r: 0.8 + Math.random() * 2.4,
    v: 0.25 + Math.random() * 0.75,
    oscila: Math.random() * Math.PI * 2,
    a: 0.35 + Math.random() * 0.5
  })

  const colores = ['#ffd27a', '#ef5b63', '#7ff0cc', '#fffaf0', '#a998ff', '#33a083']

  const celebrar = (x = w / 2, y = h * 0.38) => {
    const cantidad = quieto ? 0 : 170
    for (let i = 0; i < cantidad; i++) {
      const ang = Math.random() * Math.PI * 2
      const vel = 3 + Math.random() * 9
      confeti.push({
        x, y,
        vx: Math.cos(ang) * vel,
        vy: Math.sin(ang) * vel - 5,
        g: 0.16 + Math.random() * 0.08,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.35,
        tam: 5 + Math.random() * 7,
        forma: Math.random() < 0.3 ? 'estrella' : 'cinta',
        color: colores[(Math.random() * colores.length) | 0],
        vida: 1
      })
    }
  }

  const estrella = (tam) => {
    ctx.beginPath()
    for (let k = 0; k < 10; k++) {
      const rr = k % 2 ? tam * 0.42 : tam
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    ctx.closePath()
    ctx.fill()
  }

  const bucle = () => {
    ctx.clearRect(0, 0, w, h)
    for (const c of copos) {
      c.y += c.v
      c.oscila += 0.012
      c.x += Math.sin(c.oscila) * 0.35
      if (c.y > h + 10) Object.assign(c, nuevoCopo(false))
      ctx.beginPath()
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(244, 247, 255, ${c.a})`
      ctx.fill()
    }
    for (let i = confeti.length - 1; i >= 0; i--) {
      const p = confeti[i]
      p.vx *= 0.985
      p.vy = p.vy * 0.985 + p.g
      p.x += p.vx
      p.y += p.vy
      p.rot += p.vr
      if (p.y > h * 0.6) p.vida -= 0.012
      if (p.vida <= 0 || p.y > h + 20) { confeti.splice(i, 1); continue }
      ctx.save()
      ctx.globalAlpha = Math.max(0, p.vida)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillStyle = p.color
      if (p.forma === 'estrella') estrella(p.tam * 0.7)
      else ctx.fillRect(-p.tam / 2, -p.tam / 5, p.tam, p.tam / 2.5)
      ctx.restore()
    }
    requestAnimationFrame(bucle)
  }

  medir()
  window.addEventListener('resize', medir)
  requestAnimationFrame(bucle)
  return { celebrar }
}
