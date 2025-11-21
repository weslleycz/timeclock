import {
  DatabaseOutlined,
  CheckCircleOutlined,
  SaveOutlined,
  FolderOpenOutlined,
  CloudServerOutlined,
  InfoCircleOutlined
} from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Select, Space, Typography, Row, Col, Divider, Badge } from 'antd'
import { useEffect, useState } from 'react'

const { Title, Text } = Typography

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
  const [testSuccess, setTestSuccess] = useState(false)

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
    if (type === 'success') {
      setTestSuccess(true)
    } else {
      setTestSuccess(false)
    }
    setTimeout(() => setStatus(null), 5000)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setConfig({ ...config, [e.target.name]: e.target.value })
    setTestSuccess(false)
  }

  const handleFileSelect = async () => {
    const { canceled, filePaths } = await window.api.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      filters: [{ name: 'SQLite Database Directory', extensions: ['*'] }]
    })
    if (!canceled && filePaths.length > 0) {
      setConfig({ ...config, sqlitePath: filePaths[0] + '/timeclock.sqlite' })
      setTestSuccess(false)
    }
  }

  const handleTest = async () => {
    setLoading(true)
    setStatus(null)
    setTestSuccess(false)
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
    <div style={{ minHeight: '100vh', padding: '32px', background: 'linear-gradient(135deg, #f5f0ff 0%, #e6d5f7 100%)' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        {/* Header Card */}
        <Card
          style={{
            marginBottom: 24,
            borderRadius: 16,
            boxShadow: '0 4px 20px rgba(114, 46, 209, 0.1)',
            border: 'none',
            background: 'linear-gradient(135deg, #fff 0%, #fafafa 100%)'
          }}
          bodyStyle={{ padding: 32 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: 'linear-gradient(135deg, #722ed1 0%, #9254de 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(114, 46, 209, 0.3)'
              }}
            >
              <DatabaseOutlined style={{ fontSize: 32, color: '#fff' }} />
            </div>
            <div style={{ flex: 1 }}>
              <Title level={2} style={{ margin: 0, color: '#262626' }}>
                Configuração do Banco de Dados
              </Title>
              <Text type="secondary" style={{ fontSize: 15 }}>
                Configure a conexão com o banco de dados MySQL ou SQLite
              </Text>
            </div>
          </div>

          {status && (
            <Alert
              message={status.message}
              type={status.type}
              showIcon
              closable
              onClose={() => setStatus(null)}
              style={{
                borderRadius: 12,
                marginTop: 16,
                fontSize: 15
              }}
            />
          )}
        </Card>

        {/* Main Configuration Card */}
        <Card
          style={{
            borderRadius: 16,
            boxShadow: '0 4px 20px rgba(114, 46, 209, 0.1)',
            border: 'none',
            background: '#fff'
          }}
          bodyStyle={{ padding: 32 }}
        >
          <Form layout="vertical" onFinish={handleSave}>
            {/* Database Type Selection */}
            <Card
              style={{
                marginBottom: 24,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #f9f0ff 0%, #efdbff 100%)',
                border: '1px solid #d3adf7'
              }}
              bodyStyle={{ padding: 24 }}
            >
              <div style={{ marginBottom: 16 }}>
                <Text strong style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DatabaseOutlined style={{ color: '#722ed1' }} />
                  Tipo de Banco de Dados
                </Text>
              </div>
              <Select
                value={config.dbType}
                onChange={(value) => {
                  setConfig({ ...config, dbType: value })
                  setTestSuccess(false)
                }}
                size="large"
                style={{ width: '100%', borderRadius: 12 }}
              >
                <Select.Option value="mysql">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CloudServerOutlined style={{ color: '#722ed1' }} />
                    <span>MySQL</span>
                  </div>
                </Select.Option>
                <Select.Option value="sqlite">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <DatabaseOutlined style={{ color: '#722ed1' }} />
                    <span>SQLite</span>
                  </div>
                </Select.Option>
              </Select>
            </Card>

            {/* MySQL Configuration */}
            {config.dbType === 'mysql' && (
              <Card
                style={{
                  marginBottom: 24,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%)',
                  border: '1px solid #bae7ff'
                }}
                bodyStyle={{ padding: 24 }}
              >
                <div style={{ marginBottom: 20 }}>
                  <Text strong style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CloudServerOutlined style={{ color: '#722ed1' }} />
                    Configurações MySQL
                  </Text>
                </div>
                <Row gutter={[16, 0]}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label={<Text strong>Host</Text>}
                      name="host"
                      rules={[{ required: true, message: 'Por favor, insira o host!' }]}
                    >
                      <Input
                        name="host"
                        placeholder="localhost"
                        value={config.host}
                        onChange={handleChange}
                        size="large"
                        style={{ borderRadius: 12 }}
                        prefix={<CloudServerOutlined style={{ color: '#722ed1' }} />}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label={<Text strong>Porta</Text>}
                      name="port"
                      rules={[{ required: true, message: 'Por favor, insira a porta!' }]}
                    >
                      <Input
                        name="port"
                        type="number"
                        placeholder="3306"
                        value={config.port}
                        onChange={handleChange}
                        size="large"
                        style={{ borderRadius: 12 }}
                      />
                    </Form.Item>
                  </Col>
                </Row>
                <Row gutter={[16, 0]}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label={<Text strong>Usuário</Text>}
                      name="username"
                      rules={[{ required: true, message: 'Por favor, insira o usuário!' }]}
                    >
                      <Input
                        name="username"
                        placeholder="root"
                        value={config.username}
                        onChange={handleChange}
                        size="large"
                        style={{ borderRadius: 12 }}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label={<Text strong>Senha</Text>}
                      name="password"
                      rules={[{ required: true, message: 'Por favor, insira a senha!' }]}
                    >
                      <Input.Password
                        name="password"
                        placeholder="Password"
                        value={config.password}
                        onChange={handleChange}
                        size="large"
                        style={{ borderRadius: 12 }}
                      />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item
                  label={<Text strong>Nome do Banco de Dados</Text>}
                  name="mysqlDatabase"
                  rules={[{ required: true, message: 'Por favor, insira o nome do banco!' }]}
                >
                  <Input
                    name="mysqlDatabase"
                    placeholder="timeclock_db"
                    value={config.mysqlDatabase}
                    onChange={handleChange}
                    size="large"
                    style={{ borderRadius: 12 }}
                    prefix={<DatabaseOutlined style={{ color: '#722ed1' }} />}
                  />
                </Form.Item>
              </Card>
            )}

            {/* SQLite Configuration */}
            {config.dbType === 'sqlite' && (
              <Card
                style={{
                  marginBottom: 24,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%)',
                  border: '1px solid #bae7ff'
                }}
                bodyStyle={{ padding: 24 }}
              >
                <div style={{ marginBottom: 20 }}>
                  <Text strong style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <DatabaseOutlined style={{ color: '#722ed1' }} />
                    Configurações SQLite
                  </Text>
                </div>
                <Form.Item
                  label={<Text strong>Caminho do Banco de Dados</Text>}
                  name="sqlitePath"
                  rules={[{ required: true, message: 'Por favor, selecione o caminho!' }]}
                >
                  <Space.Compact style={{ width: '100%' }}>
                    <Input
                      value={config.sqlitePath}
                      readOnly
                      size="large"
                      style={{
                        borderRadius: '12px 0 0 12px',
                        background: '#fff'
                      }}
                      prefix={<FolderOpenOutlined style={{ color: '#722ed1' }} />}
                    />
                    <Button
                      icon={<FolderOpenOutlined />}
                      onClick={handleFileSelect}
                      size="large"
                      style={{
                        borderRadius: '0 12px 12px 0',
                        background: 'linear-gradient(135deg, #722ed1 0%, #9254de 100%)',
                        border: 'none',
                        color: '#fff',
                        fontWeight: 600
                      }}
                    >
                      Procurar
                    </Button>
                  </Space.Compact>
                </Form.Item>
                <div
                  style={{
                    marginTop: 12,
                    padding: 12,
                    background: '#fff',
                    borderRadius: 8,
                    border: '1px solid #d3adf7'
                  }}
                >
                  <Text type="secondary" style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <InfoCircleOutlined style={{ color: '#722ed1' }} />
                    O arquivo SQLite será criado automaticamente no caminho especificado
                  </Text>
                </div>
              </Card>
            )}

            <Divider style={{ margin: '24px 0' }} />

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Button
                type="default"
                icon={<CheckCircleOutlined />}
                onClick={handleTest}
                loading={loading}
                size="large"
                style={{
                  height: 56,
                  fontSize: 16,
                  fontWeight: 600,
                  borderRadius: 12,
                  flex: 1,
                  minWidth: 200,
                  border: testSuccess ? '2px solid #52c41a' : '1px solid #d9d9d9',
                  background: testSuccess ? 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)' : '#fff',
                  color: testSuccess ? '#52c41a' : undefined
                }}
              >
                {testSuccess ? '✓ Conexão Testada' : 'Testar Conexão'}
              </Button>
              <Button
                type="primary"
                icon={<SaveOutlined />}
                htmlType="submit"
                loading={loading}
                size="large"
                style={{
                  height: 56,
                  fontSize: 16,
                  fontWeight: 600,
                  borderRadius: 12,
                  flex: 1,
                  minWidth: 200,
                  background: 'linear-gradient(135deg, #722ed1 0%, #9254de 100%)',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(114, 46, 209, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(114, 46, 209, 0.5)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(114, 46, 209, 0.4)'
                }}
              >
                Salvar e Continuar
              </Button>
            </div>
          </Form>
        </Card>

        {/* Info Card */}
        <Card
          style={{
            marginTop: 24,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%)',
            border: '1px solid #bae7ff'
          }}
          bodyStyle={{ padding: 20 }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <InfoCircleOutlined style={{ fontSize: 20, color: '#722ed1', marginTop: 2 }} />
            <div>
              <Text strong style={{ fontSize: 14, color: '#722ed1', display: 'block', marginBottom: 8 }}>
                Informações Importantes
              </Text>
              <Text type="secondary" style={{ fontSize: 13, lineHeight: 1.6 }}>
                {config.dbType === 'mysql' ? (
                  <>
                    Certifique-se de que o servidor MySQL está em execução e que as credenciais estão corretas.
                    O banco de dados será criado automaticamente se não existir.
                  </>
                ) : (
                  <>
                    O SQLite é uma opção mais simples e não requer configuração de servidor.
                    O arquivo será criado automaticamente no caminho especificado.
                  </>
                )}
              </Text>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
