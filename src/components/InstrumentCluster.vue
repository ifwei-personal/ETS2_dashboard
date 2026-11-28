<script setup lang="ts">
import { computed } from 'vue'
import Dial from './Dial.vue'
import type { VehicleSnapshot } from '../telemetry/types'
import type { PowerState } from '../telemetry/session'
const props = defineProps<{ snapshot: VehicleSnapshot | null; power: PowerState; distance: number; duration: string; average: number }>()
const testing = computed(() => props.power === 'self-test')
const rpm = computed(() => props.snapshot?.engineRpm ?? 0)
const eco = computed(() => props.snapshot && props.snapshot.speedKmh > 0 ? Math.round(Math.max(0,100-Math.abs(rpm.value-1200)/12)) : null)
</script>
<template>
<div class="actros-glass">
<svg viewBox="0 0 760 320" class="actros-face" role="img" :aria-label="'主仪表，车速 '+(snapshot ? Math.round(snapshot.speedKmh)+' km/h':'等待数据')+'，挡位 '+(snapshot?.gear ?? '—')">
  <defs>
    <linearGradient id="metal" x2=".16" y2="1"><stop stop-color="#fae4df"/><stop offset=".43" stop-color="#a69c9e"/><stop offset="1" stop-color="#423b40"/></linearGradient>
    <radialGradient id="horizon"><stop stop-color="#57c8ff"/><stop offset=".24" stop-color="#1e759d"/><stop offset=".61" stop-color="#102032"/><stop offset="1" stop-color="#090a0d"/></radialGradient>
    <radialGradient id="dial-interior"><stop stop-color="#1c3442"/><stop offset=".35" stop-color="#090b10"/><stop offset=".88" stop-color="#0a0b0e"/><stop offset="1" stop-color="#1d1d22"/></radialGradient>
    <linearGradient id="road" x2="0" y2="1"><stop stop-color="#324151"/><stop offset="1" stop-color="#07080a"/></linearGradient>
    <pattern id="pixels" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".62" fill="#a3dfff" opacity=".31"/></pattern>
  </defs>
  <rect x="12" y="43" width="736" height="209" fill="url(#horizon)"/>
  <rect x="12" y="43" width="736" height="209" fill="url(#pixels)"/>
  <circle cx="380" cy="156" r="126" fill="url(#dial-interior)"/>
  <path d="M360 171h40l173 87H187Z" fill="url(#road)"/>
  <path d="M360 171l-116 79h-13z M400 171l116 79h13z" fill="#82929d" opacity=".65"/>
  <Dial :speed="snapshot?.speedKmh ?? 0" :rpm="rpm" :testing="testing"/>
  <g text-anchor="middle">
    <text x="380" y="165" font-size="48" data-testid="speed">{{ snapshot ? Math.round(snapshot.speedKmh) : '—' }}</text>
    <text x="380" y="180" font-size="12">km/h</text>
    <text x="380" y="205" font-size="20">{{ distance.toFixed(1) }} <tspan font-size="11">km</tspan></text>
    <path d="M333 213h94" stroke="#63707e"/>
    <text x="380" y="230" font-size="16"><tspan data-testid="rpm">{{ snapshot ? Math.round(rpm) : '—' }}</tspan> <tspan font-size="10">rpm</tspan></text>
  </g>
  <g class="side-info">
    <text x="31" y="64" fill="#aaa">启动后</text>
    <circle cx="97" cy="70" r="2.5" fill="#60caff"/>
    <g text-anchor="end" font-size="20">
      <text x="193" y="109">{{ distance.toFixed(1) }} <tspan font-size="12">km</tspan></text>
      <text x="193" y="139">{{ duration }}</text>
      <text x="193" y="170">Ø {{ average.toFixed(1) }} <tspan font-size="12">km/h</tspan></text>
    </g>
    <text x="710" y="65" text-anchor="end" fill="#b8bdc0">ECO-Support</text>
    <g fill="#73d750" font-size="11">
      <text x="536" y="113">经济转速</text><text x="720" y="113" text-anchor="end">巡航辅助</text>
      <path d="M536 121h59l16 10m39 0 14-10h56M536 174h59l16-10m39 0 14 10h56" fill="none" stroke="#59c649" stroke-width="3"/>
      <circle cx="629" cy="147" r="24" stroke="#559e43" stroke-width="3" fill="#101b15"/>
      <text x="629" y="154" text-anchor="middle" font-size="21">{{ eco ?? '—' }}</text>
      <text x="536" y="192">模拟评分</text><text x="720" y="192" text-anchor="end">{{ snapshot?.cruiseControl.active ? '巡航开启' : '巡航关闭' }}</text>
    </g>
  </g>
  <g font-size="19" text-anchor="middle">
    <text x="213" y="40" :fill="testing || snapshot?.parkingBrake ? '#ff5159':'#42454b'">Ⓟ</text>
    <text x="270" y="40" :fill="testing || snapshot?.lights.leftIndicator ? '#65dc71':'#42454b'">◀</text>
    <text x="490" y="40" :fill="testing || snapshot?.lights.rightIndicator ? '#65dc71':'#42454b'">▶</text>
    <text x="548" y="40" font-size="13" :fill="testing || snapshot?.lights.highBeam ? '#69b7ff':'#686a70'">远光</text>
    <text x="455" y="264" font-size="24" data-testid="gear">{{ snapshot?.gear ?? '—' }}</text>
    <text x="455" y="280" font-size="11" fill="#7bce71">自动挡</text>
    <text x="310" y="272" font-size="14" :fill="snapshot?.cruiseControl.active ? '#8cd681':'#959ca2'">巡航 {{ snapshot?.cruiseControl.active ? snapshot.cruiseControl.targetKmh : '—' }}</text>
  </g>
  <g v-for="(meter,i) in [{label:'燃油',value:snapshot?.fuelPercent,unit:'%',max:100},{label:'水温',value:snapshot?.coolantCelsius,unit:'°C',max:120}]" :key="meter.label" :transform="'translate('+(i?562:32)+' 292)'">
    <text font-size="13">{{ meter.label }} {{ meter.value == null ? '—' : Math.round(meter.value) }} {{ meter.unit }}</text>
    <rect y="6" width="158" height="4" fill="#35383e"/>
    <rect y="6" :width="158*(meter.value ?? 0)/meter.max" height="4" :fill="i?'#51b7ed':'#dfdce0'"/>
    <path d="M40 5v6m39-6v6m39-6v6" stroke="#0c0d10" stroke-width="3"/>
  </g>
</svg>
</div>
</template>
<style scoped>
.actros-glass{flex:1;min-height:0;display:grid;align-items:center;background:#090a0d;border-radius:4px}
.actros-face{width:100%;height:auto;display:block;fill:#edebec;font-family:'Segoe UI','Microsoft YaHei',sans-serif;font-variant-numeric:tabular-nums}
@media(max-width:540px){.actros-glass{overflow:hidden}.actros-face{width:172%;max-width:none;margin-left:-36%}.side-info{visibility:hidden}.actros-face>g:last-child{transform:translate(475px,292px)}.actros-face>g:nth-last-child(2){transform:translate(166px,292px)}}
</style>
