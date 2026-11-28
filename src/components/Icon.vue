<script setup lang="ts">
defineProps<{ name: string }>()
const paths: Record<string, string> = {
  power: 'M12 3v9 M6.3 5.8a8 8 0 1 0 11.4 0',
  pause: 'M8 5v14M16 5v14',
  play: 'M8 4l12 8-12 8z',
  fuel: 'M4 21V4h10v17M2 21h14M4 10h10M16 5l4 4v9a2 2 0 0 1-4 0v-5h-2M18 7v4h3',
  temperature: 'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 8v10M18 6h3M18 10h3',
  highbeam: 'M12 5c-9 0-9 14 0 14zM16 6h6M16 10h6M16 14h6M16 18h6',
  cruise: 'M4 17a9 9 0 1 1 16 0M12 13l4-5M7 8l1 1M12 5v2M17 8l-1 1M5 13h2M17 13h2',
  parking: 'M5 4a11 11 0 0 0 0 16M19 4a11 11 0 0 1 0 16M10 18V6h3a4 4 0 0 1 0 8h-3',
  left: 'M11 5L3 12l8 7v-5h10v-4H11z',
  right: 'M13 5l8 7-8 7v-5H3v-4h10z',
  truck: 'M2 6h13v12H2zM15 10h4l3 4v4h-7M5 18a2 2 0 1 0 4 0M16 18a2 2 0 1 0 4 0M17 10v4h5',
  route: 'M5 5h9a4 4 0 0 1 0 8h-4a4 4 0 0 0 0 8h9M5 2v6M19 18v6',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  signal: 'M3 19v-3M9 19v-7M15 19V8M21 19V4',
  chevron: 'M8 10l4 4 4-4',
  check: 'M5 12l4 4L19 6',
}
</script>
<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name] || paths.truck" /></svg>
</template>
