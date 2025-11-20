import { useEffect, useState } from 'react'
import { DatabaseSetup } from './components/DatabaseSetup'

function App(): JSX.Element {
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null)

  useEffect(() => {
    const checkConfig = async () => {
      const configured = await window.api.db.checkConfigured()
      setIsConfigured(configured)
    }
    checkConfig()
  }, [])

  if (isConfigured === null) {
    return <div className="container">Loading...</div>
  }

  if (!isConfigured) {
    return <DatabaseSetup onConfigured={() => setIsConfigured(true)} />
  }

  return (
    <div className="container">
      <h1>Time Clock App</h1>
      <p>Database connected successfully!</p>
    </div>
  )
}

export default App
