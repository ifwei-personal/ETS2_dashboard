import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMockFrame, MockTelemetrySource } from '../../src/telemetry/MockTelemetrySource'

describe('Mock telemetry', () => {
  afterEach(() => vi.useRealTimers())
  it('treats parked zero speed as valid and provides an idling engine', () => {
    const frame = createMockFrame('idle', 3, 42, '2026-11-28T03:00:00.000Z')
    expect(frame).toMatchObject({ speedKmh: 0, valid: true, gear: 'N', sequence: 42, parkingBrake: true })
    expect(frame.engineRpm).toBeGreaterThan(590)
  })
  it('raises speed and drops rpm during a departure upshift', () => {
    const before = createMockFrame('departure', 3, 1, '')
    const after = createMockFrame('departure', 3.2, 2, '')
    expect(after.speedKmh).toBeGreaterThan(before.speedKmh)
    expect(after.gear).toBeGreaterThan(before.gear as number)
    expect(after.engineRpm).toBeLessThan(before.engineRpm)
    expect(createMockFrame('departure', 0, 1, '').speedKmh).toBe(0)
    expect(createMockFrame('departure', 68, 1, '').speedKmh).toBe(0)
    expect(createMockFrame('departure', 0, 1, '').lights.leftIndicator).toBe(true)
    expect(createMockFrame('departure', .6, 1, '').lights.leftIndicator).toBe(false)
  })
  it('holds cruise near 85 km/h and enables cruise and high beam', () => {
    for (let t = 0; t < 60; t++) {
      const frame = createMockFrame('cruise', t, t, '')
      expect(frame.speedKmh).toBeGreaterThan(82)
      expect(frame.speedKmh).toBeLessThan(88)
      expect(frame.gear).toBe(12)
      expect(frame.lights.highBeam).toBe(true)
      expect(frame.cruiseControl.active).toBe(true)
    }
  })
  it('pushes at 10 Hz, pauses, resumes and unsubscribes without duplicate timers', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] })
    const source = new MockTelemetrySource()
    const listener = vi.fn()
    const unsubscribe = source.subscribe(listener)
    source.start(); source.start()
    vi.advanceTimersByTime(1000)
    expect(listener).toHaveBeenCalledTimes(10)
    expect(listener.mock.lastCall![0].sequence).toBe(10)
    source.paused = true
    vi.advanceTimersByTime(2000)
    expect(listener).toHaveBeenCalledTimes(10)
    source.paused = false
    vi.advanceTimersByTime(100)
    expect(listener.mock.lastCall![0].sequence).toBe(11)
    unsubscribe(); vi.advanceTimersByTime(100)
    expect(listener).toHaveBeenCalledTimes(11)
    source.stop(); expect(vi.getTimerCount()).toBe(0)
  })
})
