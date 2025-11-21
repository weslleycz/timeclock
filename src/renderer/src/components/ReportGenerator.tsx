import { Column } from '@ant-design/plots'
import {
  FileTextOutlined,
  SearchOutlined,
  FilePdfOutlined,
  PictureOutlined,
  CalendarOutlined
} from '@ant-design/icons'
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Form,
  Image,
  Modal,
  Statistic,
  Table,
  Typography
} from 'antd'
import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import EmployeeSelector from './EmployeeSelector'

const { Title } = Typography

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
  const [status, setStatus] = useState<{
    type: 'error' | 'success' | 'info'
    message: string
  } | null>(null)
  const [totalHours, setTotalHours] = useState<string | null>(null)
  const [selectedEmployeeName, setSelectedEmployeeName] = useState<string | undefined>(undefined)

  // Chart and Photo Modal State
  const [chartData, setChartData] = useState<any[]>([])
  const [isPhotoModalVisible, setIsPhotoModalVisible] = useState<boolean>(false)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)

  const displayMessage = (type: 'success' | 'error' | 'info', content: string) => {
    setStatus({ type, message: content })
    // Only auto-dismiss success messages to allow users to read errors
    if (type === 'success') {
      setTimeout(() => setStatus(null), 5000)
    }
  }

  const generateReport = useCallback(
    async (showSuccessMessage = false) => {
      const [startDate, endDate] = dateRange
      if (!employeeId) {
        return
      }

      setLoading(true)
      if (!showSuccessMessage) {
        setStatus(null) // Clear previous status only if not manually triggered
      }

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
            if (startDate || endDate) {
              displayMessage('error', 'Nenhum registro encontrado para o período selecionado.')
            } else {
              displayMessage('info', 'Nenhum registro encontrado para este funcionário.')
            }
          } else if (showSuccessMessage) {
            displayMessage('success', 'Relatório atualizado com sucesso!')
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
    },
    [employeeId, dateRange]
  )

  // Initialize from URL params if present
  useEffect(() => {
    if (paramEmployeeId) {
      setEmployeeId(paramEmployeeId)
    }
  }, [paramEmployeeId])

  // Auto-load report when employee is selected
  useEffect(() => {
    if (employeeId) {
      generateReport()
    } else {
      // Clear data when no employee is selected
      setPunches([])
      setSelectedEmployeeName(undefined)
    }
  }, [employeeId, generateReport])

  // Auto-reload when date range changes (if employee is selected)
  // @ts-ignore
  useEffect(() => {
    if (employeeId) {
      // Small delay to avoid too many calls when user is selecting dates
      const timeoutId = setTimeout(() => {
        generateReport()
      }, 300)
      return () => clearTimeout(timeoutId)
    }
  }, [dateRange, employeeId, generateReport])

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
            icon={<PictureOutlined />}
            onClick={() => {
              setSelectedPhoto(photo)
              setIsPhotoModalVisible(true)
            }}
            style={{ borderRadius: 6 }}
          >
            Ver Foto
          </Button>
        ) : (
          'N/A'
        )
    }
  ]

  return (
    <Card
      title={
        <Title level={3} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
          <FileTextOutlined style={{ color: '#722ed1' }} />
          Relatório de Pontos
        </Title>
      }
      style={{ margin: 0, padding: 24, borderRadius: 12 }}
    >
      <Form layout="vertical" onFinish={() => generateReport(true)}>
        {status && (
          <Alert
            message={status.message}
            type={status.type}
            showIcon
            style={{ marginBottom: '16px', borderRadius: 8 }}
            closable
            onClose={() => setStatus(null)}
          />
        )}

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Form.Item label="Funcionário" style={{ minWidth: '250px', flex: 1 }}>
            <EmployeeSelector
              onSelectEmployee={(value) => setEmployeeId(value)}
              selectedEmployeeId={employeeId}
            />
          </Form.Item>

          <Form.Item
            label="Período (opcional)"
            style={{ minWidth: '250px', flex: 1 }}
            help="Deixe em branco para ver todo o histórico"
          >
            <DatePicker.RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [dayjs.Dayjs | null, dayjs.Dayjs | null])}
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              size="large"
              suffixIcon={<CalendarOutlined />}
              allowClear
            />
          </Form.Item>

          <Form.Item label=" " style={{ flex: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<SearchOutlined />}
              size="large"
              style={{ borderRadius: 8, height: 40 }}
            >
              Atualizar
            </Button>
          </Form.Item>
        </div>
      </Form>

      {employeeId && (
        <div style={{ marginTop: '24px' }}>
          {punches.length > 0 ? (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px'
                }}
              >
                <Title level={4} style={{ margin: 0 }}>
                  Histórico: {selectedEmployeeName}
                  {dateRange[0] || dateRange[1] ? (
                    <span
                      style={{ fontSize: 14, fontWeight: 400, color: '#8c8c8c', marginLeft: 8 }}
                    >
                      {dateRange[0] && dateRange[1]
                        ? `(${dateRange[0].format('DD/MM/YYYY')} a ${dateRange[1].format('DD/MM/YYYY')})`
                        : dateRange[0]
                          ? `(a partir de ${dateRange[0].format('DD/MM/YYYY')})`
                          : dateRange[1]
                            ? `(até ${dateRange[1].format('DD/MM/YYYY')})`
                            : ''}
                    </span>
                  ) : (
                    <span
                      style={{ fontSize: 14, fontWeight: 400, color: '#8c8c8c', marginLeft: 8 }}
                    >
                      (Histórico completo)
                    </span>
                  )}
                </Title>
                <Button
                  type="default"
                  icon={<FilePdfOutlined />}
                  onClick={handleExportPdf}
                  size="large"
                  style={{ borderRadius: 8 }}
                >
                  Exportar PDF
                </Button>
              </div>

              {totalHours && (
                <Statistic
                  title="Total de Horas no Período"
                  value={totalHours}
                  valueStyle={{ color: '#722ed1', fontSize: 28, fontWeight: 600 }}
                  style={{
                    marginBottom: '24px',
                    background: 'linear-gradient(135deg, #f0f2f5 0%, #e6f7ff 100%)',
                    padding: '24px',
                    borderRadius: '12px',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
                  }}
                />
              )}

              {chartData.length > 0 && (
                <div style={{ marginBottom: '32px' }}>
                  <Title level={4} style={{ marginBottom: 16 }}>
                    Horas por Dia
                  </Title>
                  <div
                    style={{
                      background: '#fff',
                      padding: '16px',
                      borderRadius: 12,
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
                    }}
                  >
                    <Column
                      data={chartData}
                      xField="date"
                      yField="hours"
                      seriesField="date"
                      color={() => {
                        return '#722ed1'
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
                </div>
              )}

              <Table
                columns={columns}
                dataSource={punches}
                rowKey="id"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: (total) => `Total: ${total}`
                }}
                loading={loading}
                bordered
                size="middle"
                style={{ borderRadius: 8 }}
              />
            </>
          ) : (
            !loading && (
              <div style={{ textAlign: 'center', padding: '48px', color: '#8c8c8c' }}>
                <FileTextOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
                <p style={{ fontSize: 16 }}>
                  {dateRange[0] || dateRange[1]
                    ? 'Nenhum registro encontrado para o período selecionado.'
                    : 'Nenhum registro encontrado para este funcionário.'}
                </p>
              </div>
            )
          )}
        </div>
      )}

      <Modal
        open={isPhotoModalVisible}
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PictureOutlined style={{ color: '#722ed1' }} />
            Foto do Ponto
          </span>
        }
        footer={null}
        onCancel={() => setIsPhotoModalVisible(false)}
        centered
        width={600}
        style={{ borderRadius: 12 }}
      >
        {selectedPhoto && (
          <Image src={selectedPhoto} alt="Foto do Ponto" style={{ width: '100%' }} />
        )}
      </Modal>
    </Card>
  )
}

export default ReportGenerator
