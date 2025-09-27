'use client'

export interface WebcamService {
  startCamera(): Promise<MediaStream | null>
  stopCamera(): void
  captureFrame(): HTMLCanvasElement | null
  isSupported(): boolean
}

class PCWebcamService implements WebcamService {
  private stream: MediaStream | null = null
  private videoElement: HTMLVideoElement | null = null

  constructor() {
    // Only access document in browser environment
    if (typeof document !== 'undefined') {
      this.videoElement = document.createElement('video')
      this.videoElement.autoplay = true
      this.videoElement.muted = true
      this.videoElement.playsInline = true
    }
  }

  isSupported(): boolean {
    // Only check in browser environment
    if (typeof navigator === 'undefined') {
      return false
    }
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  }

  async startCamera(): Promise<MediaStream | null> {
    if (!this.isSupported()) {
      throw new Error('WebRTC is not supported in this browser')
    }

    try {
      // Request access to the webcam
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'environment'
        },
        audio: false
      })

      if (this.videoElement) {
        this.videoElement.srcObject = this.stream
        // Wait for video to be ready
        await new Promise((resolve) => {
          this.videoElement!.onloadedmetadata = resolve
        })
      }

      return this.stream
    } catch (error) {
      console.error('Error accessing webcam:', error)
      throw new Error('Failed to access webcam. Please ensure you have granted camera permissions.')
    }
  }

  stopCamera(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop())
      this.stream = null
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null
    }
  }

  captureFrame(): HTMLCanvasElement | null {
    if (!this.videoElement || this.videoElement.readyState < 2) {
      return null
    }

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    
    if (!context) {
      return null
    }

    // Set canvas dimensions to match video
    canvas.width = this.videoElement.videoWidth
    canvas.height = this.videoElement.videoHeight

    // Draw the current video frame to canvas
    context.drawImage(this.videoElement, 0, 0, canvas.width, canvas.height)

    return canvas
  }

  getVideoElement(): HTMLVideoElement | null {
    return this.videoElement
  }
}

// Factory function to create webcam service
export function createWebcamService(): WebcamService {
  return new PCWebcamService()
}

// Hook for React components
export function useWebcam() {
  const webcamService = createWebcamService()
  
  return {
    startCamera: () => webcamService.startCamera(),
    stopCamera: () => webcamService.stopCamera(),
    captureFrame: () => webcamService.captureFrame(),
    isSupported: () => webcamService.isSupported(),
    getVideoElement: () => webcamService.getVideoElement()
  }
}