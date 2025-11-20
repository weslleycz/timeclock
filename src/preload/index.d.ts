declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      db: {
        checkConfigured: () => Promise<boolean>
        testConnection: (config: import("typeorm").DataSourceOptions) => Promise<{ success: boolean; message?: string }>
        saveAndConnect: (config: import("typeorm").DataSourceOptions) => Promise<{ success: boolean; message?: string }>
        addEmployee: (employee: { name: string }) => Promise<{ success: boolean; employee?: Employee; message?: string }>
        getAllEmployees: () => Promise<{ success: boolean; employees?: Employee[]; message?: string }>
        findEmployeeById: (employeeId: string) => Promise<any>
        savePunch: (employeeId: string, type: 'IN' | 'OUT', photoBuffer: Buffer) => Promise<any>
        getEmployeePunchesByDateRange: (
          employeeId: string,
          startDate: string,
          endDate: string,
        ) => Promise<any>
        exportPunchesToPdf: (reportTitle: string, punches: Punch[]) => Promise<any>
        updateEmployee: (id: number, name: string) => Promise<any>
        deleteEmployee: (id: number) => Promise<any>
      }
      saveImage: (imageData: string) => Promise<{ success: boolean; path?: string; message?: string }>
      findEmployeeByEmployeeId: (employeeId: string) => Promise<{ success: boolean; employee?: Employee; message?: string }>
      showOpenDialog: (options: Electron.OpenDialogOptions) => Promise<Electron.OpenDialogReturnValue>
      app: {
        getPath: (name: string) => string
      }
    }
    electron: {
      processImage: (imageData: string) => Promise<{ success: boolean; photoBuffer?: Buffer; message?: string }>
      showOpenDialog: (
        options: Electron.OpenDialogOptions,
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
