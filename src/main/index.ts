import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { writeFileSync } from 'fs'
import { join } from 'path'
import 'reflect-metadata'
import { Between } from 'typeorm'
import { v4 as uuidv4 } from 'uuid'; // Import uuid library
import icon from '../../resources/icon.png?asset'
import { getDataSource, initializeDataSource } from './database'; // Adicionado getDataSource
import { DbConfigManager } from './dbConfig'
import { Employee } from './entities/Employee'; // Importar Employee
import { Punch, PunchType } from './entities/Punch'; // Importar Punch e PunchType

const Store = require('electron-store') // Import electron-store

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200, // Increased width
    height: 800, // Increased height
    minWidth: 900, // Optional: set a minimum width
    minHeight: 600, // Optional: set a minimum height
    show: false,
    autoHideMenuBar: true,
    resizable: true, // Make the window resizable
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

const registerIpcHandlers = (dbConfigManager: DbConfigManager): void => {
  ipcMain.handle('save-image', async (_, imageData: string) => {
    try {
      const base64Data = imageData.replace(/^data:image\/jpeg;base64,/, '')
      const photoBuffer = Buffer.from(base64Data, 'base64')
      return { success: true, photoBuffer }
    } catch (error: any) {
      console.error('Failed to process image:', error)
      console.error(error) // Log the full error object
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('find-employee-by-id', async (_, employeeId: string) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const employeeRepository = dataSource.getRepository(Employee)
      const employee = await employeeRepository.findOneBy({ employeeId })
      if (!employee) {
        return { success: false, message: 'Funcionário não encontrado.' }
      }
      return { success: true, employee }
    } catch (error: any) {
      console.error('Failed to find employee:', error)
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('db-add-employee', async (_, employeeData: { name: string }) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const employeeRepository = dataSource.getRepository(Employee)
      let employee = new Employee()
      employee.name = employeeData.name
      employee.employeeId = uuidv4() // Generate UUID for employeeId
      employee = await employeeRepository.save(employee)
      return { success: true, employee }
    } catch (error: any) {
      console.error('Failed to add employee:', error)
      return { success: false, message: error.message }
    }
  })

  // New IPC handler for updating an employee
  ipcMain.handle('db-update-employee', async (_, id: number, name: string) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const employeeRepository = dataSource.getRepository(Employee)
      const employee = await employeeRepository.findOneBy({ id })
      if (!employee) {
        return { success: false, message: 'Funcionário não encontrado.' }
      }
      employee.name = name
      await employeeRepository.save(employee)
      return { success: true, employee }
    } catch (error: any) {
      console.error('Failed to update employee:', error)
      return { success: false, message: error.message }
    }
  })

  // New IPC handler for deleting an employee
  ipcMain.handle('db-delete-employee', async (_, id: number) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const employeeRepository = dataSource.getRepository(Employee)
      const deleteResult = await employeeRepository.delete(id)
      if (deleteResult.affected === 0) {
        return { success: false, message: 'Funcionário não encontrado ou já excluído.' }
      }
      return { success: true, message: 'Funcionário excluído com sucesso.' }
    } catch (error: any) {
      console.error('Failed to delete employee:', error)
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('save-punch', async (_, employeeId: string, type: 'IN' | 'OUT', photoBuffer: Buffer) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const employeeRepository = dataSource.getRepository(Employee)
      const punchRepository = dataSource.getRepository(Punch)

      const employee = await employeeRepository.findOneBy({ employeeId })
      if (!employee) {
        return { success: false, message: 'Funcionário não encontrado.' }
      }

      const newPunch = new Punch()
      newPunch.employee = employee
      newPunch.type = type === 'IN' ? PunchType.IN : PunchType.OUT
      newPunch.photo = photoBuffer // Save the photo buffer directly
      newPunch.timestamp = new Date()

      const savedPunch = await punchRepository.save(newPunch)
      return { success: true, punch: savedPunch }
    } catch (error: any) {
      console.error('Failed to save punch:', error)
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('get-employee-punches-by-date-range', async (_, employeeId: string, startDate: string, endDate: string) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const punchRepository = dataSource.getRepository(Punch)
      const employeeRepository = dataSource.getRepository(Employee)

      const employee = await employeeRepository.findOneBy({ employeeId })
      if (!employee) {
        return { success: false, message: 'Funcionário não encontrado.' }
      }

      const punches = await punchRepository.find({
        where: {
          employee: { id: employee.id },
          timestamp: Between(new Date(startDate), new Date(endDate)),
        },
        relations: ['employee'], // Eager load employee data
        order: { timestamp: 'ASC' },
      })

      return { success: true, punches }
    } catch (error: any) {
      console.error('Failed to get employee punches by date range:', error)
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('export-punches-to-pdf', async (_, reportTitle: string, punches: Punch[]) => {
    try {
      const defaultPath = join(app.getPath('downloads'), `${reportTitle.replace(/\s/g, '-')}-${Date.now()}.pdf`)
      const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'Salvar Relatório PDF',
        defaultPath: defaultPath,
        filters: [{ name: 'PDF Documents', extensions: ['pdf'] }],
      })

      if (canceled || !filePath) {
        return { success: false, message: 'Exportação cancelada.' }
      }

      // Generate HTML for the report
      let htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>${reportTitle}</title>
            <style>
                body { font-family: sans-serif; margin: 20mm; }
                h1 { text-align: center; margin-bottom: 20px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
                .photo-link { color: blue; text-decoration: underline; }
            </style>
        </head>
        <body>
            <h1>${reportTitle}</h1>
            <table>
                <thead>
                    <tr>
                        <th>ID do Ponto</th>
                        <th>ID do Funcionário</th>
                        <th>Nome do Funcionário</th>
                        <th>Tipo</th>
                        <th>Timestamp</th>
                        <th>Foto</th>
                    </tr>
                </thead>
                <tbody>
                    ${punches.map(punch => `
                        <tr>
                            <td>${punch.id}</td>
                            <td>${punch.employee.employeeId}</td>
                            <td>${punch.employee.name}</td>
                            <td>${punch.type}</td>
                            <td>${new Date(punch.timestamp).toLocaleString()}</td>
                            <td>${punch.photo ? 'Sim' : 'Não'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </body>
        </html>
      `

      // Create a temporary hidden window for PDF generation
      const printWindow = new BrowserWindow({
        show: false,
        webPreferences: {
          webSecurity: false, // Allow loading local file paths for images if needed
          nodeIntegration: false,
          contextIsolation: true,
        },
      })

      // Load the HTML content into the window
      printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`)

      return new Promise((resolve) => {
        printWindow.webContents.on('did-finish-load', async () => {
          try {
            const pdfBuffer = await printWindow.webContents.printToPDF({
              printBackground: true,
              landscape: false,
            })

            writeFileSync(filePath, pdfBuffer)
            printWindow.close()
            resolve({ success: true, filePath: filePath })
          } catch (error: any) {
            console.error('Error printing to PDF:', error)
            printWindow.close()
            resolve({ success: false, message: `Erro ao gerar PDF: ${error.message}` })
          }
        })
        printWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
          console.error('Failed to load content for PDF:', errorDescription)
          printWindow.close()
          resolve({ success: false, message: `Erro ao carregar conteúdo para PDF: ${errorDescription}` })
        })
      })

    } catch (error: any) {
      console.error('Failed to export punches to PDF:', error)
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('show-open-dialog', async (event, options) => {
    const mainWindow = BrowserWindow.fromWebContents(event.sender)
    if (!mainWindow) {
      return { canceled: true, filePaths: [] }
    }
    return await dialog.showOpenDialog(mainWindow, options)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  const dbConfigManager = new DbConfigManager()

  // IPC Handlers related to DB config, always available
  ipcMain.handle('db-check-configured', () => {
    return dbConfigManager.hasConfig()
  })

  ipcMain.handle('db-test-connection', async (_, config) => {
    try {
      await initializeDataSource(config)
      return { success: true }
    } catch (error: any) {
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('db-save-and-connect', async (_, config) => {
    try {
      await initializeDataSource(config)
      dbConfigManager.saveConfig(config)
      registerIpcHandlers(dbConfigManager) // Register other handlers after successful connection
      return { success: true }
    } catch (error: any) {
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('db-get-all-employees', async () => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        // Return a graceful error message instead of throwing
        return { success: false, message: 'Database not initialized.' }
      }
      const employeeRepository = dataSource.getRepository(Employee)
      const employees = await employeeRepository.find({ order: { name: 'ASC' } })
      return { success: true, employees }
    } catch (error: any) {
      console.error('Failed to get all employees:', error)
      return { success: false, message: error.message }
    }
  })

  // Try to connect if config exists and register handlers
  const config = dbConfigManager.getConfig()
  if (config) {
    initializeDataSource(config)
      .then(() => {
        console.log('Data Source has been initialized!')
        registerIpcHandlers(dbConfigManager) // Register other handlers
      })
      .catch((err) => console.error('Error during Data Source initialization:', err))
  }

  ipcMain.on('get-app-path', (event, name: any) => {
    event.returnValue = app.getPath(name)
  })

  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
