// @ts-nocheck
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import * as fs from 'fs'
import { jsPDF } from 'jspdf'
import { join } from 'path'
import 'reflect-metadata'
import { Between } from 'typeorm'
import { v4 as uuidv4 } from 'uuid'
import icon from '../../resources/icon.png?asset'
import { getDataSource, initializeDataSource } from './database'
import { DbConfigManager } from './dbConfig'
import { Employee } from './entities/Employee'
import { Punch, PunchType } from './entities/Punch'

// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-unused-vars
/* eslint-disable */
const Store = require('electron-store')

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    resizable: true,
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

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// @ts-ignore
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const registerIpcHandlers = (dbConfigManager: DbConfigManager): void => {
  const safeRegister = (channel: string, handler: (...args: any[]) => Promise<any> | any) => {
    try {
      ipcMain.removeHandler(channel)
      ipcMain.handle(channel, handler)
    } catch (error) {
      console.warn(`Failed to register handler for ${channel}:`, error)
    }
  }

  safeRegister('save-image', async (_, imageData: string) => {
    try {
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

  safeRegister('find-employee-by-id', async (_, employeeId: string) => {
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

  safeRegister('db-add-employee', async (_, employeeData: { name: string }) => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
        throw new Error('Database not initialized.')
      }
      const employeeRepository = dataSource.getRepository(Employee)

      const newEmployee = new Employee()
      newEmployee.name = employeeData.name
      newEmployee.employeeId = uuidv4()

      const savedEmployee = await employeeRepository.save(newEmployee)
      return { success: true, employee: savedEmployee }
    } catch (error: any) {
      console.error('Failed to add employee:', error)
      return { success: false, message: error.message }
    }
  })

  safeRegister('db-update-employee', async (_, id: number, name: string) => {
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

  safeRegister('db-delete-employee', async (_, id: number) => {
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

  safeRegister(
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

        let photoBuffer: Buffer | null = null

        if (photoData && photoData.startsWith('data:image')) {
          const base64Data = photoData.split(',')[1]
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

  safeRegister(
    'get-employee-punches-by-date-range',
    async (_, employeeId: string, startDate: string | null, endDate: string | null) => {
      try {
        const dataSource = getDataSource()
        if (!dataSource || !dataSource.isInitialized) {
          throw new Error('Database not initialized.')
        }
        const punchRepository = dataSource.getRepository(Punch)

        // Build where clause conditionally based on whether dates are provided
        const whereCondition: any = {
          employee: { employeeId: employeeId }
        }

        // If dates are provided, add date range filter
        if (startDate || endDate) {
          let start: Date
          let end: Date

          if (startDate) {
            const [startYear, startMonth, startDay] = startDate.split('-').map(Number)
            start = new Date(startYear, startMonth - 1, startDay, 0, 0, 0, 0)
          } else {
            // If no start date, use a very old date
            start = new Date(1970, 0, 1, 0, 0, 0, 0)
          }

          if (endDate) {
            const [endYear, endMonth, endDay] = endDate.split('-').map(Number)
            end = new Date(endYear, endMonth - 1, endDay, 23, 59, 59, 999)
          } else {
            // If no end date, use a very future date
            end = new Date(2100, 11, 31, 23, 59, 59, 999)
          }

          whereCondition.timestamp = Between(start, end)
        }
        // If no dates provided, whereCondition will only filter by employeeId (all records)

        const punches = await punchRepository.find({
          where: whereCondition,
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

  safeRegister('export-punches-to-pdf', async (_, reportTitle: string, punches: Punch[]) => {
    try {
      const doc = new (jsPDF as any)({ unit: 'pt', format: 'a4' })

      const margin = 40
      let y = margin

      doc.setFontSize(18)
      doc.text(reportTitle, doc.internal.pageSize.width / 2, y, { align: 'center' })
      y += 30

      doc.setFontSize(12)
      doc.setFont('helvetica', 'bold')
      doc.text('Funcionário', margin, y)
      doc.text('Tipo', 250, y)
      doc.text('Data / Hora', 350, y)
      y += 15

      doc.setLineWidth(0.5)
      doc.line(margin, y, doc.internal.pageSize.width - margin, y)
      y += 10

      doc.setFont('helvetica', 'normal')

      const pageHeight = doc.internal.pageSize.height

      for (const punch of punches) {
        if (y + 30 > pageHeight - margin) {
          doc.addPage()
          y = margin
        }

        const employeeName = punch.employee?.name || 'Não informado'
        const punchType = punch.type === 'IN' ? 'Entrada' : 'Saída'
        const timestamp = new Date(punch.timestamp).toLocaleString()

        doc.text(`${employeeName}`, margin, y)
        doc.text(punchType, 250, y)
        doc.text(timestamp, 350, y)
        y += 20
      }

      const pdfPath = dialog.showSaveDialogSync(BrowserWindow.getFocusedWindow()!, {
        title: 'Salvar Relatório de Pontos',
        defaultPath: `relatorio_pontos_${new Date().toISOString().split('T')[0]}.pdf`,
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
      })

      if (pdfPath) {
        fs.writeFileSync(pdfPath, Buffer.from(doc.output('arraybuffer')))
        shell.openPath(pdfPath)
        return { success: true, message: 'Relatório gerado com sucesso!' }
      }

      return { success: false, message: 'Geração de relatório cancelada.' }
    } catch (error: any) {
      console.error('Failed to export punches to PDF:', error)
      return { success: false, message: error.message }
    }
  })

  safeRegister('show-open-dialog', async (event, options) => {
    const mainWindow = BrowserWindow.fromWebContents(event.sender)
    if (!mainWindow) {
      return { canceled: true, filePaths: [] }
    }
    return await dialog.showOpenDialog(mainWindow, options)
  })

  ipcMain.on('ping', () => console.log('pong'))
}

app.whenReady().then(() => {
  const dbConfigManager = new DbConfigManager()
  ipcMain.handle('db-check-configured', () => {
    return dbConfigManager.hasConfig()
  })

  ipcMain.handle('db-get-config', () => {
    return dbConfigManager.getConfig()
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
      registerIpcHandlers(dbConfigManager)
      return { success: true }
    } catch (error: any) {
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('db-get-all-employees', async () => {
    try {
      const dataSource = getDataSource()
      if (!dataSource || !dataSource.isInitialized) {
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

  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
