import { Alert, Button, Card, Form, Input, Select, Space } from 'antd';
import { useEffect, useState } from 'react';

export function DatabaseSetup({ onConfigured }: { onConfigured: () => void }) {
  const [config, setConfig] = useState<any>({
    dbType: 'mysql',
    host: 'localhost',
    port: 3306,
    username: 'user',
    password: 'password',
    mysqlDatabase: 'db',
    sqlitePath: window.api.app.getPath('userData') + '/timeclock.sqlite'
  })
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const existingConfig = await window.api.db.getConfig()
        if (existingConfig) {
          setConfig((prev) => ({
            ...prev,
            dbType: existingConfig.type === 'sqlite' ? 'sqlite' : 'mysql',
            host: existingConfig.host || prev.host,
            port: existingConfig.port || prev.port,
            username: existingConfig.username || prev.username,
            password: existingConfig.password || prev.password,
            mysqlDatabase:
              existingConfig.type === 'mysql' ? existingConfig.database : prev.mysqlDatabase,
            sqlitePath:
              existingConfig.type === 'sqlite' ? existingConfig.database : prev.sqlitePath
          }))
        }
      } catch (error) {
        console.error('Failed to load existing config:', error)
      }
    }
    loadConfig()
  }, [])

  const displayMessage = (type: 'success' | 'error', content: string) => {
    setStatus({ type, message: content })
    setTimeout(() => setStatus(null), 5000)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setConfig({ ...config, [e.target.name]: e.target.value })
  }

  const handleFileSelect = async () => {
    const { canceled, filePaths } = await window.api.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      filters: [{ name: 'SQLite Database Directory', extensions: ['*'] }]
    })
    if (!canceled && filePaths.length > 0) {
      setConfig({ ...config, sqlitePath: filePaths[0] + '/timeclock.sqlite' })
    }
  }

  const handleTest = async () => {
    setLoading(true)
    setStatus(null)
    try {
      const dbConfig =
        config.dbType === 'sqlite'
          ? { type: 'sqlite', database: config.sqlitePath }
          : {
              ...config,
              database: config.mysqlDatabase,
              port: Number(config.port),
              type: 'mysql'
            }

      const result = await window.api.db.testConnection(dbConfig)
      if (result.success) {
        displayMessage('success', 'Conexão realizada com sucesso!')
      } else {
        displayMessage('error', result.message || 'Falha na conexão')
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
      const dbConfig =
        config.dbType === 'sqlite'
          ? { type: 'sqlite', database: config.sqlitePath }
          : {
              ...config,
              database: config.mysqlDatabase,
              port: Number(config.port),
              type: 'mysql'
            }

      const result = await window.api.db.saveAndConnect(dbConfig)
      if (result.success) {
        onConfigured()
      } else {
        displayMessage('error', result.message || 'Falha ao salvar configuração')
      }
    } catch (err: any) {
      displayMessage('error', err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="d-flex justify-content-center align-items-center"
      style={{ minHeight: '100vh' }}
    >
      <Card title="Configuração do Banco de Dados" style={{ maxWidth: '500px', width: '100%' }}>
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
        <Form layout="vertical" onFinish={handleSave}>
          <Form.Item label="Tipo de Banco de Dados">
            <Select
              value={config.dbType}
              onChange={(value) => setConfig({ ...config, dbType: value })}
            >
              <Select.Option value="mysql">MySQL</Select.Option>
              <Select.Option value="sqlite">SQLite</Select.Option>
            </Select>
          </Form.Item>

          {config.dbType === 'mysql' && (
            <>
              <Form.Item label="Host">
                <Input
                  name="host"
                  placeholder="localhost"
                  value={config.host}
                  onChange={handleChange}
                />
              </Form.Item>
              <Form.Item label="Porta">
                <Input
                  name="port"
                  type="number"
                  placeholder="3306"
                  value={config.port}
                  onChange={handleChange}
                />
              </Form.Item>
              <Form.Item label="Usuário">
                <Input
                  name="username"
                  placeholder="root"
                  value={config.username}
                  onChange={handleChange}
                />
              </Form.Item>
              <Form.Item label="Senha">
                <Input.Password
                  name="password"
                  placeholder="Password"
                  value={config.password}
                  onChange={handleChange}
                />
              </Form.Item>
              <Form.Item label="Nome do Banco de Dados">
                <Input
                  name="mysqlDatabase"
                  placeholder="timeclock_db"
                  value={config.mysqlDatabase}
                  onChange={handleChange}
                />
              </Form.Item>
            </>
          )}

          {config.dbType === 'sqlite' && (
            <Form.Item label="Caminho do Banco de Dados SQLite">
              <Space>
                <Input value={config.sqlitePath} readOnly />
                <Button onClick={handleFileSelect}>Procurar</Button>
              </Space>
            </Form.Item>
          )}

          <Form.Item>
            <Space>
              <Button type="default" onClick={handleTest} loading={loading}>
                Testar Conexão
              </Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                Salvar e Continuar
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}
