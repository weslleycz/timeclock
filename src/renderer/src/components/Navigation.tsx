import React from 'react'
import { Link } from 'react-router-dom'
import { Menu } from 'antd'

const Navigation: React.FC = () => {
  const items = [
    {
      key: '/',
      icon: <></>, // You can add Ant Design icons here
      label: <Link to="/">Registro de Ponto</Link>,
    },
    {
      key: '/collaborators',
      icon: <></>, // You can add Ant Design icons here
      label: <Link to="/collaborators">Gerenciamento de Colaboradores</Link>,
    },
    {
      key: '/reports',
      icon: <></>, // You can add Ant Design icons here
      label: <Link to="/reports">Gerador de Relatórios</Link>,
    },
    {
      key: '/database-setup',
      icon: <></>, // You can add Ant Design icons here
      label: <Link to="/database-setup">Configuração do Banco de Dados</Link>,
    },
  ]

  return (
    <Menu theme="dark" mode="inline" defaultSelectedKeys={['/']} items={items} />
  )
}

export default Navigation
