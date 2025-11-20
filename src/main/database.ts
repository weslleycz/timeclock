import { DataSource, DataSourceOptions } from 'typeorm'
import { Employee } from './entities/Employee'
import { Punch } from './entities/Punch'

let appDataSource: DataSource | null = null

export const initializeDataSource = async (config: DataSourceOptions): Promise<DataSource> => {
  if (appDataSource && appDataSource.isInitialized) {
    await appDataSource.destroy()
  }

  const finalConfig = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...(config as any),
    type: config.type, // Use the type from config
    entities: [Employee, Punch], // Add entities here when created
    synchronize: true,
    logging: false
  }
  console.log('Initializing DataSource with config:', JSON.stringify(finalConfig, null, 2))

  appDataSource = new DataSource(finalConfig)

  await appDataSource.initialize()
  return appDataSource
}

export const getDataSource = (): DataSource | null => appDataSource
