# ETS2 网页仪表台

Vue 3 + TypeScript + Vite 的横向双屏座舱演示，以 Actros L ProCabin 的驾驶信息层级为参考。表盘、图形和配色均为原创，使用 Canvas / CSS / 内联 SVG，无远程字体、图片、CDN 或外部 API。第一阶段只由浏览器内的 Mock 数据驱动。

## 本地启动

需要 Node.js 22.12+（或 24 LTS）和 npm。

```bash
npm install
npm run dev
```

在运行命令的同一台电脑浏览器打开 **http://localhost:5173/**。开发服务器监听所有网卡，端口固定为 5173；被占用时请先停止占用进程。

Windows 上可直接在项目目录运行上述命令。如果项目运行在 WSL2，通常可以通过 Windows 浏览器的 localhost 转发访问；如果运行在另一台 Linux 主机或虚拟机，使用 `http://<该主机的局域网IP>:5173/`，并确保虚拟机网络及本机防火墙允许访问。远程主机的 localhost 不等于 Windows 的 localhost。

```bash
npm run build       # 类型检查并生成 dist/ 静态产物
npm run preview     # http://localhost:4173/ 预览静态产物
```

依赖安装需要网络；安装后启动和演示不需要外网。静态产物需要通过 HTTP 静态服务器访问，不要双击 `dist/index.html`。

## 演示操作

首次打开约 2.4 秒完成上电自检：暗屏亮起、原创启动图形、刻度、扫表归零与灯光自检。随后显式进入等待首帧，下一有效帧到达后正常显示。指针在采样间插值，数字按每个数据帧更新。

| 操作 | 控件 / 快捷键 | 效果 |
| --- | --- | --- |
| 切换驾驶场景 | 下拉选择 / `1` `2` `3` | 重置该场景进度，不重复上电，不重置本次行程 |
| 转向音效 | 点击“转向音效 · 关”开启 | 默认静音。开启后，左右转向灯每次亮灭分别触发两种短促的继电器模拟声。 |
| 暂停 / 恢复遥测 | 按钮 / `Space` | 停止 / 恢复真实 Mock 推送；超过 1.1 秒无有效帧后标记过期 |
| 重新上电 | 按钮 / `R` | 重播自检，重置帧序号与本次行程，保留场景及暂停状态 |
| 行程 / 调试 | 标签按钮 | 切换内容，不中断遥测或重复上电 |

控件均支持 Tab 聚焦和清晰焦点；标签支持左右方向键及 Home / End。焦点位于按钮或下拉框时，采用原生键盘行为，避免全局快捷键冲突。系统设置“减少动态效果”时跳过扫表、渐亮和过渡，但仍保留完整自检、等待与数据状态反馈。

### Mock 场景

- **停车怠速**：有效的 0 km/h、N 挡、约 620 rpm、驻车制动开启。0 是有效车况，不代表数据过期。
- **起步换挡**：68 秒循环，前 36 秒从 0 加速至 81 km/h，保持 12 秒，再用 20 秒减速归零。每约 7 km/h 升挡，转速从常用区间上升后回落。前 8 秒左转向以 1 Hz 闪烁。需要重复时可先切到其他场景再切回。
- **高速巡航**：12 挡，约 85 ± 2.2 km/h 连续波动，约 1190 rpm，巡航及远光开启。每 30 秒的第 20–26 秒右转向闪烁。

Mock 以 100 ms 定时器推送，按真实经过时间生成连续数值。暂停期间场景时间冻结，恢复时不跨越暂停时间。浏览器后台标签页可能受定时器节流影响，调试页会如实反映实际频率。

行程页显示连续有效遥测区间的累计时间（含停车怠速）、梯形积分里程、由里程和时间计算的均速，以及最近 60 秒车速曲线。暂停造成的超过 1.1 秒间隙不累计；曲线使用真实接收时间，不补造暂停区间数据。

调试页显示实际帧序号、该帧采样时间（浏览器本地时区）、有效标记和最近 2 秒实际接收频率。少于两帧时频率为 0，暂停两秒后降为 0。当前链路只有 **Mock 数据源 → 网页仪表**，C++ 网关标为“预留”。

### 无首帧演示

页面刚打开时立即暂停，或先暂停再重新上电；自检后进入等待首帧，再等待 3 秒，显示“数据源不可用 · 等待数据”。动画已结束，恢复遥测后自动正常显示。普通运行中暂停则保留最后有效车况，并显示“数据过期”。

## 代码位置

