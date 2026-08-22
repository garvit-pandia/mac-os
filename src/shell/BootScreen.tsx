import { useEffect, useState } from 'react'

export default function BootScreen({ onDone }: { onDone: () => void }) {
  const [p, setP] = useState(0)

  useEffect(() => {
    let raf = 0
    let start = performance.now()
    const dur = 2600
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur)
      // ease out cubic
      const eased = 1 - Math.pow(1 - t, 3)
      setP(eased)
      if (t < 1) raf = requestAnimationFrame(tick)
      else setTimeout(onDone, 180)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [onDone])

  return (
    <div className="boot-screen" role="img" aria-label="Booting macOS">
      {/* Apple logo */}
      <svg className="boot-apple" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M17.05 12.54c-.03-2.89 2.36-4.27 2.47-4.34-1.35-1.97-3.44-2.24-4.18-2.27-1.78-.18-3.47 1.05-4.37 1.05-.9 0-2.29-1.02-3.76-1-1.93.03-3.72 1.12-4.71 2.85-2.01 3.49-.51 8.66 1.45 11.49.96 1.39 2.1 2.94 3.6 2.88 1.44-.06 1.99-.93 3.73-.93s2.23.93 3.76.9c1.55-.03 2.53-1.41 3.48-2.8 1.09-1.61 1.54-3.16 1.56-3.24-.03-.01-3-1.15-3.03-4.59zM14.14 4.06c.79-.96 1.33-2.29 1.18-3.62-1.14.05-2.53.76-3.35 1.72-.73.85-1.38 2.21-1.21 3.51 1.28.1 2.58-.65 3.38-1.61z" />
      </svg>
      <div className="boot-progress-track" aria-hidden>
        <div className="boot-progress-fill" style={{ width: `${p * 100}%` }} />
      </div>
    </div>
  )
}
