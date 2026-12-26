import express from 'express'
import http from 'http'
import pool from './config/db.js'//for the database
import cors from 'cors'//protects API calls
import helmet from 'helmet'//security headers
import env from './config/env'
import session from 'express-session'; // session handler
import connectPgSimple from 'connect-pg-simple';// links to PG
import { startSessionCleanup } from './utils/sessioncleaner';
import authRoutes from './routes/auth';
import listingRoutes from './routes/listings';
import sharedhomesRoutes from './routes/sharedhomes';
import hmoroomRoutes from './routes/hmorooms'; 
import housematesRoutes from './routes/housemates';
import usersRoutes from './routes/users';
import chatRoutes from './routes/chats';
import pollRoutes from './routes/polls';
import { initSocket } from './config/socket';


const app = express();
const httpServer = http.createServer(app);

// Middleware added
app.use(helmet());
app.use(cors({ origin: env.clientUrl , credentials: true  }));
app.use(express.json());


const pgSession = connectPgSimple(session);

const sessionMiddleware = session({
 store: new pgSession({
    pool: pool,
    tableName: 'user_sessions',
    createTableIfMissing: true,
  }),
  secret: env.jwt.secret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
  }
});

app.use(sessionMiddleware);

startSessionCleanup();

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/sharedhomes', sharedhomesRoutes);
app.use('/api/hmorooms', hmoroomRoutes);
app.use('/api/housemates', housematesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/polls', pollRoutes);

const io = initSocket(httpServer);
io.engine.use(sessionMiddleware);

io.on('connection', (socket) => {
    const session = (socket.request as any).session;
  const userId = session?.userId;
  
   if (userId) { socket.join(`user:${userId}`); 
  }


   console.log(`[socket] connected: ${socket.id}, user: ${userId}`);

  socket.on('join chat', (chatId: string) => {
    socket.join(chatId);
    console.log(`Socket ${socket.id} joined room ${chatId}`);
  });

 socket.on('chat message', async ({ chatId, content }: { chatId: string; content: string }) => {
  if (!userId) {
    socket.emit('error', 'Not authenticated');
    return;
  }
  try {
    const insertResult = await pool.query(
      `INSERT INTO messages (chat_id, sender_id, content)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [chatId, userId, content]);
    const messageId = insertResult.rows[0].id;

    const result = await pool.query(
      `SELECT m.id, m.chat_id, m.sender_id, m.content, m.sent_at, u.username AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = $1`,
      [messageId]);
    const message = result.rows[0];

    io.to(chatId).emit('chat message', message);

    const membersResult = await pool.query(
      `SELECT user_id FROM chat_members
       WHERE chat_id = $1 AND user_id != $2 AND status = 'accepted'`,
      [chatId, userId]);
    
    for (const member of membersResult.rows) {
      io.to(`user:${member.user_id}`).emit('new_message_notification', {
        chatId: Number(chatId),
        content: message.content,
        senderName: message.sender_name,
      });  }
  } catch (err) {
    console.error('Failed to save message:', err);
  }
});

  socket.on('disconnect', () => {
    console.log(`[socket] disconnected: ${socket.id}`);
  });
});



httpServer.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
});