```text
src/
  App.vue                         双屏布局、演示控制、行程与调试
  components/InstrumentCluster.vue 仅消费统一快照的主仪表
  components/Dial.vue              Canvas 表盘与采样间平滑
  components/SpeedChart.vue        最近 60 秒车速曲线
  telemetry/types.ts              共享 VehicleSnapshot / TelemetrySource
  telemetry/MockTelemetrySource.ts 当前唯一数据源、可重复场景
  telemetry/session.ts             上电、首帧、过期、接收统计、行程
  telemetry/config.ts              后续网关地址约定（当前不请求）
tests/                            单元检查与浏览器验收
specs/001-ets2-web-dashboard/       功能规格、质量清单、验证记录
artifacts/                        浏览器验证截图
```

数据源只在 `App.vue` 创建，交给 `useTelemetrySession` 统一订阅。`InstrumentCluster` 只接收 `VehicleSnapshot`，不导入 Mock、不发起网络请求。启动 / 订阅 / 停止接口为：

```ts
interface TelemetrySource {
  start(): void
  subscribe(listener: (snapshot: VehicleSnapshot) => void): () => void
  stop(): void
}
```

`subscribe` 返回取消订阅函数；`start` 必须幂等，`stop` 释放定时器或连接并允许重新启动。场景选择、暂停和 reset 属于 Mock 的演示扩展，不是通用数据源要求。

## 后续 C++ 网关契约（预留，未实现）

| 路径 | 约定 |
| --- | --- |
| `GET /api/v1/vehicle/snapshot` | `Content-Type: application/json`，返回一个 `VehicleSnapshot` |
| `GET /api/v1/vehicle/stream` | `Content-Type: text/event-stream`，每个默认 SSE `message` 的 `data` 为同结构的完整 JSON 快照 |

共享类型完整定义在 [`src/telemetry/types.ts`](src/telemetry/types.ts)。示例帧：

```json
{
  "sequence": 1024,
  "sampledAt": "2026-11-28T03:00:00.000Z",
  "valid": true,
  "speedKmh": 85.2,
  "engineRpm": 1194,
  "gear": 12,
  "fuelPercent": 78,
  "coolantCelsius": 85,
  "lights": {
    "leftIndicator": false,
    "rightIndicator": false,
    "highBeam": true
  },
  "parkingBrake": false,
  "cruiseControl": { "active": true, "targetKmh": 85 }
}
```

- `sequence` 为非负整数，网关会话内递增，网关重启可从 0 开始。
- `sampledAt` 为网关采样时的 ISO 8601 UTC 时间（含毫秒）；接收频率和超时依据浏览器单调时钟，不依赖两端时钟同步。
- `valid` 表示完整车况是否有效；无效帧不得替换最后有效车况或刷新有效帧超时。
- `speedKmh` 非负，`engineRpm` 非负；`gear` 为 `N`、`R` 或前进挡整数 1–12。
- `fuelPercent` 为 0–100，`coolantCelsius` 单位 °C，灯光值表示该帧实际亮灭状态（转向闪烁由数据源表达）。
- SSE 示例：`data: {上述单行 JSON}`，后跟两个换行。未来网关可设置 `id` 为序号、`retry` 为重连间隔。

未来实现 `CppTelemetrySource implements TelemetrySource`，在源边界验证收到的 JSON，管理 SSE 重连及释放，再替换 `App.vue` 中的数据源创建位置；主仪表无需变更。Mock 专属控件应在真实数据模式禁用或移除。

`src/telemetry/config.ts` 已预留 `VITE_TELEMETRY_BASE_URL`，默认 `''`，即同源相对路径。可复制 `.env.example` 到 `.env.local` 修改后重启开发服务器。例如未来同一 HTTP 网关提供静态页面和 API 时无需设置；跨端口部署则需要未来网关实现相应跨域策略。本阶段不请求上述两个接口，不启动独立后端，也没有虚构服务发现、报文或网络延迟。

## 验证

```bash
npm test
npm run build
# 首次使用浏览器测试，需要本地安装 Chromium（仅开发验证依赖）
npx playwright install chromium
npm run test:e2e
```

已有 Chromium 时可通过 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定路径；Windows PowerShell 使用 `$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = 'C:\\...\\chrome.exe'`。该变量不参与应用构建。

浏览器测试覆盖 1920×1080、1366×768、390×844 三种尺寸，首次打开、自检 / 首帧、换挡联动、实际帧计数与频率、暂停过期恢复、首帧超时、重复上电、键盘与减少动态效果。运行记录见 [`verification.md`](specs/001-ets2-web-dashboard/verification.md)。

## 后续阶段

本阶段不实现 C++ 网关、ETS2 插件、SOME/IP、真实车辆信号、HTTPS、证书、账号或数据库。未来需要在真实来源处验证字段范围、处理重连和实际设备标定；当前 UI 与数据为演示用途。

页首背景使用[奔驰 Actros L ProCabin 官方产品手册第 3 页](https://www.mercedes-benz-trucks.com/content/dam/brandhub/markets/gb/files/product-sheets/Actros-L-ProCabin-product-sheet.pdf.coredownload.pdf)的座舱照片。
