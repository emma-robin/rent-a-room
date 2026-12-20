import { Server } from 'socket.io';
import env from './env';

let io: Server | null = null;

export function initSocket(httpServer: any) {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl, methods: ['GET', 'POST'] },
  });
  return io;
}

export function getIO(): Server {
  if (!io) throw new Error('Socket.IO not initialised');
  return io;
}