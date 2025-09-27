'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useLightweight } from '@/context/lightweight'
import { Zap, Monitor, Smartphone, Clock } from 'lucide-react'

export function TestLightweightToggle() {
  const { config, toggle, forceFullPower, forceLightweight } = useLightweight()
  const [lastToggleTime, setLastToggleTime] = useState<Date | null>(null)

  const handleToggle = () => {
    toggle()
    setLastToggleTime(new Date())
  }

  const handleForceFull = () => {
    forceFullPower()
    setLastToggleTime(new Date())
  }

  const handleForceLightweight = () => {
    forceLightweight()
    setLastToggleTime(new Date())
  }

  const getModeColor = () => {
    return config.enabled ? 'bg-green-500' : 'bg-blue-500'
  }

  const getModeText = () => {
    return config.enabled ? 'Lightweight Mode' : 'Full Power Mode'
  }

  return (
    <div className="space-y-6 p-6 bg-slate-900 min-h-screen">
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Zap className="h-5 w-5 text-yellow-400" />
            Lightweight Toggle Test
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge className={`${getModeColor()} text-white`}>
                {getModeText()}
              </Badge>
              {config.autoDetected && (
                <Badge className="bg-orange-500 text-white">
                  Auto-detected
                </Badge>
              )}
            </div>
            <div className="text-sm text-slate-400">
              {lastToggleTime && `Last toggle: ${lastToggleTime.toLocaleTimeString()}`}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button onClick={handleToggle} className="w-full">
              Toggle Mode
            </Button>
            <Button onClick={handleForceFull} variant="outline" className="w-full">
              Force Full Power
            </Button>
            <Button onClick={handleForceLightweight} variant="outline" className="w-full">
              Force Lightweight
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Configuration Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex justify-between">
              <span className="text-slate-400">Enabled:</span>
              <span className={`font-mono ${config.enabled ? 'text-green-400' : 'text-blue-400'}`}>
                {config.enabled ? 'true' : 'false'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Auto-detected:</span>
              <span className={`font-mono ${config.autoDetected ? 'text-orange-400' : 'text-slate-400'}`}>
                {config.autoDetected ? 'true' : 'false'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Frame Interval:</span>
              <span className="font-mono text-blue-400">
                {config.frameIntervalMs}ms
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Canvas Scale:</span>
              <span className="font-mono text-blue-400">
                {config.canvasScale}x
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Heavy UI Disabled:</span>
              <span className={`font-mono ${config.disableHeavyUI ? 'text-green-400' : 'text-red-400'}`}>
                {config.disableHeavyUI ? 'true' : 'false'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Small Model:</span>
              <span className={`font-mono ${config.smallModel ? 'text-green-400' : 'text-red-400'}`}>
                {config.smallModel ? 'true' : 'false'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Performance Impact</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-400" />
              <span className="text-slate-400">FPS:</span>
              <span className="font-mono text-blue-400">
                {Math.round(1000 / config.frameIntervalMs)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-green-400" />
              <span className="text-slate-400">Canvas Size:</span>
              <span className="font-mono text-green-400">
                {Math.round(config.canvasScale * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-purple-400" />
              <span className="text-slate-400">UI Complexity:</span>
              <span className={`font-mono ${config.disableHeavyUI ? 'text-green-400' : 'text-orange-400'}`}>
                {config.disableHeavyUI ? 'Low' : 'High'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Test Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${config.enabled ? 'bg-green-500' : 'bg-blue-500'}`} />
              <span className="text-slate-300">
                Toggle button should switch between modes
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${config.autoDetected ? 'bg-orange-500' : 'bg-gray-500'}`} />
              <span className="text-slate-300">
                Auto-detection should work on Raspberry Pi
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-slate-300">
                Configuration should update in real-time
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-slate-300">
                Settings should persist after page reload
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}