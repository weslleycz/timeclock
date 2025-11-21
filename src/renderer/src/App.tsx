// @ts-nocheck
import { ClockCircleOutlined, MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import { Button, ConfigProvider, Layout, theme, Typography } from 'antd'
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import React, { useState } from 'react'
import { Route, HashRouter as Router, Routes } from 'react-router-dom'
import './assets/main.css'
import Collaborators from './components/Collaborators'
import { DatabaseSetup } from './components/DatabaseSetup'
import Navigation from './components/Navigation'
import ReportGenerator from './components/ReportGenerator'
import TimeClock from './components/TimeClock'

const { Header, Content, Sider } = Layout
const { Title } = Typography

// Tema roxo personalizado
const purpleTheme = {
  token: {
    colorPrimary: '#722ed1',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#ff4d4f',
    colorInfo: '#722ed1',
    borderRadius: 6,
    wireframe: false
  },
  algorithm: theme.defaultAlgorithm
}

function App() {
  const [collapsed, setCollapsed] = useState(false)
  
  const {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    token: { colorBgContainer, borderRadiusLG, colorPrimary }
  } = theme.useToken()

  return (
    <ConfigProvider theme={purpleTheme}>
      <Router>
      <Layout style={{ minHeight: '100vh' }}>
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          breakpoint="lg"
          collapsedWidth={80}
          width={200}
          style={{
            background: '#fff',
            boxShadow: '2px 0 8px rgba(0, 0, 0, 0.1)'
          }}
          trigger={null}
        >
          <div
            style={{
              height: 64,
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              padding: collapsed ? '16px' : '16px 24px',
              borderBottom: '1px solid #f0f0f0'
            }}
          >
            <ClockCircleOutlined style={{ fontSize: 24, color: '#722ed1', marginRight: collapsed ? 0 : 12 }} />
            {!collapsed && (
              <Title
                level={4}
                style={{
                  margin: 0,
                  color: '#262626',
                  fontWeight: 600,
                  fontSize: 18
                }}
              >
                TimeClock
              </Title>
            )}
          </div>
          <Navigation />
        </Sider>
        <Layout>
          <Header
            style={{
              padding: '0 24px',
              background: colorBgContainer,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 16
            }}
          >
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{
                fontSize: 16,
                width: 40,
                height: 40
              }}
            />
            <Title level={4} style={{ margin: 0, fontWeight: 500 }}>
              Sistema de Controle de Ponto
            </Title>
          </Header>
          <Content style={{ margin: '24px 16px', padding: 0 }}>
            <div
              style={{
                padding: 24,
                minHeight: 360,
                background: colorBgContainer,
                borderRadius: borderRadiusLG,
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
              }}
            >
              <Routes>
                <Route
                  path="/"
                  element={<TimeClock onPunchRecorded={() => console.log('Punch Recorded!')} />}
                />
                <Route path="/collaborators" element={<Collaborators />} />
                <Route path="/reports" element={<ReportGenerator />} />
                <Route path="/reports/:employeeId" element={<ReportGenerator />} />
                <Route
                  path="/database-setup"
                  element={
                    <DatabaseSetup onConfigured={() => console.log('Database Configured!')} />
                  }
                />
              </Routes>
            </div>
          </Content>
        </Layout>
      </Layout>
    </Router>
    </ConfigProvider>
  )
}

export default App
