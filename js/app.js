import { crearRuleta } from './ruleta.js'
import { iniciarNieve } from './nieve.js'
import { crearImagenes, descargar } from './tarjeta.js'
import * as sonido from './sonido.js'
import { crearEscena, colorCinta } from './escena.js'

const C = window.INTERCAMBIO ?? {}
const $ = id => document.getElementById(id)
const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fx = iniciarNieve($('nieve'))
const vistas = ['vista-nombres', 'vista-pin', 'vista-ruleta', 'vista-resultado', 'vista-aviso']

let sesion = null
let participantes = []

let escena = null
try {
  escena = crearEscena({ lienzo: $('arbol'), capa: $('etiquetas'), alElegir: i => elegir(participantes[i], i), quieto })
} catch {
  document.body.classList.add('sin-3d')
  $('arbol-zona').append($('etiquetas'))
}

const encuadrar = () => {
  if (!escena) return
  const alto = window.innerHeight || 1
  if (!$('vista-nombres').hidden) {
    const r = $('arbol-zona').getBoundingClientRect()
    escena.encuadrar((r.top + r.bottom) / 2 / alto, Math.max(0.3, r.height / alto * 0.94))
  } else {
    escena.encuadrar(0.52, 0.86)
  }
}
addEventListener('resize', encuadrar)
addEventListener('scroll', encuadrar, { passive: true })

const mostrarVista = (...visibles) => {
  for (const v of vistas) $(v).hidden = !visibles.includes(v)
  const nombres = visibles.includes('vista-nombres')
  $('etiquetas').hidden = !nombres
  document.body.classList.toggle('en-fondo', !nombres)
  escena?.modo(nombres ? 'nombres' : 'fondo')
  requestAnimationFrame(encuadrar)
}

$('flecha-izq').addEventListener('click', () => escena?.empujar(-1))
$('flecha-der').addEventListener('click', () => escena?.empujar(1))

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

const etiqueta = (p, i, { boton = true } = {}) => {
  const el = document.createElement(boton ? 'button' : 'div')
  if (boton) { el.type = 'button'; el.setAttribute('aria-label', `Soy ${p.nombre}`) }
  el.className = 'etiqueta' + (p.giro ? ' giro' : p.entro ? ' entro' : '')
  el.style.setProperty('--cinta', colorCinta(i))
  el.style.setProperty('--dur', `${3.4 + (i % 4) * 0.5}s`)
  el.style.setProperty('--retraso', `${-(i * 0.83)}s`)
  el.innerHTML = '<span class="etiqueta-papel"><span class="etiqueta-nombre"></span><span class="etiqueta-marca"></span></span>'
  el.querySelector('.etiqueta-nombre').textContent = p.nombre
  el.querySelector('.etiqueta-marca').textContent = p.giro ? '✓ Ya giró' : p.entro ? 'Ya entró' : ''
  return el
}

const pintarPersonas = () => {
  const lista = participantes.map((p, i) => ({ ...p, el: etiqueta(p, i) }))
  if (escena) escena.ponerPersonas(lista)
  else {
    const capa = $('etiquetas')
    capa.replaceChildren()
    lista.forEach((p, i) => {
      p.el.addEventListener('click', () => elegir(participantes[i], i))
      capa.append(p.el)
    })
  }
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
  saludo(participantes.length ? 'Busca tu nombre en el árbol y tócalo.' : 'Cargando el árbol…')
  mostrarVista('vista-nombres')
  try {
    const r = await api({ accion: 'estado' })
    if (!r.ok) throw new Error(r.error)
    participantes = r.participantes
    C.total = participantes.length
    pintarEvento(r.evento)
    pintarPersonas()
    saludo('Busca tu nombre en el árbol y tócalo.')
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
  $('pin-etiqueta').replaceChildren(etiqueta(p, i, { boton: false }))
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
