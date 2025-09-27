'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  TrendingUp, 
  Target, 
  Zap, 
  Award,
  Trophy,
  User,
  Calendar,
  BarChart3,
  Trash2
} from 'lucide-react'

interface PlayerStats {
  id: string
  name: string
  avatar?: string
  totalGames: number
  totalThrows: number
  averageScore: number
  highestScore: number
  accuracy: number
  winRate: number
  recentPerformance: number[]
  favoriteSegment: string
  lastPlayed: string
}

interface PlayerStatisticsProps {
  players: PlayerStats[]
  onDeletePlayer?: (playerId: string) => void
  className?: string
}

export function PlayerStatistics({ players, onDeletePlayer, className }: PlayerStatisticsProps) {
  const getPerformanceColor = (performance: number) => {
    if (performance >= 80) return 'text-green-400'
    if (performance >= 60) return 'text-yellow-400'
    if (performance >= 40) return 'text-orange-400'
    return 'text-red-400'
  }

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 90) return 'bg-green-500'
    if (accuracy >= 70) return 'bg-yellow-500'
    if (accuracy >= 50) return 'bg-orange-500'
    return 'bg-red-500'
  }

  const getWinRateColor = (winRate: number) => {
    if (winRate >= 70) return 'bg-green-500'
    if (winRate >= 50) return 'bg-yellow-500'
    if (winRate >= 30) return 'bg-orange-500'
    return 'bg-red-500'
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {players.map((player) => (
        <Card key={player.id} className="bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700 hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 border-2 border-slate-600">
                  <AvatarFallback className="bg-slate-700 text-white text-lg">
                    {player.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-xl font-bold">{player.name}</h3>
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Calendar className="h-4 w-4" />
                    <span>Last played: {player.lastPlayed}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {player.winRate >= 70 && (
                  <Badge className="bg-gradient-to-r from-yellow-600 to-yellow-500 text-white">
                    <Trophy className="h-3 w-3 mr-1" />
                    Champion
                  </Badge>
                )}
                {onDeletePlayer && (
                  <button
                    onClick={() => onDeletePlayer(player.id)}
                    className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                    title="Delete player"
                  >
                    <Trash2 className="h-4 w-4 text-red-400 hover:text-red-300" />
                  </button>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="text-2xl font-bold text-blue-400">{player.totalGames}</div>
                <div className="text-xs text-slate-400">Games</div>
              </div>
              <div className="text-center p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="text-2xl font-bold text-green-400">{player.totalThrows}</div>
                <div className="text-xs text-slate-400">Throws</div>
              </div>
              <div className="text-center p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="text-2xl font-bold text-purple-400">{player.averageScore.toFixed(1)}</div>
                <div className="text-xs text-slate-400">Average</div>
              </div>
              <div className="text-center p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="text-2xl font-bold text-yellow-400">{player.highestScore}</div>
                <div className="text-xs text-slate-400">Highest</div>
              </div>
            </div>

            {/* Performance Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-slate-300">Accuracy</span>
                    <span className={`text-sm font-bold ${getPerformanceColor(player.accuracy)}`}>
                      {player.accuracy.toFixed(1)}%
                    </span>
                  </div>
                  <Progress 
                    value={player.accuracy} 
                    className="h-3 bg-slate-700"
                  />
                  <div className="flex justify-between text-xs text-slate-400 mt-1">
                    <span>Precision</span>
                    <span>{player.accuracy >= 90 ? 'Excellent' : player.accuracy >= 70 ? 'Good' : 'Needs Work'}</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-slate-300">Win Rate</span>
                    <span className={`text-sm font-bold ${getPerformanceColor(player.winRate)}`}>
                      {player.winRate.toFixed(1)}%
                    </span>
                  </div>
                  <Progress 
                    value={player.winRate} 
                    className="h-3 bg-slate-700"
                  />
                  <div className="flex justify-between text-xs text-slate-400 mt-1">
                    <span>Victories</span>
                    <span>{player.winRate >= 70 ? 'Dominant' : player.winRate >= 50 ? 'Competitive' : 'Developing'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-5 w-5 text-green-400" />
                    <span className="text-sm font-medium text-slate-300">Favorite Segment</span>
                  </div>
                  <div className="text-center">
                    <Badge className="bg-green-600 text-white text-lg px-4 py-2">
                      {player.favoriteSegment}
                    </Badge>
                  </div>
                </div>

                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="h-5 w-5 text-blue-400" />
                    <span className="text-sm font-medium text-slate-300">Recent Form</span>
                  </div>
                  <div className="flex justify-center gap-1">
                    {player.recentPerformance.slice(-5).map((performance, index) => (
                      <div
                        key={index}
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          performance >= 80 ? 'bg-green-600' :
                          performance >= 60 ? 'bg-yellow-600' :
                          performance >= 40 ? 'bg-orange-600' : 'bg-red-600'
                        }`}
                      >
                        {performance >= 80 ? 'A' : performance >= 60 ? 'B' : performance >= 40 ? 'C' : 'D'}
                      </div>
                    ))}
                  </div>
                  <div className="text-center text-xs text-slate-400 mt-2">
                    Last 5 games
                  </div>
                </div>
              </div>
            </div>

            {/* Achievement Badges */}
            <div>
              <h4 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                <Award className="h-4 w-4 text-yellow-400" />
                Achievements
              </h4>
              <div className="flex flex-wrap gap-2">
                {player.accuracy >= 90 && (
                  <Badge className="bg-blue-600 text-white">
                    <Zap className="h-3 w-3 mr-1" />
                    Sharpshooter
                  </Badge>
                )}
                {player.winRate >= 70 && (
                  <Badge className="bg-yellow-600 text-white">
                    <Trophy className="h-3 w-3 mr-1" />
                    Champion
                  </Badge>
                )}
                {player.totalGames >= 50 && (
                  <Badge className="bg-purple-600 text-white">
                    <BarChart3 className="h-3 w-3 mr-1" />
                    Veteran
                  </Badge>
                )}
                {player.highestScore >= 100 && (
                  <Badge className="bg-green-600 text-white">
                    <Target className="h-3 w-3 mr-1" />
                    High Scorer
                  </Badge>
                )}
                {player.recentPerformance.slice(-3).every(p => p >= 70) && (
                  <Badge className="bg-orange-600 text-white">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Hot Streak
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}