'use client'

import React, { useRef, useEffect } from 'react'
import { DartDetection } from '@/lib/dart-detection-pc'

interface DartboardCanvasProps {
  detections: DartDetection[]
  width?: number
  height?: number
  className?: string
}

export function DartboardCanvas({ detections, width = 400, height = 400, className }: DartboardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, width, height)

    // Draw dartboard background
    ctx.fillStyle = '#2d3748'
    ctx.fillRect(0, 0, width, height)

    // Draw dartboard rings (simplified)
    const centerX = width / 2
    const centerY = height / 2
    const maxRadius = Math.min(width, height) / 2

    // Draw concentric circles
    const rings = [
      { radius: maxRadius * 0.05, color: '#ffd700' }, // Bullseye
      { radius: maxRadius * 0.1, color: '#ff6b6b' }, // Outer bull
      { radius: maxRadius * 0.3, color: '#4ecdc4' }, // Triple
      { radius: maxRadius * 0.45, color: '#45b7d1' }, // Double
      { radius: maxRadius * 0.5, color: '#96ceb4' } // Outer
    ]

    rings.forEach(ring => {
      ctx.beginPath()
      ctx.arc(centerX, centerY, ring.radius, 0, 2 * Math.PI)
      ctx.fillStyle = ring.color
      ctx.fill()
    })

    // Draw detections
    detections.forEach((detection, index) => {
      const x = detection.x * width
      const y = detection.y * height

      // Draw detection point
      ctx.beginPath()
      ctx.arc(x, y, 5, 0, 2 * Math.PI)
      ctx.fillStyle = '#ff0000'
      ctx.fill()

      // Draw label
      ctx.fillStyle = '#ffffff'
      ctx.font = '12px Arial'
      ctx.fillText(`${detection.score}`, x + 10, y - 10)
    })

    console.log('DEBUG: DartboardCanvas rendered with detections:', detections)
  }, [detections, width, height])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      style={{ border: '1px solid #ccc' }}
    />
  )
}