'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { createWebcamService, WebcamService } from '@/lib/webcam-service'
import { Camera, CameraOff, CameraIcon } from 'lucide-react'

interface WebcamViewerProps {
  onCapture?: (imageData: string) => void
  onServiceReady?: (service: WebcamService & { startAutoCapture: (intervalMs: number) => void; stopAutoCapture: () => void }) => void
  onWebcamStatusChange?: (isActive: boolean) => void
  className?: string
}

export function WebcamViewer({ onCapture, onServiceReady, onWebcamStatusChange, className }: WebcamViewerProps) {
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const webcamService = useRef<WebcamService | null>(null)
  const captureIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const serviceReadyRef = useRef(false)

  const startAutoCapture = useCallback((intervalMs: number) => {
    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current)
    }
    
    captureIntervalRef.current = setInterval(() => {
      handleCapture()
    }, intervalMs)
  }, [])

  const stopAutoCapture = useCallback(() => {
    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current)
      captureIntervalRef.current = null
    }
  }, [])

  const handleCapture = useCallback(() => {
    if (!webcamService.current) return
    
    const canvas = webcamService.current.captureFrame()
    if (canvas) {
      const imageData = canvas.toDataURL('image/jpeg', 0.8)
      onCapture?.(imageData)
    }
  }, [onCapture])

  useEffect(() => {
    // Initialize webcam service
    webcamService.current = createWebcamService()
    
    // Notify parent component that service is ready with auto-capture methods
    if (webcamService.current && onServiceReady && !serviceReadyRef.current) {
      const enhancedService = {
        ...webcamService.current,
        startAutoCapture,
        stopAutoCapture
      }
      onServiceReady(enhancedService)
      serviceReadyRef.current = true
    }
    
    return () => {
      // Cleanup on unmount
      if (webcamService.current) {
        webcamService.current.stopCamera()
      }
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current)
      }
    }
  }, [startAutoCapture, stopAutoCapture, onServiceReady])

  const handleStartCamera = async () => {
    if (!webcamService.current) return

    try {
      setError(null)
      const stream = await webcamService.current.startCamera()
      if (stream && videoRef.current) {
        // Set the stream directly to our video element
        videoRef.current.srcObject = stream
        setIsStreaming(true)
        onWebcamStatusChange?.(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start camera')
    }
  }

  const handleStopCamera = () => {
    if (webcamService.current) {
      webcamService.current.stopCamera()
    }
    setIsStreaming(false)
    onWebcamStatusChange?.(false)
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current)
      captureIntervalRef.current = null
    }
  }

  if (!webcamService.current || !webcamService.current.isSupported()) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <Alert>
            <AlertDescription>
              Your browser does not support webcam access. Please use a modern browser like Chrome, Firefox, or Edge.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Webcam Feed
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        <div className="relative bg-gray-100 rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-auto max-h-96 object-cover"
            style={{ display: isStreaming ? 'block' : 'none' }}
          />
          
          {!isStreaming && (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <div className="text-center">
                <Camera className="h-12 w-12 mx-auto mb-2" />
                <p>Camera is off</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2 justify-center">
          {!isStreaming ? (
            <Button onClick={handleStartCamera} className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              Start Camera
            </Button>
          ) : (
            <>
              <Button onClick={handleCapture} variant="outline" className="flex items-center gap-2">
                <CameraIcon className="h-4 w-4" />
                Capture Frame
              </Button>
              <Button onClick={handleStopCamera} variant="destructive" className="flex items-center gap-2">
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
