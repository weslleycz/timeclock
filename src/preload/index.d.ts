declare global {
  interface Window {
    electron: ElectronAPI
    api: any
    electron: {
      processImage: (
        imageData: string
      ) => Promise<{ success: boolean; photoBuffer?: Buffer; message?: string }>
      showOpenDialog: (
        options: Electron.OpenDialogOptions
      ) => Promise<Electron.OpenDialogReturnValue>
      getAppPath: (name: any) => string
    }
  }
}

// Basic interfaces for type safety in the renderer process
interface Employee {
  id: number
  name: string
  employeeId: string
  isActive: boolean
}

interface Punch {
  id: number
  employee: Employee
  type: 'IN' | 'OUT'
  timestamp: Date
  photo: Buffer | null // Changed from photoPath: string
}
