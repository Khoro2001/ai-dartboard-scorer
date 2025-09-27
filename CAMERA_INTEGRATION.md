# AI Dart Scorer - Camera Integration

This document explains how to integrate the Flask camera streaming system with the AI Dart Scorer for Raspberry Pi.

## Overview

The camera integration provides:
- Live camera feed from Raspberry Pi camera
- Real-time dart detection using computer vision
- Image capture functionality
- Flask-based API for camera control

## Components

### 1. Camera Service (`src/lib/camera-service.ts`)
- Interface for camera operations
- Supports both real Picamera2 and mock mode
- Frame capture and continuous streaming

### 2. Dart Detection Service (`src/lib/dart-detection-service.ts`)
- Integrates camera with dart detection
- Real-time and manual detection modes
- Callback-based detection results

### 3. Flask Camera Server (`camera_server.py`)
- Standalone Flask application for camera streaming
- Picamera2 integration with fallback mock mode
- RESTful API endpoints

### 4. Frontend Integration (`src/app/page.tsx`)
- Updated UI with camera controls
- Status indicators and real-time feedback
- Capture and detection functionality

## Setup Instructions

### 1. Install Dependencies

```bash
# For Raspberry Pi
sudo apt-get update
sudo apt-get install python3-pip
pip3 install flask opencv-python picamera2 numpy

# For development (if needed)
npm install
```

### 2. Configure Camera

```bash
# Create dataset directory
mkdir -p /home/pi/dataset
chmod 755 /home/pi/dataset
```

### 3. Start Camera Server

```bash
# Development mode (with mock camera)
python3 camera_server.py

# Production mode (with real camera)
sudo python3 camera_server.py
```

### 4. Access Camera Feed

Open your browser and navigate to:
- `http://localhost:5000` - Camera feed interface
- `http://localhost:3000` - Main dart scoring application

## API Endpoints

### Camera Control
- `POST /api/camera/control` - Control camera (start/stop/test)
- `GET /api/camera/stream` - Stream information
- `POST /api/camera/capture` - Capture image

### Health Check
- `GET /api/health` - System health status

## Frontend Features

### Camera Controls
- **Start/Stop Camera**: Toggle camera on/off
- **Capture Frame**: Save current frame to dataset
- **Real-time Status**: Live camera and detection status

### Detection Modes
- **Manual Detection**: Click to detect darts
- **Automatic Detection**: Continuous detection every 2 seconds
- **Status Indicators**: Visual feedback for system state

### Status Panel
- Camera status (idle/starting/active/error)
- Detection status (active/inactive)
- Last detection time
- Total darts detected

## Usage Examples

### Starting the Camera

```typescript
// In your React component
const startCamera = async () => {
  setCameraStatus('starting');
  
  try {
    const success = await dartDetectionService.startDetection();
    if (success) {
      setIsCameraActive(true);
      setCameraStatus('active');
    }
  } catch (error) {
    setCameraStatus('error');
  }
};
```

### Capturing a Frame

```typescript
const captureFrame = async () => {
  const filename = `dart_capture_${Date.now()}.jpg`;
  const path = await dartDetectionService.captureFrame(filename, true);
  
  if (path) {
    toast({
      title: "📸 Image Captured",
      description: `Frame saved to: ${path}`
    });
  }
};
```

### Real-time Detection

```typescript
// Set up detection callback
dartDetectionService.setDetectionCallback((result) => {
  if (result.darts.length > 0) {
    // Process detected darts
    result.darts.forEach(dart => {
      console.log(`Dart detected: ${dart.score} points`);
    });
  }
});
```

## Troubleshooting

### Camera Not Detected

1. Check if Picamera2 is installed:
   ```bash
   python3 -c "import picamera2; print('Picamera2 available')"
   ```

2. Verify camera connection:
   ```bash
   libcamera-still --list-cameras
   ```

3. Test camera capture:
   ```bash
   libcamera-still -o test.jpg
   ```

### Permission Issues

1. Add user to video group:
   ```bash
   sudo usermod -a -G video $USER
   ```

2. Restart or log out and back in.

### Flask Server Issues

1. Check if port 5000 is available:
   ```bash
   netstat -tulpn | grep :5000
   ```

2. Run with different port:
   ```bash
   python3 camera_server.py --port 5001
   ```

## Mock Mode

When Picamera2 is not available, the system runs in mock mode:

- Simulated camera frames
- Test patterns for detection
- API endpoints still functional
- Perfect for development and testing

## Production Deployment

### System Service

Create a systemd service for automatic startup:

```ini
# /etc/systemd/system/dart-camera.service
[Unit]
Description=AI Dart Scorer Camera Service
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/my-project
ExecStart=/usr/bin/python3 camera_server.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable dart-camera
sudo systemctl start dart-camera
```

### Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name dart-scorer.local;

    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Performance Optimization

### Camera Settings

```python
# In camera_server.py
config = camera.create_preview_configuration(
    main={"size": (1280, 720), "format": "RGB888"},
    transform=Transform(hflip=1, vflip=1),
    controls={"NoiseReductionMode": 1}
)
```

### Detection Optimization

- Reduce resolution for faster processing
- Adjust detection intervals
- Use hardware acceleration if available

## Security Considerations

- Camera feed is local only (localhost)
- No cloud processing
- Images stored locally
- Basic authentication can be added if needed

## Future Enhancements

1. **Multiple Camera Support**: Add support for additional cameras
2. **Advanced Detection**: Improve dart detection algorithms
3. **WebRTC Integration**: Real-time streaming with lower latency
4. **Mobile App**: Companion mobile application
5. **Cloud Integration**: Optional cloud backup and analytics

## Support

For issues and feature requests:
1. Check the troubleshooting section
2. Review system logs
3. Test with mock mode first
4. Verify camera permissions