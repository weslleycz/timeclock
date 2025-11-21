import {
  LoginOutlined,
  LogoutOutlined,
  CameraOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  UserOutlined,
  CheckCircleOutlined
} from '@ant-design/icons'
import { Alert, Button, Card, Space, Spin, Typography, Row, Col, Statistic, Badge } from 'antd'
import React, { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import EmployeeSelector from './EmployeeSelector'
import WebcamCapture from './WebcamCapture'

const { Title, Text } = Typography

interface TimeClockProps {
  onPunchRecorded: () => void
}

const TimeClock: React.FC<TimeClockProps> = ({ onPunchRecorded }) => {
  const [employeeId, setEmployeeId] = useState<string | undefined>(undefined)
  const [employeeName, setEmployeeName] = useState<string | undefined>(undefined)
  const [capturedImagePath, setCapturedImagePath] = useState<string | null>(null)
  const [isCapturing, setIsCapturing] = useState<boolean>(false)
  const [currentPunchType, setCurrentPunchType] = useState<'IN' | 'OUT' | null>(null)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [currentTime, setCurrentTime] = useState<string>(dayjs().format('HH:mm:ss'))
  const [currentDate, setCurrentDate] = useState<string>(dayjs().format('DD/MM/YYYY'))

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(dayjs().format('HH:mm:ss'))
      setCurrentDate(dayjs().format('DD/MM/YYYY'))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const fetchEmployeeName = async () => {
      if (employeeId) {
        const employeeResult = await window.api.findEmployeeByEmployeeId(employeeId)
        if (employeeResult.success && employeeResult.employee) {
          setEmployeeName(employeeResult.employee.name)
        } else {
          setEmployeeName(undefined)
        }
      } else {
        setEmployeeName(undefined)
      }
    }
    fetchEmployeeName()
  }, [employeeId])

  const displayMessage = (type: 'success' | 'error', content: string) => {
    setStatus({ type, message: content })
    setTimeout(() => setStatus(null), 5000)
  }

  const handleCapture = async (imageData: string) => {
    setIsCapturing(false)
    console.log(
      'Captured image data (TimeClock - first 50 chars):',
      imageData.substring(0, 50) + '...'
    )
    console.log('Captured image data (TimeClock - length):', imageData.length)

    if (!imageData || !imageData.startsWith('data:image/jpeg;base64,')) {
      displayMessage('error', 'Erro: Dados da imagem inválidos. Formato esperado: base64 JPEG.')
      console.error(
        'Invalid image data format in TimeClock.',
        imageData ? imageData.substring(0, 100) + '...' : 'No data'
      )
      return
    }

    // Display image immediately from base64 string
    setCapturedImagePath(imageData)

    if (employeeId && currentPunchType) {
      const employeeResult = await window.api.findEmployeeByEmployeeId(employeeId)
      const name =
        employeeResult.success && employeeResult.employee
          ? employeeResult.employee.name
          : employeeId

      const savePunchResult = await window.api.savePunch(employeeId, currentPunchType, imageData)
      if (savePunchResult.success) {
        displayMessage(
          'success',
          `${currentPunchType === 'IN' ? 'Entrada' : 'Saída'} registrada com sucesso para ${name}!`
        )
        onPunchRecorded()
        setCapturedImagePath(null)
        setCurrentPunchType(null)
      } else {
        displayMessage('error', `Falha ao registrar ponto: ${savePunchResult.message}`)
        console.error('Failed to save punch:', savePunchResult.message)
      }
    } else {
      displayMessage('error', 'Dados insuficientes para registrar o ponto.')
    }
  }

  const handlePunch = async (type: 'IN' | 'OUT') => {
    if (!employeeId) {
      displayMessage('error', 'Por favor, selecione um funcionário.')
      return
    }

    const employeeResult = await window.api.findEmployeeByEmployeeId(employeeId)
    if (!employeeResult.success || !employeeResult.employee) {
      displayMessage('error', employeeResult.message || 'Funcionário não encontrado ou inativo.')
      return
    }

    setCurrentPunchType(type)
    setIsCapturing(true)
    setCapturedImagePath(null)
    setStatus(null)
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <Card
        style={{
          margin: 0,
          borderRadius: 16,
          boxShadow: '0 4px 20px rgba(114, 46, 209, 0.1)',
          border: 'none'
        }}
        bodyStyle={{ padding: 32 }}
      >
        {/* Header Section */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #722ed1 0%, #9254de 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(114, 46, 209, 0.3)'
                }}
              >
                <CameraOutlined style={{ fontSize: 28, color: '#fff' }} />
              </div>
              <div>
                <Title level={2} style={{ margin: 0, color: '#262626' }}>
                  Registro de Ponto
                </Title>
                <Text type="secondary" style={{ fontSize: 14 }}>
                  Sistema de controle de entrada e saída
                </Text>
              </div>
            </div>
            <Card
              style={{
                background: 'linear-gradient(135deg, #f9f0ff 0%, #efdbff 100%)',
                border: '1px solid #d3adf7',
                borderRadius: 12,
                minWidth: 200
              }}
              bodyStyle={{ padding: '16px 20px' }}
            >
              <div style={{ textAlign: 'center' }}>
                <ClockCircleOutlined style={{ fontSize: 20, color: '#722ed1', marginBottom: 8 }} />
                <div style={{ fontSize: 24, fontWeight: 600, color: '#722ed1', marginBottom: 4 }}>
                  {currentTime}
                </div>
                <div style={{ fontSize: 12, color: '#9254de' }}>{currentDate}</div>
              </div>
            </Card>
          </div>

          {/* Employee Selection Card */}
          <Card
            style={{
              background: 'linear-gradient(135deg, #fafafa 0%, #f0f0f0 100%)',
              borderRadius: 12,
              border: '1px solid #e8e8e8',
              marginBottom: 24
            }}
            bodyStyle={{ padding: 24 }}
          >
            <div style={{ marginBottom: 16 }}>
              <Text strong style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserOutlined style={{ color: '#722ed1' }} />
                Selecione o Funcionário
              </Text>
            </div>
            <EmployeeSelector
              onSelectEmployee={(value) => setEmployeeId(value)}
              selectedEmployeeId={employeeId}
            />
            {employeeName && (
              <div
                style={{
                  marginTop: 16,
                  padding: 12,
                  background: '#fff',
                  borderRadius: 8,
                  border: '1px solid #d3adf7',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 18 }} />
                <Text strong style={{ color: '#262626' }}>
                  {employeeName}
                </Text>
              </div>
            )}
          </Card>

          {status && (
            <Alert
              message={status.message}
              type={status.type}
              showIcon
              closable
              onClose={() => setStatus(null)}
              style={{
                borderRadius: 12,
                marginBottom: 24,
                fontSize: 15
              }}
            />
          )}
        </div>

        {/* Webcam Section */}
        {isCapturing && (
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 16,
              background: 'linear-gradient(135deg, #f9f0ff 0%, #efdbff 100%)',
              border: '2px solid #d3adf7'
            }}
            bodyStyle={{ padding: 32 }}
          >
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Badge
                status="processing"
                text={
                  <Text strong style={{ fontSize: 18, color: '#722ed1' }}>
                    {currentPunchType === 'IN' ? 'Registrando Entrada' : 'Registrando Saída'}
                  </Text>
                }
              />
            </div>
            <WebcamCapture onCapture={handleCapture} />
          </Card>
        )}

        {/* Captured Image Section */}
        {capturedImagePath && !isCapturing && (
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 16,
              background: '#fff',
              border: '2px solid #d3adf7'
            }}
            bodyStyle={{ padding: 24 }}
          >
            <div style={{ textAlign: 'center' }}>
              <Title level={4} style={{ marginBottom: 20, color: '#722ed1' }}>
                Foto Capturada
              </Title>
              <div
                style={{
                  display: 'inline-block',
                  padding: 8,
                  background: 'linear-gradient(135deg, #f9f0ff 0%, #efdbff 100%)',
                  borderRadius: 12,
                  marginBottom: 16
                }}
              >
                <img
                  src={capturedImagePath}
                  alt="Capturado"
                  style={{
                    maxWidth: '100%',
                    maxHeight: 400,
                    borderRadius: 8,
                    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)',
                    display: 'block'
                  }}
                />
              </div>
              <Button
                danger
                icon={<DeleteOutlined />}
                onClick={() => setCapturedImagePath(null)}
                style={{ borderRadius: 8 }}
              >
                Limpar Foto
              </Button>
            </div>
          </Card>
        )}

        {/* Action Buttons */}
        {!isCapturing && (
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12}>
              <Button
                type="primary"
                size="large"
                icon={<LoginOutlined />}
                onClick={() => handlePunch('IN')}
                disabled={!employeeId}
                block
                style={{
                  height: 72,
                  fontSize: 18,
                  fontWeight: 600,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #52c41a 0%, #73d13d 100%)',
                  border: 'none',
                  boxShadow: '0 6px 20px rgba(82, 196, 26, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(82, 196, 26, 0.5)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(82, 196, 26, 0.4)'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span>ENTRADA</span>
                  <Text style={{ fontSize: 12, opacity: 0.9, fontWeight: 400 }}>Registrar Chegada</Text>
                </div>
              </Button>
            </Col>
            <Col xs={24} sm={12}>
              <Button
                size="large"
                icon={<LogoutOutlined />}
                onClick={() => handlePunch('OUT')}
                disabled={!employeeId}
                block
                style={{
                  height: 72,
                  fontSize: 18,
                  fontWeight: 600,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)',
                  border: 'none',
                  color: '#fff',
                  boxShadow: '0 6px 20px rgba(255, 77, 79, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(255, 77, 79, 0.5)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(255, 77, 79, 0.4)'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span>SAÍDA</span>
                  <Text style={{ fontSize: 12, opacity: 0.9, fontWeight: 400, color: '#fff' }}>
                    Registrar Partida
                  </Text>
                </div>
              </Button>
            </Col>
          </Row>
        )}

        {/* Info Card */}
        {employeeId && !isCapturing && (
          <Card
            style={{
              marginTop: 24,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%)',
              border: '1px solid #bae7ff'
            }}
            bodyStyle={{ padding: 20 }}
          >
            <Row gutter={16}>
              <Col xs={24} sm={8}>
                <Statistic
                  title="Funcionário"
                  value={employeeName || 'Não selecionado'}
                  prefix={<UserOutlined style={{ color: '#722ed1' }} />}
                  valueStyle={{ color: '#722ed1', fontSize: 16 }}
                />
              </Col>
              <Col xs={24} sm={8}>
                <Statistic
                  title="Status"
                  value={capturedImagePath ? 'Foto Capturada' : 'Aguardando'}
                  prefix={<CameraOutlined style={{ color: '#722ed1' }} />}
                  valueStyle={{ color: capturedImagePath ? '#52c41a' : '#faad14', fontSize: 16 }}
                />
              </Col>
              <Col xs={24} sm={8}>
                <Statistic
                  title="Ação"
                  value={currentPunchType === 'IN' ? 'Entrada' : currentPunchType === 'OUT' ? 'Saída' : 'Nenhuma'}
                  prefix={<ClockCircleOutlined style={{ color: '#722ed1' }} />}
                  valueStyle={{ color: '#722ed1', fontSize: 16 }}
                />
              </Col>
            </Row>
          </Card>
        )}
      </Card>
    </div>
  )
}

export default TimeClock
