let ctx = null
let encendido = localStorage.getItem('intercambio:sonido') !== 'no'
let mezcla = null
let musicaGan = null
let ruido = null
let reloj = null
let inicio = 0
let paso = 0
let sonando = false

const PULSO = 0.26
const F = { C3: 130.81, D3: 146.83, F3: 174.61, G3: 196, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 }
const A = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4]]
const B1 = [['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2]]
const B2 = [['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5], ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4]]
const MELODIA = [...A, ...B1, ...A, ...B2, [null, 4]]
const BAJOS = ['C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'D3', 'G3', 'C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'G3', 'C3', null]

const eventos = (() => {
  const lista = []
  let t = 0
  for (const [nota, dur] of MELODIA) {
    if (nota) lista.push({ t, tipo: 'melodia', f: F[nota], dur })
    t += dur
  }
  BAJOS.forEach((n, compas) => {
    if (!n) return
    lista.push({ t: compas * 4, tipo: 'bajo', f: F[n] })
    lista.push({ t: compas * 4 + 2, tipo: 'bajo', f: F[n] * 1.5 })
  })
  for (let b = 0; b < 64; b++) lista.push({ t: b, tipo: 'cascabel', fuerte: b % 2 === 0 })
  lista.sort((a, b) => a.t - b.t)
  return { lista, largo: t }
})()

const crear = () => {
  if (ctx) return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  mezcla = ctx.createGain()
  mezcla.gain.value = encendido ? 1 : 0
  mezcla.connect(ctx.destination)
  musicaGan = ctx.createGain()
  musicaGan.gain.value = 0
  musicaGan.connect(mezcla)
  ruido = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate)
  const d = ruido.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
}

const campanita = (f, t, dur, vol, destino = musicaGan) => {
  for (const [m, g, larga] of [[1, 1, 1], [2, 0.3, 0.6], [3, 0.1, 0.4], [4.16, 0.05, 0.3]]) {
    const o = ctx.createOscillator()
    const ga = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f * m
    const fin = t + dur * larga
    ga.gain.setValueAtTime(0.0001, t)
    ga.gain.exponentialRampToValueAtTime(vol * g, t + 0.008)
    ga.gain.exponentialRampToValueAtTime(0.0001, fin)
    o.connect(ga).connect(destino)
    o.start(t)
    o.stop(fin + 0.05)
  }
}

const bajo = (f, t) => {
  const o = ctx.createOscillator()
  const ga = ctx.createGain()
  o.type = 'triangle'
  o.frequency.value = f
  ga.gain.setValueAtTime(0.0001, t)
  ga.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
  ga.gain.exponentialRampToValueAtTime(0.0001, t + PULSO * 1.8)
  o.connect(ga).connect(musicaGan)
  o.start(t)
  o.stop(t + PULSO * 2)
}

const cascabel = (t, fuerte) => {
  const s = ctx.createBufferSource()
  s.buffer = ruido
  const filtro = ctx.createBiquadFilter()
  filtro.type = 'highpass'
  filtro.frequency.value = 7000
  const ga = ctx.createGain()
  ga.gain.setValueAtTime(0.0001, t)
  ga.gain.exponentialRampToValueAtTime(fuerte ? 0.05 : 0.028, t + 0.005)
  ga.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
  s.connect(filtro).connect(ga).connect(musicaGan)
  s.start(t)
  s.stop(t + 0.12)
}

const programar = () => {
  const limite = ctx.currentTime + 0.25
  const n = eventos.lista.length
  for (;;) {
    const ev = eventos.lista[paso % n]
    const t = inicio + (Math.floor(paso / n) * eventos.largo + ev.t) * PULSO
    if (t >= limite) break
    if (t > ctx.currentTime - 0.05) {
      if (ev.tipo === 'melodia') campanita(ev.f, t, Math.max(0.5, ev.dur * PULSO * 2.2), 0.09)
      else if (ev.tipo === 'bajo') bajo(ev.f, t)
      else cascabel(t, ev.fuerte)
    }
    paso++
  }
}

export function activar() {
  crear()
  if (ctx?.state === 'suspended') ctx.resume()
  if (encendido && !sonando) iniciarMusica()
}

function iniciarMusica() {
  if (!ctx || sonando) return
  sonando = true
  inicio = ctx.currentTime + 0.15
  paso = 0
  musicaGan.gain.cancelScheduledValues(ctx.currentTime)
  musicaGan.gain.setValueAtTime(0.0001, ctx.currentTime)
  musicaGan.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 1.2)
  reloj = setInterval(programar, 60)
}

export function bajarMusica(bajar) {
  if (!ctx || !sonando) return
  const t = ctx.currentTime
  musicaGan.gain.cancelScheduledValues(t)
  musicaGan.gain.setValueAtTime(Math.max(0.0001, musicaGan.gain.value), t)
  musicaGan.gain.exponentialRampToValueAtTime(bajar ? 0.18 : 0.55, t + 0.6)
}

export function estaEncendido() { return encendido }

export function alternar() {
  encendido = !encendido
  localStorage.setItem('intercambio:sonido', encendido ? 'si' : 'no')
  crear()
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    const t = ctx.currentTime
    mezcla.gain.cancelScheduledValues(t)
    mezcla.gain.setValueAtTime(mezcla.gain.value, t)
    mezcla.gain.linearRampToValueAtTime(encendido ? 1 : 0, t + 0.3)
    if (encendido && !sonando) iniciarMusica()
  }
  return encendido
}

export function tic() {
  if (!ctx || !encendido) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'triangle'
  o.frequency.setValueAtTime(1900, t)
  o.frequency.exponentialRampToValueAtTime(700, t + 0.03)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.08, t + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
  o.connect(g).connect(mezcla)
  o.start(t)
  o.stop(t + 0.07)
}

export function fanfarria() {
  if (!ctx || !encendido) return
  const t = ctx.currentTime + 0.02
  ;[1046.5, 1318.5, 1568, 2093].forEach((f, i) => campanita(f, t + i * 0.1, 1.8, 0.08, mezcla))
}

window.addEventListener('pagehide', () => { if (reloj) clearInterval(reloj) })
document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) ctx.suspend()
  else if (encendido) ctx.resume()
})
