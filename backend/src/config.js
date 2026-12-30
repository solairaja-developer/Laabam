import dotenv from 'dotenv'

dotenv.config({ quiet: true })

export const config = {
  port: Number(process.env.PORT) || 5000,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  db: {
    server: process.env.DB_SERVER || 'localhost\\SQLEXPRESS01',
    database: process.env.DB_DATABASE || 'lb',
    user: process.env.DB_USER || '',
    password: process.env.DB_PASSWORD || '',
    odbcDriver: process.env.DB_ODBC_DRIVER || 'ODBC Driver 18 for SQL Server',
    connectionString: process.env.DB_CONNECTION_STRING || '',
  },
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
}
