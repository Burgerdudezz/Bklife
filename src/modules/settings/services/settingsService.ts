export const settingsService = {
  async get() {
    return window.bklife.settings.get()
  },
  async set(key: string, value: string) {
    return window.bklife.settings.set({ key, value })
  },
  async connectGoogle() {
    return window.bklife.google.connect()
  },
  async disconnectGoogle() {
    return window.bklife.google.disconnect()
  },
  async syncGoogle() {
    return window.bklife.google.sync()
  }
}
