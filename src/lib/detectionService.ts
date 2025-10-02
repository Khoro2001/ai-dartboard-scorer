// Detection service wrapper
import { DartDetection } from './dart-detection-pc'
import { createDartDetectionServicePC } from './dart-detection-pc'

export interface DetectionService {
  detectDarts(imageElement: HTMLImageElement | HTMLCanvasElement): Promise<DartDetection[]>
  initialize(): Promise<boolean>
}

class DetectionServiceImpl implements DetectionService {
  private service = createDartDetectionServicePC()

  async initialize(): Promise<boolean> {
    console.log('DEBUG: DetectionService - initializing')
    const result = await this.service.initialize()
    console.log('DEBUG: DetectionService - initialized:', result)
    return result
  }

  async detectDarts(imageElement: HTMLImageElement | HTMLCanvasElement): Promise<DartDetection[]> {
    console.log('DEBUG: DetectionService - detecting darts')
    const result = await this.service.detectDarts(imageElement)
    console.log('DEBUG: DetectionService - detection result:', result.detections)
    return result.detections
  }
}

export const detectionService = new DetectionServiceImpl()