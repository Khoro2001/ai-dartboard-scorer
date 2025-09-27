export interface GameState {
  id: string
  mode: '501' | '301' | 'Cricket'
  status: 'active' | 'completed' | 'stopped'
  players: PlayerState[]
  currentPlayerIndex: number
  currentTurn: TurnState
  startedAt: Date
  endedAt?: Date
}

export interface PlayerState {
  id: string
  name: string
  score: number
  cricketHits?: CricketHits
  isEliminated?: boolean
  position?: number
}

export interface CricketHits {
  [key: number]: number // 15-20 and 25 (bullseye)
}

export interface TurnState {
  playerId: string
  throws: DartThrow[]
  isComplete: boolean
}

export interface DartThrow {
  x: number
  y: number
  score: number
  multiplier: number
  segment: string
  timestamp: Date
}

export class GameEngine {
  private state: GameState

  constructor(gameId: string, mode: '501' | '301' | 'Cricket', playerNames: string[]) {
    this.state = {
      id: gameId,
      mode,
      status: 'active',
      players: playerNames.map((name, index) => ({
        id: `player-${index}`,
        name,
        score: mode === '501' ? 501 : mode === '301' ? 301 : 0,
        cricketHits: mode === 'Cricket' ? this.initializeCricketHits() : undefined
      })),
      currentPlayerIndex: 0,
      currentTurn: {
        playerId: `player-0`,
        throws: [],
        isComplete: false
      },
      startedAt: new Date()
    }
  }

  private initializeCricketHits(): CricketHits {
    const hits: CricketHits = {}
    ;[15, 16, 17, 18, 19, 20, 25].forEach(num => {
      hits[num] = 0
    })
    return hits
  }

  public getState(): GameState {
    return { ...this.state }
  }

  public addThrow(throwData: DartThrow): { success: boolean; message: string; gameOver?: boolean; winner?: string } {
    if (this.state.status !== 'active') {
      return { success: false, message: 'Game is not active' }
    }

    const currentPlayer = this.state.players[this.state.currentPlayerIndex]
    
    if (throwData.playerId !== currentPlayer.id) {
      return { success: false, message: 'Not your turn' }
    }

    // Add throw to current turn
    this.state.currentTurn.throws.push(throwData)

    // Process the throw based on game mode
    const result = this.processThrow(throwData, currentPlayer)

    // Check if turn is complete (3 throws or game-specific conditions)
    if (this.state.currentTurn.throws.length >= 3 || result.turnComplete) {
      this.completeTurn()
    }

    return result
  }

  private processThrow(throwData: DartThrow, player: PlayerState): { success: boolean; message: string; turnComplete?: boolean; gameOver?: boolean; winner?: string } {
    switch (this.state.mode) {
      case '501':
      case '301':
        return this.process501Throw(throwData, player)
      case 'Cricket':
        return this.processCricketThrow(throwData, player)
      default:
        return { success: false, message: 'Invalid game mode' }
    }
  }

  private process501Throw(throwData: DartThrow, player: PlayerState): { success: boolean; message: string; turnComplete?: boolean; gameOver?: boolean; winner?: string } {
    const newScore = player.score - throwData.score
    
    // Check for bust (going below 0 or to 1)
    if (newScore < 0 || (newScore === 1 && this.state.currentTurn.throws.length === 3)) {
      return { success: false, message: 'Bust! Score reset.', turnComplete: true }
    }
    
    // Check for win (exactly 0)
    if (newScore === 0) {
      player.score = 0
      this.state.status = 'completed'
      this.state.endedAt = new Date()
      player.position = 1
      return { 
        success: true, 
        message: `${player.name} wins!`, 
        gameOver: true, 
        winner: player.name 
      }
    }
    
    player.score = newScore
    return { 
      success: true, 
      message: `Score: ${newScore}`, 
      turnComplete: this.state.currentTurn.throws.length >= 3 
    }
  }

  private processCricketThrow(throwData: DartThrow, player: PlayerState): { success: boolean; message: string; turnComplete?: boolean; gameOver?: boolean; winner?: string } {
    if (!player.cricketHits) {
      return { success: false, message: 'Cricket hits not initialized' }
    }

    const baseScore = Math.floor(throwData.score / throwData.multiplier)
    
    // Check if it's a valid cricket number
    if ([15, 16, 17, 18, 19, 20, 25].includes(baseScore)) {
      const hitsToAdd = throwData.multiplier
      player.cricketHits[baseScore] = Math.min(player.cricketHits[baseScore] + hitsToAdd, 3)
      
      // Check if player has closed all numbers
      const allClosed = Object.entries(player.cricketHits).every(([num, hits]) => 
        parseInt(num) === 25 ? hits >= 1 : hits >= 3
      )
      
      if (allClosed) {
        this.state.status = 'completed'
        this.state.endedAt = new Date()
        player.position = 1
        return { 
          success: true, 
          message: `${player.name} wins! All numbers closed.`, 
          gameOver: true, 
          winner: player.name 
        }
      }
      
      return { 
        success: true, 
        message: `${baseScore}: ${player.cricketHits[baseScore]}/3 hits`,
        turnComplete: this.state.currentTurn.throws.length >= 3 
      }
    }
    
    return { 
      success: true, 
      message: 'Not a cricket number',
      turnComplete: this.state.currentTurn.throws.length >= 3 
    }
  }

  private completeTurn(): void {
    this.state.currentTurn.isComplete = true
    
    // Move to next player
    this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % this.state.players.length
    
    // Start new turn
    this.state.currentTurn = {
      playerId: this.state.players[this.state.currentPlayerIndex].id,
      throws: [],
      isComplete: false
    }
  }

  public nextPlayer(): void {
    if (this.state.currentTurn.throws.length > 0 && !this.state.currentTurn.isComplete) {
      // Complete current turn with remaining throws as 0
      while (this.state.currentTurn.throws.length < 3) {
        this.state.currentTurn.throws.push({
          x: 0,
          y: 0,
          score: 0,
          multiplier: 1,
          segment: 'M',
          timestamp: new Date()
        })
      }
      this.completeTurn()
    }
  }

  public stopGame(): void {
    this.state.status = 'stopped'
    this.state.endedAt = new Date()
  }

  public resetGame(): void {
    this.state.status = 'active'
    this.state.endedAt = undefined
    this.state.players.forEach(player => {
      player.score = this.state.mode === '501' ? 501 : this.state.mode === '301' ? 301 : 0
      if (player.cricketHits) {
        Object.keys(player.cricketHits).forEach(key => {
          player.cricketHits![parseInt(key)] = 0
        })
      }
      player.position = undefined
    })
    this.state.currentPlayerIndex = 0
    this.state.currentTurn = {
      playerId: this.state.players[0].id,
      throws: [],
      isComplete: false
    }
  }

  public getCurrentPlayer(): PlayerState {
    return this.state.players[this.state.currentPlayerIndex]
  }

  public getGameSummary(): any {
    return {
      id: this.state.id,
      mode: this.state.mode,
      status: this.state.status,
      players: this.state.players.map(p => ({
        id: p.id,
        name: p.name,
        score: p.score,
        cricketHits: p.cricketHits,
        position: p.position
      })),
      currentPlayer: this.getCurrentPlayer().name,
      currentTurn: this.state.currentTurn,
      startedAt: this.state.startedAt,
      endedAt: this.state.endedAt
    }
  }
}