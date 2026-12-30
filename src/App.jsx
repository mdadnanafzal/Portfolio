import { useCallback, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import ParticleScene, { DESKTOP_N, MOBILE_N, isMobileDevice } from './three/ParticleScene.js'
import { Hero, About, Experience, Work, Skills, Credentials, Contact, Footer } from './components/Sections.jsx'
import { Cursor, Magnetic, prefersReduced, isTouch } from './components/interactive.jsx'
import { IconDownload } from './components/icons.jsx'
import { profile } from './data/content.js'

/* Monogram: a five-node graph that forms an abstract "A" */
function Mark() {
  return (
    <svg className="mark" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <g className="mark-edges">
        <path d="M20 6 L12.5 22.5 L8 33" />
        <path d="M20 6 L27.5 22.5 L32 33" />
        <path className="mark-bar" d="M12.5 22.5 L27.5 22.5" />
      </g>
      <circle className="mark-n n1" cx="20" cy="6" r="3.6" />
      <circle className="mark-n n2" cx="12.5" cy="22.5" r="2.4" />
      <circle className="mark-n n3" cx="27.5" cy="22.5" r="2.4" />
      <circle className="mark-n n4" cx="8" cy="33" r="2.8" />
      <circle className="mark-n n5" cx="32" cy="33" r="2.8" />
    </svg>
  )
}

const SCENES = ['Galaxy', 'Portrait', 'Bar chart', 'Knowledge graph', 'Signal']

function Hud({ sceneRef, show }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!show) return
    let raf
    const loop = () => {
      const s = sceneRef.current
      if (s && ref.current) {
        const v = s.shape, a = Math.floor(v + 0.001), f = v - a
        const name = f < 0.04 || f > 0.96 ? SCENES[Math.round(v)] : `${SCENES[a]} → ${SCENES[a + 1]}`
        ref.current.querySelector('[data-scene-name]').textContent = name
        ref.current.querySelector('[data-fps]').textContent = s.fps ?? '–'
        const f2 = s.shape - Math.floor(s.shape)
        const overText = (f2 < 0.04 || f2 > 0.96) && [1, 3].includes(Math.round(s.shape))
        ref.current.classList.toggle('is-hidden', s.fadeTarget < 1 || overText)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [show, sceneRef])
  if (!show) return null
  return (
    <div className="hud" ref={ref} aria-hidden="true">
      <span><em>Scene</em> <b data-scene-name>Galaxy</b></span>
      <span><em>Particles</em> <b>{(isMobileDevice() ? MOBILE_N : DESKTOP_N).toLocaleString('en-US')}</b></span>
      <span><em>FPS</em> <b data-fps>–</b></span>
    </div>
  )
}

const NAV = [
  ['#about', 'About'],
  ['#experience', 'Experience'],
  ['#work', 'Work'],
  ['#skills', 'Toolkit'],
  ['#contact', 'Contact'],
]

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return false }
}

