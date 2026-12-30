import { useEffect, useRef, useState } from 'react'
import { profile, stats, experience, projects, skills, usedIn, certs, education } from '../data/content.js'
import { PressureText, Magnetic, Tilt, CountUp, useInView, isTouch } from './interactive.jsx'
import { IconDownload, IconExternal, IconGithub, IconLinkedin, IconPlus, IconCode } from './icons.jsx'

export function Hero({ ready, onNav }) {
  // let the name ease from condensed to full width once, then hand off to the cursor
  const [settled, setSettled] = useState(false)
  useEffect(() => { if (ready) { const t = setTimeout(() => setSettled(true), 2200); return () => clearTimeout(t) } }, [ready])
  return (
    <section className="hero" id="top" data-scene="0" aria-label="Introduction">
      <div className="wrap hero-inner">
        <p className="hero-role reveal" style={{ '--d': '0.15s' }}>
          <span className="pulse" aria-hidden="true" />
          {profile.role}, {profile.location.split(',')[0]}
        </p>
        <h1 className={`hero-name ${ready ? 'is-in' : ''} ${settled ? 'is-settled' : ''}`}>
          <span className="sr-only">{profile.name}</span>
          <PressureText text="Md Adnan" className="line" ready={ready} min={[100, 520]} max={[125, 880]} />
          <PressureText text="Afzal" className="line line-2" ready={ready} min={[100, 520]} max={[125, 880]} />
        </h1>
        <p className="hero-intro reveal" style={{ '--d': '0.55s' }}>{profile.intro}</p>
        <div className="hero-cta reveal" style={{ '--d': '0.7s' }}>
          <Magnetic>
            <a className="btn btn-primary" href="#work" onClick={onNav('#work')} data-cursor="Scroll">See my work</a>
          </Magnetic>
          <Magnetic>
            <a className="btn btn-ghost" href={profile.resume} download="Md-Adnan-Afzal-Resume.pdf" data-cursor="PDF">
              <IconDownload /> Download resume
            </a>
          </Magnetic>
        </div>
      </div>
      <div className="scroll-cue reveal" style={{ '--d': '1s' }} aria-hidden="true">
        <span>Scroll to explore</span>
        <i />
      </div>
    </section>
  )
}

