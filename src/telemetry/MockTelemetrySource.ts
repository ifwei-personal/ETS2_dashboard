import type { Scenario, TelemetrySource, VehicleSnapshot } from './types'

export function createMockFrame(scenario: Scenario, seconds: number, sequence: number, sampledAt: string): VehicleSnapshot {
  const t = Math.max(0, seconds)
  let speed = 0
  let rpm = 620 + 16 * Math.sin(t * 1.5)
  let gear: VehicleSnapshot['gear'] = 'N'
  if (scenario === 'departure') {
    // 36 s acceleration, 12 s hold, 20 s deceleration; no speed jump at the loop boundary.
    const phase = t % 68
    speed = phase < 36 ? phase * 2.25 : phase < 48 ? 81 : Math.max(0, 81 * (1 - (phase - 48) / 20))
    gear = speed < 0.5 ? 'N' : Math.min(12, 1 + Math.floor(speed / 7))
    rpm = gear === 'N' ? 620 : 820 + (speed % 7) * 100
  } else if (scenario === 'cruise') {
    speed = 85 + 1.8 * Math.sin(t / 6) + 0.4 * Math.sin(t / 2)
    rpm = 1190 + (speed - 85) * 18
    gear = 12
  }
  const blink = Math.floor(t * 2) % 2 === 0
  return {
    sequence, sampledAt, valid: true, speedKmh: speed, engineRpm: rpm, gear,
    fuelPercent: Math.max(0, 78 - t / 3600),
    coolantCelsius: scenario === 'idle' ? 72 + Math.sin(t / 10) : 84 + 2 * Math.sin(t / 20),
    lights: {
      leftIndicator: scenario === 'departure' && t % 68 < 8 && blink,
      rightIndicator: scenario === 'cruise' && t % 30 >= 20 && t % 30 < 26 && blink,
      highBeam: scenario === 'cruise',
    },
    parkingBrake: scenario === 'idle',
    cruiseControl: { active: scenario === 'cruise', targetKmh: scenario === 'cruise' ? 85 : 0 },
  }
}

export class MockTelemetrySource implements TelemetrySource {
  private listeners = new Set<(frame: VehicleSnapshot) => void>()
  private timer: ReturnType<typeof setInterval> | undefined
  private sequence = 0
  private elapsed = 0
  private lastTick = 0
  private scenario: Scenario = 'idle'
  paused = false

  subscribe(listener: (frame: VehicleSnapshot) => void) {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  start() {
    if (this.timer !== undefined) return
    this.lastTick = performance.now()
    this.timer = setInterval(() => {
      const now = performance.now()
      const delta = (now - this.lastTick) / 1000
      this.lastTick = now
      if (this.paused) return
      this.elapsed += delta
      const frame = createMockFrame(this.scenario, this.elapsed, ++this.sequence, new Date().toISOString())
      this.listeners.forEach(listener => listener(frame))
    }, 100)
  }

  setScenario(scenario: Scenario) { this.scenario = scenario; this.elapsed = 0 }
  stop() { clearInterval(this.timer); this.timer = undefined }
  reset() { this.stop(); this.sequence = 0; this.elapsed = 0 }
}
