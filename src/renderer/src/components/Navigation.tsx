import { ClockCircleOutlined, DatabaseOutlined, FileTextOutlined, TeamOutlined } from '@ant-design/icons'
import { Menu } from 'antd'
import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

const Navigation: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()

  const items = [
    {
      key: '/',
      icon: <ClockCircleOutlined />,
      label: 'Registro de Ponto'
    },
    {
      key: '/collaborators',
      icon: <TeamOutlined />,
      label: 'Gerenciamento de Colaboradores'
    },
    {
      key: '/reports',
      icon: <FileTextOutlined />,
      label: 'Gerador de Relatórios'
    },
    {
      key: '/database-setup',
      icon: <DatabaseOutlined />,
      label: 'Configuração do Banco de Dados'
    }
  ]

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  return (
    <Menu
      theme="light"
      mode="inline"
      selectedKeys={[location.pathname]}
      items={items}
      onClick={handleMenuClick}
      style={{ 
        borderRight: 0, 
        height: '100%',
        background: '#fff'
      }}
    />
  )
}

export default Navigation