export function About({ count, touch }) {
  return (
    <section className="section about" id="about" data-scene="1" aria-labelledby="about-h">
      <div className="wrap about-grid">
        <div className="about-space" aria-hidden="true">
          <p className="about-caption">{count.toLocaleString('en-US')} particles, sampled from my photo.<br />{touch ? 'Drag a finger through them.' : 'Move your cursor through them.'}</p>
        </div>
        <div className="about-copy">
          <h2 id="about-h" className="h2">A data analyst who ships code.</h2>
          {profile.summary.map((p, i) => <p key={i} className="lede">{p}</p>)}
          <dl className="stats">
            {stats.map((s) => (
              <div className="stat" key={s.label}>
                <dt className="stat-v"><CountUp to={s.value} suffix={s.suffix} /></dt>
                <dd>{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

export function Experience() {
  const [tab, setTab] = useState(0)
  const role = experience.roles[tab]
  return (
    <section className="section experience" id="experience" data-scene="2" aria-labelledby="exp-h">
      <div className="wrap exp-grid">
        <div className="exp-copy">
          <h2 id="exp-h" className="h2">Capgemini</h2>
          <p className="exp-meta">{experience.period} &nbsp;/&nbsp; {experience.place}</p>
          <div className="tabs" role="tablist" aria-label="Roles at Capgemini">
            {experience.roles.map((r, i) => (
              <button
                key={r.title}
                role="tab"
                id={`tab-${i}`}
                aria-selected={tab === i}
                aria-controls="role-panel"
                className={`tab ${tab === i ? 'is-active' : ''}`}
                onClick={() => setTab(i)}
              >
                <span className="tab-n">Project {i + 1}</span>
                {r.title}
              </button>
            ))}
            <span className="tab-ink" style={{ '--x': tab }} aria-hidden="true" />
          </div>
          <ol className="exp-list" id="role-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
            {role.points.map(([t, d], i) => (
              <li key={t} style={{ '--i': i }}>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

function ScoreChart({ scores, total }) {
  const [ref, seen] = useInView(0.4)
  return (
    <figure className={`scores ${seen ? 'is-in' : ''}`} ref={ref}>
      <figcaption>
        <span className="scores-total">{total}</span>
        <span>Judges' scorecard</span>
      </figcaption>
      <ul>
        {scores.map((s, i) => (
          <li key={s.label} style={{ '--p': s.got / s.of, '--i': i }}>
            <span className="sc-l">{s.label}</span>
            <span className="sc-bar"><i /></span>
            <span className="sc-v">{s.got}/{s.of}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

function ProjectRow({ p, open, onToggle }) {
  return (
    <li className={`prow ${open ? 'is-open' : ''}`}>
      <button className="prow-head" onClick={onToggle} aria-expanded={open} aria-controls={`p-${p.id}`} data-cursor={open ? 'Close' : 'Open'}>
        <span className="prow-name">{p.name}</span>
        <span className="prow-kicker">{p.kicker}</span>
        <span className="prow-metric"><b>{p.metric.value}</b> {p.metric.label}</span>
        <span className="prow-icon"><IconPlus /></span>
      </button>
      <div className="prow-body" id={`p-${p.id}`} role="region" aria-label={p.name}>
        <div className="prow-inner">
          <p className="prow-blurb">{p.blurb}</p>
          <ul className="bullets">{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
          <div className="prow-foot">
            <ul className="stack" aria-label="Tech stack">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
            <a className="link" href={p.link} target="_blank" rel="noreferrer"><IconGithub /> View on GitHub</a>
          </div>
        </div>
      </div>
    </li>
  )
}

export function Work() {
  const [featured, ...rest] = projects
  const [open, setOpen] = useState(rest[0].id)
  return (
    <section className="section work" id="work" data-scene="3" aria-labelledby="work-h">
      <div className="wrap">
        <h2 id="work-h" className="h2">Selected work</h2>
        <Tilt className="feature" max={4}>
          <div className="feature-copy">
            <p className="feature-kicker">{featured.kicker} <span>{featured.date}</span></p>
            <h3 className="feature-name">{featured.name}</h3>
            <p className="lede">{featured.blurb}</p>
            <ul className="bullets">{featured.points.map((x) => <li key={x}>{x}</li>)}</ul>
            <ul className="stack" aria-label="Tech stack">{featured.stack.map((s) => <li key={s}>{s}</li>)}</ul>
            <a className="link" href={featured.link} target="_blank" rel="noreferrer"><IconGithub /> View on GitHub</a>
          </div>
          <ScoreChart scores={featured.scores} total={featured.total} />
        </Tilt>
        <ul className="prows">
          {rest.map((p) => (
            <ProjectRow
              key={p.id}
              p={p}
              open={open === p.id}
              onToggle={() => setOpen(open === p.id ? null : p.id)}
            />
          ))}
        </ul>
      </div>
    </section>
  )
}

const focusGraph = (name) => window.dispatchEvent(new CustomEvent('graph:focus', { detail: name }))

export function Skills() {
  const [hover, setHover] = useState(null)
  const where = hover ? usedIn[hover] : null
  const on = (s) => { setHover(s); focusGraph(s) }
  const off = () => { setHover(null); focusGraph(null) }
  return (
    <section className="section skills" id="skills" aria-labelledby="skills-h">
      <div className="wrap skills-grid">
        <div className="skills-main">
          <div className="skills-head">
            <h2 id="skills-h" className="h2">Toolkit</h2>
            <p className="skills-hint" aria-live="polite">
              {hover
                ? where
                  ? <>{hover}: used in {where.map((w, i) => <b key={w}>{w}{i < where.length - 1 ? ', ' : ''}</b>)}</>
                  : <>{hover}: in my toolkit, not yet in a featured project</>
                : `${isTouch() ? 'Tap' : 'Hover'} a skill to see where I have used it.`}
            </p>
          </div>
          <div className="skill-groups">
            {skills.map((g) => (
              <div className="skill-group" key={g.group}>
                <h3>{g.group}</h3>
                <ul>
                  {g.items.map((s) => (
                    <li key={s}>
                      <button
                        className={`chip ${usedIn[s] ? 'has-use' : ''} ${hover === s ? 'is-on' : ''}`}
                        onMouseEnter={() => on(s)}
                        onMouseLeave={off}
                        onFocus={() => on(s)}
                        onBlur={off}
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="graph-stage" aria-hidden="true">
          <p className="graph-caption">{isTouch() ? 'My work as a knowledge graph. Tap a skill below to light up its connections.' : 'My work as a knowledge graph. Hover a node, or a skill, to trace its connections.'}</p>
        </div>
      </div>
    </section>
  )
}

export function Credentials() {
  return (
    <section className="section creds" id="credentials" aria-labelledby="cred-h">
      <div className="wrap creds-grid">
        <div>
          <h2 id="cred-h" className="h2">Certified</h2>
          <ul className="cert-list">
            {certs.map((c) => {
              const inner = (
                <>
                  <span className="cert-code">{c.code}</span>
                  <span className="cert-name">{c.name}</span>
                  <span className="cert-issuer">{c.issuer}</span>
                  {c.link && <IconExternal className="cert-ext" />}
                </>
              )
              return (
                <li key={c.name}>
                  {c.link
                    ? <a className="cert" href={c.link} target="_blank" rel="noreferrer" data-cursor="Verify">{inner}</a>
                    : <div className="cert">{inner}</div>}
                </li>
              )
            })}
          </ul>
        </div>
        <aside className="edu">
          <h3>Education</h3>
          <p className="edu-school">{education.school}</p>
          <p>{education.degree}</p>
          <p className="muted">{education.period}<br />{education.place}</p>
        </aside>
      </div>
    </section>
  )
}

const FORMSPREE = import.meta.env.VITE_FORMSPREE_ID

export function Contact() {
  const [state, setState] = useState('idle') // idle | sending | sent | error
  const [err, setErr] = useState('')
  const lastPulse = useRef(0)
  const pulse = () => {
    const t = performance.now()
    if (t - lastPulse.current < 70) return
    lastPulse.current = t
    window.dispatchEvent(new Event('sphere:pulse'))
  }
  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    if (!FORMSPREE) {
      window.dispatchEvent(new Event('sphere:burst'))
      const body = encodeURIComponent(`${data.message}\n\n— ${data.name} (${data.email})`)
      window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent('Hello from your portfolio')}&body=${body}`
      return
    }
    setState('sending')
    try {
      const res = await fetch(`https://formspree.io/f/${FORMSPREE}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error()
      setState('sent')
      window.dispatchEvent(new Event('sphere:burst'))
      form.reset()
    } catch {
      setErr(`Your message didn't send. Check your connection and try again, or email ${profile.email}.`)
      setState('error')
    }
  }
  return (
    <section className="section contact" id="contact" data-scene="4" aria-labelledby="contact-h">
      <div className="wrap contact-grid">
        <div className="contact-copy">
          <h2 id="contact-h" className="h2 h2-xl">Let's build something worth measuring.</h2>
          <p className="lede">Open to data analyst, BI and AI engineering roles. Send a message or reach me directly.</p>
          <ul className="contact-links">
            <li><a href={`mailto:${profile.email}`} className="link">{profile.email}</a></li>
            <li><a href={profile.links.linkedin} target="_blank" rel="noreferrer" className="link"><IconLinkedin /> LinkedIn</a></li>
            <li><a href={profile.links.github} target="_blank" rel="noreferrer" className="link"><IconGithub /> GitHub</a></li>
            <li><a href={profile.links.leetcode} target="_blank" rel="noreferrer" className="link"><IconCode /> LeetCode</a></li>
          </ul>
          <form className="form" onSubmit={submit} onInput={pulse}>
            <div className="field">
              <input id="f-name" name="name" required autoComplete="name" placeholder=" " />
              <label htmlFor="f-name">Your name</label>
            </div>
            <div className="field">
              <input id="f-email" name="email" type="email" required autoComplete="email" placeholder=" " />
              <label htmlFor="f-email">Email</label>
            </div>
            <div className="field field-area">
              <textarea id="f-msg" name="message" required rows="4" placeholder=" " />
              <label htmlFor="f-msg">What are you working on?</label>
            </div>
            <div className="form-foot">
              <Magnetic>
                <button className="btn btn-primary" type="submit" disabled={state === 'sending'}>
                  {state === 'sending' ? 'Sending…' : state === 'sent' ? 'Message sent' : 'Send message'}
                </button>
              </Magnetic>
              <p className="form-status" role="status">
                {state === 'sent' && 'Thanks — Adnan will reply by email.'}
                {state === 'error' && err}
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <p>Built from scratch with React, Three.js and a hand-written GLSL shader. <a className="link" href={profile.links.source} target="_blank" rel="noreferrer"><IconCode /> Source</a></p>
        <p className="muted">© {new Date().getFullYear()} {profile.name}</p>
      </div>
    </footer>
  )
}
