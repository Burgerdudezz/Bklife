import { useEffect, useState } from 'react'
import { useSettingsStore } from '../store/settingsStore'
import { settingsService } from '../services/settingsService'

export const SettingsPage = () => {
  const { settings, google, loading, error, refresh } = useSettingsStore()
  const [timezone, setTimezone] = useState('')
  const [syncMessage, setSyncMessage] = useState('')

  useEffect(() => {
    void refresh()
  }, [refresh])

  const saveSettings = async (event: React.FormEvent) => {
    event.preventDefault()
    const value =
      timezone.trim() ||
      settings.defaultTimezone ||
      Intl.DateTimeFormat().resolvedOptions().timeZone
    await settingsService.set('defaultTimezone', value)
    await refresh()
  }

  const connectGoogle = async () => {
    await settingsService.connectGoogle()
    await refresh()
  }

  const disconnectGoogle = async () => {
    await settingsService.disconnectGoogle()
    await refresh()
  }

  const syncGoogle = async () => {
    const response = (await settingsService.syncGoogle()) as { message?: string }
    setSyncMessage(response.message ?? 'Sync triggered')
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>Settings</h2>
        <button onClick={() => void refresh()} disabled={loading}>
          Refresh
        </button>
      </div>
      {error ? <p>{error}</p> : null}

      <div className="grid-2">
        <div className="card">
          <h3>App Settings</h3>
          <form className="form" onSubmit={(event) => void saveSettings(event)}>
            <div className="form-row">
              <label htmlFor="timezone">Default Timezone</label>
              <input
                id="timezone"
                value={
                  timezone || settings.defaultTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone
                }
                onChange={(event) => setTimezone(event.target.value)}
              />
            </div>
            <button type="submit">Save</button>
          </form>
        </div>

        <div className="card">
          <h3>Google Calendar Integration</h3>
          <p>Status: {google.connected ? 'Connected' : 'Disconnected'}</p>
          <p>Account: {google.accountEmail ?? 'Not linked'}</p>
          <p>Token Expiry: {google.expiresAt ?? 'N/A'}</p>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
            <button type="button" onClick={() => void connectGoogle()}>
              Connect
            </button>
            <button type="button" className="secondary" onClick={() => void syncGoogle()}>
              Sync
            </button>
            <button type="button" className="danger" onClick={() => void disconnectGoogle()}>
              Disconnect
            </button>
          </div>
          {syncMessage ? <p style={{ marginTop: '0.75rem' }}>{syncMessage}</p> : null}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Security Notes</h3>
        <ul>
          <li>Renderer has no direct Node.js access.</li>
          <li>All DB/API activity flows through validated IPC handlers.</li>
          <li>Google OAuth secrets are intentionally left as TODO placeholders.</li>
        </ul>
      </div>
    </section>
  )
}
