<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import IndicatorSound from './components/IndicatorSound.vue'
import Icon from './components/Icon.vue'
import InstrumentCluster from './components/InstrumentCluster.vue'
import SpeedChart from './components/SpeedChart.vue'
import { MockTelemetrySource } from './telemetry/MockTelemetrySource'
import { scenarios, type Scenario } from './telemetry/types'
import { useTelemetrySession } from './telemetry/session'

const source = new MockTelemetrySource()
const { power, frame, stale, timedOut, status, frequency, history, distanceKm, elapsedSeconds, averageKmh, now, powerOn } = useTelemetrySession(source)
const tab = ref<'trip' | 'debug'>('trip')
const scenario = ref<Scenario>('idle')
const paused = ref(false)
const bootKey = ref(0)
const wallClock = ref(new Date())
let clock: ReturnType<typeof setInterval>
const warning = computed(() => stale.value || timedOut.value || status.value === '无效数据')
const duration = computed(() => {
  const s = Math.floor(elapsedSeconds.value)
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
})
const lastUpdate = computed(() => frame.value ? new Date(frame.value.sampledAt).toLocaleTimeString('zh-CN', { hour12: false }) + '.' + frame.value.sampledAt.slice(20, 23) : '尚未收到')
function changeScenario() { source.setScenario(scenario.value) }
function togglePause() { paused.value = !paused.value; source.paused = paused.value }
function reboot() { source.reset(); bootKey.value++; powerOn() }
function keyboard(event: KeyboardEvent) {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || (event.target as HTMLElement).matches('button, select, input, textarea')) return
  if (event.code === 'Space') { event.preventDefault(); togglePause() }
  if (event.key.toLowerCase() === 'r') reboot()
  if (['1', '2', '3'].includes(event.key)) { scenario.value = (['idle', 'departure', 'cruise'] as const)[Number(event.key) - 1]!; changeScenario() }
}
function tabKey(event: KeyboardEvent) {
  if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
    event.preventDefault()
    tab.value = event.key === 'Home' ? 'trip' : event.key === 'End' ? 'debug' : tab.value === 'trip' ? 'debug' : 'trip'
    document.getElementById(`tab-${tab.value}`)?.focus()
  }
}
onMounted(() => { window.addEventListener('keydown', keyboard); clock = setInterval(() => { wallClock.value = new Date() }, 1000) })
onUnmounted(() => { window.removeEventListener('keydown', keyboard); clearInterval(clock) })
</script>

