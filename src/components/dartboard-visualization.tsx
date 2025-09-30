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

    // Dartboard segments and numbering
    const segments = [
      { number: 20, angle: 0 },
      { number: 1, angle: 18 },
      { number: 18, angle: 36 },
      { number: 4, angle: 54 },
      { number: 13, angle: 72 },
      { number: 6, angle: 90 },
      { number: 10, angle: 108 },
      { number: 15, angle: 126 },
      { number: 2, angle: 144 },
      { number: 17, angle: 162 },
      { number: 3, angle: 180 },
      { number: 19, angle: 198 },
      { number: 7, angle: 216 },
      { number: 16, angle: 234 },
      { number: 8, angle: 252 },
      { number: 11, angle: 270 },
      { number: 14, angle: 288 },
      { number: 9, angle: 306 },
      { number: 12, angle: 324 },
      { number: 5, angle: 342 }
    ]

    // Draw scoring rings with segments
    const ringRadii = [
      radius * 0.025,  // Bulls eye
      radius * 0.085,  // Outer bull
      radius * 0.25,   // Triple ring inner
      radius * 0.35,   // Triple ring outer
      radius * 0.65,   // Double ring inner
      radius * 0.75,   // Double ring outer
      radius * 0.92    // Outer edge
    ]

    // Colors for different ring types
    const ringColors = [
      '#ff0000', // Bull's eye (red)
      '#00ff00', // Outer bull (green)
      '#ffff00', // Triple (yellow)
      '#2d2d2d', // Single
      '#ffffff', // Double (white)
      '#2d2d2d', // Single
      '#2d2d2d'  // Outer
    ]

    // Draw each ring with segments
    for (let ring = 0; ring < ringRadii.length - 1; ring++) {
      const innerRadius = ringRadii[ring]
      const outerRadius = ringRadii[ring + 1]

      segments.forEach((segment, index) => {
        const startAngle = ((segment.angle - 9) * Math.PI) / 180
        const endAngle = ((segment.angle + 9) * Math.PI) / 180

        ctx.beginPath()
        ctx.arc(centerX, centerY, outerRadius, startAngle, endAngle)
        ctx.arc(centerX, centerY, innerRadius, endAngle, startAngle, true)
        ctx.closePath()

        // Alternate black/red for single scores
        const isRed = index % 2 === 0
        ctx.fillStyle = ring === 2 || ring === 4 ? ringColors[ring] :
                       (ring === 5 && isRed) ? '#ff0000' :
                       (ring === 5 && !isRed) ? '#ffffff' : ringColors[ring]
        ctx.fill()
        ctx.strokeStyle = '#000'
        ctx.lineWidth = 1
        ctx.stroke()
      })
    }

    // Draw numbers around the board
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 16px Arial'
    ctx.textAlign = 'center'
    segments.forEach(segment => {
      const angle = (segment.angle * Math.PI) / 180
      const textRadius = radius * 0.97
      const x = centerX + Math.cos(angle - Math.PI/2) * textRadius
      const y = centerY + Math.sin(angle - Math.PI/2) * textRadius
      ctx.fillText(segment.number.toString(), x, y + 5)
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
