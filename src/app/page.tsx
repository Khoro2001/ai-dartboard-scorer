'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useToast } from '@/hooks/use-toast'
import { DartScannerPC } from '@/components/dart-scanner-pc'
import { DartDetection } from '@/lib/dart-detection-pc'
import { DartboardVisualization } from '@/components/dartboard-visualization'
import { RealTimeScoreDisplay } from '@/components/real-time-score-display'
import { PlayerStatistics } from '@/components/player-statistics'
import { LightweightToggle } from '@/components/lightweight-toggle'
import { 
  Camera, 
  Users, 
  Gamepad2, 
  Trophy, 
  Settings, 
  Monitor, 
  Smartphone,
  Target,
  Zap,
  Clock,
  TrendingUp,
  Award,
  Play,
  Pause,
  BarChart3,
  User,
  Plus,
  Search,
  Trash2,
  Circle,
  CircleDot,
  RotateCcw
} from 'lucide-react'

interface Player {
  id: string
  name: string
  avatar?: string
  createdAt: string
  updatedAt: string
  _count: {
    games: number
    throws: number
  }
}

interface Game {
  id: string
  mode: string
  status: string
  startedAt: string
  endedAt?: string
  isPaused?: boolean
  currentPlayerId?: string
  players: Array<{
    player: Player
    finalScore: number
    position?: number
    isActive: boolean
  }>
  throws: Array<{
    id: string
    playerId: string
    player: Player
    x: number
    y: number
    score: number
    multiplier: number
    segment: string
    timestamp: string
  }>
  _count: {
    throws: number
    players: number
  }
}

