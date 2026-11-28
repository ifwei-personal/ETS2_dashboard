<script setup lang="ts">
defineProps<{ speed: number; rpm: number; testing: boolean }>()
// Each scale starts at its own lower stop. Angles are measured clockwise from twelve.
const speedTicks = Array.from({ length: 25 }, (_, i) => ({ angle: -114 + i * 5.8, value: i * 5 }))
const rpmTicks = Array.from({ length: 26 }, (_, i) => ({ angle: 114 - i * 2.9, value: i }))
function point(angle: number, radius: number) {
  const a = angle * Math.PI / 180
  return { x: radius * Math.sin(a), y: -radius * Math.cos(a) }
}
function arc(from: number, to: number, r: number) {
  const a = point(from, r), b = point(to, r)
  return 'M ' + a.x + ' ' + a.y + ' A ' + r + ' ' + r + ' 0 ' + Number(to - from > 180) + ' 1 ' + b.x + ' ' + b.y
}
</script>
<template>
  <g transform="translate(380 156)" class="ring">
    <path :d="arc(-115,115,128)" fill="none" stroke="#040506" stroke-width="16"/>
    <path :d="arc(-115,115,130)" fill="none" stroke="url(#metal)" stroke-width="5"/>
    <path :d="arc(-115,115,124)" fill="none" stroke="#494348" stroke-width="5"/>
    <g v-for="tick in speedTicks" :key="tick.value">
      <path :transform="'rotate('+tick.angle+')'" :d="tick.value % 20 ? 'M0 -124v4' : 'M0 -127v9'" stroke="#d6cfd0"/>
      <text v-if="tick.value % 20 === 0" :x="point(tick.angle,105).x" :y="point(tick.angle,105).y+5" text-anchor="middle" font-size="15">{{ tick.value }}</text>
    </g>
    <path :d="arc(70.5,85,119)" stroke="#59dc43" stroke-width="5" fill="none"/>
    <path :d="arc(41.5,48,119)" stroke="#f64643" stroke-width="5" fill="none"/>
    <g v-for="tick in rpmTicks" :key="tick.value">
      <path :transform="'rotate('+tick.angle+')'" :d="tick.value % 5 ? 'M0 -124v3' : 'M0 -124v7'" stroke="#cec6c6"/>
      <text v-if="tick.value % 5 === 0" :x="point(tick.angle,101).x" :y="point(tick.angle,101).y+4" text-anchor="middle" font-size="11">{{ tick.value }}</text>
    </g>
    <g v-for="(angle,i) in [-114+Math.min(speed,120)*1.16,114-Math.min(rpm,2500)*.029]" :key="i" class="needle" :class="{ sweep: testing }" :style="{transform:'rotate('+angle+'deg)', '--start': i ? '114deg':'-114deg', '--end':i?'41.5deg':'25.2deg'}">
      <path d="M-4 -127h8L1 -94h-2Z" fill="#ff4545"/>
    </g>
  </g>
</template>
<style scoped>
.needle{transition:transform 100ms linear}.sweep{animation:sweep 2.2s ease-in-out both}
@keyframes sweep{0%,100%{transform:rotate(var(--start))}55%{transform:rotate(var(--end))}}
@media(prefers-reduced-motion:reduce){.needle{transition:none}.sweep{animation:none}}
</style>
