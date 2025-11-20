import React, { useEffect, useState } from 'react'

interface Employee {
  employeeId: string;
  name: string;
}

interface EmployeeSelectorProps {
  onSelectEmployee: (employeeId: string) => void;
  selectedEmployeeId?: string;
}

const EmployeeSelector: React.FC<EmployeeSelectorProps> = ({ onSelectEmployee, selectedEmployeeId }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        setLoading(true);
        const result = await window.api.db.getAllEmployees();
        if (result.success && result.employees) {
          setEmployees(result.employees);
        } else {
          setError(result.message || 'Failed to fetch employees');
        }
      } catch (err: any) {
        setError(err.message === 'Database not initialized.' ? 'Database not yet configured or initialized. Please go to Database Setup.' : err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, []);

  if (loading) {
    return <div className="text-center">Loading employees...</div>;
  }

  if (error) {
    return <div className="alert alert-error">Error: {error}</div>;
  }

  return (
    <div className="card mb-3">
      <label htmlFor="employee-select" className="form-label mb-1">Selecione um funcionário</label>
      <select
        id="employee-select"
        className="form-control"
        onChange={(e) => onSelectEmployee(e.target.value)}
        value={selectedEmployeeId || ''}
      >
        <option value="" disabled>Selecione um funcionário</option>
        {employees.map(employee => (
          <option key={employee.employeeId} value={employee.employeeId}>
            {employee.name} ({employee.employeeId})
          </option>
        ))}
      </select>
    </div>
  );
};

export default EmployeeSelector;