export default function App() {
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const lenisRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  const [gl] = useState(hasWebGL)

  // load assets with a real progress counter
  useEffect(() => {
    let cancelled = false
    let shown = 0, target = 0, raf
    const tick = () => {
      shown += (target - shown) * 0.12
      if (target === 100 && shown > 99.4) shown = 100
      setProgress(Math.round(shown))
      if (shown < 100) raf = requestAnimationFrame(tick)
      else setTimeout(() => !cancelled && setLoaded(true), 200)
    }
    raf = requestAnimationFrame(tick)
    const fontP = document.fonts?.ready ?? Promise.resolve()
    // creep toward 90% while the point cloud chunk loads
    const creep = setInterval(() => { target = Math.min(90, target + (90 - target) * 0.08) }, 60)
    const portraitP = import('./assets/portraitData.js').then(({ default: b64 }) => {
      const bin = atob(b64)
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      return new Float32Array(bytes.buffer)
    }).finally(() => clearInterval(creep))
    Promise.all([portraitP, fontP]).then(([data]) => {
      if (cancelled) return
      if (gl && canvasRef.current) {
        sceneRef.current = new ParticleScene(canvasRef.current, {
          portraitData: data,
          mobile: isMobileDevice(),
          reducedMotion: prefersReduced(),
        })
        window.__scene = sceneRef.current
      }
      target = 100
    }).catch(() => { target = 100 })
    return () => { cancelled = true; cancelAnimationFrame(raf); clearInterval(creep) }
  }, [gl])

  // intro: loader exits, particles burst out, name expands
  useEffect(() => {
    if (!loaded) return
    sceneRef.current?.playIntro(2.4)
    const t = setTimeout(() => setReady(true), 250)
    return () => clearTimeout(t)
  }, [loaded])

  // smooth scroll + scroll-driven morph
  useEffect(() => {
    const reduced = prefersReduced()
    let lenis
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 })
      lenisRef.current = lenis
      lenis.on('scroll', (l) => sceneRef.current?.setVelocity(l.velocity))
      const raf = (t) => { lenis.raf(t); lenis._raf = requestAnimationFrame(raf) }
      lenis._raf = requestAnimationFrame(raf)
    }
    const sections = () => [...document.querySelectorAll('[data-scene]')]
    const navTargets = NAV.map(([h]) => document.querySelector(h))
    const update = () => {
      const vh = window.innerHeight, mid = vh * 0.55, Z = vh * 0.38
      const secs = sections()
      let shape = 0
      for (let i = 0; i < secs.length - 1; i++) {
        const B = secs[i + 1].getBoundingClientRect().top
        shape += Math.min(1, Math.max(0, (mid - (B - Z)) / (2 * Z)))
      }
      const s = sceneRef.current
      if (s) {
        s.setTarget(shape)
        // dim behind dense content so text stays readable
        const work = document.getElementById('work').getBoundingClientRect()
        const creds = document.getElementById('credentials').getBoundingClientRect()
        const skills = document.getElementById('skills').getBoundingClientRect()
        const inWork = mid > work.top + vh * 0.25 && mid < work.bottom
        const inCreds = mid > creds.top && mid < creds.bottom - vh * 0.1
        const inSkills = mid > skills.top && mid < skills.bottom
        const inDense = (inWork || inCreds) && !inSkills
        s.setFade(inDense ? (window.innerWidth < 900 ? 0.3 : 0.6) : 1)
      }
      let cur = ''
      navTargets.forEach((el, i) => { if (el && el.getBoundingClientRect().top < vh * 0.5) cur = NAV[i][0] })
      setActive(cur)
      setScrolled(window.scrollY > 40)
      document.documentElement.style.setProperty('--scroll', (window.scrollY / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      if (lenis) { cancelAnimationFrame(lenis._raf); lenis.destroy() }
    }
  }, [])

  useEffect(() => {
    if (!loaded) lenisRef.current?.stop()
    else lenisRef.current?.start()
    document.documentElement.classList.toggle('is-loading', !loaded)
  }, [loaded])

  useEffect(() => () => sceneRef.current?.dispose(), [])

  const go = useCallback((hash) => (e) => {
    e.preventDefault()
    setMenu(false)
    const el = document.querySelector(hash)
    if (!el) return
    if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: hash === '#top' ? 0 : -40, duration: 1.6 })
    else el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' })
    history.replaceState(null, '', hash)
    el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <a className="skip" href="#about" onClick={go('#about')}>Skip to content</a>
      {gl ? <canvas ref={canvasRef} className="scene" aria-hidden="true" /> : <div className="scene scene-fallback" aria-hidden="true" />}
      <div className="grain" aria-hidden="true" />
      <div className="progress" aria-hidden="true" />
      <Cursor />
      <Hud sceneRef={sceneRef} show={ready && gl} />

      <div className={`loader ${loaded ? 'is-done' : ''}`} aria-hidden={loaded} role="status">
        <div className="loader-num">{String(progress).padStart(3, '0')}</div>
        <div className="loader-bar"><i style={{ transform: `scaleX(${progress / 100})` }} /></div>
        <p>Assembling {(isMobileDevice() ? MOBILE_N : DESKTOP_N).toLocaleString('en-US')} particles</p>
      </div>

      <header className={`nav ${scrolled ? 'is-scrolled' : ''} ${ready ? 'is-in' : ''} ${menu ? 'menu-open' : ''}`}>
        <div className="wrap nav-inner">
          <a href="#top" className="brand" onClick={go('#top')} aria-label="Md Adnan Afzal, back to top">
            <Mark />
          </a>
          <nav aria-label="Primary">
            <ul className={`nav-links ${menu ? 'is-open' : ''}`}>
              {NAV.map(([h, l]) => (
                <li key={h}><a href={h} onClick={go(h)} className={active === h ? 'is-active' : ''} aria-current={active === h ? 'true' : undefined}>{l}</a></li>
              ))}
            </ul>
          </nav>
          <div className="nav-end">
            <Magnetic strength={0.25}>
              <a className="btn btn-small" href={profile.resume} download="Md-Adnan-Afzal-Resume.pdf" data-cursor="PDF"><IconDownload width={16} height={16} /> Resume</a>
            </Magnetic>
            <button className={`burger ${menu ? 'is-open' : ''}`} onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu"><i /><i /></button>
          </div>
        </div>
      </header>

      <main className={ready ? 'is-ready' : ''}>
        <Hero ready={ready} onNav={go} />
        <About count={isMobileDevice() ? MOBILE_N : DESKTOP_N} touch={isTouch()} />
        <Experience />
        <Work />
        <Skills />
        <Credentials />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
