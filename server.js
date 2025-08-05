const app = require('./app');
const http = require('http');
const socketio = require('socket.io');
const { addUser, removeUser, getUser } = require('./utils/socketUsers');

const server = http.createServer(app);
const io = socketio(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ['GET', 'POST']
  }
});

// Run when client connects
io.on('connection', (socket) => {
  console.log('New socket connection');

  // Join user to their room
  socket.on('join', ({ userId }, callback) => {
    const { error, user } = addUser(socket.id, userId);
    
    if (error) return callback(error);
    
    socket.join(user.userId);
    callback();
  });

  // Send and get message
  socket.on('sendMessage', ({ chatId, message }) => {
    const user = getUser(socket.id);
    
    if (user) {
      io.to(chatId).emit('message', {
        chatId,
        message
      });
    }
  });

  // Typing indicator
  socket.on('typing', ({ chatId, isTyping }) => {
    const user = getUser(socket.id);
    
    if (user) {
      socket.broadcast.to(chatId).emit('typing', {
        userId: user.userId,
        isTyping
      });
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    const user = removeUser(socket.id);
    
    if (user) {
      io.emit('userStatus', {
        userId: user.userId,
        isOnline: false
      });
    }
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});