'use client'

import React, { useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DartDetection } from '@/lib/dart-detection-pc'
import { Target, Zap } from 'lucide-react'

interface DartboardVisualizationProps {
  detections: DartDetection[]
  className?: string
}

export function DartboardVisualization({ detections, className }: DartboardVisualizationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    drawDartboard(ctx, detections)
  }, [detections])

  const drawDartboard = (ctx: CanvasRenderingContext2D, detections: DartDetection[]) => {
    const centerX = ctx.canvas.width / 2
    const centerY = ctx.canvas.height / 2
    const radius = Math.min(centerX, centerY) - 20

    // Clear canvas
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)

    // Draw dartboard background
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)

    // Draw outer circle
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI)
    ctx.fillStyle = '#2d2d2d'
    ctx.fill()
    ctx.strokeStyle = '#666'
    ctx.lineWidth = 2
    ctx.stroke()

    // Draw scoring rings (simplified)
    const rings = [
      { radius: radius * 0.9, color: '#ff4444', label: '25' },
      { radius: radius * 0.7, color: '#44ff44', label: 'Triple' },
      { radius: radius * 0.5, color: '#4444ff', label: 'Double' },
      { radius: radius * 0.3, color: '#ffff44', label: 'Bull' },
      { radius: radius * 0.1, color: '#ff44ff', label: '50' }
    ]

    rings.forEach(ring => {
      ctx.beginPath()
      ctx.arc(centerX, centerY, ring.radius, 0, 2 * Math.PI)
      ctx.fillStyle = ring.color + '40'
      ctx.fill()
      ctx.strokeStyle = ring.color
      ctx.lineWidth = 1
      ctx.stroke()
    })

    // Draw dart positions
    detections.forEach((detection, index) => {
      const x = centerX + (detection.x - 0.5) * radius * 1.8
      const y = centerY + (detection.y - 0.5) * radius * 1.8

      // Draw dart impact
      ctx.beginPath()
      ctx.arc(x, y, 8, 0, 2 * Math.PI)
      ctx.fillStyle = '#ff6b6b'
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()

      // Draw score label
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 12px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(detection.score.toString(), x, y - 15)

      // Draw confidence indicator
      const confidenceWidth = 20
      const confidenceHeight = 4
      const confidenceX = x - confidenceWidth / 2
      const confidenceY = y + 15

      ctx.fillStyle = '#333'
      ctx.fillRect(confidenceX, confidenceY, confidenceWidth, confidenceHeight)
      
      ctx.fillStyle = detection.confidence > 0.8 ? '#4ade80' : detection.confidence > 0.6 ? '#fbbf24' : '#ef4444'
      ctx.fillRect(confidenceX, confidenceY, confidenceWidth * detection.confidence, confidenceHeight)
    })

    // Draw center crosshair
    ctx.strokeStyle = '#666'
    ctx.lineWidth = 1
    ctx.setLineDash([5, 5])
    
    ctx.beginPath()
    ctx.moveTo(centerX - 20, centerY)
    ctx.lineTo(centerX + 20, centerY)
    ctx.stroke()
    
    ctx.beginPath()
    ctx.moveTo(centerX, centerY - 20)
    ctx.lineTo(centerX, centerY + 20)
    ctx.stroke()
    
    ctx.setLineDash([])
  }

  const getScoreColor = (score: number) => {
    if (score >= 50) return 'bg-red-500' // Bullseye
    if (score >= 25) return 'bg-green-500' // Outer bull
    if (score >= 20) return 'bg-blue-500' // High score
    return 'bg-gray-500' // Regular score
  }

  return (
    <Card className={`bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700 ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Target className="h-5 w-5 text-blue-400" />
          Dartboard Visualization
          {detections.length > 0 && (
            <Badge variant="secondary" className="bg-blue-600 text-white">
              {detections.length} dart{detections.length !== 1 ? 's' : ''}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="w-full max-w-md mx-auto border-2 border-slate-600 rounded-lg bg-slate-900"
          />
        </div>

        {detections.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-white font-medium flex items-center gap-2">
              <Zap className="h-4 w-4 text-yellow-400" />
              Detection Summary
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {detections.map((detection, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg border border-slate-700">
                  <div className="flex items-center gap-2">
                    <Badge className={getScoreColor(detection.score)}>
                      {detection.score}
                    </Badge>
                    <span className="text-sm text-slate-300">
                      {detection.className}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {Math.round(detection.confidence * 100)}%
                  </div>
                </div>
              ))}
            </div>
            
            <div className="p-3 bg-slate-800 rounded-lg border border-slate-700">
              <div className="flex justify-between items-center text-white">
                <span className="font-medium">Total Score:</span>
                <span className="text-xl font-bold text-blue-400">
                  {detections.reduce((sum, dart) => sum + dart.score, 0)}
                </span>
              </div>
            </div>
          </div>
        )}

        {detections.length === 0 && (
          <div className="text-center py-8 text-slate-400">
            <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No darts detected yet</p>
            <p className="text-xs mt-1">Scan to see dart positions</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}