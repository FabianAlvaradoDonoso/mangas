import express from 'express'
import { default as helmetMiddleware } from 'helmet'

import cors from 'cors'
import dotenv from 'dotenv'
import mangaRoutes from './routes/manga'
import chapterRoutes from './routes/chapter'
import userRoutes from './routes/user'
import uploadRoutes from './routes/upload'
import morgan from 'morgan'
import { apiLimiter } from './middlewares/rateLimiter'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 8000

// Middleware
app.use(helmetMiddleware())
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(morgan(':method :url :status - :response-time ms'))

// Rate limiting global
app.use('/api/', apiLimiter)

// Routes
app.use('/api/mangas', mangaRoutes)
app.use('/api/chapters', chapterRoutes)
app.use('/api/users', userRoutes)
app.use('/api/upload', uploadRoutes)

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() })
})

// Error handler
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error(err.stack)
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error'
    })
  }
)

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`)
})
