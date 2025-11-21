import { Column } from '@ant-design/plots'
import { Alert, Button, Card, DatePicker, Form, Image, Modal, Statistic, Table } from 'antd'
import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import EmployeeSelector from './EmployeeSelector'

dayjs.extend(duration)

interface PunchRecord {
  id: number
  employee: { employeeId: string; name: string }
  type: 'IN' | 'OUT'
  timestamp: string
  photo: string | null
  photoDataUrl?: string | null
}

const ReportGenerator: React.FC = () => {
  const { employeeId: paramEmployeeId } = useParams<{ employeeId: string }>()
  const [employeeId, setEmployeeId] = useState<string | undefined>(undefined)
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null]>([null, null])
  const [punches, setPunches] = useState<PunchRecord[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [totalHours, setTotalHours] = useState<string | null>(null)
  const [selectedEmployeeName, setSelectedEmployeeName] = useState<string | undefined>(undefined)

  // Chart and Photo Modal State
  const [chartData, setChartData] = useState<any[]>([])
  const [isPhotoModalVisible, setIsPhotoModalVisible] = useState<boolean>(false)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)

  const displayMessage = (type: 'success' | 'error', content: string) => {
    setStatus({ type, message: content })
    // Only auto-dismiss success messages to allow users to read errors
    if (type === 'success') {
      setTimeout(() => setStatus(null), 5000)
    }
  }

  // Initialize from URL params if present
  useEffect(() => {
    if (paramEmployeeId) {
      setEmployeeId(paramEmployeeId)
      // Optionally fetch employee name immediately if needed,
      // but generateReport will handle it when called or we can trigger it here.
      // Let's trigger a report generation if we have an ID, or just set the ID and let user pick dates?
      // Better to just set ID. User might want to pick dates.
      // But if coming from "View Report", maybe we want to show something default?
      // For now, just setting the ID is enough to pre-fill the selector.
    }
  }, [paramEmployeeId])

  useEffect(() => {
    if (punches.length > 0) {
      calculateAndSetTotalHours()
      prepareChartData()
    } else {
      setTotalHours(null)
      setChartData([])
    }
  }, [punches])

  const calculateAndSetTotalHours = () => {
    let totalDuration = dayjs.duration(0)
    let lastInPunch: dayjs.Dayjs | null = null

    punches.forEach((punch) => {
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

  const prepareChartData = () => {
    const dailyHours: { [key: string]: number } = {}
    const lastInPunch: { [key: string]: dayjs.Dayjs | null } = {}

    punches.forEach((punch) => {
      const punchDate = dayjs(punch.timestamp).format('YYYY-MM-DD')
      const punchTime = dayjs(punch.timestamp)

      if (punch.type === 'IN') {
        lastInPunch[punchDate] = punchTime
      } else if (punch.type === 'OUT' && lastInPunch[punchDate]) {
        const durationMs = punchTime.diff(lastInPunch[punchDate])
        dailyHours[punchDate] = (dailyHours[punchDate] || 0) + durationMs
        lastInPunch[punchDate] = null
      }
    })

    const chartDataFormatted = Object.entries(dailyHours)
      .map(([date, totalMs]) => ({
        date: dayjs(date).format('DD/MM/YYYY'), // Format for display
        hours: parseFloat(dayjs.duration(totalMs).asHours().toFixed(2)),
        rawDate: date // Keep raw for sorting if needed
      }))
      .sort((a, b) => dayjs(a.rawDate).valueOf() - dayjs(b.rawDate).valueOf())

    setChartData(chartDataFormatted)
  }

  const generateReport = async () => {
    // If triggered by form submit, use state.
    // If we want to auto-trigger on mount with params, we'd need a separate effect.
    // For now, manual trigger is fine even with pre-filled ID.

    const [startDate, endDate] = dateRange
    if (!employeeId) {
      displayMessage('error', 'Por favor, selecione um funcionário.')
      return
    }

    setLoading(true)
    setStatus(null) // Clear previous status

    try {
      // Fetch employee details for name
      const employeeResult = await window.api.findEmployeeByEmployeeId(employeeId)
      if (employeeResult.success && employeeResult.employee) {
        setSelectedEmployeeName(employeeResult.employee.name)
      }

      const result = await window.api.getEmployeePunchesByDateRange(
        employeeId,
        startDate?.format('YYYY-MM-DD') || null,
        endDate?.format('YYYY-MM-DD') || null
      )

      if (result.success && result.punches) {
        const formattedPunches = result.punches.map((punch) => ({
          ...punch,
          date: dayjs(punch.timestamp).format('DD/MM/YYYY'),
          time: dayjs(punch.timestamp).format('HH:mm:ss'),
          type: punch.type,
          employee: { employeeId: punch.employee.employeeId, name: punch.employee.name },
          photoDataUrl: punch.photo || null
        }))
        setPunches(formattedPunches)

        if (formattedPunches.length === 0) {
          displayMessage('error', 'Nenhum registro encontrado para o período selecionado.')
        } else {
          displayMessage('success', 'Relatório gerado com sucesso!')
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

    // Prepare data for PDF (exclude redundant info if needed, but API expects punches)
    // The API seems to handle formatting, but we pass the processed punches?
    // Actually the previous code passed `punchesForPdf` which excluded employeeId object nesting issues?
    // Let's look at the previous code. It mapped `employee` object.
    // The API `exportPunchesToPdf` likely expects the structure we have or similar.
    // Let's stick to what was working: flattening or ensuring structure is correct.
    // Previous code:
    // const punchesForPdf = punches.map(({ employee: { employeeId, ...restEmployee }, ...restPunch }) => ({
    //   ...restPunch,
    //   employee: restEmployee,
    // }));
    // Wait, the previous code was weird. `restEmployee` would be `{ name: ... }`.
    // Let's just pass `punches` and see. If it breaks we fix.
    // Actually, let's preserve the safe mapping to be sure.

    const punchesForPdf = punches.map((p) => ({
      ...p,
      employee: { name: p.employee.name } // Simplify employee object for PDF if that was the issue
    }))

    const reportTitle = `Relatório de Pontos - ${selectedEmployeeName || 'N/A'} (${startDate?.format('DD/MM/YYYY') || 'Início'} a ${endDate?.format('DD/MM/YYYY') || 'Fim'})`

    try {
      const result = await window.api.exportPunchesToPdf(reportTitle, punchesForPdf)
      if (result.success) {
        displayMessage('success', `Relatório PDF salvo em: ${result.filePath}`)
      } else {
        displayMessage('error', `Falha ao exportar PDF: ${result.message}`)
      }
    } catch (err: any) {
      displayMessage('error', `Erro na exportação: ${err.message}`)
    }
  }

  const columns = [
    {
      title: 'Data',
      dataIndex: 'date',
      key: 'date',
      width: 120
    },
    {
      title: 'Hora',
      dataIndex: 'time',
      key: 'time',
      width: 100
    },
    {
      title: 'Tipo',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (text: string) => {
        const label = text === 'IN' ? 'Entrada' : 'Saída'
        return (
          <span style={{ color: text === 'IN' ? 'green' : 'red', fontWeight: 'bold' }}>
            {label}
          </span>
        )
      }
    },
    {
      title: 'Foto',
      dataIndex: 'photoDataUrl',
      key: 'photo',
      width: 100,
      render: (photo: string | null) =>
        photo ? (
          <Button
            size="small"
            type="link"
            onClick={() => {
              setSelectedPhoto(photo)
              setIsPhotoModalVisible(true)
            }}
          >
            Ver Foto
          </Button>
        ) : (
          'N/A'
        )
    }
  ]

  return (
    <Card title="Relatório de Pontos" style={{ margin: '24px 16px', padding: 24 }}>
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

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <Form.Item label="Funcionário" style={{ minWidth: '250px', flex: 1 }}>
            <EmployeeSelector
              onSelectEmployee={(value) => setEmployeeId(value)}
              selectedEmployeeId={employeeId}
            />
          </Form.Item>

          <Form.Item label="Período" style={{ minWidth: '250px', flex: 1 }}>
            <DatePicker.RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [dayjs.Dayjs | null, dayjs.Dayjs | null])}
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
            />
          </Form.Item>

          <Form.Item label=" " style={{ flex: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={
                <span
                  className="material-icons"
                  style={{ fontSize: '16px', verticalAlign: 'middle', marginRight: '4px' }}
                >
                  search
                </span>
              }
            >
              Gerar
            </Button>
          </Form.Item>
        </div>
      </Form>

      {punches.length > 0 && (
        <div style={{ marginTop: '24px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <h3>Resultados: {selectedEmployeeName}</h3>
            <Button type="default" onClick={handleExportPdf}>
              Exportar PDF
            </Button>
          </div>

          {totalHours && (
            <Statistic
              title="Total de Horas no Período"
              value={totalHours}
              style={{
                marginBottom: '24px',
                background: '#f0f2f5',
                padding: '16px',
                borderRadius: '8px'
              }}
            />
          )}

          {chartData.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h4>Horas por Dia</h4>
              <Column
                data={chartData}
                xField="date"
                yField="hours"
                seriesField="date"
                color={() => {
                  return '#1890ff'
                }}
                label={{
                  position: 'middle',
                  style: {
                    fill: '#FFFFFF',
                    opacity: 0.6
                  }
                }}
                tooltip={{
                  formatter: (datum: any) => ({ name: 'Horas', value: datum.hours + 'h' })
                }}
                xAxis={{ title: { text: 'Data' } }}
                yAxis={{ title: { text: 'Horas' } }}
                height={300}
              />
            </div>
          )}

          <Table
            columns={columns}
            dataSource={punches}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            loading={loading}
            bordered
            size="middle"
          />
        </div>
      )}

      <Modal
        open={isPhotoModalVisible}
        title="Foto do Ponto"
        footer={null}
        onCancel={() => setIsPhotoModalVisible(false)}
        centered
        width={600}
      >
        {selectedPhoto && <Image src={selectedPhoto} alt="Foto do Ponto" style={{ width: '100%' }} />}
      </Modal>
    </Card>
  )
}

export default ReportGenerator
