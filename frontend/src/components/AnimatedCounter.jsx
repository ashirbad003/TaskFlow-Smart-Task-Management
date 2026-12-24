import { useEffect, useState } from 'react'

export default function AnimatedCounter({ value, loading, error }) {
  const target = typeof value === 'number' && !Number.isNaN(value) ? value : 0
  const [display, setDisplay] = useState(target)
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (loading || error || reducedMotion || target === 0) return

    let frameId
    const duration = 450
    const start = performance.now()

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(target * eased))
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step)
      }
    }

    frameId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frameId)
  }, [target, loading, error, reducedMotion])

  if (loading || error) return '—'
  if (reducedMotion || target === 0) return target
  return display
}
