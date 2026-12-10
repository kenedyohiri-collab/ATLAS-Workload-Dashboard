// Client helpers. Scoring, queues and age buckets are computed by the Python
// layer (backend/atlas/scoring.py) and arrive pre-calculated on each activity.

export const PRIORITIES = ['Urgent', 'High', 'Normal', 'Low']
export const AGES = ['0-7', '8-30', '31-60', '61+']
export const QUEUE_META = {
  Demand: { hue: '#ff5f6d', hint: 'Demands, limits, deadlines' },
  LOR: { hue: '#b57bff', hint: 'Attorney representation' },
  Reserve: { hue: '#ffb547', hint: 'Reserve reviews' },
  Coverage: { hue: '#4fc3ff', hint: 'Coverage positions' },
  Other: { hue: '#8fa3bf', hint: 'Everything else' },
}

export const money = n => '$' + Math.round(+n || 0).toLocaleString()

export function parseCsv(s) {
  const R = []; let r = [], c = '', q = false
  for (let i = 0; i < s.length; i++) {
    const x = s[i]
    if (x === '"') { if (q && s[i + 1] === '"') { c += '"'; i++ } else q = !q }
    else if (x === ',' && !q) { r.push(c); c = '' }
    else if (/[\r\n]/.test(x) && !q) {
      if (x === '\r' && s[i + 1] === '\n') i++
      r.push(c); if (r.some(v => v.trim())) R.push(r); r = []; c = ''
    } else c += x
  }
  r.push(c); if (r.some(v => v.trim())) R.push(r)
  return R
}

const pick = (o, names) => {
  for (const n of names) {
    const k = Object.keys(o).find(x => x.toLowerCase().replace(/[^a-z]/g, '') === n)
    if (k && o[k]) return o[k]
  }
  return ''
}

export function emailAction(s) {
  s = s.toLowerCase()
  if (/lor|letter of representation/.test(s)) return 'Review LOR, acknowledge, update representation, document file'
  if (/demand/.test(s)) return 'Review demand and deadline; evaluate and respond'
  if (/reserve/.test(s)) return 'Complete reserve review and document rationale'
  if (/coverage/.test(s)) return 'Complete coverage review and correspondence'
  if (/medical|bill|record/.test(s)) return 'Review medical records/bills and update evaluation'
  return 'Review, document claim, and complete requested action'
}

// Mirrors backend/atlas/outlook.py so matching also works offline / on Pages.
export function matchEmails(text, known) {
  const R = parseCsv(text.replace(/^﻿/, ''))
  if (R.length < 2) throw new Error('CSV has no data rows')
  const h = R[0].map(x => x.trim())
  return R.slice(1).map(r => {
    const o = {}; h.forEach((x, i) => (o[x] = r[i] || ''))
    const subject = pick(o, ['subject']), body = pick(o, ['body', 'message', 'bodypreview'])
    const hits = (subject + ' ' + body).match(/\b\d{14,20}\b/g) || []
    const claim = hits.find(x => known.has(x)) || hits[0] || ''
    return {
      subject, body, claim, matched: known.has(claim),
      sender: pick(o, ['from', 'sender', 'fromaddress']),
      received: pick(o, ['received', 'receivedtime', 'date']),
      action: emailAction(subject + ' ' + body),
    }
  })
}
