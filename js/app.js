import { crearRuleta } from './ruleta.js'
import { iniciarNieve } from './nieve.js'
import { crearImagenes, descargar } from './tarjeta.js'
import * as sonido from './sonido.js'

const C = window.INTERCAMBIO ?? {}
const $ = id => document.getElementById(id)
const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fx = iniciarNieve($('nieve'))
const vistas = ['vista-nombres', 'vista-pin', 'vista-ruleta', 'vista-resultado', 'vista-aviso']

const COLORES = [
  { c1: '#ff8a9b', c2: '#c4163c', c3: '#3d0310', tinta: '#fbe7b5', brillo: 'rgba(255, 70, 100, .6)', patron: 'banda' },
  { c1: '#fff6d8', c2: '#dcaa4f', c3: '#5e3b0b', tinta: '#6b0f26', brillo: 'rgba(255, 210, 120, .6)', patron: 'rayas' },
  { c1: '#8ef0c0', c2: '#13895a', c3: '#02251a', tinta: '#fbe7b5', brillo: 'rgba(80, 230, 160, .5)', patron: 'banda' },
  { c1: '#ffffff', c2: '#eadfce', c3: '#9a8463', tinta: '#7b1230', brillo: 'rgba(255, 250, 235, .55)', patron: 'brillo' },
  { c1: '#d65a7c', c2: '#74102f', c3: '#1c020a', tinta: '#fbe7b5', brillo: 'rgba(214, 90, 124, .55)', patron: 'brillo' },
  { c1: '#ffffff', c2: '#b9c4ce', c3: '#3f4a55', tinta: '#7b1230', brillo: 'rgba(210, 225, 240, .55)', patron: 'banda' }
]

let sesion = null
let participantes = []

const mostrarVista = (...visibles) => {
  for (const v of vistas) $(v).hidden = !visibles.includes(v)
}

const pintarSonido = () => {
  const on = sonido.estaEncendido()
  $('sonido').setAttribute('aria-pressed', String(on))
  $('sonido').title = on ? 'Quitar música' : 'Poner música'
}
pintarSonido()
$('sonido').addEventListener('click', () => { sonido.alternar(); pintarSonido() })

const golpe = () => {
  const p = $('puntero')
  p.classList.remove('golpe')
  void p.getBoundingClientRect()
  p.classList.add('golpe')
}

const api = async cuerpo => {
  if (!C.api) throw new Error('sin-api')
  const r = await fetch(C.api, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(cuerpo),
    redirect: 'follow'
  })
  if (!r.ok) throw new Error('http-' + r.status)
  return r.json()
}

const pintarEvento = ev => {
  if (!ev) return
  C.evento = ev
  const nombre = `${ev.titulo} ${ev.anio}`
  document.title = nombre
  $('titulo-evento').textContent = nombre
}

const saludo = (...partes) => {
  const p = $('saludo')
  p.replaceChildren()
  for (const parte of partes) {
    if (typeof parte === 'string') p.append(parte)
    else { const b = document.createElement('strong'); b.textContent = parte.b; p.append(b) }
  }
}

const esfera = (nombre, i, { boton = true } = {}) => {
  const c = COLORES[i % COLORES.length]
  const el = document.createElement(boton ? 'button' : 'div')
  if (boton) { el.type = 'button'; el.setAttribute('aria-label', `Soy ${nombre}`) }
  el.className = 'esfera-btn'
  el.style.setProperty('--c1', c.c1)
  el.style.setProperty('--c2', c.c2)
  el.style.setProperty('--c3', c.c3)
  el.style.setProperty('--tinta', c.tinta)
  el.style.setProperty('--brillo', c.brillo)
  el.innerHTML = '<span class="cuerda"></span><span class="tapa"></span><span class="bola patron-' + c.patron + '"><span class="inicial"></span></span><span class="nombre-persona"></span><span class="marca"></span>'
  el.querySelector('.inicial').textContent = [...nombre][0].toUpperCase()
  el.querySelector('.nombre-persona').textContent = nombre
  return el
}

const pintarCargando = n => {
  const ul = $('personas')
  ul.replaceChildren()
  for (let i = 0; i < n; i++) {
    const li = document.createElement('li')
    li.className = 'persona cargando'
    li.innerHTML = '<div class="esfera-btn"><span class="cuerda"></span><span class="tapa"></span><span class="bola"></span><span class="nombre-persona"></span><span class="marca"></span></div>'
    li.style.setProperty('--cuerda', `${18 + (i % 3) * 12}px`)
    ul.append(li)
  }
}

