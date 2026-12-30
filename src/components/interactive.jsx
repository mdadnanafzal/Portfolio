import { useEffect, useRef, useState } from 'react'

export const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const isTouch = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches

/* Letters swell in width and weight as the cursor approaches (variable-font axes). */
export function PressureText({ text, className = '', as: Tag = 'span', min = [100, 520], max = [125, 880], radius = 260, ready = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const letters = [...root.querySelectorAll('[data-l]')]
    if (prefersReduced() || isTouch()) {
      letters.forEach((l) => (l.style.fontVariationSettings = `'wdth' ${min[0]}, 'wght' ${min[1]}`))
      return
    }
    let mx = -9999, my = -9999, raf = 0, visible = true, cur = letters.map(() => 0)
    let rects = []
    const measure = () => { rects = letters.map((l) => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }) }
    const loop = () => {
      measure() // read everything first, then write: no layout thrash
      let moving = false
      for (let i = 0; i < letters.length; i++) {
        const d = Math.hypot(mx - rects[i][0], my - rects[i][1])
        const target = Math.max(0, 1 - d / radius)
        const eased = target * target * (3 - 2 * target)
        const next = cur[i] + (eased - cur[i]) * 0.16
        if (Math.abs(next - cur[i]) > 0.0005) moving = true
        cur[i] = next
      }
      letters.forEach((l, i) => {
        const w = min[0] + (max[0] - min[0]) * cur[i]
        const g = min[1] + (max[1] - min[1]) * cur[i]
        l.style.fontVariationSettings = `'wdth' ${w.toFixed(1)}, 'wght' ${g.toFixed(0)}`
        l.style.setProperty('--p', cur[i].toFixed(3))
      })
      raf = moving && visible ? requestAnimationFrame(loop) : 0
    }
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop) }
    const move = (e) => { mx = e.clientX; my = e.clientY; kick() }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick() })
    io.observe(root)
    window.addEventListener('pointermove', move, { passive: true })
    if (ready) kick()
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener('pointermove', move) }
  }, [ready])
  return (
    <Tag ref={ref} className={className} aria-hidden="true">
      {text.split(' ').map((word, wi) => (
        <span className="pt-word" key={wi} aria-hidden="true">
          {[...word].map((ch, ci) => (
            <span data-l key={ci} className="pt-l" style={{ '--i': wi * 6 + ci }}>{ch}</span>
          ))}
        </span>
      ))}
    </Tag>
  )
}

/* Pulls its child toward the cursor while hovered. */
export function Magnetic({ children, strength = 0.35 }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReduced() || isTouch()) return
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0
    const loop = () => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`
      if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) raf = requestAnimationFrame(loop)
      else raf = 0
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }
    const move = (e) => {
      const r = el.getBoundingClientRect()
      tx = (e.clientX - r.left - r.width / 2) * strength
      ty = (e.clientY - r.top - r.height / 2) * strength
      kick()
    }
    const leave = () => { tx = 0; ty = 0; kick() }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf) }
  }, [strength])
  return <span ref={ref} className="magnetic">{children}</span>
}

/* 3D tilt + spotlight that tracks the pointer. */
export function Tilt({ children, className = '', max = 5 }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReduced() || isTouch()) return
    const move = (e) => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height
      el.style.setProperty('--mx', `${px * 100}%`)
      el.style.setProperty('--my', `${py * 100}%`)
      el.style.transform = `perspective(1200px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg)`
    }
    const leave = () => { el.style.transform = '' }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [max])
  return <div ref={ref} className={`tilt ${className}`}>{children}</div>
}

/* Counts up once when scrolled into view. */
export function CountUp({ to, suffix = '', duration = 1400 }) {
  const ref = useRef(null)
  const [v, setV] = useState(prefersReduced() ? to : 0)
  useEffect(() => {
    if (prefersReduced()) return
    const el = ref.current
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const step = (t) => {
        const p = Math.min(1, (t - t0) / duration)
        setV(Math.round(to * (1 - Math.pow(1 - p, 4))))
        if (p < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [to, duration])
  return <span ref={ref}>{v}{suffix}</span>
}

/* Becomes true the first time the element enters the viewport. */
export function useInView(threshold = 0.35) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])
  return [ref, seen]
}

/* Dot + trailing ring cursor; grows and labels itself over [data-cursor] targets. */
export function Cursor() {
  const dot = useRef(null), ring = useRef(null), label = useRef(null)
  useEffect(() => {
    if (prefersReduced() || isTouch()) return
    document.documentElement.classList.add('has-cursor', 'cursor-idle')
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, raf
    const move = (e) => {
      if (e.pointerType === 'touch') return
      document.documentElement.classList.remove('cursor-idle')
      mx = e.clientX; my = e.clientY
      dot.current.style.transform = `translate(${mx}px, ${my}px)`
      const t = e.target.closest?.('a, button, [data-cursor], input, textarea, label')
      const text = t?.getAttribute?.('data-cursor') || ''
      ring.current.classList.toggle('is-hover', !!t && !t.matches('input, textarea'))
      ring.current.classList.toggle('is-text', !!t && t.matches('input, textarea'))
      ring.current.classList.toggle('has-label', !!text)
      label.current.textContent = text
    }
    const loop = () => {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18
      ring.current.style.transform = `translate(${rx}px, ${ry}px)`
      raf = requestAnimationFrame(loop)
    }
    const down = () => ring.current.classList.add('is-down')
    const up = () => ring.current.classList.remove('is-down')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.classList.remove('has-cursor', 'cursor-idle')
    }
  }, [])
  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true"><span ref={label} /></div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  )
}
