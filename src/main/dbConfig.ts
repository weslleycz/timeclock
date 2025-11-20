import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { DataSourceOptions } from 'typeorm'

export class DbConfigManager {
  private configPath: string

  constructor() {
    this.configPath = join(app.getPath('userData'), 'db-config.json')
  }

  hasConfig(): boolean {
    return existsSync(this.configPath)
  }

  getConfig(): DataSourceOptions | null {
    if (!this.hasConfig()) return null
    try {
      const data = readFileSync(this.configPath, 'utf-8')
      return JSON.parse(data)
    } catch (error) {
      console.error('Failed to read db config:', error)
      return null
    }
  }

  saveConfig(config: Partial<DataSourceOptions>): void {
    try {
      // Ensure we only save what we need and force type to mysql
      const cleanConfig = {
        ...config,
        type: 'mysql',
        synchronize: true, // For dev/prototype
        logging: false,
        entities: [], // Entities will be loaded by the main DataSource setup
        migrations: [],
        subscribers: []
      }
      writeFileSync(this.configPath, JSON.stringify(cleanConfig, null, 2))
    } catch (error) {
      console.error('Failed to save db config:', error)
      throw error
    }
  }
}
