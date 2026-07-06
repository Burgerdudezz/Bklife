import type { BklifeApi } from './ipc'

declare global {
  interface Window {
    bklife: BklifeApi
  }
}

export {}
