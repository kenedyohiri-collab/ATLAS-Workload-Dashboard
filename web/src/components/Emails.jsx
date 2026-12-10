import { motion } from 'framer-motion'
import { useState } from 'react'

export default function Emails({ emails, unmatchedOnly, onFile, onClaim }) {
  const [over, setOver] = useState(false)
  const list = unmatchedOnly ? emails.filter(x => !x.matched) : emails
  const template = () => {
    const b = new Blob(['Subject,Body,From,Received\r\n'], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(b); a.download = 'Outlook_Email_Template.csv'; a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <>
      <motion.label
        className={`drop ${over ? 'over' : ''}`}
        animate={{ scale: over ? 1.015 : 1 }}
        onDragEnter={e => { e.preventDefault(); setOver(true) }}
        onDragOver={e => e.preventDefault()}
        onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); e.dataTransfer.files[0] && onFile(e.dataTransfer.files[0]) }}
      >
        <b>Drop an Outlook CSV here, or click to choose a file</b>
        <small>Columns: Subject, Body / Body Preview, From / Sender, Received / Received Time</small>
        <input type="file" accept=".csv,text/csv" hidden onChange={e => e.target.files[0] && onFile(e.target.files[0])} />
      </motion.label>
      <button className="ghost" style={{ marginBottom: 12 }} onClick={template}>Download CSV template</button>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Match</th><th>Received</th><th>Sender</th><th>Claim</th><th>Subject</th><th>Recommended action</th></tr></thead>
          <tbody>
            {list.length ? list.slice(0, 500).map((x, i) => (
              <tr key={i} style={{ animationDelay: `${Math.min(i, 20) * 18}ms` }}>
                <td><span className={`pill ${x.matched ? 'Low' : 'High'}`}>{x.matched ? 'Matched' : 'Review'}</span></td>
                <td>{x.received}</td><td>{x.sender}</td>
                <td>{x.claim ? <button className="link" onClick={() => onClaim(x.claim)}>{x.claim}</button> : '—'}</td>
                <td>{x.subject}</td><td>{x.action}</td>
              </tr>
            )) : <tr><td colSpan="6" className="muted">{emails.length ? 'No emails in this view.' : 'No email CSV imported.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
