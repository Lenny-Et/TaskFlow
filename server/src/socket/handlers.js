function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`)

    // Client joins a board room to receive real-time updates for that board
    socket.on('board:join', (boardId) => {
      socket.join(boardId)
      console.log(`Socket ${socket.id} joined board ${boardId}`)
    })

    socket.on('board:leave', (boardId) => {
      socket.leave(boardId)
    })

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`)
    })
  })
}

module.exports = { registerSocketHandlers }
