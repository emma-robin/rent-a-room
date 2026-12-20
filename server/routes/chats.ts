import type { Request, Response } from 'express';
import pool from '../config/db.js';
import { Router } from 'express'; 
import { getIO } from '../config/socket';

const router = Router();

router.post('/', async (request: Request, response: Response) => {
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
   
    await pool.query(
      `INSERT INTO chat_members (chat_id, user_id, status, role)
       VALUES ($1, $2, 'accepted', 'owner')`,
      [chat.id, created_by]
      );
       
    for (const inviteId of invite_user_ids) {
 getIO().to(`user:${inviteId}`).emit('new_invite', { 
    chatId: chat.id,
    chatName: chat.chat_name,
    invitedBy: created_by,
  });}

      
    response.status(201).json({ status: 'success', data: chat });
  } catch (err: any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/', async (request: Request, response: Response) => {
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

router.patch('/:id/read', async (request: Request, response: Response) => {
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

router.get('/:id/messages', async (request: Request, response: Response) => {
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

router.post('/:id/invite', async (request: Request, response: Response) => {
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
      `SELECT c.id, c.max_members::int AS max_members,
       (SELECT COUNT(*) FROM chat_members 
        WHERE chat_id = c.id AND status != 'rejected')::int AS current_members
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
      getIO().to(`user:${inviteId}`).emit('new_invite', {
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
router.patch('/:id/accept', async (req, res) => {
  try {
    const userId = req.session.userId;
    const chatId = req.params.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated' });

    const result = await pool.query(
      `UPDATE chat_members SET status = 'accepted', responded_at = now()
       WHERE chat_id = $1 AND user_id = $2 AND status = 'pending'
       RETURNING *`,
      [chatId, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'No pending invite found' });
    }

    // Look up the chat creator and the accepter's username
    const chatResult = await pool.query(
      `SELECT created_by, chat_name FROM chats WHERE id = $1`,
      [chatId]
    );
    const userResult = await pool.query(
      `SELECT username FROM users WHERE id = $1`,
      [userId]
    );

    const creatorId = chatResult.rows[0]?.created_by;
    const acceptedByName = userResult.rows[0]?.username;

    if (creatorId && creatorId !== userId) {
      getIO().to(`user:${creatorId}`).emit('invite_accepted', {
        chatId: Number(chatId),
        chatName: chatResult.rows[0]?.chat_name,
        acceptedBy: userId,
        acceptedByName,
      });
    }

    res.json({ status: 'success' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id/reject', async (req, res) => {
  const userId = req.session.userId;
  const chatId = req.params.id;
  
  await pool.query(
    `UPDATE chat_members SET status = 'rejected' 
     WHERE chat_id = $1 AND user_id = $2`,
    [chatId, userId]
  );
  
  res.json({ status: 'success' });
});

router.get('/pending', async (request: Request, response: Response) => {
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

export default router;