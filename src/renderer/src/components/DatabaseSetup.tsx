import { useState } from 'react'
import { Form, Input, Select, Button, Alert, Space, Card } from 'antd'

export function DatabaseSetup({ onConfigured }: { onConfigured: () => void }) {
  const [config, setConfig] = useState<any>({
    dbType: 'mysql', // Default to mysql
    host: 'localhost',
    port: 3306,
    username: 'root',
    password: '',
    database: 'timeclock_db',
    sqlitePath: window.api.app.getPath('userData') + '/timeclock.sqlite' // Default SQLite path
  })
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [loading, setLoading] = useState(false)

  const displayMessage = (type: 'success' | 'error', content: string) => {
    setStatus({ type, message: content })
    setTimeout(() => setStatus(null), 5000) // Clear message after 5 seconds
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setConfig({ ...config, [e.target.name]: e.target.value })
  }

  const handleFileSelect = async () => {
    const { canceled, filePaths } = await window.api.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      filters: [
        { name: 'SQLite Database Directory', extensions: ['*'] },
      ]
    })
    if (!canceled && filePaths.length > 0) {
      setConfig({ ...config, sqlitePath: filePaths[0] + '/timeclock.sqlite' })
    }
  }

  const handleTest = async () => {
    setLoading(true)
    setStatus(null)
    try {
      const dbConfig = config.dbType === 'sqlite'
        ? { type: 'sqlite', database: config.sqlitePath }
        : { ...config, port: Number(config.port), type: 'mysql' }

      const result = await window.api.db.testConnection(dbConfig)
      if (result.success) {
        displayMessage('success', 'Connection successful!')
      } else {
        displayMessage('error', result.message || 'Connection failed')
      }
    } catch (err: any) {
      displayMessage('error', err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setLoading(true)
    setStatus(null)
    try {
      const dbConfig = config.dbType === 'sqlite'
        ? { type: 'sqlite', database: config.sqlitePath }
        : { ...config, port: Number(config.port), type: 'mysql' }

      const result = await window.api.db.saveAndConnect(dbConfig)
      if (result.success) {
        onConfigured()
      } else {
        displayMessage('error', result.message || 'Failed to save config')
      }
    } catch (err: any) {
      displayMessage('error', err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
      <Card title="Database Setup" style={{ maxWidth: '500px', width: '100%' }}>
        {status && (
          <Alert
            message={status.message}
            type={status.type}
            showIcon
            closable
            onClose={() => setStatus(null)}
            style={{ marginBottom: '20px' }}
          />
        )}
        <Form
          layout="vertical"
          onFinish={handleSave}
          initialValues={config}
        >
          <Form.Item label="Database Type" name="dbType">
            <Select onChange={(value) => setConfig({ ...config, dbType: value })}>
              <Select.Option value="mysql">MySQL</Select.Option>
              <Select.Option value="sqlite">SQLite</Select.Option>
            </Select>
          </Form.Item>

          {config.dbType === 'mysql' && (
            <>
              <Form.Item label="Host" name="host">
                <Input placeholder="localhost" onChange={handleChange} />
              </Form.Item>
              <Form.Item label="Port" name="port">
                <Input type="number" placeholder="3306" onChange={handleChange} />
              </Form.Item>
              <Form.Item label="Username" name="username">
                <Input placeholder="root" onChange={handleChange} />
              </Form.Item>
              <Form.Item label="Password" name="password">
                <Input.Password placeholder="Password" onChange={handleChange} />
              </Form.Item>
              <Form.Item label="Database Name" name="database">
                <Input placeholder="timeclock_db" onChange={handleChange} />
              </Form.Item>
            </>
          )}

          {config.dbType === 'sqlite' && (
            <Form.Item label="SQLite Database Path" name="sqlitePath">
              <Space>
                <Input value={config.sqlitePath} readOnly />
                <Button onClick={handleFileSelect}>
                  Browse
                </Button>
              </Space>
            </Form.Item>
          )}

          <Form.Item>
            <Space>
              <Button type="default" onClick={handleTest} loading={loading}>
                Test Connection
              </Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                Save & Continue
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}
