import React, { useState } from 'react'
import WebcamCapture from './WebcamCapture'
import EmployeeSelector from './EmployeeSelector'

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
    setTimeout(() => setStatus(null), 5000) // Clear message after 5 seconds
  }

  const handleCapture = async (imageData: string) => {
    setIsCapturing(false)
    console.log('Captured image data (first 50 chars):', imageData.substring(0, 50) + '...')
    const saveImageResult = await window.api.saveImage(imageData)

    if (saveImageResult.success && saveImageResult.photoBuffer) {
      console.log('Image processed successfully.')
      setCapturedImagePath('data:image/jpeg;base64,' + saveImageResult.photoBuffer.toString('base64')) // Display image from buffer

      if (employeeId && currentPunchType && saveImageResult.photoBuffer) {
        const employeeResult = await window.api.findEmployeeByEmployeeId(employeeId)
        const employeeName = employeeResult.success && employeeResult.employee ? employeeResult.employee.name : employeeId

        const savePunchResult = await window.api.savePunch(employeeId, currentPunchType, saveImageResult.photoBuffer)
        if (savePunchResult.success) {
          displayMessage('success', `${currentPunchType === 'IN' ? 'Entrada' : 'Saída'} registrada com sucesso para o funcionário ${employeeName}!`)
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
    } else {
      displayMessage('error', `Falha ao salvar imagem: ${saveImageResult.message}`)
      console.error('Failed to save image:', saveImageResult.message)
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
    <div className="card container mt-3 mb-3">
      <h2 className="text-center mb-3">Registro de Ponto</h2>
      <div className="d-flex flex-column gap-3">
        <EmployeeSelector
          onSelectEmployee={(value) => setEmployeeId(value)}
          selectedEmployeeId={employeeId}
        />

        {status && (
          <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-error'}`}>
            {status.message}
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={() => handlePunch('IN')}
          disabled={isCapturing}
        >
          Entrada
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => handlePunch('OUT')}
          disabled={isCapturing}
        >
          Saída
        </button>

        {isCapturing && (
          <div className="text-center mt-3">
            <p>Capturando foto...</p>
            <WebcamCapture onCapture={handleCapture} />
          </div>
        )}

        {capturedImagePath && !isCapturing && (
          <div className="text-center mt-3">
            <p>Última foto capturada:</p>
            <img src={capturedImagePath} alt="Captured" style={{ maxWidth: '100%', marginTop: '10px' }} />
            <button className="btn btn-danger mt-3" onClick={() => setCapturedImagePath(null)}>
              Limpar Foto
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default TimeClock
