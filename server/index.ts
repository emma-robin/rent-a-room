import express from 'express'
import { type Request, type Response } from 'express';
import http from 'http'
import pool from './config/db.js'//for the database
import cors from 'cors'//protects API calls
import helmet from 'helmet'//security headers
import { Server } from 'socket.io'//for chat function
import env from './config/env'
import session from 'express-session'; // session handler
import connectPgSimple from 'connect-pg-simple';// links to PG
import { startSessionCleanup } from './utils/sessioncleaner';
import authRoutes from './routes/auth';
import listingRoutes from './routes/listings';
import sharedhomesRoutes from './routes/sharedhomes';
import hmoroomRoutes from './routes/hmorooms'; 
import housematesRoutes from './routes/housemates';

const app = express();
const httpServer = http.createServer(app);

// Allows real-time and rest to share a port for Socket.IO
const io = new Server(httpServer, {
  cors: { origin: env.clientUrl, methods: ['GET', 'POST'] },
});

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
      [chatId, userId, content]
    );
    const messageId = insertResult.rows[0].id;

    const result = await pool.query(
      `SELECT m.id, m.chat_id, m.sender_id, m.content, m.sent_at, u.username AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = $1`,
      [messageId]
    );

    io.to(chatId).emit('chat message', result.rows[0]);
  } catch (err) {
    console.error('Failed to save message:', err);
  }
});

  socket.on('disconnect', () => {
    console.log(`[socket] disconnected: ${socket.id}`);
  });
});

app.post('/api/chats', async (request: Request, response: Response) => {
  try {
    const created_by = request.session.userId;  
    if (!created_by) {
      return response.status(401).json({ status: 'error', message: 'Not authenticated' });
    }
    const { listing_id, profile_id, invite_user_ids, chat_name } = request.body;

   if (!Array.isArray(invite_user_ids) || invite_user_ids.length === 0) {
  return response.status(400).json({
    status: 'error',
    message: 'invite_user_ids must be a non-empty array',
  });}

if (!listing_id && !profile_id) {
  return response.status(400).json({
    status: 'error',
    message: 'Either listing_id or profile_id is required',
  });}
    
    const chatResult = await pool.query(
      `INSERT INTO chats (chat_name, origin_listing_id, origin_profile_id, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING id, chat_name, origin_listing_id, origin_profile_id, created_by, created_at`,
      [chat_name || null, listing_id || null, profile_id || null, created_by]
    );
    const chat = chatResult.rows[0];

for (const inviteId of invite_user_ids) {
  await pool.query(
    `INSERT INTO chat_members (chat_id, user_id, status, role)
     VALUES ($1, $2, 'pending', 'member')`,
    [chat.id, inviteId]
      );
    }
    
    for (const inviteId of invite_user_ids) {
  io.to(`user:${inviteId}`).emit('new_invite', {
    chatId: chat.id,
    chatName: chat.chat_name,
    invitedBy: created_by,
  });}

    await pool.query(
      `INSERT INTO chat_members (chat_id, user_id, status, role)
       VALUES ($1, $2, 'accepted', 'owner')`,
      [chat.id, created_by]
    );

    await pool.query(
      `INSERT INTO chat_members (chat_id, user_id, status, role)
       VALUES ($1, $2, 'pending', 'member')`,
      [chat.id, invite_user_ids]
    );
io.to(`user:${invite_user_ids}`).emit('new_invite', {
  chatId: chat.id,
  chatName: chat.chat_name,
  invitedBy: created_by
});
    response.status(201).json({ status: 'success', data: chat });
  } catch (err: any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }
});

app.get('/api/chats', async (request: Request, response: Response) => {
  try {
    const userId = request.session.userId;
     if (!userId) {
      return response.status(401).json({ status: 'error', message: 'Not authenticated' });
    }
    const result = await pool.query(
  `SELECT c.id, c.chat_name, c.created_at,
          (SELECT content FROM messages WHERE chat_id = c.id ORDER BY sent_at DESC LIMIT 1) AS last_message,
          (SELECT sent_at FROM messages WHERE chat_id = c.id ORDER BY sent_at DESC LIMIT 1) AS last_message_at,
          (SELECT COUNT(*) FROM messages m
           WHERE m.chat_id = c.id
             AND m.id > COALESCE(cm.last_read_message_id, 0)) AS unread_count
   FROM chats c
   JOIN chat_members cm ON cm.chat_id = c.id
   WHERE cm.user_id = $1 AND cm.status = 'accepted'
   ORDER BY last_message_at DESC NULLS LAST`,
  [userId]
);
    response.json({ status: 'success', data: result.rows });
  } catch (err: any) {
    response.status(500).json({ status: 'error', message: err.message });
  }
});

