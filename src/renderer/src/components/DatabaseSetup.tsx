import { useState } from 'react';

export function DatabaseSetup({ onConfigured }: { onConfigured: () => void }) {
  const [config, setConfig] = useState({
    host: 'localhost',
    port: 3306,
    username: 'root',
    password: '',
    database: 'timeclock_db'
  })
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setConfig({ ...config, [e.target.name]: e.target.value })
  }

  const handleTest = async () => {
    setLoading(true)
    setStatus(null)
    try {
      const result = await window.api.db.testConnection({
        ...config,
        port: Number(config.port)
      })
      if (result.success) {
        setStatus({ type: 'success', message: 'Connection successful!' })
      } else {
        setStatus({ type: 'error', message: result.message || 'Connection failed' })
      }
    } catch (err: any) {
      setStatus({ type: 'error', message: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setLoading(true)
    setStatus(null)
    try {
      const result = await window.api.db.saveAndConnect({
        ...config,
        port: Number(config.port)
      })
      if (result.success) {
        onConfigured()
      } else {
        setStatus({ type: 'error', message: result.message || 'Failed to save config' })
      }
    } catch (err: any) {
      setStatus({ type: 'error', message: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <h1>Database Setup</h1>
      <div className="form-group">
        <label>Host</label>
        <input name="host" value={config.host} onChange={handleChange} placeholder="localhost" />
      </div>
      <div className="form-group">
        <label>Port</label>
        <input name="port" type="number" value={config.port} onChange={handleChange} placeholder="3306" />
      </div>
      <div className="form-group">
        <label>Username</label>
        <input name="username" value={config.username} onChange={handleChange} placeholder="root" />
      </div>
      <div className="form-group">
        <label>Password</label>
        <input name="password" type="password" value={config.password} onChange={handleChange} placeholder="Password" />
      </div>
      <div className="form-group">
        <label>Database Name</label>
        <input name="database" value={config.database} onChange={handleChange} placeholder="timeclock_db" />
      </div>

      {status && <div className={`message ${status.type}`}>{status.message}</div>}

      <div className="actions">
        <button className="secondary" onClick={handleTest} disabled={loading}>
          Test Connection
        </button>
        <button className="primary" onClick={handleSave} disabled={loading}>
          Save & Continue
        </button>
      </div>
    </div>
  )
}
