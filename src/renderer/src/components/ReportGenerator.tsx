import React, { useState } from 'react'
import dayjs from 'dayjs' // Keep dayjs for date manipulation

interface PunchRecord {
  id: number
  employee: { employeeId: string; name: string }
  type: 'IN' | 'OUT'
  timestamp: string
  photo: Buffer | null // Changed from photoPath: string | null
}

const ReportGenerator: React.FC = () => {
  const [employeeId, setEmployeeId] = useState<string>('')
  const [startDate, setStartDate] = useState<string>('') // Use string for native date input
  const [endDate, setEndDate] = useState<string>('') // Use string for native date input
  const [punches, setPunches] = useState<PunchRecord[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)

  const displayMessage = (type: 'success' | 'error', content: string) => {
    setStatus({ type, message: content })
    setTimeout(() => setStatus(null), 5000) // Clear message after 5 seconds
  }

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setStartDate(e.target.value)
  }

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEndDate(e.target.value)
  }

  const generateReport = async () => {
    if (!employeeId) {
      displayMessage('error', 'Por favor, insira o ID do funcionário.')
      return
    }
    if (!startDate || !endDate) {
      displayMessage('error', 'Por favor, selecione um período.')
      return
    }

    setLoading(true)
    try {
      const result = await window.api.getEmployeePunchesByDateRange(employeeId, startDate, endDate)

      if (result.success && result.punches) {
        const formattedPunches = result.punches.map(punch => ({
          ...punch,
          timestamp: new Date(punch.timestamp).toLocaleString(), // Format timestamp for display
          employee: { employeeId: punch.employee.employeeId, name: punch.employee.name }
        }))
        setPunches(formattedPunches)
        displayMessage('success', 'Relatório gerado com sucesso!')
      } else {
        displayMessage('error', result.message || 'Falha ao gerar relatório.')
        setPunches([])
      }
    } catch (error: any) {
      displayMessage('error', `Erro ao gerar relatório: ${error.message}`)
      console.error('Error generating report:', error)
      setPunches([])
    } finally {
      setLoading(false)
    }
  }

  const handleExportPdf = async () => {
    if (punches.length === 0) {
      displayMessage('error', 'Nenhum dado para exportar.')
      return
    }
    const reportTitle = `Relatório de Pontos - ${employeeId} (${dayjs(startDate).format('DD/MM/YYYY')} a ${dayjs(endDate).format('DD/MM/YYYY')})`
    const result = await window.api.exportPunchesToPdf(reportTitle, punches)
    if (result.success) {
      displayMessage('success', `Relatório PDF salvo em: ${result.filePath}`)
    } else {
      displayMessage('error', `Falha ao exportar PDF: ${result.message}`)
    }
  }

  return (
    <div className="card container mt-3 mb-3">
      <h2 className="text-center mb-3">Gerador de Relatórios</h2>
      <div className="d-flex flex-column gap-3">
        {status && (
          <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-error'}`}>
            {status.message}
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="employeeId" className="form-label">ID do Funcionário</label>
          <input
            type="text"
            id="employeeId"
            className="form-control"
            placeholder="ID do Funcionário"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
          />
        </div>

        <div className="d-flex gap-3 mb-3">
          <div style={{ flex: 1 }}>
            <label htmlFor="startDate" className="form-label">Data de Início</label>
            <input
              type="date"
              id="startDate"
              className="form-control"
              value={startDate}
              onChange={handleStartDateChange}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label htmlFor="endDate" className="form-label">Data de Fim</label>
            <input
              type="date"
              id="endDate"
              className="form-control"
              value={endDate}
              onChange={handleEndDateChange}
            />
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={generateReport}
          disabled={loading}
        >
          Gerar Relatório
        </button>

        {punches.length > 0 && (
          <button
            className="btn btn-secondary mt-2"
            onClick={handleExportPdf}
          >
            Exportar para PDF
          </button>
        )}

        {punches.length > 0 && (
          <div className="mt-3">
            <h3>Resultados do Relatório</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>ID do Ponto</th>
                  <th>ID do Funcionário</th>
                  <th>Nome do Funcionário</th>
                  <th>Tipo</th>
                  <th>Timestamp</th>
                  <th>Foto</th>
                </tr>
              </thead>
              <tbody>
                {punches.map(punch => (
                  <tr key={punch.id}>
                    <td>{punch.id}</td>
                    <td>{punch.employee.employeeId}</td>
                    <td>{punch.employee.name}</td>
                    <td>{punch.type}</td>
                    <td>{punch.timestamp}</td>
                    <td>
                      {punch.photo ? 'Sim' : 'Não'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default ReportGenerator
