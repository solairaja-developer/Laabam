import { config } from './config.js'
import express from 'express'
import cors from 'cors'
import { connectDb, closeDb, pool } from './db.js'
import authRoutes from './routes/auth.js'
import companyRoutes from './routes/company.js'
import productsRoutes from './routes/products.js'
import purchasesRoutes from './routes/purchases.js'
import payrollRoutes from './routes/payroll.js'

const app = express()

app.disable('x-powered-by')
app.use(cors({ origin: config.clientOrigins }))
// Settings payloads can include inline branding images (data URLs up to ~2 MB), so allow a
// larger body; every route still validates and limits what it stores.
app.use(express.json({ limit: '8mb' }))

app.get('/api/health', async (req, res) => {
  try {
    await pool.request().query('SELECT 1 AS ok')
    res.json({ status: 'ok', database: 'connected' })
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/company', companyRoutes)
app.use('/api/products', productsRoutes)
app.use('/api/purchases', purchasesRoutes)
app.use('/api/payroll', payrollRoutes)

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' })
})

// Central error handler (Express 5 forwards rejected async handlers here automatically)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid request body. Expected JSON.' })
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large.' })
  }

  console.error('[server] unhandled error:', err)
  return res.status(500).json({ message: 'Something went wrong on the server. Please try again.' })
})

async function start() {
  if (config.jwtSecret.length < 32) {
    console.error('[server] JWT_SECRET is missing or too short. Set a long random value in backend/.env')
    process.exit(1)
  }

  try {
    await connectDb()
  } catch (err) {
    console.error('[server] could not connect to SQL Server:', err.message)
    console.error('[server] check that SQL Server is running and the DB_* values in backend/.env are correct')
    process.exit(1)
  }

  const server = app.listen(config.port, () => {
    console.log(`[server] API running at http://localhost:${config.port}`)
  })

  const shutdown = (signal) => {
    console.log(`\n[server] ${signal} received, shutting down...`)
    server.close(async () => {
      await closeDb().catch(() => {})
      process.exit(0)
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

start()
