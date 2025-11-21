import { Alert, Button, Card, DatePicker, Form, Space, Statistic, Table } from 'antd'; // Import Statistic
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import React, { useEffect, useState } from 'react';
import EmployeeSelector from './EmployeeSelector';

dayjs.extend(duration)

interface PunchRecord {
  id: number
  employee: { employeeId: string; name: string }
  type: 'IN' | 'OUT'
  timestamp: string
  photo: string | null
}

const ReportGenerator: React.FC = () => {
  const [employeeId, setEmployeeId] = useState<string | undefined>(undefined) // Changed to undefined to match EmployeeSelector
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null]>([null, null]) // Use dayjs for DatePicker
  const [punches, setPunches] = useState<PunchRecord[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [totalHours, setTotalHours] = useState<string | null>(null) // New state for total hours
  const [selectedEmployeeName, setSelectedEmployeeName] = useState<string | undefined>(undefined) // New state for employee name

  const displayMessage = (type: 'success' | 'error', content: string) => {
    setStatus({ type, message: content })
    setTimeout(() => setStatus(null), 5000) // Clear message after 5 seconds
  }

  useEffect(() => {
    if (punches.length > 0) {
      calculateAndSetTotalHours()
    } else {
      setTotalHours(null)
    }
  }, [punches])

  const calculateAndSetTotalHours = () => {
    let totalDuration = dayjs.duration(0)
    let lastInPunch: dayjs.Dayjs | null = null

    punches.forEach(punch => {
      const punchTime = dayjs(punch.timestamp)
      if (punch.type === 'IN') {
        lastInPunch = punchTime
      } else if (punch.type === 'OUT' && lastInPunch) {
        totalDuration = totalDuration.add(punchTime.diff(lastInPunch))
        lastInPunch = null // Reset after a pair is found
      }
    })

    const hours = Math.floor(totalDuration.asHours())
    const minutes = totalDuration.minutes()
    const seconds = totalDuration.seconds()
    setTotalHours(`${hours}h ${minutes}m ${seconds}s`)
  }

  const generateReport = async () => {
    const [startDate, endDate] = dateRange
    if (!employeeId) {
      displayMessage('error', 'Por favor, selecione um funcionário.') // Changed message
      return
    }

    setLoading(true)
    try {
      const result = await window.api.getEmployeePunchesByDateRange(employeeId, startDate?.format('YYYY-MM-DD') || null, endDate?.format('YYYY-MM-DD') || null)

        if (result.success && result.punches) {
          if (result.punches.length > 0 && result.punches[0].photo) {
             console.log('ReportGenerator: First punch photo data (start):', result.punches[0].photo.substring(0, 100))
             console.log('ReportGenerator: First punch photo data length:', result.punches[0].photo.length)
          }
          const formattedPunches = result.punches.map(punch => ({
            ...punch,
            date: dayjs(punch.timestamp).format('DD/MM/YYYY'), // Extract and format date in BR format
            time: dayjs(punch.timestamp).format('HH:mm:ss'), // Extract and format time
            type: punch.type === 'IN' ? 'Entrada' : 'Saída',
            employee: { employeeId: punch.employee.employeeId, name: punch.employee.name }
          }))
          setPunches(formattedPunches)
          displayMessage('success', 'Relatório gerado com sucesso!')
          if (employeeId) {
            // Fetch employee name for PDF title
            const employeeResult = await window.api.findEmployeeByEmployeeId(employeeId)
            if (employeeResult.success && employeeResult.employee) {
              setSelectedEmployeeName(employeeResult.employee.name)
            }
          }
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
      const [startDate, endDate] = dateRange
      // Filter out employeeId from punches for PDF export, and use selectedEmployeeName for title
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const punchesForPdf = punches.map(({ employee: { employeeId, ...restEmployee }, ...restPunch }) => ({
        ...restPunch,
        employee: restEmployee, // Exclude employeeId
      }))
      const reportTitle = `Relatório de Pontos - ${selectedEmployeeName || 'N/A'} (${startDate?.format('DD/MM/YYYY')} a ${endDate?.format('DD/MM/YYYY')})`
      const result = await window.api.exportPunchesToPdf(reportTitle, punchesForPdf) // Pass punchesForPdf
      if (result.success) {
        displayMessage('success', `Relatório PDF salvo em: ${result.filePath}`)
      } else {
        displayMessage('error', `Falha ao exportar PDF: ${result.message}`)
      }
    }
  
    const columns = [
      {
        title: 'ID do Ponto',
        dataIndex: 'id',
        key: 'id',
      },
      {
        title: 'ID do Funcionário',
        dataIndex: 'employee',
        key: 'employeeId',
        render: (employee: { employeeId: string; name: string }) => employee.employeeId,
      },
      {
        title: 'Nome do Funcionário',
        dataIndex: 'employee',
        key: 'employeeName',
        render: (employee: { employeeId: string; name: string }) => employee.name,
      },
      {
        title: 'Tipo',
        dataIndex: 'type',
        key: 'type',
      },
      {
        title: 'Data',
        dataIndex: 'date',
        key: 'date',
      },
      {
        title: 'Hora',
        dataIndex: 'time',
        key: 'time',
      },
      {
        title: 'Foto',
        dataIndex: 'photo',
        key: 'photo',
        render: (photo: string | null) => (photo ? 'Sim' : 'Não'),
      },
    ];

  const displayColumns = columns.filter(column => column.key !== 'employeeId' && column.key !== 'timestamp') // Remove old timestamp column

  return (
    <Card title="Gerador de Relatórios" style={{ margin: '24px 16px', padding: 24 }}>
      <Form layout="vertical" onFinish={generateReport}>
        {status && (
          <Alert
            message={status.message}
            type={status.type}
            showIcon
            style={{ marginBottom: '16px' }}
            closable
            onClose={() => setStatus(null)}
          />
        )}

        <Form.Item label="Funcionário">
          <EmployeeSelector
            onSelectEmployee={(value) => setEmployeeId(value)}
            selectedEmployeeId={employeeId}
          />
        </Form.Item>

        <Form.Item label="Período">
          <DatePicker.RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as [dayjs.Dayjs | null, dayjs.Dayjs | null])}
            style={{ width: '100%' }}
          />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading}>
              Gerar Relatório
            </Button>
            {punches.length > 0 && (
              <Button type="default" onClick={handleExportPdf}>
                Exportar para PDF
              </Button>
            )}
          </Space>
        </Form.Item>
      </Form>

      {punches.length > 0 && (
        <div style={{ marginTop: '24px' }}>
          <h3>Resultados do Relatório</h3>
          {totalHours && (
            <Statistic title="Total de Horas Trabalhadas" value={totalHours} style={{ marginBottom: '16px' }} />
          )}
          <Table
            columns={displayColumns} // Use displayColumns here
            dataSource={punches}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            loading={loading}
          />
        </div>
      )}
    </Card>
  )
}

export default ReportGenerator