const pintarPersonas = () => {
  const ul = $('personas')
  ul.replaceChildren()
  participantes.forEach((p, i) => {
    const li = document.createElement('li')
    li.className = 'persona' + (p.giro ? ' giro' : '')
    li.style.setProperty('--cuerda', `${16 + ((i * 7) % 3) * 13}px`)
    li.style.setProperty('--dur', `${3.4 + (i % 4) * 0.45}s`)
    li.style.setProperty('--retraso', `${-(i * 0.73)}s`)
    li.style.setProperty('--c-luz', COLORES[(i + 1) % COLORES.length].brillo)
    const b = esfera(p.nombre, i)
    b.querySelector('.marca').textContent = p.giro ? '✓ Ya giró' : p.entro ? 'Ya entró' : ''
    b.addEventListener('click', () => elegir(p, i))
    li.append(b)
    ul.append(li)
  })
  const listos = participantes.filter(p => p.giro).length
  const prog = $('progreso')
  prog.replaceChildren()
  if (!listos) prog.append('Nadie ha girado todavía. ¡Sé el primero!')
  else if (listos === participantes.length) prog.append('¡Todos ya saben a quién regalar! 🎁')
  else {
    const b = document.createElement('strong')
    b.textContent = `${listos} de ${participantes.length}`
    prog.append(b, ' ya saben a quién regalar.')
  }
}

const aviso = (texto, reintentar) => {
  mostrarVista('vista-aviso')
  $('aviso-texto').textContent = texto
  const b = $('aviso-boton')
  b.hidden = !reintentar
  b.onclick = reintentar ?? null
}

async function cargarNombres() {
  sesion = null
  saludo('Toca tu nombre para empezar.')
  mostrarVista('vista-nombres')
  if (!participantes.length) pintarCargando(C.total || 7)
  try {
    const r = await api({ accion: 'estado' })
    if (!r.ok) throw new Error(r.error)
    participantes = r.participantes
    C.total = participantes.length
    pintarEvento(r.evento)
    pintarPersonas()
  } catch {
    saludo('No pudimos cargar el sorteo.')
    aviso('Revisa tu conexión a internet y vuelve a intentar.', cargarNombres)
  }
}

const cajas = [...document.querySelectorAll('#pin-cajas .caja')]
const pintarCajas = () => {
  const v = $('pin').value
  const nuevo = elegido?.nuevo
  cajas.forEach((c, i) => {
    c.textContent = v[i] ? (nuevo ? v[i] : '•') : ''
    c.classList.toggle('llena', !!v[i])
    c.classList.toggle('activa', document.activeElement === $('pin') && i === Math.min(v.length, 3))
  })
  $('pin-entrar').disabled = v.length !== 4
}

let elegido = null

function elegir(p, i) {
  sonido.activar()
  elegido = { ...p, i, nuevo: !p.entro }
  const marco = $('pin-esfera')
  marco.replaceChildren(esfera(p.nombre, i, { boton: false }))
  const t = $('pin-titulo')
  t.replaceChildren('Hola, ')
  const em = document.createElement('em')
  em.textContent = p.nombre
  t.append(em)
  $('pin-texto').textContent = elegido.nuevo
    ? 'Crea un PIN de 4 números. Te lo pediremos si vuelves a entrar, y así nadie más puede ver tu resultado.'
    : 'Escribe tu PIN de 4 números.'
  $('pin-entrar').textContent = elegido.nuevo ? 'Crear PIN y entrar' : 'Entrar'
  $('pin-nota').textContent = `¿No eres ${p.nombre}? Toca Cancelar y elige tu nombre.`
  $('pin-error').textContent = ''
  $('pin').value = ''
  $('pin-cajas').classList.remove('error')
  saludo(elegido.nuevo ? 'Es tu primera vez: crea tu PIN.' : 'Ya habías entrado: escribe tu PIN.')
  mostrarVista('vista-pin')
  pintarCajas()
  setTimeout(() => $('pin').focus(), 60)
  window.scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' })
}

$('pin').addEventListener('input', () => {
  const pin = $('pin')
  pin.value = pin.value.replace(/\D/g, '').slice(0, 4)
  $('pin-error').textContent = ''
  $('pin-cajas').classList.remove('error')
  pintarCajas()
  if (pin.value.length === 4 && elegido && !elegido.nuevo) entrar()
})
$('pin').addEventListener('focus', pintarCajas)
$('pin').addEventListener('blur', pintarCajas)
$('pin').addEventListener('keydown', e => { if (e.key === 'Enter' && $('pin').value.length === 4) entrar() })
$('pin-entrar').addEventListener('click', entrar)
const cancelarPin = () => { elegido = null; $('pin').blur(); cargarNombres() }
$('pin-volver').addEventListener('click', cancelarPin)
$('pin-cerrar').addEventListener('click', cancelarPin)
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('vista-pin').hidden) cancelarPin() })

const errorPin = texto => {
  $('pin-error').textContent = texto
  const c = $('pin-cajas')
  c.classList.remove('error')
  void c.getBoundingClientRect()
  c.classList.add('error')
  $('pin').value = ''
  pintarCajas()
  $('pin').focus()
}

