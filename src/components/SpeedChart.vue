<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ history: { at: number; speed: number }[]; now: number }>()
const segments = computed(() => {
  const groups: { at: number; speed: number }[][] = []
  props.history.forEach((point, i) => {
    if (props.now - point.at > 60000) return
    if (!groups.length || (i > 0 && point.at - props.history[i - 1]!.at > 1100)) groups.push([])
    groups[groups.length - 1]!.push(point)
  })
  return groups.map(group => {
    const points = group.filter((_, i) => i % 3 === 0 || i === group.length - 1).map(p => `${40 + Math.max(0, 1 - (props.now - p.at) / 60000) * 434},${135 - Math.min(120, p.speed) / 120 * 114}`).join(' ')
    return { points, area: `${points.split(' ')[0]!.split(',')[0]},135 ${points} ${points.split(' ').at(-1)!.split(',')[0]},135` }
  })
})
</script>
<template>
  <svg class="speed-chart" viewBox="0 0 490 171" role="img" aria-label="最近60秒车速曲线，纵轴0至120千米每小时">
    <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#78bce4" stop-opacity=".22"/><stop offset="1" stop-color="#78bce4" stop-opacity="0"/></linearGradient></defs>
    <g v-for="(label, i) in [120, 80, 40, 0]" :key="label"><line x1="40" x2="474" :y1="21+i*38" :y2="21+i*38" stroke="#303a42" stroke-dasharray="3 6"/><text x="27" :y="25+i*38" text-anchor="end">{{ label }}</text></g>
    <g v-for="(segment, i) in segments" :key="i"><polygon :points="segment.area" fill="url(#chart-fill)" /><polyline :points="segment.points" fill="none" stroke="#9acfee" stroke-width="2.4" stroke-linejoin="round" /></g>
    <text x="40" y="163">−60 s</text><text x="250" y="163" text-anchor="middle">−30 s</text><text x="474" y="163" text-anchor="end">现在</text>
  </svg>
</template>
