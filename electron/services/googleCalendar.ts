export type SyncState = 'pending' | 'synced' | 'failed'

export const googleCalendarService = {
  async syncNow() {
    return {
      status: 'pending' as SyncState,
      message: 'Google Calendar sync scaffold is ready. Add OAuth credentials in settings.'
    }
  }
}
