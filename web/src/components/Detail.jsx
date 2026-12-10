import { AnimatePresence, motion } from 'framer-motion'
import { money } from '../lib'

const list = {
  hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.1 } },
}
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }

export default function Detail({ id, claim, exposures, activities, emails, onClose }) {
  return (
    <AnimatePresence mode="wait">
      {!id ? (
        <motion.div key="empty" className="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="orb" />
          <p>Select a claim number to open its file.</p>
        </motion.div>
      ) : (
        <motion.div
          key={id}
          initial={{ opacity: 0, x: 24, filter: 'blur(8px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: -24, filter: 'blur(8px)' }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        >
          <div className="hero">
            <div>
              <small>CLAIM</small>
              <h3>{id}</h3>
              <span>{claim?.insured || 'Not matched'}</span>
            </div>
            <button className="ghost close" onClick={onClose} aria-label="Close claim">✕</button>
          </div>
          <div className="stats">
            <div className="mini"><small>Loss state</small><b>{claim?.lossState || '—'}</b></div>
            <div className="mini"><small>Exposures</small><b>{exposures.length}</b></div>
            <div className="mini"><small>Incurred</small><b>{money(exposures.reduce((s, x) => s + (+x.incurred || 0), 0))}</b></div>
          </div>
          <motion.div variants={list} initial="hidden" animate="show">
            <h4>Exposures</h4>
            {exposures.length ? exposures.map(x => (
              <motion.div variants={item} className="mini row" key={x.exposureNumber}>
                <span>#{x.exposureNumber} · <b>{x.type}</b> · {x.claimant}</span><b>{money(x.incurred)}</b>
              </motion.div>
            )) : <p className="muted">None matched</p>}
            <h4>Top activities</h4>
            {activities.slice(0, 7).map(x => (
              <motion.div variants={item} className="mini row" key={x.id}>
                <span><span className={`pill ${x.priority}`}>{x.priority}</span> {x.activity}</span>
                <b className="score">{x.score}</b>
              </motion.div>
            ))}
            <h4>Outlook ({emails.length})</h4>
            {emails.length ? emails.map((x, i) => (
              <motion.div variants={item} className="mini" key={i}><b>{x.subject}</b><br /><span className="muted">{x.action}</span></motion.div>
            )) : <p className="muted">Import an Outlook CSV to match messages.</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
