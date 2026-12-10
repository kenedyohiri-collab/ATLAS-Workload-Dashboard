import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import embedded from './data/dashboard.json'
import Background from './components/Background.jsx'
import CountUp from './components/CountUp.jsx'
import Detail from './components/Detail.jsx'
import Emails from './components/Emails.jsx'
import Glass from './components/Glass.jsx'
import { AGES, PRIORITIES, QUEUE_META, matchEmails } from './lib'

const DEFAULTS = { search: '', priority: 'All', state: 'All', age: 'All', capacity: 30, queue: '' }
const rise = (i = 0) => ({
  initial: { opacity: 0, y: 18, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: 'spring', stiffness: 220, damping: 26, delay: 0.06 * i },
})

function useDataset() {
  const [state, set] = useState({ data: embedded, source: 'Embedded dataset' })
  useEffect(() => {
    if (!location.protocol.startsWith('http')) return
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 2500)
    fetch('/api/dashboard', { signal: ctl.signal })
      .then(r => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
      .then(d => d?.activities && set({ data: d, source: 'Live · Python API' }))
      .catch(() => {})
      .finally(() => clearTimeout(t))
    return () => ctl.abort()
  }, [])
  return state
}

export default function App() {
  const { data: D, source } = useDataset()
  const [f, setF] = useState(DEFAULTS)
  const [done, setDone] = useState(() => new Set(JSON.parse(localStorage.getItem('atlas.done') || '[]')))
  const [selected, setSelected] = useState('')
  const [tab, setTab] = useState('activities')
  const [emails, setEmails] = useState([])
  const [status, setStatus] = useState('')

  useEffect(() => localStorage.setItem('atlas.done', JSON.stringify([...done])), [done])

  const cmap = useMemo(() => new Map(D.claims.map(c => [c.claim, c])), [D])
  const expByClaim = useMemo(() => {
    const m = new Map(); D.exposures.forEach(e => m.set(e.claim, [...(m.get(e.claim) || []), e])); return m
  }, [D])
  const states = useMemo(() => [...new Set(D.activities.map(a => a.state).filter(Boolean))].sort(), [D])
  const haystack = useMemo(() => new Map(D.activities.map(a => [a.id, [
    a.claim, a.activity, a.detail, a.state, cmap.get(a.claim)?.insured,
    ...(expByClaim.get(a.claim) || []).map(x => x.claimant),
  ].join(' ').toLowerCase()])), [D, cmap, expByClaim])

  const base = useMemo(() => {
    const q = f.search.trim().toLowerCase()
    return D.activities.filter(a =>
      (!q || haystack.get(a.id).includes(q)) &&
      (f.priority === 'All' || a.priority === f.priority) &&
      (f.state === 'All' || a.state === f.state) &&
      (f.age === 'All' || a.bucket === f.age))
  }, [D, f.search, f.priority, f.state, f.age, haystack])
  const F = useMemo(() => (f.queue ? base.filter(a => a.queue === f.queue) : base), [base, f.queue])

  const claimSet = new Set(F.map(a => a.claim))
  const cards = [
    ['Claims', claimSet.size, '#4fc3ff'],
    ['Exposures', D.exposures.filter(e => claimSet.has(e.claim)).length, '#7ee0c3'],
    ['Activities', F.length, '#b57bff'],
    ['Urgent', F.filter(x => x.priority === 'Urgent').length, '#ff5f6d'],
    ['High', F.filter(x => x.priority === 'High').length, '#ffb547'],
    ['Completed', F.filter(x => done.has(x.id)).length, '#6ee7a8'],
  ]
  const cap = Math.max(1, Math.min(100, +f.capacity || 30))
  const open = F.filter(a => !done.has(a.id))
  const days = Array.from({ length: 5 }, (_, i) => {
    const items = open.slice(i * cap, (i + 1) * cap)
    return { n: items.length, u: items.filter(x => x.priority === 'Urgent').length, h: items.filter(x => x.priority === 'High').length }
  })
  const queueCounts = D.queues.map(q => [q, base.filter(a => a.queue === q).length])
  const qMax = Math.max(1, ...queueCounts.map(x => x[1]))

  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const toggle = id => setDone(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })
  const reset = () => {
    setF(DEFAULTS); setDone(new Set()); setEmails([]); setSelected(''); setTab('activities')
    setStatus('Dashboard reset.')
  }
  const loadEmails = async file => {
    try {
      const rows = matchEmails(await file.text(), new Set(cmap.keys()))
      setEmails(rows)
      setStatus(`Imported ${rows.length} emails · ${rows.filter(x => x.matched).length} exact claim matches.`)
    } catch (e) { setStatus(e.message) }
  }

  return (
    <>
      <Background />
      <main className="wrap">
        <motion.header className="top" {...rise(0)}>
          <div>
            <div className="eyebrow"><span className="dot" />ATLAS · Version 6</div>
            <h1>Workload Dashboard</h1>
            <p>Claims, exposures and activities, scored and planned so you know what to work on next.</p>
          </div>
          <div className="badges">
            <span className="badge">{source}</span>
            <span className="badge">As of {D.asOf}</span>
          </div>
        </motion.header>

        <Glass className="bar" {...rise(1)}>
          <label className="grow"><span>Search</span>
            <input value={f.search} onChange={e => set('search', e.target.value)} placeholder="Claim, insured, claimant, activity…" />
          </label>
          <label><span>Priority</span>
            <select value={f.priority} onChange={e => set('priority', e.target.value)}>
              <option>All</option>{PRIORITIES.map(p => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label><span>State</span>
            <select value={f.state} onChange={e => set('state', e.target.value)}>
              <option>All</option>{states.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label><span>Age (days)</span>
            <select value={f.age} onChange={e => set('age', e.target.value)}>
              <option>All</option>{AGES.map(a => <option key={a}>{a}</option>)}
            </select>
          </label>
          <label><span>Rows / day</span>
            <input type="number" min="1" max="100" value={f.capacity} onChange={e => set('capacity', e.target.value)} />
          </label>
          <motion.button className="primary" whileTap={{ scale: 0.95 }} onClick={reset}>Reset</motion.button>
        </Glass>

        <AnimatePresence>
          {status && (
            <motion.div className="status" role="status" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {status}
            </motion.div>
          )}
        </AnimatePresence>

        <section className="cards">
          {cards.map(([label, n, hue], i) => (
            <Glass key={label} className="card" style={{ '--hue': hue }} {...rise(2 + i * 0.5)} whileHover={{ y: -4 }}>
              <i className="glow" style={{ background: hue }} /><b><CountUp value={n} /></b><span>{label}</span>
            </Glass>
          ))}
        </section>

        <section className="grid">
          <Glass className="panel" {...rise(5)}>
            <div className="panel-head">
              <h2>Action queues</h2>
              {f.queue && <button className="ghost small" onClick={() => set('queue', '')}>Clear queue filter</button>}
            </div>
            <div className="queues">
              {queueCounts.map(([q, n]) => (
                <motion.button
                  key={q} className={`q ${f.queue === q ? 'on' : ''}`} style={{ '--hue': QUEUE_META[q].hue }}
                  whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={() => set('queue', f.queue === q ? '' : q)} aria-pressed={f.queue === q}
                >
                  <small>{q}</small><b><CountUp value={n} /></b>
                  <span className="hint">{QUEUE_META[q].hint}</span>
                  <span className="meter"><motion.i animate={{ width: `${(n / qMax) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></span>
                </motion.button>
              ))}
            </div>
            <h2 className="mt">5-day catch-up planner</h2>
            <div className="planner">
              {days.map((d, i) => (
                <div className="day" key={i}>
                  <small>Day {i + 1}</small>
                  <b><CountUp value={d.n} /> <em>tasks</em></b>
                  <span className="muted">{d.u} urgent · {d.h} high</span>
                  <span className="meter"><motion.i animate={{ width: `${(d.n / cap) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20, delay: i * 0.05 }} /></span>
                </div>
              ))}
            </div>
          </Glass>

          <Glass className="panel detail" {...rise(6)}>
            <h2>Claim drill-down</h2>
            <Detail
              id={selected} claim={cmap.get(selected)} exposures={expByClaim.get(selected) || []}
              activities={D.activities.filter(a => a.claim === selected)}
              emails={emails.filter(e => e.claim === selected)} onClose={() => setSelected('')}
            />
          </Glass>
        </section>

        <Glass className="panel" style={{ marginTop: 16 }} {...rise(7)}>
          <LayoutGroup>
            <div className="tabs" role="tablist">
              {[['activities', 'Activities'], ['emails', 'Outlook matches'], ['unmatched', 'Unmatched emails']].map(([k, label]) => (
                <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
                  {tab === k && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
                  <span className="tab-label">{label}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
          <AnimatePresence mode="wait">
            <motion.div key={tab === 'activities' ? 'a' : 'e'} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              {tab === 'activities' ? (
                <div className="tablewrap">
                  <table>
                    <thead><tr><th>Done</th><th>Score</th><th>Due</th><th>Age</th><th>Priority</th><th>Claim</th><th>Activity</th><th>Detail</th><th>State</th></tr></thead>
                    <tbody>
                      {F.slice(0, 600).map((a, i) => (
                        <tr key={a.id} className={done.has(a.id) ? 'done' : ''} style={{ animationDelay: `${Math.min(i, 24) * 16}ms` }}>
                          <td><input type="checkbox" className="check" checked={done.has(a.id)} onChange={() => toggle(a.id)} aria-label="Mark done" /></td>
                          <td><b className="score">{a.score}</b></td>
                          <td>{a.due}</td><td>{a.age}</td>
                          <td><span className={`pill ${a.priority}`}>{a.priority}</span></td>
                          <td><button className="link" onClick={() => setSelected(a.claim)}>{a.claim}</button></td>
                          <td>{a.activity}</td><td className="muted">{a.detail}</td><td>{a.state}</td>
                        </tr>
                      ))}
                      {!F.length && <tr><td colSpan="9" className="muted">No activities match these filters.</td></tr>}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Emails emails={emails} unmatchedOnly={tab === 'unmatched'} onFile={loadEmails} onClaim={setSelected} />
              )}
            </motion.div>
          </AnimatePresence>
        </Glass>

        <footer className="foot">All claims, people and policies shown are fictional sample data generated by the Python data layer.</footer>
      </main>
    </>
  )
}
