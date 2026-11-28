import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import type { TelemetrySource, VehicleSnapshot } from './types'

export type PowerState = 'self-test' | 'waiting' | 'live'
export const SELF_TEST_MS = 2400
export const STALE_MS = 1100
export const FIRST_FRAME_TIMEOUT_MS = 3000

/** Only this boundary subscribes to a source. Instrument components receive snapshots. */
export function useTelemetrySession(source: TelemetrySource) {
  const power = ref<PowerState>('self-test')
  const frame = shallowRef<VehicleSnapshot | null>(null)
  const now = ref(performance.now())
  const lastReceived = ref<number | null>(null)
  const waitingSince = ref(0)
  const arrivals = ref<number[]>([])
  const history = ref<{ at: number; speed: number }[]>([])
  const distanceKm = ref(0)
  const elapsedSeconds = ref(0)
  const invalid = ref(false)
  let bootTimer: ReturnType<typeof setTimeout>
  let clock: ReturnType<typeof setInterval>
  let unsubscribe: () => void

  const stale = computed(() => power.value === 'live' && lastReceived.value !== null && now.value - lastReceived.value > STALE_MS)
  const timedOut = computed(() => power.value === 'waiting' && now.value - waitingSince.value >= FIRST_FRAME_TIMEOUT_MS)
  const frequency = computed(() => {
    const recent = arrivals.value.filter(at => now.value - at < 2000)
    if (recent.length < 2) return 0
    return (recent.length - 1) * 1000 / (recent[recent.length - 1]! - recent[0]!)
  })
  const status = computed(() => power.value === 'self-test' ? '上电自检' : power.value === 'waiting' ? timedOut.value ? '数据源不可用' : '等待首帧' : invalid.value ? '无效数据' : stale.value ? '数据过期' : '数据正常')
  const averageKmh = computed(() => elapsedSeconds.value ? distanceKm.value / elapsedSeconds.value * 3600 : 0)

  function receive(next: VehicleSnapshot) {
    if (!next.valid || !Number.isFinite(next.speedKmh) || next.speedKmh < 0 || !Number.isFinite(next.engineRpm) || next.engineRpm < 0 || !Number.isFinite(next.sequence) || !Number.isFinite(Date.parse(next.sampledAt))) {
      invalid.value = true
      return
    }
    if (power.value === 'self-test') return
    const at = performance.now()
    // A gap is not travelled distance. Integrate only consecutive valid arrivals.
    if (lastReceived.value !== null) {
      const delta = (at - lastReceived.value) / 1000
      if (delta <= STALE_MS / 1000) {
        elapsedSeconds.value += delta
        distanceKm.value += ((frame.value?.speedKmh ?? next.speedKmh) + next.speedKmh) / 2 * delta / 3600
      }
    }
    arrivals.value = [...arrivals.value.filter(time => at - time < 2000), at]
    history.value = [...history.value.filter(point => at - point.at <= 60000), { at, speed: next.speedKmh }]
    lastReceived.value = at
    now.value = at
    frame.value = next
    invalid.value = false
    power.value = 'live'
  }

  function powerOn() {
    clearTimeout(bootTimer)
    source.stop()
    frame.value = null
    lastReceived.value = null
    arrivals.value = []
    history.value = []
    elapsedSeconds.value = 0
    distanceKm.value = 0
    invalid.value = false
    power.value = 'self-test'
    bootTimer = setTimeout(() => {
      power.value = 'waiting'
      waitingSince.value = performance.now()
      now.value = waitingSince.value
      source.start()
    }, SELF_TEST_MS)
  }

  onMounted(() => {
    unsubscribe = source.subscribe(receive)
    clock = setInterval(() => { now.value = performance.now() }, 100)
    powerOn()
  })
  onUnmounted(() => { unsubscribe(); source.stop(); clearInterval(clock); clearTimeout(bootTimer) })
  return { power, frame, stale, timedOut, status, frequency, history, distanceKm, elapsedSeconds, averageKmh, now, powerOn }
}
