import React, { useState } from 'react'
import { Form, Input, Button, Alert, Card } from 'antd'

const EmployeeRegistration: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [form] = Form.useForm() // Use Ant Design Form hook

  const handleRegister = async (values: { name: string }) => {
    setLoading(true)
    setStatus(null)
    try {
      const result = await window.api.db.addEmployee({ name: values.name })
      if (result.success) {
        setStatus({ type: 'success', message: `Employee ${result.employee?.name} registered successfully!` })
        form.resetFields() // Clear the input field using Ant Design form method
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
    <Card title="Cadastro de Funcionários" style={{ margin: '24px 16px', padding: 24 }}>
      <Form
        form={form}
        onFinish={handleRegister}
        layout="vertical"
        name="employee-registration-form"
      >
        <Form.Item
          name="name"
          label="Nome do Funcionário"
          rules={[{ required: true, message: 'Por favor, insira o nome do funcionário!' }]}
        >
          <Input placeholder="Nome Completo" />
        </Form.Item>

        {status && (
          <Alert
            message={status.message}
            type={status.type}
            showIcon
            style={{ marginBottom: '16px' }}
          />
        )}

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            Registrar Funcionário
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default EmployeeRegistration;
