'use client'

import { WebcamService } from './webcam-service'

export interface DartDetection {
  x: number
  y: number
  score: number
  multiplier: number
  confidence: number
  className: string
  bbox?: [number, number, number, number] // Optional bounding box [x, y, width, height]
}

export interface DetectionResult {
  detections: DartDetection[]
  processingTime: number
  imageWidth: number
  imageHeight: number
}

export class DartDetectionServicePC {
  private webcamService: WebcamService | null = null
  private isInitialized = false

  constructor(webcamService?: WebcamService) {
    this.webcamService = webcamService || null
  }

  setWebcamService(service: WebcamService) {
    this.webcamService = service
  }

  async initialize(): Promise<boolean> {
    try {
      // For PC implementation, we'll use a simplified detection approach
      // In a real implementation, this would load a YOLO model
      this.isInitialized = true
      return true
    } catch (error) {
      console.error('Failed to initialize dart detection:', error)
      return false
    }
  }

  async detectDarts(imageElement: HTMLImageElement | HTMLCanvasElement): Promise<DetectionResult> {
    if (!this.isInitialized) {
      throw new Error('Detection service not initialized')
    }

    if (!imageElement) {
      throw new Error('Image element is required')
    }

    const startTime = performance.now()

    // Create canvas for processing
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      throw new Error('Failed to get canvas context')
    }

    // Set canvas dimensions
    canvas.width = imageElement.width || 640
    canvas.height = imageElement.height || 480

    // Draw image to canvas
    ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height)

    // Get image data for processing
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    
    // Simulate dart detection (in real implementation, this would use YOLO)
    const detections = await this.simulateDartDetection(imageData, canvas.width, canvas.height)
    
    const processingTime = performance.now() - startTime

    return {
      detections,
      processingTime,
      imageWidth: canvas.width,
      imageHeight: canvas.height
    }
  }

  private async simulateDartDetection(imageData: ImageData, width: number, height: number): Promise<DartDetection[]> {
    // Fake scores for prototyping - cycle through common dart game scores
    const fakeScores = [
      { score: 20, multiplier: 1, className: 'single_20' },
      { score: 19, multiplier: 1, className: 'single_19' },
      { score: 18, multiplier: 1, className: 'single_18' },
      { score: 17, multiplier: 1, className: 'single_17' },
      { score: 16, multiplier: 1, className: 'single_16' },
      { score: 15, multiplier: 1, className: 'single_15' },
      { score: 25, multiplier: 1, className: 'outer_bull' },
      { score: 50, multiplier: 1, className: 'bullseye' },
      { score: 20, multiplier: 2, className: 'double_20' },
      { score: 20, multiplier: 3, className: 'triple_20' },
      { score: 19, multiplier: 2, className: 'double_19' },
      { score: 19, multiplier: 3, className: 'triple_19' },
      { score: 18, multiplier: 2, className: 'double_18' },
      { score: 18, multiplier: 3, className: 'triple_18' },
      { score: 17, multiplier: 2, className: 'double_17' },
      { score: 17, multiplier: 3, className: 'triple_17' },
      { score: 16, multiplier: 2, className: 'double_16' },
      { score: 16, multiplier: 3, className: 'triple_16' },
      { score: 15, multiplier: 2, className: 'double_15' },
      { score: 15, multiplier: 3, className: 'triple_15' },
      { score: 25, multiplier: 2, className: 'double_bull' },
    ]

    // Use a global counter to cycle through scores (persisted across calls)
    if (!(globalThis as any).fakeScoreIndexPC) {
      (globalThis as any).fakeScoreIndexPC = 0
    }

    // Simulate finding 1-3 darts in random positions
    const numDarts = Math.floor(Math.random() * 3) + 1
    const detections: DartDetection[] = []

    for (let i = 0; i < numDarts; i++) {
      // Get current fake score and advance counter
      const fakeScore = fakeScores[(globalThis as any).fakeScoreIndexPC % fakeScores.length]
      ;(globalThis as any).fakeScoreIndexPC++

      // Position darts in reasonable locations on the dartboard
      const centerX = width / 2
      const centerY = height / 2

      // Position based on score type
      let x, y
      if (fakeScore.className === 'bullseye') {
        // Center area
        x = centerX + (Math.random() - 0.5) * 20
        y = centerY + (Math.random() - 0.5) * 20
      } else if (fakeScore.className === 'outer_bull') {
        // Outer bull area
        x = centerX + (Math.random() - 0.5) * 40
        y = centerY + (Math.random() - 0.5) * 40
      } else if (fakeScore.className.includes('double_')) {
        // Double ring area
        const angle = Math.random() * 2 * Math.PI
        const radius = Math.min(width, height) * 0.35
        x = centerX + Math.cos(angle) * radius
        y = centerY + Math.sin(angle) * radius
      } else if (fakeScore.className.includes('triple_')) {
        // Triple ring area
        const angle = Math.random() * 2 * Math.PI
        const radius = Math.min(width, height) * 0.25
        x = centerX + Math.cos(angle) * radius
        y = centerY + Math.sin(angle) * radius
      } else {
        // Single areas
        const angle = Math.random() * 2 * Math.PI
        const radius = Math.min(width, height) * 0.3
        x = centerX + Math.cos(angle) * radius
        y = centerY + Math.sin(angle) * radius
      }

      detections.push({
        x: x / width, // Normalize to 0-1
        y: y / height, // Normalize to 0-1
        score: fakeScore.score * fakeScore.multiplier,
        multiplier: fakeScore.multiplier,
        confidence: 0.85 + Math.random() * 0.15, // High confidence for fake data
        className: fakeScore.className
      })
    }

    return detections
  }

  // Method to process webcam frame directly
  async processWebcamFrame(): Promise<DetectionResult> {
    if (!this.webcamService) {
      throw new Error('Webcam service not set')
    }

    const canvas = this.webcamService.captureFrame()
    if (!canvas) {
      throw new Error('Failed to capture frame from webcam')
    }

    return this.detectDarts(canvas)
  }

  // Utility method to draw detections on canvas
  drawDetections(canvas: HTMLCanvasElement, detections: DartDetection[]): void {
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height

    detections.forEach(detection => {
      const x = detection.x * width
      const y = detection.y * height

      // Draw bounding box
      ctx.strokeStyle = detection.confidence > 0.8 ? '#00ff00' : '#ffff00'
      ctx.lineWidth = 2
      ctx.strokeRect(x - 10, y - 10, 20, 20)

      // Draw label
      ctx.fillStyle = ctx.strokeStyle
      ctx.font = '14px Arial'
      const label = `${detection.className} (${detection.score})`
      ctx.fillText(label, x - 30, y - 15)
    })
  }
}

// Factory function
export function createDartDetectionServicePC(webcamService?: WebcamService): DartDetectionServicePC {
  return new DartDetectionServicePC(webcamService)
}
