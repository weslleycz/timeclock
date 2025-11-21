import { Column } from '@ant-design/plots'
import { Alert, Button, Card, DatePicker, Image, Modal, Spin, Statistic, Table } from 'antd'
import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

dayjs.extend(duration)

interface PunchRecord {
  id: number
  employee: { employeeId: string; name: string }
  type: 'IN' | 'OUT'
  timestamp: string
  photo: string | null
  photoDataUrl?: string | null
}

const EmployeeReportView: React.FC = () => {
  const { employeeId } = useParams<{ employeeId: string }>()
  const [punches, setPunches] = useState<PunchRecord[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [totalHours, setTotalHours] = useState<string | null>(null)
  const [employeeName, setEmployeeName] = useState<string | undefined>(undefined)
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null]>([null, null])
  const [isPhotoModalVisible, setIsPhotoModalVisible] = useState<boolean>(false)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)
  const [chartData, setChartData] = useState<any[]>([])

  useEffect(() => {
    const fetchReport = async () => {
      if (!employeeId) {
        setError('ID do funcionário não fornecido.')
        setLoading(false)
        console.log('Employee ID not provided.')
        return
      }

      setLoading(true)
      setError(null)
      try {
        const employeeResult = await window.api.findEmployeeByEmployeeId(employeeId)
        if (employeeResult.success && employeeResult.employee) {
          setEmployeeName(employeeResult.employee.name)
        } else {
          setError(employeeResult.message || 'Falha ao buscar dados do funcionário.')
          setLoading(false)
          return
        }

        console.log(`Fetching all punches for employee ID: ${employeeId}`)

        const result = await window.api.getEmployeePunchesByDateRange(
          employeeId,
          dateRange[0]?.format('YYYY-MM-DD') || null,
          dateRange[1]?.format('YYYY-MM-DD') || null
        )

        console.log('API result for getEmployeePunchesByDateRange:', result)

        if (result.success && result.punches) {
          if (result.punches.length > 0 && result.punches[0].photo) {
            console.log(
              'First punch photo data (start):',
              result.punches[0].photo.substring(0, 100)
            )
            console.log('First punch photo data length:', result.punches[0].photo.length)
          }

          const formattedPunches = result.punches.map((punch) => ({
            ...punch,
            date: dayjs(punch.timestamp).format('DD/MM/YYYY'),
            time: dayjs(punch.timestamp).format('HH:mm:ss'),
            type: punch.type === 'IN' ? 'Entrada' : 'Saída',
            employee: {
              employeeId: punch.employee.employeeId,
              name: punch.employee.name
            },
            photoDataUrl: punch.photo || null
          }))

          console.log(formattedPunches)

          setPunches(formattedPunches)
        } else {
          setError(result.message || 'Falha ao gerar relatório.')
          setPunches([])
        }
      } catch (err: any) {
        setError(`Erro ao gerar relatório: ${err.message}`)
        console.error('Error generating report:', err)
        setPunches([])
      } finally {
        setLoading(false)
      }
    }

    fetchReport()
  }, [employeeId, dateRange])

  useEffect(() => {
    if (punches.length > 0) {
      calculateAndSetTotalHours()
      prepareChartData()
    } else {
      setTotalHours(null)
      setChartData([]) // Clear chart data if no punches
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
    // eslint-disable-next-line prefer-const
    let lastInPunch: { [key: string]: dayjs.Dayjs | null } = {}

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
        date,
        hours: dayjs.duration(totalMs).asHours()
      }))
      .sort((a, b) => dayjs(a.date).valueOf() - dayjs(b.date).valueOf()) // Sort by date

    setChartData(chartDataFormatted)
  }

  const columns = [
    {
      title: 'ID do Ponto',
      dataIndex: 'id',
      key: 'id'
    },
    {
      title: 'Nome do Funcionário',
      dataIndex: 'employee',
      key: 'employeeName',
      render: (employee: { employeeId: string; name: string }) => employee.name
    },
    {
      title: 'Tipo',
      dataIndex: 'type',
      key: 'type'
    },
    {
      title: 'Data',
      dataIndex: 'date',
      key: 'date'
    },
    {
      title: 'Hora',
      dataIndex: 'time',
      key: 'time'
    },
    {
      title: 'Foto',
      dataIndex: 'photo',
      key: 'photo',
      render: (photo: string | null, record: PunchRecord) =>
        record.photoDataUrl ? (
          <Button
            onClick={() => {
              setSelectedPhoto(record.photoDataUrl)
              setIsPhotoModalVisible(true)
            }}
          >
            Ver Foto
          </Button>
        ) : (
          'Não'
        )
    }
  ]

  // Remove the hardcoded 'ID do Funcionário' column from the columns array
  const displayColumns = columns.filter((column) => column.key !== 'employeeId') // Filter out employeeId column if it exists in base columns

  return (
    <Card
      title={`Relatório de Pontos para ${employeeName || '...'}`}
      style={{ margin: '24px 16px', padding: 24 }}
    >
      {loading && (
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <Spin tip="Carregando relatório..." size="large" />
        </div>
      )}
      {error && (
        <Alert
          message="Erro"
          description={error}
          type="error"
          showIcon
          style={{ marginBottom: '20px' }}
        />
      )}

      <Modal
        open={isPhotoModalVisible}
        title="Foto do Ponto"
        footer={null}
        onCancel={() => setIsPhotoModalVisible(false)}
        centered
      >
        {selectedPhoto && (
          <Image src={selectedPhoto} alt="Punch Photo" style={{ maxWidth: '100%' }} />
        )}
      </Modal>

      <div style={{ marginBottom: '20px' }}>
        <DatePicker.RangePicker
          value={dateRange}
          onChange={(dates) => setDateRange(dates as [dayjs.Dayjs | null, dayjs.Dayjs | null])}
          style={{ width: '100%' }}
        />
      </div>

      {!loading && !error && (punches.length > 0 || chartData.length > 0) && (
        <div style={{ marginTop: '24px' }}>
          <h3>Visualização de Horas Trabalhadas por Dia</h3>
          {chartData.length > 0 ? (
            <Column
              data={chartData}
              xField="date"
              yField="hours"
              seriesField="date" // Color by date
              label={{
                position: 'middle',
                style: {
                  fill: '#FFFFFF',
                  opacity: 0.6
                }
              }}
              tooltip={{
                formatter: (datum) => ({ name: 'Horas', value: datum.hours.toFixed(2) + 'h' })
              }}
              xAxis={{ title: { text: 'Data' } }}
              yAxis={{ title: { text: 'Horas Trabalhadas' } }}
              style={{ height: 300, marginBottom: '20px' }}
            />
          ) : (
            <Alert
              message="Nenhum dado de horas para o gráfico no período selecionado."
              type="info"
              showIcon
              style={{ marginBottom: '20px' }}
            />
          )}

          <h3>Resultados Detalhados do Relatório</h3>
          {totalHours && (
            <Statistic
              title="Total de Horas Trabalhadas"
              value={totalHours}
              style={{ marginBottom: '16px' }}
            />
          )}
          <Table
            columns={displayColumns}
            dataSource={punches}
            rowKey="id"
            pagination={{ pageSize: 10 }}
          />
        </div>
      )}
      {!loading && !error && punches.length === 0 && (
        <Alert
          message="Nenhum registro encontrado"
          description="Nenhum registro de ponto encontrado para este funcionário no período selecionado."
          type="info"
          showIcon
        />
      )}
    </Card>
  )
}

export default EmployeeReportView
