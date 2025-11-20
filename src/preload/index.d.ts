declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      db: {
        checkConfigured: () => Promise<boolean>
        testConnection: (config: any) => Promise<{ success: boolean; message?: string }>
        saveAndConnect: (config: any) => Promise<{ success: boolean; message?: string }>
      }
    }
  }
}
