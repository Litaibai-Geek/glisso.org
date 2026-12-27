"use client"

import { useEffect, useImperativeHandle, useRef, type Ref } from "react"

export type StageEffectsHandle = {
  burstNote: (options: {
    /** Normalized X in SVG viewBox coordinates (0..1). */
    normX: number
    /** Normalized Y in SVG viewBox coordinates (0..1). */
    normY: number
    color: string
    label: string
    intense?: boolean
  }) => void
  pulseBeat: (strength: number, color: string) => void
  bannerToast: (text: string, color: string) => void
  clear: () => void
}

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

type ShockRing = {
  x: number
  y: number
  radius: number
  maxRadius: number
  life: number
  maxLife: number
  color: string
}

type FloatingText = {
  x: number
  y: number
  vy: number
  text: string
  color: string
  life: number
  maxLife: number
  fontSize: number
}

/** Lightweight 60fps HTML5 Canvas overlay delivering particle sparks, hit shockwaves, floating labels, and beat equalizer bars. */
export function StageEffectsCanvas(props: { ref?: Ref<StageEffectsHandle> }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const ringsRef = useRef<ShockRing[]>([])
  const textsRef = useRef<FloatingText[]>([])
  const eqLevelsRef = useRef<number[]>(Array.from({ length: 18 }, () => 0))
  const eqColorRef = useRef("#f59e0b")

  const ensureLoop = () => {
    if (rafRef.current !== null) return

    const step = () => {
      const canvas = canvasRef.current
      if (!canvas) {
        rafRef.current = null
        return
      }
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const targetW = Math.max(1, Math.round(rect.width * dpr))
      const targetH = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        rafRef.current = null
        return
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, rect.width, rect.height)

      // 1. Beat-reactive bottom equalizer bars
      const bars = eqLevelsRef.current
      const barGap = 4
      const barW = (rect.width - barGap * (bars.length + 1)) / bars.length
      let anyEq = false
      for (let i = 0; i < bars.length; i += 1) {
        const val = bars[i] ?? 0
        if (val > 0.015) {
          anyEq = true
          const bh = val * 16
          ctx.fillStyle = eqColorRef.current
          ctx.globalAlpha = Math.min(0.45, val * 0.42)
          ctx.fillRect(barGap + i * (barW + barGap), rect.height - bh - 2, Math.max(3, barW), bh)
          bars[i] = val * 0.88
        } else {
          bars[i] = 0
        }
      }
      ctx.globalAlpha = 1

      // 2. Shockwave rings
      const nextRings: ShockRing[] = []
      for (const ring of ringsRef.current) {
        ring.life += 1
        if (ring.life >= ring.maxLife) continue
        const p = ring.life / ring.maxLife
        const r = ring.radius + (ring.maxRadius - ring.radius) * (1 - (1 - p) ** 2)
        ctx.beginPath()
        ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2)
        ctx.strokeStyle = ring.color
        ctx.lineWidth = 3 * (1 - p)
        ctx.globalAlpha = 0.9 * (1 - p)
        ctx.stroke()
        nextRings.push(ring)
      }
      ringsRef.current = nextRings
      ctx.globalAlpha = 1

      // 3. Radial spark particles
      const nextParticles: Particle[] = []
      for (const pt of particlesRef.current) {
        pt.life += 1
        if (pt.life >= pt.maxLife) continue
        pt.x += pt.vx
        pt.y += pt.vy
        pt.vx *= 0.94
        pt.vy = pt.vy * 0.94 + 0.08
        const alpha = 1 - pt.life / pt.maxLife
        ctx.fillStyle = pt.color
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2)
        ctx.fill()
        nextParticles.push(pt)
      }
      particlesRef.current = nextParticles
      ctx.globalAlpha = 1

      // 4. Floating crisp judgment labels
      const nextTexts: FloatingText[] = []
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      for (const ft of textsRef.current) {
        ft.life += 1
        if (ft.life >= ft.maxLife) continue
        const minY = ft.fontSize * 0.75 + 6
        ft.y = Math.max(minY, ft.y + ft.vy)
        ft.vy *= 0.93
        const p = ft.life / ft.maxLife
        const alpha = p < 0.7 ? 1 : (1 - p) / 0.3
        ctx.globalAlpha = Math.max(0, alpha)
        ctx.font = `900 ${ft.fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`
        ctx.strokeStyle = "rgba(15,23,42,0.85)"
        ctx.lineWidth = 4
        ctx.strokeText(ft.text, ft.x, ft.y)
        ctx.fillStyle = ft.color
        ctx.fillText(ft.text, ft.x, ft.y)
        nextTexts.push(ft)
      }
      textsRef.current = nextTexts
      ctx.globalAlpha = 1

      if (anyEq || nextRings.length > 0 || nextParticles.length > 0 || nextTexts.length > 0) {
        rafRef.current = window.requestAnimationFrame(step)
      } else {
        rafRef.current = null
      }
    }

    rafRef.current = window.requestAnimationFrame(step)
  }

  useImperativeHandle(props.ref, () => ({
    burstNote(options) {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const x = options.normX * rect.width
      const y = options.normY * rect.height
      const scale = Math.max(0.82, Math.min(1, rect.height / 145))
      const fontSize = Math.round((options.intense ? 17 : 13.5) * scale)
      const safeX = Math.max(46, Math.min(rect.width - 46, x))
      const safeY = Math.max(fontSize + 10, y - 16)
      const count = options.intense ? 18 : 10
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35
        const speed = (options.intense ? 3.2 : 2.1) + Math.random() * 2.8
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          life: 0,
          maxLife: 20 + Math.floor(Math.random() * 14),
          size: options.intense ? 4.4 : 3.2,
          color: options.color,
        })
      }
      ringsRef.current.push({
        x,
        y,
        radius: 10,
        maxRadius: options.intense ? 56 : 38,
        life: 0,
        maxLife: options.intense ? 24 : 18,
        color: options.color,
      })
      textsRef.current.push({
        x: safeX,
        y: safeY,
        vy: -1.65,
        text: options.label,
        color: options.color,
        life: 0,
        maxLife: 34,
        fontSize,
      })
      ensureLoop()
    },
    pulseBeat(strength, color) {
      eqColorRef.current = color
      const bars = eqLevelsRef.current
      for (let i = 0; i < bars.length; i += 1) {
        const centerDist = Math.abs(i - (bars.length - 1) / 2) / (bars.length / 2)
        const wave = 1 - centerDist * 0.55
        bars[i] = Math.max(bars[i] ?? 0, strength * wave * (0.65 + Math.random() * 0.5))
      }
      ensureLoop()
    },
    bannerToast(text, color) {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      textsRef.current.push({
        x: rect.width / 2,
        y: rect.height * 0.34,
        vy: -0.95,
        text,
        color,
        life: 0,
        maxLife: 52,
        fontSize: 22,
      })
      ensureLoop()
    },
    clear() {
      particlesRef.current = []
      ringsRef.current = []
      textsRef.current = []
      eqLevelsRef.current = eqLevelsRef.current.map(() => 0)
      const canvas = canvasRef.current
      const ctx = canvas?.getContext("2d")
      if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
    },
  }))

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}
