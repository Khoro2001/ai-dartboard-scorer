'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { WebcamViewer } from './webcam-viewer'
import { createWebcamService, WebcamService } from '@/lib/webcam-service'
import { createDartDetectionServicePC, DartDetection } from '@/lib/dart-detection-pc'
import { useLightweight } from '@/context/lightweight'
import { Scan, Zap, Target, Clock, Camera, Download } from 'lucide-react'

interface DartScannerPCProps {
  onDetection?: (detections: DartDetection[]) => void
  onWebcamStatusChange?: (isActive: boolean) => void
  className?: string
}

export function DartScannerPC({ onDetection, onWebcamStatusChange, className }: DartScannerPCProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [detections, setDetections] = useState<DartDetection[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastScanTime, setLastScanTime] = useState<number | null>(null)
  
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const detectionServiceRef = useRef<any>(null)
  const webcamServiceRef = useRef<WebcamService | null>(null)
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null)
  
  const { config } = useLightweight()

  useEffect(() => {
    // Initialize detection service
    detectionServiceRef.current = createDartDetectionServicePC() // Will be updated when webcam service is ready

    // Initialize detection service
    detectionServiceRef.current.initialize().then((success: boolean) => {
      if (!success) {
        setError('Failed to initialize dart detection service')
      }
    })

    return () => {
      // Clear scanning interval
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current)
      }
    }
  }, [])

  const handleServiceReady = (service: WebcamService & { startAutoCapture: (intervalMs: number) => void; stopAutoCapture: () => void }) => {
    webcamServiceRef.current = service

    // Update detection service with webcam service
    if (detectionServiceRef.current) {
      detectionServiceRef.current.webcamService = service
    }

    // Notify parent about webcam readiness
    onWebcamStatusChange?.(true)
  }

  const handleCapture = async (imageData: string) => {
    console.log('DEBUG: handleCapture called, isProcessing:', isProcessing)
    if (!detectionServiceRef.current || isProcessing) return

    setIsProcessing(true)
    setError(null)

    try {
      console.log('DEBUG: Creating image from data')
      // Create image element from captured data
      const img = new Image()
      img.onload = async () => {
        try {
          console.log('DEBUG: Image loaded, using config:', config)
          // Use dynamic import based on lightweight config
          const detectModule = config.smallModel
            ? await import('@/lib/detect-small')
            : await import('@/lib/detect-full')

          console.log('DEBUG: Calling detectFromCanvas')
          const result = await detectModule.detectFromCanvas(canvasRef.current || img)
          console.log('DEBUG: Detection result:', result)

          // Convert result to expected format
          const convertedDetections: DartDetection[] = result.darts || []
          console.log('DEBUG: Converted detections:', convertedDetections)

          setDetections(convertedDetections)
          setLastScanTime(Date.now())
          onDetection?.(convertedDetections)

          // Save capture image locally
          try {
            console.log('DEBUG: Saving capture to API')
            const response = await fetch('/api/captures', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ imageData }),
            })
            console.log('DEBUG: Capture save response:', response.status)
          } catch (error) {
            console.error('Failed to save capture:', error)
          }

          // Draw detections on canvas if available
          if (canvasRef.current) {
            console.log('DEBUG: Drawing detections on canvas')
            const canvas = canvasRef.current
            const ctx = canvas.getContext('2d')
            if (ctx) {
              // Scale canvas based on lightweight config
              const scale = config.canvasScale
              canvas.width = img.width * scale
              canvas.height = img.height * scale
              ctx.scale(scale, scale)
              ctx.drawImage(img, 0, 0)

              // Draw detection results
              if (convertedDetections.length > 0) {
                ctx.strokeStyle = '#00ff00'
                ctx.lineWidth = 2
                convertedDetections.forEach((detection) => {
                  if (detection.bbox) {
                    const [x, y, w, h] = detection.bbox
                    ctx.strokeRect(x, y, w, h)
                  }
                })
              }
            }
          }
        } catch (err) {
          console.error('DEBUG: Detection error:', err)
          setError(err instanceof Error ? err.message : 'Detection failed')
        } finally {
          setIsProcessing(false)
        }
      }
      img.onerror = () => {
        console.error('DEBUG: Failed to load captured image')
        setError('Failed to load captured image')
        setIsProcessing(false)
      }
      img.src = imageData
    } catch (err) {
      console.error('DEBUG: Processing error:', err)
      setError(err instanceof Error ? err.message : 'Processing failed')
      setIsProcessing(false)
    }
  }

  const handleStartScanning = () => {
    if (!webcamServiceRef.current) {
      setError('Webcam service not ready. Please start the camera first.')
      return
    }

    setIsScanning(true)
    setDetections([])
    setLastScanTime(null)
    
    // Start interval-based scanning with lightweight frame interval
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current)
    }
    
    webcamServiceRef.current.startAutoCapture(config.frameIntervalMs)
  }

  const handleStopScanning = () => {
    setIsScanning(false)
    
    // Stop auto capture
    if (webcamServiceRef.current) {
      webcamServiceRef.current.stopAutoCapture()
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 50) return 'bg-red-500' // Bullseye
    if (score >= 25) return 'bg-green-500' // Outer bull
    if (score >= 20) return 'bg-blue-500' // High score
    return 'bg-gray-500' // Regular score
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scan className="h-5 w-5" />
            PC Dart Scanner
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Webcam Feed */}
            <div>
              <WebcamViewer
                onCapture={isScanning ? handleCapture : undefined}
                onServiceReady={handleServiceReady}
                onWebcamStatusChange={onWebcamStatusChange}
                className="w-full"
              />
            </div>

            {/* Detection Results */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Detection Results
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isProcessing && (
                    <div className="flex items-center gap-2 text-blue-600">
                      <Zap className="h-4 w-4 animate-spin" />
                      Processing...
                    </div>
                  )}
                  
                  {detections.length > 0 ? (
                    <div className="space-y-2">
                      {detections.map((detection, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-2">
                            <Badge className={getScoreColor(detection.score)}>
                              {detection.score}
                            </Badge>
                            <span className="text-sm text-gray-600">
                              {detection.className}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500">
                            {Math.round(detection.confidence * 100)}%
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-gray-500 py-8">
                      <Target className="h-8 w-8 mx-auto mb-2" />
                      <p>No darts detected</p>
                      <p className="text-sm">Capture a frame to scan</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Scan Controls */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Scan Controls</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    {!isScanning ? (
                      <Button
                        onClick={handleStartScanning}
                        disabled={isProcessing}
                      >
                        <Scan className="h-4 w-4 mr-2" />
                        Start Scanning
                      </Button>
                    ) : (
                      <Button
                        onClick={handleStopScanning}
                        variant="destructive"
                        disabled={isProcessing}
                      >
                        Stop Scanning
                      </Button>
                    )}
                  </div>

                  {lastScanTime && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      Last scan: {new Date(lastScanTime).toLocaleTimeString()}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Processed Image Canvas (Hidden by default) */}
          <canvas 
            ref={canvasRef} 
            className="hidden"
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
