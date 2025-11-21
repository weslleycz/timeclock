import { electronAPI } from '@electron-toolkit/preload'
import { contextBridge, ipcRenderer } from 'electron'
import { DataSourceOptions } from 'typeorm'
import { Punch } from '../main/entities/Punch'

// Custom APIs for renderer
const api = {
  db: {
    checkConfigured: () => ipcRenderer.invoke('db-check-configured'),
    getConfig: () => ipcRenderer.invoke('db-get-config'),
    testConnection: (config: DataSourceOptions) => ipcRenderer.invoke('db-test-connection', config),
    saveAndConnect: (config: DataSourceOptions) =>
      ipcRenderer.invoke('db-save-and-connect', config),
    addEmployee: (employee: { name: string }) => ipcRenderer.invoke('db-add-employee', employee),
    getAllEmployees: () => ipcRenderer.invoke('db-get-all-employees'),
    updateEmployee: (id: number, name: string) =>
      ipcRenderer.invoke('db-update-employee', id, name),
    deleteEmployee: (id: number) => ipcRenderer.invoke('db-delete-employee', id)
  },
  saveImage: (imageData: string) => ipcRenderer.invoke('save-image', imageData),
  findEmployeeByEmployeeId: (employeeId: string) =>
    ipcRenderer.invoke('find-employee-by-id', employeeId),
  savePunch: (employeeId: string, type: 'IN' | 'OUT', photoData: string) =>
    ipcRenderer.invoke('save-punch', employeeId, type, photoData),
  getEmployeePunchesByDateRange: (
    employeeId: string,
    startDate: string | null,
    endDate: string | null
  ) => ipcRenderer.invoke('get-employee-punches-by-date-range', employeeId, startDate, endDate),
  exportPunchesToPdf: (reportTitle: string, punches: Punch[]) =>
    ipcRenderer.invoke('export-punches-to-pdf', reportTitle, punches),
  updateEmployee: (id: number, name: string) => ipcRenderer.invoke('db-update-employee', id, name),
  deleteEmployee: (id: number) => ipcRenderer.invoke('db-delete-employee', id),
  showOpenDialog: (options: Electron.OpenDialogOptions) =>
    ipcRenderer.invoke('show-open-dialog', options),
  app: {
    getPath: (name: string) => ipcRenderer.sendSync('get-app-path', name)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
