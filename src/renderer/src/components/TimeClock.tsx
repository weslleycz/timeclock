import { Alert, Button, Card, Space, Spin } from 'antd'
import React, { useState } from 'react'
import EmployeeSelector from './EmployeeSelector'
import WebcamCapture from './WebcamCapture'

interface TimeClockProps {
  onPunchRecorded: () => void
}

const TimeClock: React.FC<TimeClockProps> = ({ onPunchRecorded }) => {
  const [employeeId, setEmployeeId] = useState<string | undefined>(undefined)
  const [capturedImagePath, setCapturedImagePath] = useState<string | null>(null)
  const [isCapturing, setIsCapturing] = useState<boolean>(false)
  const [currentPunchType, setCurrentPunchType] = useState<'IN' | 'OUT' | null>(null)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)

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
      const employeeName =
        employeeResult.success && employeeResult.employee
          ? employeeResult.employee.name
          : employeeId

      // Pass base64 string directly to savePunch
      const savePunchResult = await window.api.savePunch(employeeId, currentPunchType, imageData)
      if (savePunchResult.success) {
        displayMessage(
          'success',
          `${currentPunchType === 'IN' ? 'Entrada' : 'Saída'} registrada com sucesso para o funcionário ${employeeName}!`
        )
        onPunchRecorded()
        setEmployeeId(undefined)
        setCapturedImagePath(null)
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
    setStatus(null) // Clear previous messages when starting a new punch
  }

  return (
    <Card title="Registro de Ponto" style={{ margin: '24px 16px', padding: 24 }}>
      <Space direction="vertical" style={{ width: '100%' }}>
        <EmployeeSelector
          onSelectEmployee={(value) => setEmployeeId(value)}
          selectedEmployeeId={employeeId}
        />

        {status && (
          <Alert
            message={status.message}
            type={status.type}
            showIcon
            closable
            onClose={() => setStatus(null)}
          />
        )}

        <Button
          type="primary"
          onClick={() => handlePunch('IN')}
          disabled={isCapturing || !employeeId}
          block
        >
          Entrada
        </Button>
        <Button onClick={() => handlePunch('OUT')} disabled={isCapturing || !employeeId} block>
          Saída
        </Button>

        {isCapturing && (
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <Spin tip="Capturando foto..." size="large" />
            <WebcamCapture onCapture={handleCapture} />
          </div>
        )}

        {capturedImagePath && !isCapturing && (
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <p>Última foto capturada:</p>
            <img
              src={capturedImagePath}
              alt="Capturado"
              style={{ maxWidth: '100%', marginTop: '10px' }}
            />
            <Button danger onClick={() => setCapturedImagePath(null)} style={{ marginTop: '16px' }}>
              Limpar Foto
            </Button>
          </div>
        )}
      </Space>
    </Card>
  )
}

export default TimeClock
