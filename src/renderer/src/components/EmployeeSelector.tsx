import React, { useEffect, useState } from 'react'
import { Select, Spin, Alert, Card } from 'antd'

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
    <Card style={{ marginBottom: 16 }}>
      {loading ? (
        <div style={{ textAlign: 'center' }}>
          <Spin tip="Loading employees..." />
        </div>
      ) : error ? (
        <Alert message="Error" description={error} type="error" showIcon />
      ) : (
        <>
          <label htmlFor="employee-select" style={{ display: 'block', marginBottom: '8px' }}>
            Selecione um funcionário
          </label>
          <Select
            id="employee-select"
            value={selectedEmployeeId || undefined}
            onChange={onSelectEmployee}
            placeholder="Selecione um funcionário"
            style={{ width: '100%' }}
          >
            {employees.map((employee) => (
              <Select.Option key={employee.employeeId} value={employee.employeeId}>
                {employee.name}
              </Select.Option>
            ))}
          </Select>
        </>
      )}
    </Card>
  )
}

export default EmployeeSelector