let entrando = false
async function entrar() {
  if (entrando || !elegido) return
  const pin = $('pin').value
  if (pin.length !== 4) return
  entrando = true
  const boton = $('pin-entrar')
  boton.disabled = true
  boton.textContent = 'Un momento…'
  try {
    const r = await api({ accion: 'entrar', nombre: elegido.nombre, pin, nuevo: elegido.nuevo })
    if (r.ok) {
      sesion = { ...r, pin }
      mostrarRuleta()
      return
    }
    if (r.error === 'pin') errorPin(`Ese no es tu PIN. Te quedan ${r.quedan} intento${r.quedan === 1 ? '' : 's'}.`)
    else if (r.error === 'bloqueado') errorPin(`Demasiados intentos. Espera ${r.minutos} minuto${r.minutos === 1 ? '' : 's'} y vuelve a intentar.`)
    else if (r.error === 'ya-tiene-pin') {
      elegido.nuevo = false
      $('pin-texto').textContent = 'Alguien ya creó un PIN con este nombre. Si fuiste tú, escríbelo.'
      $('pin-entrar').textContent = 'Entrar'
      errorPin('')
    } else if (r.error === 'sin-pin') {
      elegido.nuevo = true
      $('pin-texto').textContent = 'Todavía no tienes PIN. Crea uno de 4 números.'
      errorPin('')
    } else errorPin('Algo salió mal. Intenta otra vez.')
  } catch {
    errorPin('No hay conexión. Revisa tu internet e intenta otra vez.')
  } finally {
    entrando = false
    boton.textContent = elegido?.nuevo ? 'Crear PIN y entrar' : 'Entrar'
    pintarCajas()
  }
}

const archivo = texto => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'intercambio'

let ruleta = null
let imagenes = null

function mostrarRuleta() {
  const r = sesion
  saludo('Hola, ', { b: r.nombre }, '. Gira la ruleta para descubrir a quién le vas a regalar.')
  mostrarVista('vista-ruleta')
  const btn = $('girar')
  btn.disabled = false
  btn.classList.remove('listo')
  btn.querySelector('.centro-texto').textContent = 'Girar'
  $('ayuda').textContent = 'Tócala una vez. El sorteo ya está hecho y es secreto.'
  const indice = r.ruleta.indexOf(r.para)
  ruleta?.destruir()
  ruleta = crearRuleta($('rueda'), r.ruleta, { alTic: () => { sonido.tic(); golpe() } })
  imagenes = crearImagenes({ de: r.nombre, para: r.para, evento: C.evento ?? r.evento })
  window.scrollTo({ top: 0, behavior: 'auto' })

  if (r.girado) {
    ruleta.fijar(indice)
    revelar(false)
    return
  }

  btn.onclick = async () => {
    if (ruleta.girando || btn.disabled) return
    sonido.activar()
    btn.disabled = true
    btn.querySelector('.centro-texto').textContent = '…'
    $('ayuda').textContent = 'Girando…'
    sonido.bajarMusica(true)
    const aviso = guardarGiro()
    await ruleta.girar(indice, quieto ? { duracion: 1400, vueltas: 2 } : {})
    sonido.bajarMusica(false)
    sonido.fanfarria()
    const caja = $('ruleta').getBoundingClientRect()
    fx.celebrar(caja.left + caja.width / 2, caja.top + caja.height * 0.2)
    revelar(true)
    await aviso
  }
}

async function guardarGiro() {
  for (let intento = 0; intento < 4; intento++) {
    try {
      const r = await api({ accion: 'girar', nombre: sesion.nombre, pin: sesion.pin })
      if (r.ok) return
    } catch {}
    await new Promise(listo => setTimeout(listo, 1500 * (intento + 1)))
  }
}

async function revelar(recien) {
  const r = sesion
  $('resultado-nombre').textContent = r.para
  const btn = $('girar')
  btn.disabled = true
  btn.classList.add('listo')
  btn.querySelector('.centro-texto').textContent = '¡Listo!'
  $('ayuda').textContent = 'Si vuelves a entrar con tu PIN, te va a mostrar este mismo nombre.'
  saludo('Hola, ', { b: r.nombre }, recien ? '. ¡Ya tienes a quién regalarle!' : '. Ya giraste tu ruleta; este es tu resultado.')

  const img = await imagenes
  $('img-tarjeta').src = img.tarjeta.toDataURL('image/png')
  $('img-etiqueta').src = img.etiqueta.toDataURL('image/png')
  $('bajar-tarjeta').onclick = () => descargar(img.tarjeta, `intercambio-${archivo(r.nombre)}.png`)
  $('bajar-etiqueta').onclick = () => descargar(img.etiqueta, `etiqueta-para-${archivo(r.para)}.png`)

  mostrarVista('vista-ruleta', 'vista-resultado')
  if (recien) setTimeout(() => $('vista-resultado').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' }), 900)
}

$('salir').addEventListener('click', () => {
  sesion = null
  elegido = null
  participantes = []
  window.scrollTo({ top: 0, behavior: 'auto' })
  cargarNombres()
})

if (C.evento) pintarEvento(C.evento)
if (!C.api) {
  saludo('Todavía no hay sorteo cargado.')
  aviso('El organizador aún no sube el sorteo. Intenta más tarde.')
} else {
  cargarNombres()
}
