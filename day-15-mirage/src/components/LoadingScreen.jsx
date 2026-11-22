import { useEffect, useState } from 'react'

const HOLD_MS = 350 // brief pause at 100% so the bar visibly completes
const FADE_MS = 600

export default function LoadingScreen({ progress, ready, error, onHidden }) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!ready) return
    const hold = setTimeout(() => setLeaving(true), HOLD_MS)
    const done = setTimeout(onHidden, HOLD_MS + FADE_MS)
    return () => {
      clearTimeout(hold)
      clearTimeout(done)
    }
  }, [ready, onHidden])

  const pct = Math.round(progress * 100)

  return (
    <div
      className={`loading${leaving ? ' loading--leaving' : ''}`}
      style={{ '--fade': `${FADE_MS}ms` }}
      role="status"
      aria-live="polite"
    >
      <div className="loading__inner">
        <h1 className="loading__title">Preparing Scene</h1>
        {error ? (
          <p className="loading__error">{error}</p>
        ) : (
          <>
            <div
              className="loading__track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
            >
              <div className="loading__fill" style={{ transform: `scaleX(${progress})` }} />
            </div>
            <p className="loading__percent">{pct}%</p>
          </>
        )}
      </div>
    </div>
  )
}
