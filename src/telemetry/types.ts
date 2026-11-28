/** Shared wire contract for the future C++ gateway; all units are explicit. */
export interface VehicleSnapshot {
  sequence: number
  sampledAt: string
  valid: boolean
  speedKmh: number
  engineRpm: number
  gear: 'N' | 'R' | number
  fuelPercent: number
  coolantCelsius: number
  lights: { leftIndicator: boolean; rightIndicator: boolean; highBeam: boolean }
  parkingBrake: boolean
  cruiseControl: { active: boolean; targetKmh: number }
}

export interface TelemetrySource {
  start(): void
  subscribe(listener: (snapshot: VehicleSnapshot) => void): () => void
  stop(): void
}

export type Scenario = 'idle' | 'departure' | 'cruise'
export const scenarios: Record<Scenario, string> = {
  idle: '停车怠速', departure: '起步换挡', cruise: '高速巡航',
}
