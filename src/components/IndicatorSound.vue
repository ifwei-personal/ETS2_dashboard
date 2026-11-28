<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'

const props = defineProps<{ lit: boolean; live: boolean }>()
const enabled = ref(false)
const failed = ref(false)
let audio: AudioContext | undefined

async function toggle() {
  if (enabled.value) {
    enabled.value = false
    return
  }
  try {
    audio ??= new AudioContext()
    await audio.resume()
    enabled.value = true
    failed.value = false
  } catch {
    failed.value = true
  }
}

watch(() => props.lit, lit => {
  if (!enabled.value || !props.live || audio?.state !== 'running') return
  const start = audio.currentTime
  const oscillator = audio.createOscillator()
  const envelope = audio.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.setValueAtTime(lit ? 1450 : 980, start)
  oscillator.frequency.exponentialRampToValueAtTime(lit ? 420 : 300, start + 0.025)
  envelope.gain.setValueAtTime(0.001, start)
  envelope.gain.exponentialRampToValueAtTime(0.24, start + 0.002)
  envelope.gain.exponentialRampToValueAtTime(0.001, start + 0.038)
  oscillator.connect(envelope).connect(audio.destination)
  oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
  oscillator.start(start)
  oscillator.stop(start + 0.04)
})
onUnmounted(() => { void audio?.close() })
</script>

<template>
  <button class="control-button" :aria-pressed="enabled" @click="toggle">
    转向音效 · {{ failed ? '重试' : enabled ? '开' : '关' }}
  </button>
</template>
