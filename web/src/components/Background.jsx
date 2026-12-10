// Slow-drifting aurora blobs behind the glass.
export default function Background() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="blob b1" /><span className="blob b2" /><span className="blob b3" />
      <span className="blob b4" /><div className="grain" />
    </div>
  )
}