export default function DartScoringSystem() {
  const [selectedPlayers, setSelectedPlayers] = useState<Player[]>([])
  const [gameMode, setGameMode] = useState<'501' | '301' | 'Cricket'>('501')
  const [currentGame, setCurrentGame] = useState<Game | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [players, setPlayers] = useState<Player[]>([])
  const [games, setGames] = useState<Game[]>([])
  const [newPlayerName, setNewPlayerName] = useState('')
  const [isAddPlayerOpen, setIsAddPlayerOpen] = useState(false)
  const [isStartGameOpen, setIsStartGameOpen] = useState(false)
  const [detectionResults, setDetectionResults] = useState<DartDetection[]>([])
  const [activeTab, setActiveTab] = useState<'scanner' | 'players' | 'games' | 'settings'>('scanner')
  const [isDartboardDetected, setIsDartboardDetected] = useState(false)
  const [isWebcamReady, setIsWebcamReady] = useState(false)
  const [isLiveFeedActive, setIsLiveFeedActive] = useState(false)
  
  const { toast } = useToast()

  // Fetch players and games on mount
  useEffect(() => {
    fetchPlayers()
    fetchGames()
  }, [])

  const fetchPlayers = async () => {
    try {
      const response = await fetch('/api/players')
      if (response.ok) {
        const data = await response.json()
        setPlayers(data)
      }
    } catch (error) {
      console.error('Error fetching players:', error)
    }
  }

  const fetchGames = async () => {
    try {
      const response = await fetch('/api/games')
      if (response.ok) {
        const data = await response.json()
        setGames(data)
      }
    } catch (error) {
      console.error('Error fetching games:', error)
    }
  }

  const createPlayer = async () => {
    if (!newPlayerName.trim()) return

    try {
      const response = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newPlayerName.trim() })
      })

      if (response.ok) {
        const newPlayer = await response.json()
        setPlayers(prev => [newPlayer, ...prev])
        setNewPlayerName('')
        setIsAddPlayerOpen(false)
        toast({
          title: "✅ Player Created",
          description: `${newPlayer.name} has been added to the system.`,
          className: "bg-gradient-to-r from-green-600 to-emerald-600 text-white border-0",
        })
      } else if (response.status === 409) {
        toast({
          title: "⚠️ Player Exists",
          description: "A player with this name already exists.",
          variant: "destructive",
          className: "bg-gradient-to-r from-orange-600 to-red-600 text-white border-0",
        })
      }
    } catch (error) {
      console.error('Error creating player:', error)
    }
  }

  const startNewGame = async () => {
    if (selectedPlayers.length === 0) {
      toast({
        title: "⚠️ No Players Selected",
        description: "Please select at least one player to start a game.",
        variant: "destructive",
        className: "bg-gradient-to-r from-orange-600 to-red-600 text-white border-0",
      })
      return
    }

    if (!isWebcamReady) {
      toast({
        title: "⚠️ Camera Not Ready",
        description: "Please ensure the live feed is working before starting a game.",
        variant: "destructive",
        className: "bg-gradient-to-r from-orange-600 to-red-600 text-white border-0",
      })
      return
    }

    try {
      const response = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: gameMode,
          playerIds: selectedPlayers.map(p => p.id)
        })
      })

      if (response.ok) {
        const game = await response.json()
        setCurrentGame(game)
        setIsStartGameOpen(false)
        setActiveTab('scanner')
        toast({
          title: "🎮 Game Started",
          description: `${gameMode} game started with ${selectedPlayers.length} players.`,
          className: "bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0",
        })
      }
    } catch (error) {
      console.error('Error starting game:', error)
    }
  }

  const stopGame = async () => {
    if (!currentGame) return

    try {
      const response = await fetch(`/api/games/${currentGame.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'stopped', endedAt: new Date() })
      })

      if (response.ok) {
        const updatedGame = await response.json()
        setCurrentGame(null)
        fetchGames()
        toast({
          title: "⏹️ Game Stopped",
          description: "The game has been stopped and saved.",
          className: "bg-gradient-to-r from-orange-600 to-red-600 text-white border-0",
        })
      }
    } catch (error) {
      console.error('Error stopping game:', error)
    }
  }

  const pauseGame = async () => {
    if (!currentGame) return

    try {
      const response = await fetch(`/api/games/${currentGame.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pause' })
      })

      if (response.ok) {
        const updatedGame = await response.json()
        setCurrentGame(updatedGame)
        toast({
          title: "⏸️ Game Paused",
          description: "The game has been paused.",
          className: "bg-gradient-to-r from-yellow-600 to-orange-600 text-white border-0",
        })
      }
    } catch (error) {
      console.error('Error pausing game:', error)
    }
  }

  const resumeGame = async () => {
    if (!currentGame) return

    try {
      const response = await fetch(`/api/games/${currentGame.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resume' })
      })

      if (response.ok) {
        const updatedGame = await response.json()
        setCurrentGame(updatedGame)
        toast({
          title: "▶️ Game Resumed",
          description: "The game has been resumed.",
          className: "bg-gradient-to-r from-green-600 to-emerald-600 text-white border-0",
        })
      }
    } catch (error) {
      console.error('Error resuming game:', error)
    }
  }

  const nextTurn = async () => {
    if (!currentGame) return

    try {
      const response = await fetch(`/api/games/${currentGame.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'next-turn' })
      })

      if (response.ok) {
        const updatedGame = await response.json()
        setCurrentGame(updatedGame)
        toast({
          title: "🔄 Next Turn",
          description: "Turn changed to next player.",
          className: "bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0",
        })
      }
    } catch (error) {
      console.error('Error changing turn:', error)
    }
  }

  const deletePlayer = async (playerId: string) => {
    try {
      const response = await fetch(`/api/players?id=${playerId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setPlayers(prev => prev.filter(p => p.id !== playerId))
        setSelectedPlayers(prev => prev.filter(p => p.id !== playerId))
        toast({
          title: "🗑️ Player Deleted",
          description: "Player has been deleted successfully.",
          className: "bg-gradient-to-r from-red-600 to-pink-600 text-white border-0",
        })
      } else {
        const errorData = await response.json()
        toast({
          title: "⚠️ Delete Failed",
          description: errorData.error || "Failed to delete player.",
          variant: "destructive",
          className: "bg-gradient-to-r from-orange-600 to-red-600 text-white border-0",
        })
      }
    } catch (error) {
      console.error('Error deleting player:', error)
      toast({
        title: "⚠️ Delete Failed",
        description: "Failed to delete player.",
        variant: "destructive",
        className: "bg-gradient-to-r from-orange-600 to-red-600 text-white border-0",
      })
    }
  }

  const handleDetection = (detections: DartDetection[]) => {
    console.log('DEBUG: handleDetection called with detections:', detections)
    setDetectionResults(detections)

    // Simulate dartboard detection based on detection results
    const boardDetected = detections.length > 0
    console.log('DEBUG: boardDetected:', boardDetected)
    setIsDartboardDetected(boardDetected)

    if (detections.length > 0 && currentGame) {
      console.log('DEBUG: Saving detections to database for game:', currentGame.id)
      // Save detections to database
      detections.forEach(async (detection) => {
        const currentPlayer = currentGame.players.find(gp => gp.isActive)?.player
        if (!currentPlayer) {
          console.log('DEBUG: No current player found')
          return
        }

        console.log('DEBUG: Saving throw for player:', currentPlayer.name, 'detection:', detection)
        try {
          const response = await fetch('/api/throws', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              gameId: currentGame.id,
              playerId: currentPlayer.id,
              x: detection.x,
              y: detection.y,
              score: detection.score,
              multiplier: detection.multiplier,
              segment: detection.className
            })
          })
          console.log('DEBUG: Throw save response:', response.status)
        } catch (error) {
          console.error('Error saving throw:', error)
        }
      })

      // Show toast notification
      const totalScore = detections.reduce((sum, dart) => sum + dart.score, 0)
      console.log('DEBUG: Total score:', totalScore)
      toast({
        title: "🎯 Darts Detected!",
        description: `${detections.length} darts detected. Total score: ${totalScore}`,
        className: "bg-gradient-to-r from-green-600 to-emerald-600 text-white border-0",
      })
    } else {
      console.log('DEBUG: No detections or no current game')
    }
  }

  const filteredPlayers = players.filter(player =>
    player.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredGames = games.filter(game =>
    game.players.some(gp => 
      gp.player.name.toLowerCase().includes(searchTerm.toLowerCase())
    ) || game.mode.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl">
                <Target className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">AI Dart Scoring System</h1>
                <p className="text-slate-400">Intelligent dart detection and real-time scoring</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <LightweightToggle variant="outline" size="default" />
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-800 rounded-lg">
                <Monitor className="h-4 w-4 text-blue-400" />
                <span className="text-sm text-blue-400">PC Optimized</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-800 rounded-lg">
                <Zap className="h-4 w-4 text-green-400" />
                <span className="text-sm text-green-400">Real-time</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-800 rounded-lg">
                {isDartboardDetected ? (
                  <CircleDot className="h-4 w-4 text-green-400 animate-pulse" />
                ) : (
                  <Circle className="h-4 w-4 text-red-400" />
                )}
                <span className={`text-sm ${isDartboardDetected ? 'text-green-400' : 'text-red-400'}`}>
                  {isDartboardDetected ? 'Dartboard Detected' : 'No Dartboard'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tab Navigation */}
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="mb-8">
          <TabsList className="grid w-full grid-cols-4 bg-slate-800 border border-slate-700 p-1">
            <TabsTrigger 
              value="scanner" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300"
            >
              <Camera className="h-4 w-4 mr-2" />
              Dart Scanner
            </TabsTrigger>
            <TabsTrigger 
              value="players" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300"
            >
              <Users className="h-4 w-4 mr-2" />
              Players
            </TabsTrigger>
            <TabsTrigger 
              value="games" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300"
            >
              <Trophy className="h-4 w-4 mr-2" />
              Games
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300"
            >
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scanner" className="space-y-6">
            {/* Current Game Status */}
            {currentGame && (
              <Card className="bg-gradient-to-r from-blue-600 to-purple-600 border-0 shadow-2xl">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold mb-2 text-white">Current Game</h3>
                      <div className="flex items-center gap-4 text-blue-100">
                        <Badge className="bg-white/20 text-white">
                          {currentGame.mode}
                        </Badge>
                        <span>{currentGame.players.length} players</span>
                        <span>•</span>
                        <span>Started: {new Date(currentGame.startedAt).toLocaleTimeString()}</span>
                        {currentGame.isPaused && (
                          <>
                            <span>•</span>
                            <Badge className="bg-yellow-500/20 text-yellow-100">
                              Paused
                            </Badge>
                          </>
                        )}
                      </div>
                      {/* Current Player Indicator */}
                      <div className="mt-3 flex items-center gap-2">
                        <span className="text-blue-100 text-sm">Current Player:</span>
                        {currentGame.players.find(gp => gp.isActive) && (
                          <Badge className="bg-green-500/20 text-green-100 flex items-center gap-1">
                            <CircleDot className="h-3 w-3" />
                            {currentGame.players.find(gp => gp.isActive)?.player.name}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {currentGame.isPaused ? (
                        <Button
                          onClick={resumeGame}
                          variant="secondary"
                          className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Resume
                        </Button>
                      ) : (
                        <Button
                          onClick={pauseGame}
                          variant="secondary"
                          className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                        >
                          <Pause className="h-4 w-4 mr-2" />
                          Pause
                        </Button>
                      )}
                      <Button
                        onClick={nextTurn}
                        variant="secondary"
                        className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Next Turn
                      </Button>
                      <Button
                        onClick={stopGame}
                        variant="secondary"
                        className="bg-red-500/20 hover:bg-red-500/30 text-white border-red-500/30"
                      >
                        <Pause className="h-4 w-4 mr-2" />
                        Stop Game
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Main Scanner Layout */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Scanner Section */}
              <div className="xl:col-span-2">
                <DartScannerPC
                  onDetection={handleDetection}
                  onWebcamStatusChange={setIsWebcamReady}
                  className="w-full"
                />
              </div>

              {/* Side Panel */}
              <div className="space-y-6">
                {/* Dartboard Visualization */}
                <DartboardVisualization detections={detectionResults} />

                {/* Quick Actions */}
                {!currentGame && (
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardContent className="p-6 text-center">
                      <div className="mb-6">
                        <Gamepad2 className="h-16 w-16 mx-auto mb-4 text-blue-400" />
                        <h3 className="text-2xl font-bold mb-2 text-white">No Active Game</h3>
                        <p className="text-slate-400 mb-4">
                          Start a new game to begin tracking dart scores and see player statistics
                        </p>
                      </div>
                      <Dialog open={isStartGameOpen} onOpenChange={setIsStartGameOpen}>
                        <DialogTrigger asChild>
                          <Button className="w-full bg-blue-600 hover:bg-blue-700">
                            <Play className="h-4 w-4 mr-2" />
                            Start New Game
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-slate-800 border-slate-700">
                          <DialogHeader>
                            <DialogTitle className="text-white">Start New Game</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium text-slate-300">Game Mode</label>
                              <Select value={gameMode} onValueChange={(value: any) => setGameMode(value)}>
                                <SelectTrigger className="bg-slate-700 border-slate-600">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-slate-800 border-slate-700">
                                  <SelectItem value="501">501</SelectItem>
                                  <SelectItem value="301">301</SelectItem>
                                  <SelectItem value="Cricket">Cricket</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <label className="text-sm font-medium text-slate-300">Select Players</label>
                              <div className="space-y-2 mt-2 max-h-40 overflow-y-auto">
                                {filteredPlayers.map(player => (
                                  <label key={player.id} className="flex items-center space-x-2 p-2 rounded hover:bg-slate-700">
                                    <input
                                      type="checkbox"
                                      checked={selectedPlayers.some(p => p.id === player.id)}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          setSelectedPlayers(prev => [...prev, player])
                                        } else {
                                          setSelectedPlayers(prev => prev.filter(p => p.id !== player.id))
                                        }
                                      }}
                                      className="rounded border-slate-600"
                                    />
                                    <span className="text-white">{player.name}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                            
                            <Button onClick={startNewGame} className="w-full bg-blue-600 hover:bg-blue-700">
                              Start Game
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </CardContent>
                  </Card>
                )}

                {/* Player Score Boxes */}
                {currentGame && currentGame.players.length > 0 && (
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Players</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {currentGame.players.slice(0, 2).map((gamePlayer, index) => {
                        const isActive = gamePlayer.isActive;
                        const playerThrows = currentGame.throws.filter(t => t.playerId === gamePlayer.player.id);
                        const totalScore = playerThrows.reduce((sum, t) => sum + t.score, 0);
                        
                        return (
                          <div 
                            key={gamePlayer.player.id}
                            className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                              isActive 
                                ? 'border-green-500 bg-green-500/10 shadow-lg' 
                                : 'border-slate-600 bg-slate-700/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                                  isActive ? 'bg-green-500' : 'bg-slate-600'
                                }`}>
                                  {index + 1}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-white">
                                      {gamePlayer.player.name}
                                    </span>
                                    {isActive && (
                                      <Badge className="bg-green-500 text-white text-xs">
                                        Playing
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="text-sm text-slate-400">
                                    {playerThrows.length} throws
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-2xl font-bold text-white">
                                  {totalScore}
                                </div>
                                <div className="text-xs text-slate-400">
                                  points
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      
                      {currentGame.players.length > 2 && (
                        <div className="text-center text-slate-400 text-sm pt-2">
                          +{currentGame.players.length - 2} more players
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="players" className="space-y-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Players</h2>
              <Dialog open={isAddPlayerOpen} onOpenChange={setIsAddPlayerOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Player
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-800 border-slate-700">
                  <DialogHeader>
                    <DialogTitle className="text-white">Add New Player</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-slate-300">Player Name</label>
                      <Input
                        value={newPlayerName}
                        onChange={(e) => setNewPlayerName(e.target.value)}
                        placeholder="Enter player name"
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                    <Button onClick={createPlayer} className="w-full bg-blue-600 hover:bg-blue-700">
                      Create Player
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Search Bar */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search players..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            {/* Player Statistics */}
            <PlayerStatistics
              players={filteredPlayers.map(player => ({
                id: player.id,
                name: player.name,
                avatar: player.avatar,
                totalGames: player._count?.games || 0,
                totalThrows: player._count?.throws || 0,
                averageScore: 0, // Initialize to zero until actual throws are recorded
                highestScore: 0, // Initialize to zero until actual throws are recorded
                accuracy: 0, // Initialize to zero until actual throws are recorded
                winRate: 0, // Initialize to zero until actual games are completed
                recentPerformance: [0, 0, 0, 0, 0], // Initialize to zeros
                favoriteSegment: '20', // Default segment
                lastPlayed: 'Never' // Default until first game
              }))}
              onDeletePlayer={deletePlayer}
            />
          </TabsContent>

          <TabsContent value="games" className="space-y-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Game History</h2>
              <div className="flex items-center gap-2">
                <Badge className="bg-blue-600 text-white">
                  {filteredGames.length} games
                </Badge>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search games..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            {/* Games Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGames.map((game) => (
                <Card key={game.id} className="bg-slate-800/50 border-slate-700 hover:shadow-lg transition-all duration-300">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-white">
                      <div className="flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-yellow-400" />
                        {game.mode}
                      </div>
                      <Badge 
                        variant={game.status === 'active' ? 'default' : 'secondary'}
                        className={game.status === 'active' 
                          ? 'bg-green-600 text-white' 
                          : 'bg-slate-600 text-white'
                        }
                      >
                        {game.status}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-sm text-slate-400">
                      <span>{game.players.length} players</span>
                      <span>{game._count.throws} throws</span>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-slate-300">Players:</h4>
                      {game.players.slice(0, 3).map((gp, index) => (
                        <div key={gp.player.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="bg-slate-700 text-white text-xs">
                                {gp.player.name.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-white">{gp.player.name}</span>
                          </div>
                          <Badge className="bg-blue-600 text-white text-xs">
                            {gp.finalScore}
                          </Badge>
                        </div>
                      ))}
                      {game.players.length > 3 && (
                        <div className="text-xs text-slate-400">
                          +{game.players.length - 3} more players
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-700">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Started: {new Date(game.startedAt).toLocaleDateString()}</span>
                        {game.endedAt && (
                          <span>Ended: {new Date(game.endedAt).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>

                    <Button 
                      variant="outline" 
                      className="w-full border-slate-600 text-white hover:bg-slate-700"
                      onClick={() => {
                        setCurrentGame(game)
                        setActiveTab('scanner')
                      }}
                    >
                      View Details
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredGames.length === 0 && (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="p-12 text-center">
                  <Trophy className="h-16 w-16 mx-auto mb-4 text-slate-400" />
                  <h3 className="text-xl font-bold text-white mb-2">No Games Found</h3>
                  <p className="text-slate-400 mb-4">
                    Start playing to see your game history here
                  </p>
                  <Button 
                    onClick={() => setActiveTab('scanner')}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Start Playing
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Settings</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Lightweight Mode Settings */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Zap className="h-5 w-5 text-yellow-400" />
                    Lightweight Mode
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-slate-300">
                    Optimize performance for Raspberry Pi and low-power devices by reducing detection frequency and UI complexity.
                  </p>
                  <div className="space-y-2">
                    <LightweightToggle variant="default" size="lg" />
                  </div>
                </CardContent>
              </Card>

              {/* System Information */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Monitor className="h-5 w-5 text-blue-400" />
                    System Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Platform:</span>
                    <span className="text-white">Web Browser</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Detection:</span>
                    <span className="text-white">AI-Powered</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Storage:</span>
                    <span className="text-white">Local Database</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
