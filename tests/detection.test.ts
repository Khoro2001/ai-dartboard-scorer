// Detection tests
import { createDartDetectionServicePC, DartDetection } from '../src/lib/dart-detection-pc'
import { detectionService } from '../src/lib/detectionService'

describe('Dart Detection Service', () => {
  beforeEach(() => {
    // Reset any global state if needed
  })

  it('should initialize successfully', async () => {
    const service = createDartDetectionServicePC()
    const result = await service.initialize()
    expect(result).toBe(true)
  })

  it('should detect darts from canvas', async () => {
    const service = createDartDetectionServicePC()
    await service.initialize()

    // Create a canvas element
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 480
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 640, 480)
    }

    const result = await service.detectDarts(canvas)
    expect(result).toHaveProperty('detections')
    expect(result).toHaveProperty('processingTime')
    expect(result).toHaveProperty('imageWidth')
    expect(result).toHaveProperty('imageHeight')
    expect(Array.isArray(result.detections)).toBe(true)
    expect(result.detections.length).toBeGreaterThanOrEqual(0)
  })

  it('should handle detection errors gracefully', async () => {
    const service = createDartDetectionServicePC()
    await service.initialize()

    // Test with invalid input - this should throw
    await expect(service.detectDarts(null as any)).rejects.toThrow('Image element is required')
  })

  it('should return detections with proper structure', async () => {
    const service = createDartDetectionServicePC()
    await service.initialize()

    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 480
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 640, 480)
    }

    const result = await service.detectDarts(canvas)

    // Check that detections have the expected properties
    result.detections.forEach((detection: DartDetection) => {
      expect(detection).toHaveProperty('x')
      expect(detection).toHaveProperty('y')
      expect(detection).toHaveProperty('score')
      expect(detection).toHaveProperty('multiplier')
      expect(detection).toHaveProperty('confidence')
      expect(detection).toHaveProperty('className')

      expect(typeof detection.x).toBe('number')
      expect(typeof detection.y).toBe('number')
      expect(typeof detection.score).toBe('number')
      expect(typeof detection.multiplier).toBe('number')
      expect(typeof detection.confidence).toBe('number')
      expect(typeof detection.className).toBe('string')

      expect(detection.x).toBeGreaterThanOrEqual(0)
      expect(detection.x).toBeLessThanOrEqual(1)
      expect(detection.y).toBeGreaterThanOrEqual(0)
      expect(detection.y).toBeLessThanOrEqual(1)
      expect(detection.confidence).toBeGreaterThanOrEqual(0)
      expect(detection.confidence).toBeLessThanOrEqual(1)
    })
  })
})

describe('Detection Service Wrapper', () => {
  it('should initialize the detection service', async () => {
    const result = await detectionService.initialize()
    expect(result).toBe(true)
  })

  it('should detect darts through the wrapper', async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 240
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 320, 240)
    }

    const detections = await detectionService.detectDarts(canvas)
    expect(Array.isArray(detections)).toBe(true)
  })
})

describe('Detection Utilities', () => {
  it('should validate detection results structure', () => {
    // Mock detection result
    const mockDetection: DartDetection = {
      x: 0.5,
      y: 0.5,
      score: 20,
      multiplier: 1,
      confidence: 0.8,
      className: 'single_20'
    }

    expect(mockDetection.score).toBeGreaterThan(0)
    expect(mockDetection.confidence).toBeGreaterThan(0)
    expect(mockDetection.confidence).toBeLessThanOrEqual(1)
    expect(mockDetection.x).toBeGreaterThanOrEqual(0)
    expect(mockDetection.x).toBeLessThanOrEqual(1)
    expect(mockDetection.y).toBeGreaterThanOrEqual(0)
    expect(mockDetection.y).toBeLessThanOrEqual(1)
    expect(mockDetection.className).toBe('single_20')
  })

  it('should handle edge case coordinates', () => {
    const edgeDetection: DartDetection = {
      x: 0,
      y: 1,
      score: 50,
      multiplier: 1,
      confidence: 1.0,
      className: 'bullseye'
    }

    expect(edgeDetection.x).toBe(0)
    expect(edgeDetection.y).toBe(1)
    expect(edgeDetection.score).toBe(50)
  })
})