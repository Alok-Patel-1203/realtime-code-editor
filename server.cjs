const express = require('express');
const {Server} = require('socket.io');
const http = require('http');
const ACTIONS = require('./Actions.cjs');
const path = require('path');

require('dotenv').config();
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(express.static('dist'));
app.use((req,res,next) => {
  res.sendFile(path.join(__dirname,'dist','index.html'));
})

const userSocketMap = {};
function getAllConnectedClients(roomId){
  //return map
  return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map((socketId) => {
    return {
      socketId,
      username: userSocketMap[socketId]
    }
  });
}

io.on('connection',(socket) => {
  console.log('Socket connected',socket.id);

  socket.on(ACTIONS.JOIN, ({roomId,userName}) => {
    console.log('User joining:', userName, 'Room:', roomId);
    userSocketMap[socket.id] = userName;
    socket.join(roomId);
    const clients = getAllConnectedClients(roomId);
    console.log('All clients in room:', clients);
    clients.forEach(({socketId}) => {
      io.to(socketId).emit(ACTIONS.JOINED,{
        clients,
        userName,
        socketId: socket.id,
      })
    })
  });


  socket.on(ACTIONS.CODE_CHANGE, ({roomId,code}) => {
    socket.in(roomId).emit(ACTIONS.CODE_CHANGE, { code });
  });

  socket.on(ACTIONS.SYNC_CODE, ({socketId,code}) => {
    io.to(socketId).emit(ACTIONS.CODE_CHANGE, { code });
  });


  socket.on('disconnecting', () => {
    const rooms = [...socket.rooms];
    rooms.forEach((roomId) => {
      socket.in(roomId).emit(ACTIONS.DISCONNECTED,{
        socketId: socket.id,
        userName: userSocketMap[socket.id],
      });
    });
    delete userSocketMap[socket.id];
    socket.leave();
  });

});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Listening on port ${PORT}`);
})
