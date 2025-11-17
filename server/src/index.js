require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') })
const express = require('express')
const http = require('http')
const cors = require('cors')
const { Server } = require('socket.io')

const authRoutes = require('./routes/auth')
const boardRoutes = require('./routes/boards')
const columnRoutes = require('./routes/columns')
const taskRoutes = require('./routes/tasks')
const { registerSocketHandlers } = require('./socket/handlers')

const app = express()
const server = http.createServer(app)

// Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
})

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json())

// Make io available to routes
app.set('io', io)

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/boards', boardRoutes)
app.use('/api/columns', columnRoutes)
app.use('/api/tasks', taskRoutes)

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

// Socket handlers
registerSocketHandlers(io)

const PORT = process.env.PORT || 5000
server.listen(PORT, () => {
  console.log(`TaskFlow server running on http://localhost:${PORT}`)
})
