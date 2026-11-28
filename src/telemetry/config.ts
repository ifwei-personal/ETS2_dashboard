// Reserved only. Phase 1 never requests these endpoints.
export const gatewayConfig = {
  baseUrl: (import.meta.env.VITE_TELEMETRY_BASE_URL ?? '').replace(/\/$/, ''),
  snapshotPath: '/api/v1/vehicle/snapshot',
  streamPath: '/api/v1/vehicle/stream',
}
