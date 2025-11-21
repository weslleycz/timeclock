import { Layout, theme } from 'antd'
import { Route, HashRouter as Router, Routes } from 'react-router-dom'
import './assets/main.css'
import Collaborators from './components/Collaborators' // Import the new Collaborators component
import { DatabaseSetup } from './components/DatabaseSetup'
import Navigation from './components/Navigation' // Import the new Navigation component
import ReportGenerator from './components/ReportGenerator'
import TimeClock from './components/TimeClock'

function App() {
  const { Header, Content, Sider } = Layout
  const {
    token: { colorBgContainer, borderRadiusLG }
  } = theme.useToken()

  return (
    <Router>
      <Layout style={{ minHeight: '100vh' }}>
        <Sider breakpoint="lg" collapsedWidth="0">
          <div className="demo-logo-vertical" />
          <Navigation />
        </Sider>
        <Layout>
          <Header style={{ padding: 0, background: colorBgContainer }} />
          <Content style={{ margin: '24px 16px 0' }}>
            <div
              style={{
                padding: 24,
                minHeight: 360,
                background: colorBgContainer,
                borderRadius: borderRadiusLG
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
  )
}

export default App
