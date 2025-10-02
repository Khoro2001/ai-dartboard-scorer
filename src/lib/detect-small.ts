// Small/lightweight detection module for dart detection
import { DartDetection } from './dart-detection-pc'

export interface DetectionResult {
  darts: DartDetection[]
  processingTime: number
  success: boolean
}

export async function detectFromCanvas(canvas: HTMLCanvasElement | HTMLImageElement): Promise<DetectionResult> {
  const startTime = performance.now()
  
  try {
    // Create a canvas for processing
    const processingCanvas = document.createElement('canvas')
    const ctx = processingCanvas.getContext('2d')
    
    if (!ctx) {
      throw new Error('Failed to get canvas context')
    }
    
    // Set canvas dimensions (smaller for lightweight mode)
    processingCanvas.width = Math.floor((canvas.width || 640) * 0.7)
    processingCanvas.height = Math.floor((canvas.height || 480) * 0.7)
    
    // Draw the source image/canvas to our processing canvas
    ctx.drawImage(canvas, 0, 0, processingCanvas.width, processingCanvas.height)
    
    // Get image data for processing
    const imageData = ctx.getImageData(0, 0, processingCanvas.width, processingCanvas.height)
    
    // Simulate dart detection (simplified for lightweight mode)
    const detections = await simulateDartDetectionLightweight(imageData, processingCanvas.width, processingCanvas.height)
    
    const processingTime = performance.now() - startTime
    
    return {
      darts: detections,
      processingTime,
      success: true
    }
  } catch (error) {
    console.error('Detection failed:', error)
    return {
      darts: [],
      processingTime: performance.now() - startTime,
      success: false
    }
  }
}

async function simulateDartDetectionLightweight(imageData: ImageData, width: number, height: number): Promise<DartDetection[]> {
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
  if (!(globalThis as any).fakeScoreIndex) {
    (globalThis as any).fakeScoreIndex = 0
  }

  const numDarts = Math.floor(Math.random() * 2) + 1 // 1-2 darts
  const detections: DartDetection[] = []

  for (let i = 0; i < numDarts; i++) {
    // Get current fake score and advance counter
    const fakeScore = fakeScores[(globalThis as any).fakeScoreIndex % fakeScores.length]
    ;(globalThis as any).fakeScoreIndex++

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
      className: fakeScore.className,
      bbox: [x - 10, y - 10, 20, 20] // Add bounding box for visualization
    })
  }

  return detections
}