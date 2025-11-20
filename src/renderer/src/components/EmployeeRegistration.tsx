import React, { useState } from 'react'

const EmployeeRegistration: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [employeeName, setEmployeeName] = useState('') // Local state for employee name

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault() // Prevent default form submission
    if (!employeeName) {
      setStatus({ type: 'error', message: 'Por favor, insira o nome do funcionário!' })
      return
    }

    setLoading(true)
    setStatus(null)
    try {
      const result = await window.api.db.addEmployee({ name: employeeName }) // Pass only name
      if (result.success) {
        setStatus({ type: 'success', message: `Employee ${result.employee?.name} registered successfully!` })
        setEmployeeName('') // Clear the input field
      } else {
        setStatus({ type: 'error', message: result.message || 'Failed to register employee' })
      }
    } catch (err: any) {
      setStatus({ type: 'error', message: err.message === 'Database not initialized.' ? 'Database not yet configured or initialized. Please go to Database Setup.' : err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card container mt-3 mb-3">
      <h2 className="text-center mb-3">Cadastro de Funcionários</h2>
      <form onSubmit={handleRegister}>
        <div className="mb-3">
          <label htmlFor="name" className="form-label">Nome do Funcionário</label>
          <input
            type="text"
            id="name"
            className="form-control"
            placeholder="Nome Completo"
            value={employeeName}
            onChange={(e) => setEmployeeName(e.target.value)}
            required
          />
        </div>

        {status && (
          <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-error'} mb-3`}>
            {status.message}
          </div>
        )}

        <button type="submit" disabled={loading}>
          Registrar Funcionário
        </button>
      </form>
    </div>
  );
};

export default EmployeeRegistration;
