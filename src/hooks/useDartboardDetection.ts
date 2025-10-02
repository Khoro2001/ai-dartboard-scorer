'use client'

import { useState, useEffect, useCallback } from 'react'
import { DartDetection } from '@/lib/dart-detection-pc'
import { createDartDetectionServicePC } from '@/lib/dart-detection-pc'

interface UseDartboardDetectionOptions {
  autoDetect?: boolean
  interval?: number
}

export function useDartboardDetection(options: UseDartboardDetectionOptions = {}) {
  const { autoDetect = false, interval = 1000 } = options
  const [detections, setDetections] = useState<DartDetection[]>([])
  const [isDetecting, setIsDetecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const detectionService = createDartDetectionServicePC()

  const detectDarts = useCallback(async (imageElement: HTMLImageElement | HTMLCanvasElement) => {
    try {
      console.log('DEBUG: useDartboardDetection - detecting darts')
      const result = await detectionService.detectDarts(imageElement)
      setDetections(result.detections)
      setError(null)
      console.log('DEBUG: useDartboardDetection - detections:', result.detections)
      return result.detections
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Detection failed'
      setError(errorMessage)
      console.error('DEBUG: useDartboardDetection error:', errorMessage)
      return []
    }
  }, [detectionService])

  const startDetection = useCallback(() => {
    setIsDetecting(true)
    console.log('DEBUG: useDartboardDetection - started')
  }, [])

  const stopDetection = useCallback(() => {
    setIsDetecting(false)
    console.log('DEBUG: useDartboardDetection - stopped')
  }, [])

  useEffect(() => {
    if (autoDetect && isDetecting) {
      const detectionInterval = setInterval(() => {
        // Auto detection logic would go here
        console.log('DEBUG: useDartboardDetection - auto detecting')
      }, interval)

      return () => clearInterval(detectionInterval)
    }
  }, [autoDetect, isDetecting, interval])

  return {
    detections,
    isDetecting,
    error,
    detectDarts,
    startDetection,
    stopDetection
  }
}