<template>
  <div class="app-shell">
    <header class="page-header">
      <div class="wordmark"><span class="brand-mark"><i/><i/><i/></span><span>ETS2 <b>网页仪表台</b></span><span class="edition">Actros L · ProCabin</span></div>
      <div class="header-meta"><time>{{ wallClock.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }) }}</time></div>
    </header>

    <main>
      <div class="workspace-heading"><div><span class="eyebrow">驾驶座舱</span><h1>驾驶信息总览</h1></div><div class="source-summary"><span class="live-dot" :class="{ amber: paused || warning }"/><span>Mock 数据源</span><span class="source-hz">{{ frequency.toFixed(1) }} Hz</span></div></div>

      <div class="dual-screen">
        <section class="screen instrument-screen" :class="{ booting: power === 'self-test' }" aria-label="主仪表">
          <div class="screen-topline"><span>DRIVER DISPLAY</span><span class="data-status" :class="{ warning }" role="status" data-testid="data-status"><span class="live-dot" :class="{ amber: warning, muted: power !== 'live' }"/>{{ status }}</span></div>
          <InstrumentCluster :snapshot="frame" :power="power" :distance="distanceKm" :duration="duration" :average="averageKmh" />
          <div v-if="power === 'self-test'" :key="bootKey" class="boot-intro" aria-hidden="true"><div class="boot-monogram"><span/><span/><span/></div><span>ETS2</span><small>座舱系统启动</small></div>
          <div v-if="power === 'waiting'" class="waiting-banner" role="status">{{ timedOut ? '数据源不可用 · 等待数据' : '等待首帧' }}<span>{{ paused ? '遥测已暂停，恢复后接收车况' : '等待有效车况帧' }}</span></div>
          <div class="screen-bottomline"><span>ACTROS L</span><span>{{ stale ? '保留最后有效车况' : power === 'live' ? '车辆状态 · 模拟' : '初始化车况显示' }}</span></div>
        </section>

        <section class="screen media-screen" :class="{ booting: power === 'self-test' }" aria-label="多媒体屏">
          <div class="screen-topline"><span>ONBOARD INFORMATION</span><Icon name="signal" /></div>
          <div class="media-tabs" role="tablist" aria-label="多媒体页面" @keydown="tabKey"><button id="tab-trip" role="tab" :aria-selected="tab === 'trip'" aria-controls="panel-trip" :tabindex="tab === 'trip' ? 0 : -1" :class="{ selected: tab === 'trip' }" @click="tab = 'trip'"><Icon name="route"/>行程</button><button id="tab-debug" role="tab" :aria-selected="tab === 'debug'" aria-controls="panel-debug" :tabindex="tab === 'debug' ? 0 : -1" :class="{ selected: tab === 'debug' }" @click="tab = 'debug'"><Icon name="signal"/>调试</button></div>

          <div v-if="power === 'self-test'" class="media-initializing" role="status"><div class="boot-monogram"><span/><span/><span/></div><h2>正在初始化座舱</h2><p>显示自检 · 仪表校准 · 准备数据源</p><div class="init-progress" :key="bootKey"><i/></div><small>上电自检</small></div>
          <template v-else>
            <div v-show="tab === 'trip'" id="panel-trip" role="tabpanel" aria-labelledby="tab-trip" class="trip-panel">
              <div class="section-heading"><div><span class="eyebrow">本次行程</span><h2>本次驾驶概览</h2></div><Icon name="route"/></div>
              <div class="trip-metrics"><div class="metric primary-metric"><span>行驶里程</span><div><strong data-testid="distance">{{ distanceKm.toFixed(2) }}</strong><small>km</small></div></div><div class="metric"><span>行驶时间</span><div><strong class="duration">{{ duration }}</strong></div></div><div class="metric"><span>平均车速</span><div><strong>{{ averageKmh.toFixed(1) }}</strong><small>km/h</small></div></div><div class="metric"><span>当前场景</span><div class="scenario-name">{{ scenarios[scenario] }}</div><span class="metric-note">{{ paused ? '遥测已暂停' : '连续模拟车况' }}</span></div></div>
              <div class="chart-heading"><h3>车速趋势</h3><span><i/>最近 60 秒 <small>km/h</small></span></div>
              <SpeedChart :history="history" :now="now" />
              <div class="trip-note"><Icon name="clock"/><span>{{ stale ? '遥测暂停，行程累计已停止' : '仅累计连续有效遥测区间的行程' }}</span></div>
            </div>
            <div v-show="tab === 'debug'" id="panel-debug" role="tabpanel" aria-labelledby="tab-debug" class="debug-panel">
              <div class="section-heading"><div><span class="eyebrow">遥测监视器</span><h2>实时接收状态</h2></div><span class="mock-label">MOCK</span></div>
              <div class="data-route"><span>Mock 数据源</span><span aria-hidden="true">→</span><span>网页仪表</span></div>
              <dl class="debug-values"><div><dt>数据状态</dt><dd :class="{ 'warning-text': warning }">{{ status }}</dd></div><div><dt>帧序号</dt><dd data-testid="sequence">{{ frame ? '# ' + frame.sequence.toString().padStart(6, '0') : '—' }}</dd></div><div><dt>最近采样时间</dt><dd>{{ lastUpdate }}</dd></div><div><dt>实际接收频率</dt><dd data-testid="frequency">{{ frequency.toFixed(1) }} <small>Hz</small></dd></div><div><dt>帧有效标记</dt><dd>{{ frame ? String(frame.valid) : '—' }}</dd></div><div><dt>本地 C++ 网关</dt><dd class="reserved">预留</dd></div></dl>
              <p class="debug-note">频率按最近 2 秒实际收到的有效帧计算。当前仅使用浏览器内 Mock，未发起网关请求。</p>
            </div>
          </template>
          <div class="screen-bottomline"><span>TRIP COMPUTER</span><span>{{ power === 'self-test' ? '初始化中' : '浏览器内实时计算' }}</span></div>
        </section>
      </div>

      <section class="demo-console" aria-label="演示控制台">
        <div class="console-label"><span class="console-symbol"><Icon name="truck"/></span><div><strong>演示控制台</strong><span>浏览器内 Mock 驱动</span></div></div>
        <div class="console-controls"><div class="scenario-control"><label for="scenario">驾驶场景</label><div class="select-wrap"><select id="scenario" v-model="scenario" @change="changeScenario"><option v-for="(label, key) in scenarios" :key="key" :value="key">{{ label }}</option></select><Icon name="chevron" /></div></div><IndicatorSound :lit="!!(frame?.lights.leftIndicator || frame?.lights.rightIndicator)" :live="power === 'live' && !paused && !warning" /><div class="control-divider"/><button class="control-button" :class="{ 'is-paused': paused }" @click="togglePause" :aria-pressed="paused"><Icon :name="paused ? 'play' : 'pause'"/>{{ paused ? '恢复遥测' : '暂停遥测' }}</button><button class="control-button power-button" @click="reboot"><Icon name="power"/>重新上电</button></div>
      </section>
      <div class="under-console"><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> 切换场景 <i/> <kbd>Space</kbd> 暂停 / 恢复 <i/> <kbd>R</kbd> 重新上电</span><span>上电后约 2.5 秒就绪 · 暂停超过 1.1 秒标记过期</span></div>
    </main>
    <footer><span>ETS2 网页仪表台 <i>·</i> 阶段 01 / 座舱交互原型</span><span>原创视觉设计 <i>·</i> 模拟数据，仅供演示</span></footer>
  </div>
</template>
