import { motion } from 'framer-motion'
import { useRef } from 'react'

// Frosted panel with a soft specular highlight that follows the pointer.
export default function Glass({ as = 'section', className = '', children, ...rest }) {
  const ref = useRef(null)
  const Tag = motion[as]
  const onMove = e => {
    const el = ref.current; if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <Tag ref={ref} onPointerMove={onMove} className={`glass ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
