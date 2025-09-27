# AI Dart Scoring System

An intelligent dart scoring system based on Next.js and TypeScript, using computer vision and AI technology to achieve real-time dart detection and scoring.

## Features

### 🎯 Core Features
- **Real-time Dart Detection**: Uses YOLOv8 model for dart position detection
- **Intelligent Scoring**: Automatically calculates dart scores, supports multiple game modes
- **PC Camera Integration**: Supports real-time capture from PC cameras
- **Game Modes**: Supports 501, 301, and Cricket game modes

### ⚡ Lightweight Mode
- **Auto-detection**: Automatically enables lightweight mode in Raspberry Pi browsers
- **Performance Optimization**: Reduces detection frequency and UI complexity, suitable for low-power devices
- **Manual Toggle**: Can manually switch between lightweight/full power mode in page header and settings page
- **Smart Adaptation**: Automatically adjusts detection parameters and rendering quality based on device performance

### 🎨 User Interface
- **Modern Design**: Dark theme, gradient backgrounds, professional appearance
- **Responsive Layout**: Adapts to desktop, tablet, and mobile devices
- **Real-time Feedback**: Instant display of detection results and scores
- **Visual Dartboard**: Interactive dartboard drawn with Canvas

### 📊 Data Management
- **Player Management**: Add, search, and manage players
- **Game History**: Record and view historical game data
- **Statistical Analysis**: Player performance statistics and analysis
- **Real-time Leaderboard**: Real-time ranking display during games

## Technology Stack

### Frontend
- **Framework**: Next.js 15 + TypeScript
- **UI Components**: shadcn/ui + Tailwind CSS
- **State Management**: React Hooks
- **Icons**: Lucide React

### Backend
- **API**: Next.js API Routes
- **Database**: Prisma + SQLite
- **Real-time Communication**: Socket.io

### AI/Computer Vision
- **Detection Model**: YOLOv8 (Simulated implementation)
- **Image Processing**: Canvas API
- **Camera Service**: WebRTC API

## Quick Start

### Environment Requirements
- Node.js 18+
- Modern browser (Chrome, Firefox, Edge)
- Camera permissions

### Installation and Running

1. **Clone the project**
```bash
git clone <repository-url>
cd ai-dart-scoring-system
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up database**
```bash
npm run db:push
```

4. **Start development server**
```bash
npm run dev
```

5. **Access the application**
Open browser and visit `http://localhost:3000`

## Usage Guide

### 1. Add Players
1. Click the "Players" tab
2. Click the "Add Player" button
3. Enter player name and create

### 2. Start a Game
1. Click the "Start New Game" button
2. Select game mode (501/301/Cricket)
3. Select participating players
4. Click "Start Game"

### 3. Use Dart Scanner
1. In the "Dart Scanner" tab
2. Click "Start Scanning" to enable camera
3. Adjust camera angle to aim at dartboard
4. Click "Capture Frame" for detection
5. View detection results and scores

### 4. View Statistics
- View detailed player statistics in the "Players" tab
- View historical game records in the "Games" tab

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Main page
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── dart-scanner-pc.tsx
│   ├── dartboard-visualization.tsx
│   ├── real-time-score-display.tsx
│   ├── player-statistics.tsx
│   └── webcam-viewer.tsx
├── lib/                  # Core libraries
│   ├── db.ts             # Database connection
│   ├── webcam-service.ts  # Camera service
│   ├── dart-detection-pc.ts
│   ├── game-engine.ts
│   └── types.ts
└── hooks/                # React Hooks
```

## Game Mode Instructions

### 501 Game
- Each player starts with 501 points
- Throw darts to reduce score
- First player to reach exactly 0 points wins
- If score goes below 0 or to 1, it's a "bust" and the round scores are void

### 301 Game
- Rules same as 501, but starting score is 301 points
- Suitable for quick games

### Cricket Game
- Goal is to hit numbers 15-20 and bullseye (25)
- Each number needs to be hit 3 times to "close"
- First player to close all numbers with score not less than opponent wins

## Development Notes

### Code Standards
- Use ESLint for code checking
- Follow TypeScript strict type checking
- Use Prettier for code formatting

### Database Operations
```bash
# Push schema changes
npm run db:push

# Generate Prisma client
npm run db:generate

# Reset database
npm run db:reset
```

### Code Checking
```bash
# Run ESLint
npm run lint

# Build project
npm run build
```

## Troubleshooting

### Common Issues

1. **Camera cannot be accessed**
   - Ensure browser has camera permissions
   - Check if using HTTPS connection (except localhost)
   - Try using another browser

2. **Dart detection inaccurate**
   - Ensure sufficient lighting
   - Adjust camera angle and distance
   - Ensure dartboard is fully visible in frame

3. **Database errors**
   - Check SQLite file permissions
   - Re-run database migrations
   - View console error messages

### Performance Optimization
- Use modern browsers for best performance
- Close unnecessary browser tabs
- Ensure sufficient system memory

## Contribution Guide

1. Fork the project
2. Create a feature branch
3. Submit changes
4. Create a Pull Request

## License

MIT License

## Contact

For questions or suggestions, please contact us through GitHub Issues.