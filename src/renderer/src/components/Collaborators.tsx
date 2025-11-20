import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Button, Table, Space, message } from 'antd'; // Import Ant Design components

interface Employee {
  id: number;
  employeeId: string;
  name: string;
}

const Collaborators: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm] = Form.useForm();

  // State for Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm] = Form.useForm();
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  // State for Delete Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const result = await window.api.db.getAllEmployees();
      if (result.success && result.employees) {
        setEmployees(result.employees);
      } else {
        message.error(result.message || 'Falha ao buscar colaboradores');
        setError(result.message || 'Failed to fetch employees');
      }
    } catch (err: any) {
      message.error(err.message === 'Database not initialized.' ? 'Banco de dados não configurado ou inicializado. Por favor, vá para Configuração do Banco de Dados.' : err.message);
      setError(err.message === 'Database not initialized.' ? 'Database not yet configured or initialized. Please go to Database Setup.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Handlers for Create Modal
  const handleCreateClick = () => {
    setShowCreateModal(true);
  };

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
    createForm.resetFields();
  };

  const handleRegisterEmployee = async (values: { name: string }) => {
    setLoading(true);
    try {
      const result = await window.api.db.addEmployee({ name: values.name });
      if (result.success) {
        message.success(`Colaborador ${result.employee?.name} registrado com sucesso!`);
        fetchEmployees();
        handleCloseCreateModal();
      } else {
        message.error(result.message || 'Falha ao registrar colaborador');
      }
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handlers for Edit Modal
  const handleEditClick = (employee: Employee) => {
    setSelectedEmployee(employee);
    editForm.setFieldsValue({ name: employee.name });
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setSelectedEmployee(null);
    editForm.resetFields();
  };

  const handleUpdateEmployee = async (values: { name: string }) => {
    if (!selectedEmployee) return;
    setLoading(true);
    try {
      const result = await window.api.db.updateEmployee(selectedEmployee.id, values.name);
      if (result.success) {
        message.success(`Colaborador ${result.employee?.name} atualizado com sucesso!`);
        fetchEmployees();
        handleCloseEditModal();
      } else {
        message.error(result.message || 'Falha ao atualizar colaborador');
      }
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handlers for Delete Modal
  const handleDeleteClick = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowDeleteModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedEmployee(null);
  };

  const handleDeleteEmployee = async () => {
    if (!selectedEmployee) return;
    setLoading(true);
    try {
      const result = await window.api.db.deleteEmployee(selectedEmployee.id);
      if (result.success) {
        message.success('Colaborador excluído com sucesso!');
        fetchEmployees();
        handleCloseDeleteModal();
      } else {
        message.error(result.message || 'Falha ao excluir colaborador');
      }
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'ID Interno',
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: 'ID do Funcionário',
      dataIndex: 'employeeId',
      key: 'employeeId',
    },
    {
      title: 'Nome',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Ações',
      key: 'actions',
      render: (_: any, record: Employee) => (
        <Space size="middle">
          <Button type="primary" onClick={() => handleEditClick(record)}>Editar</Button>
          <Button type="default" danger onClick={() => handleDeleteClick(record)}>Excluir</Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="card container mt-3 mb-3">
      <h2 className="text-center mb-3">Gerenciamento de Colaboradores</h2>
      <Button type="primary" onClick={handleCreateClick} loading={loading}>Adicionar Colaborador</Button>

      {error ? (
        <div className="alert alert-error mt-3">Erro: {error}</div>
      ) : (
        <Table
          columns={columns}
          dataSource={employees}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
          className="mt-3"
        />
      )}

      {/* Create Employee Modal */}
      <Modal
        title="Adicionar Novo Colaborador"
        open={showCreateModal}
        onCancel={handleCloseCreateModal}
        footer={null}
        destroyOnClose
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
        title="Editar Colaborador"
        open={showEditModal}
        onCancel={handleCloseEditModal}
        footer={null}
        destroyOnClose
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

      {/* Delete Employee Confirmation Modal */}
      <Modal
        title="Confirmar Exclusão"
        open={showDeleteModal}
        onOk={handleDeleteEmployee}
        onCancel={handleCloseDeleteModal}
        okText="Excluir"
        cancelText="Cancelar"
        okButtonProps={{ danger: true, loading: loading }}
      >
        <p>Tem certeza de que deseja excluir o colaborador <strong>{selectedEmployee?.name} ({selectedEmployee?.employeeId})</strong>?</p>
        <p className="text-danger">Esta ação não pode ser desfeita.</p>
      </Modal>
    </div>
  );
};

export default Collaborators;
