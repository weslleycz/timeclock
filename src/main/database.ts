import { DataSource, DataSourceOptions } from 'typeorm'

let appDataSource: DataSource | null = null

export const initializeDataSource = async (config: DataSourceOptions): Promise<DataSource> => {
  if (appDataSource && appDataSource.isInitialized) {
    await appDataSource.destroy()
  }

  const finalConfig = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...(config as any),
    type: 'mysql' as const,
    entities: [], // Add entities here when created
    synchronize: true,
    logging: false
  }
  console.log('Initializing DataSource with config:', JSON.stringify(finalConfig, null, 2))

  appDataSource = new DataSource(finalConfig)

  await appDataSource.initialize()
  return appDataSource
}

export const getDataSource = (): DataSource | null => appDataSource
