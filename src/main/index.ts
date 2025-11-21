import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { join } from 'path'
import 'reflect-metadata'
import { Between } from 'typeorm'
import { jsPDF } from 'jspdf'
import * as fs from 'fs' // Import fs module
import { v4 as uuidv4 } from 'uuid' // Import uuid library
import icon from '../../resources/icon.png?asset'
import { getDataSource, initializeDataSource } from './database' // Adicionado getDataSource
import { DbConfigManager } from './dbConfig'
import { Employee } from './entities/Employee' // Importar Employee
import { Punch, PunchType } from './entities/Punch' // Importar Punch e PunchType

// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-unused-vars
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

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const registerIpcHandlers = (dbConfigManager: DbConfigManager): void => {
  ipcMain.handle('save-image', async (_, imageData: string) => {
    try {
      // Ensure imageData is a valid base64 string with the correct prefix
      if (!imageData || !imageData.startsWith('data:image/jpeg;base64,')) {
        console.error(
          'Invalid image data format received by save-image IPC.',
          imageData ? imageData.substring(0, 50) + '...' : 'No data'
        )
        return { success: false, message: 'Formato de imagem inválido. Esperado base64 JPEG.' }
      }
      console.log('save-image IPC: imageData length received:', imageData.length)
      const base64Data = imageData.replace(/^data:image\/jpeg;base64,/, '')
      const photoBuffer = Buffer.from(base64Data, 'base64')
      console.log('save-image IPC: photoBuffer length created:', photoBuffer.length)
      if (photoBuffer.length === 0) {
        console.error('Empty buffer created from image data.')
        return { success: false, message: 'Imagem capturada vazia.' }
      }
      return { success: true, photoBuffer }
    } catch (error: any) {
      console.error('Failed to process image in main process:', error)
      return { success: false, message: `Erro ao processar imagem: ${error.message}` }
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
      console.error('Failed to find employee by ID:', error)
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

      const newEmployee = new Employee()
      newEmployee.name = employeeData.name
      newEmployee.employeeId = uuidv4() // Generate a unique employee ID

      const savedEmployee = await employeeRepository.save(newEmployee)
      return { success: true, employee: savedEmployee }
    } catch (error: any) {
      console.error('Failed to add employee:', error)
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('db-update-employee', async (_, id: number, name: string) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const employeeRepository = dataSource.getRepository(Employee)

      const employeeToUpdate = await employeeRepository.findOneBy({ id })
      if (!employeeToUpdate) {
        return { success: false, message: 'Funcionário não encontrado.' }
      }

      employeeToUpdate.name = name
      const updatedEmployee = await employeeRepository.save(employeeToUpdate)
      return { success: true, employee: updatedEmployee }
    } catch (error: any) {
      console.error('Failed to update employee:', error)
      return { success: false, message: error.message }
    }
  })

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
      return { success: true }
    } catch (error: any) {
      console.error('Failed to delete employee:', error)
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle(
    'save-punch',
    async (_, employeeId: string, type: 'IN' | 'OUT', photoData: string) => {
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

        // Garantir que não salvaremos uma foto inválida
        let photoBuffer: Buffer | null = null

        if (photoData && photoData.startsWith('data:image')) {
          const base64Data = photoData.split(',')[1] // só o base64
          photoBuffer = Buffer.from(base64Data, 'base64')
        }

        const newPunch = new Punch()
        newPunch.employee = employee
        newPunch.type = type === 'IN' ? PunchType.IN : PunchType.OUT
        newPunch.photo = photoBuffer
        newPunch.timestamp = new Date()

        const savedPunch = await punchRepository.save(newPunch)

        return { success: true, punch: savedPunch }
      } catch (error: any) {
        console.error('Failed to save punch:', error)
        return { success: false, message: error.message }
      }
    }
  )

  ipcMain.handle(
    'get-employee-punches-by-date-range',
    async (_, employeeId: string, startDate: string, endDate: string) => {
      try {
        const dataSource = getDataSource()
        if (!dataSource || !dataSource.isInitialized) {
          throw new Error('Database not initialized.')
        }
        const punchRepository = dataSource.getRepository(Punch)

        const punches = await punchRepository.find({
          where: {
            employee: { employeeId: employeeId },
            timestamp: Between(new Date(startDate), new Date(endDate))
          },
          relations: ['employee'],
          order: { timestamp: 'ASC' }
        })

        const punchesWithBase64Photos = punches.map((punch) => ({
          ...punch,
          photo: punch.photo
            ? (console.log(
                'get-employee-punches-by-date-range IPC: photo buffer length from DB:',
                punch.photo.length
              ),
              `data:image/jpeg;base64,${punch.photo.toString('base64')}`)
            : null,
          photoDataUrl: undefined // Ensure this is not passed to the renderer unexpectedly
        }))

        return { success: true, punches: punchesWithBase64Photos }
      } catch (error: any) {
        console.error('Failed to get employee punches by date range:', error)
        return { success: false, message: error.message }
      }
    }
  )

  ipcMain.handle('export-punches-to-pdf', async (_, reportTitle: string, punches: Punch[]) => {
    try {
      const doc = new (jsPDF as any)() // Explicitly cast to 'any'
      doc.text(reportTitle, 10, 10)

      let yPos = 20
      const pageHeight = doc.internal.pageSize.height
      const margin = 10

      for (const punch of punches) {
        if (yPos + 40 > pageHeight - margin) {
          doc.addPage()
          yPos = margin
        }

        doc.text(`Funcionário: ${punch.employee.name} (ID: ${punch.employee.employeeId})`, 10, yPos)
        doc.text(`Tipo: ${punch.type === PunchType.IN ? 'Entrada' : 'Saída'}`, 10, yPos + 7)
        doc.text(`Data/Hora: ${new Date(punch.timestamp).toLocaleString()}`, 10, yPos + 14)

        if (punch.photo) {
          // Assuming punch.photo is already a base64 string from the renderer for PDF export
          // If it's still a Buffer, it needs to be converted here as well
          const imgData = punch.photo
          doc.addImage(imgData, 'JPEG', 10, yPos + 21, 30, 30)
          yPos += 35 // Adjust yPos for image height
        }
        yPos += 25 // General spacing for next punch
      }

      const pdfPath = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow()!, {
        title: 'Salvar Relatório de Pontos',
        defaultPath: `relatorio_pontos_${new Date().toISOString().split('T')[0]}.pdf`,
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
      })

      if (pdfPath) {
        fs.writeFileSync(pdfPath, doc.output('arraybuffer'))
        shell.openPath(pdfPath) // Open the generated PDF
        return { success: true, message: 'Relatório gerado com sucesso!' }
      }
      return { success: false, message: 'Geração de relatório cancelada.' }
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
