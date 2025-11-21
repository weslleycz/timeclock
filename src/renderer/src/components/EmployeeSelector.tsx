import { UserOutlined } from '@ant-design/icons'
import { Alert, Select, Spin } from 'antd'
import React, { useEffect, useState } from 'react'

interface Employee {
  employeeId: string
  name: string
}

interface EmployeeSelectorProps {
  onSelectEmployee: (employeeId: string) => void
  selectedEmployeeId?: string
}

const EmployeeSelector: React.FC<EmployeeSelectorProps> = ({
  onSelectEmployee,
  selectedEmployeeId
}) => {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        setLoading(true)
        const result = await window.api.db.getAllEmployees()
        if (result.success && result.employees) {
          setEmployees(result.employees)
        } else {
          setError(result.message || 'Failed to fetch employees')
        }
      } catch (err: any) {
        setError(
          err.message === 'Database not initialized.'
            ? 'Database not yet configured or initialized. Please go to Database Setup.'
            : err.message
        )
      } finally {
        setLoading(false)
      }
    }
    fetchEmployees()
  }, [])

  return (
    <div>
      {loading ? (
        <div style={{ textAlign: 'center', padding: '32px' }}>
          <Spin tip="Carregando funcionários..." size="large" />
        </div>
      ) : error ? (
        <Alert
          message="Erro"
          description={error}
          type="error"
          showIcon
          style={{
            borderRadius: 12,
            border: '1px solid #ffccc7'
          }}
        />
      ) : (
        <Select
          id="employee-select"
          value={selectedEmployeeId || undefined}
          onChange={onSelectEmployee}
          placeholder="Selecione um funcionário"
          style={{
            width: '100%',
            borderRadius: 12,
            fontSize: 16
          }}
          size="large"
          showSearch
          filterOption={(input, option) =>
            (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
          }
          suffixIcon={<UserOutlined style={{ color: '#722ed1' }} />}
          notFoundContent={loading ? <Spin size="small" /> : 'Nenhum funcionário encontrado'}
        >
          {employees.map((employee) => (
            <Select.Option key={employee.employeeId} value={employee.employeeId}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserOutlined style={{ color: '#722ed1' }} />
                <span>{employee.name}</span>
              </div>
            </Select.Option>
          ))}
        </Select>
      )}
    </div>
  )
}

export default EmployeeSelector
