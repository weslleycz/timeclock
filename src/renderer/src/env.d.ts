/// <reference types="vite/client" />

interface Window {
  api: {
    db: {
      checkConfigured: () => Promise<boolean>
      testConnection: (config: any) => Promise<{ success: boolean; message?: string }>
      saveAndConnect: (config: any) => Promise<{ success: boolean; message?: string }>
    }
  }
}