app.patch('/api/chats/:id/read', async (request: Request, response: Response) => {
  try {
    const userId = request.session.userId;
    const { id: chatId } = request.params;
    if (!userId) {
      return response.status(401).json({ status: 'error', message: 'Not authenticated' });
    }
    await pool.query(
      `UPDATE chat_members
       SET last_read_message_id = (SELECT MAX(id) FROM messages WHERE chat_id = $1)
       WHERE chat_id = $1 AND user_id = $2`,
      [chatId, userId]
    );
    response.json({ status: 'success' });
  } catch (err: any) {
    response.status(500).json({ status: 'error', message: err.message });
  }
});

app.get('/api/chats/:id/messages', async (request: Request, response: Response) => {
  try {
    const { id } = request.params;
    const currentUserId = request.session.userId;
    
const result = await pool.query(
  `SELECT m.id, m.chat_id, m.sender_id, m.content, m.sent_at, 
       u.username AS sender_name, c.chat_name
FROM messages m
JOIN users u ON u.id = m.sender_id
JOIN chats c ON c.id = m.chat_id
WHERE m.chat_id = $1
ORDER BY m.sent_at ASC`,
  [id]
    );
    
    const memberStatus = await pool.query(
      `SELECT cm.user_id, cm.status, u.username 
       FROM chat_members cm
       JOIN users u ON u.id = cm.user_id
       WHERE cm.chat_id = $1`,
      [id]
    );
    response.json({ status: 'success', data: result.rows, members: memberStatus.rows,currentUserId: currentUserId  });
  } catch (err: any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/chats/:id/invite', async (request: Request, response: Response) => {
  try {
    const userId = request.session.userId;
    const { id: chatId } = request.params;
    const { invite_user_ids } = request.body;

    if (!userId) {
      return response.status(401).json({ status: 'error', message: 'Not authenticated' });
    }
    if (!Array.isArray(invite_user_ids) || invite_user_ids.length === 0) {
      return response.status(400).json({ status: 'error', message: 'invite_user_ids required' });
    }

    const chatCheck = await pool.query(
      `SELECT c.id, c.max_members,
              (SELECT COUNT(*) FROM chat_members WHERE chat_id = c.id) AS current_members
       FROM chats c
       JOIN chat_members cm ON cm.chat_id = c.id
       WHERE c.id = $1 AND cm.user_id = $2 AND cm.status = 'accepted'`,
      [chatId, userId]
    );
    if (chatCheck.rows.length === 0) {
      return response.status(404).json({ status: 'error', message: 'Chat not found or not a member' });
    }

    const { max_members, current_members } = chatCheck.rows[0];
    if (current_members + invite_user_ids.length > max_members) {
      return response.status(400).json({
        status: 'error',
        message: `Would exceed max members (${max_members})`,
      });
    }

    for (const inviteId of invite_user_ids) {
      await pool.query(
        `INSERT INTO chat_members (chat_id, user_id, status, role)
         VALUES ($1, $2, 'pending', 'member')
         ON CONFLICT (chat_id, user_id) DO NOTHING`,
        [chatId, inviteId]
      );
      io.to(`user:${inviteId}`).emit('new_invite', {
        chatId: Number(chatId),
        chatName: chatCheck.rows[0].id,
        invitedBy: userId,
      });
    }

    response.json({ status: 'success' });
  } catch (err: any) {
    response.status(500).json({ status: 'error', message: err.message });
  }
});

httpServer.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
});

app.patch('/api/chats/:id/accept', async (req, res) => {
  const userId = req.session.userId;
  const chatId = req.params.id;
  
  await pool.query(
    `UPDATE chat_members SET status = 'accepted' 
     WHERE chat_id = $1 AND user_id = $2`,
    [chatId, userId]
  );
  
  res.json({ status: 'success' });
});

app.patch('/api/chats/:id/reject', async (req, res) => {
  const userId = req.session.userId;
  const chatId = req.params.id;
  
  await pool.query(
    `UPDATE chat_members SET status = 'rejected' 
     WHERE chat_id = $1 AND user_id = $2`,
    [chatId, userId]
  );
  
  res.json({ status: 'success' });
});

app.get('/api/chats/pending', async (request: Request, response: Response) => {
  try {
    const userId = request.session.userId;
    if (!userId) return response.status(401).json({ message: 'Not Logged In' });

    const result = await pool.query(
      `SELECT c.id, c.chat_name, u.username AS invited_by
       FROM chats c
       JOIN chat_members cm ON cm.chat_id = c.id
       JOIN users u ON u.id = c.created_by
       WHERE cm.user_id = $1 AND cm.status = 'pending'`,
      [userId]
    );

    response.json({ status: 'success', data: result.rows });
  } catch (err: any) {
    response.status(500).json({ status: 'error', message: err.message });
  }
});