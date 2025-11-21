import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  FileTextOutlined,
  TeamOutlined
} from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Modal, Space, Table, message, Typography } from 'antd'
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const { Title } = Typography

interface Employee {
  id: number
  employeeId: string
  name: string
}

const Collaborators: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  // State for Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm] = Form.useForm()

  // State for Edit Modal
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm] = Form.useForm()
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)

  // State for Delete Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const fetchEmployees = async () => {
    try {
      setLoading(true)
      const result = await window.api.db.getAllEmployees()
      if (result.success && result.employees) {
        setEmployees(result.employees)
      } else {
        message.error(result.message || 'Falha ao buscar colaboradores')
        setError(result.message || 'Falha ao buscar colaboradores')
      }
    } catch (err: any) {
      message.error(
        err.message === 'Database not initialized.'
          ? 'Banco de dados não configurado ou inicializado. Por favor, vá para Configuração do Banco de Dados.'
          : err.message
      )
      setError(
        err.message === 'Database not initialized.'
          ? 'Banco de dados não configurado ou inicializado. Por favor, vá para Configuração do Banco de Dados.'
          : err.message
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEmployees()
  }, [])

  // Handlers for Create Modal
  const handleCreateClick = () => {
    setShowCreateModal(true)
  }

  const handleCloseCreateModal = () => {
    setShowCreateModal(false)
    createForm.resetFields()
  }

  const handleRegisterEmployee = async (values: { name: string }) => {
    setLoading(true)
    try {
      const result = await window.api.db.addEmployee({ name: values.name })
      if (result.success) {
        message.success(`Colaborador ${result.employee?.name} registrado com sucesso!`)
        fetchEmployees()
        handleCloseCreateModal()
      } else {
        message.error(result.message || 'Falha ao registrar colaborador')
      }
    } catch (err: any) {
      message.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Handlers for Edit Modal
  const handleEditClick = (employee: Employee) => {
    setSelectedEmployee(employee)
    editForm.setFieldsValue({ name: employee.name })
    setShowEditModal(true)
  }

  const handleCloseEditModal = () => {
    setShowEditModal(false)
    setSelectedEmployee(null)
    editForm.resetFields()
  }

  const handleUpdateEmployee = async (values: { name: string }) => {
    if (!selectedEmployee) return
    setLoading(true)
    try {
      const result = await window.api.db.updateEmployee(selectedEmployee.id, values.name)
      if (result.success) {
        message.success(`Colaborador ${result.employee?.name} atualizado com sucesso!`)
        fetchEmployees()
        handleCloseEditModal()
      } else {
        message.error(result.message || 'Falha ao atualizar colaborador')
      }
    } catch (err: any) {
      message.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Handlers for Delete Modal
  const handleDeleteClick = (employee: Employee) => {
    setSelectedEmployee(employee)
    setShowDeleteModal(true)
  }

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false)
    setSelectedEmployee(null)
  }

  const handleDeleteEmployee = async () => {
    if (!selectedEmployee) return
    setLoading(true)
    try {
      const result = await window.api.db.deleteEmployee(selectedEmployee.id)
      if (result.success) {
        message.success('Colaborador excluído com sucesso!')
        fetchEmployees()
        handleCloseDeleteModal()
      } else {
        message.error(result.message || 'Falha ao excluir colaborador')
      }
    } catch (err: any) {
      message.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    {
      title: 'ID Interno',
      dataIndex: 'id',
      key: 'id'
    },
    {
      title: 'ID do Funcionário',
      dataIndex: 'employeeId',
      key: 'employeeId'
    },
    {
      title: 'Nome',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: 'Ações',
      key: 'actions',
      render: (_: any, record: Employee) => (
        <Space size="middle">
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => handleEditClick(record)}
            style={{ borderRadius: 6 }}
          >
            Editar
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteClick(record)}
            style={{ borderRadius: 6 }}
          >
            Excluir
          </Button>
          <Button
            icon={<FileTextOutlined />}
            onClick={() => navigate(`/reports/${record.employeeId}`)}
            style={{ borderRadius: 6 }}
          >
            Ver Relatório
          </Button>
        </Space>
      )
    }
  ]

  return (
    <Card
      title={
        <Title level={3} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
          <TeamOutlined style={{ color: '#722ed1' }} />
          Gerenciamento de Colaboradores
        </Title>
      }
      style={{ margin: 0, padding: 24, borderRadius: 12 }}
    >
      <Button
        type="primary"
        icon={<PlusOutlined />}
        onClick={handleCreateClick}
        loading={loading}
        style={{ marginBottom: 16, borderRadius: 8, height: 40 }}
        size="large"
      >
        Adicionar Colaborador
      </Button>

      {error ? (
        <Alert
          message="Erro"
          description={error}
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
        />
      ) : (
        <Table
          columns={columns}
          dataSource={employees}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Total: ${total}`
          }}
          style={{ borderRadius: 8 }}
          bordered
        />
      )}

      {/* Create Employee Modal */}
      <Modal
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlusOutlined style={{ color: '#722ed1' }} />
            Adicionar Novo Colaborador
          </span>
        }
        open={showCreateModal}
        onCancel={handleCloseCreateModal}
        footer={null}
        destroyOnClose
        style={{ borderRadius: 12 }}
      >
        <Form
          form={createForm}
          onFinish={handleRegisterEmployee}
          layout="vertical"
          name="create-employee-form"
        >
          <Form.Item
            name="name"
            label="Nome do Colaborador"
            rules={[{ required: true, message: 'Por favor, insira o nome do colaborador!' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button onClick={handleCloseCreateModal}>Cancelar</Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                Registrar Colaborador
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <EditOutlined style={{ color: '#722ed1' }} />
            Editar Colaborador
          </span>
        }
        open={showEditModal}
        onCancel={handleCloseEditModal}
        footer={null}
        destroyOnClose
        style={{ borderRadius: 12 }}
      >
        <Form
          form={editForm}
          onFinish={handleUpdateEmployee}
          layout="vertical"
          name="edit-employee-form"
        >
          <Form.Item
            name="name"
            label="Nome do Colaborador"
            rules={[{ required: true, message: 'Por favor, insira o nome do colaborador!' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button onClick={handleCloseEditModal}>Cancelar</Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                Salvar Alterações
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Confirmar Exclusão"
        open={showDeleteModal}
        onOk={handleDeleteEmployee}
        onCancel={handleCloseDeleteModal}
        okText="Excluir"
        cancelText="Cancelar"
        okButtonProps={{ danger: true, loading: loading }}
      >
        <p>
          Tem certeza de que deseja excluir o colaborador{' '}
          <strong>
            {selectedEmployee?.name} ({selectedEmployee?.employeeId})
          </strong>
          ?
        </p>
        <p style={{ color: 'red' }}>Esta ação não pode ser desfeita.</p>
      </Modal>
    </Card>
  )
}

export default Collaborators
