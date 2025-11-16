import { io } from 'socket.io-client';

const initSocket = async () => {
  const options = {
    'force new connection': true,
    reconnectionAttempts: Infinity,
    timeout: 10000,
    transports: ['websocket'],
  };
  return io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000', options);
}

export default initSocket;