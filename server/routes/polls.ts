import type { Request, Response } from 'express';
import pool from '../config/db.js';
import { Router } from 'express'; 
import { getIO } from '../config/socket';

const router = Router();

router.post('/:optionId/vote', async (request: Request, response: Response) => {
  try {
    const userId = request.session.userId;
    const { optionId } = request.params;

    if (!userId) {
      return response.status(401).json({ status: 'error', message: 'Not authenticated' }); }

    const check = await pool.query(
      `SELECT o.id, p.id AS poll_id, p.chat_id, p.status AS poll_status
       FROM viewing_poll_options o
       JOIN viewing_polls p ON p.id = o.poll_id
       JOIN chat_members cm ON cm.chat_id = p.chat_id
       WHERE o.id = $1 AND cm.user_id = $2 AND cm.status = 'accepted'`,
      [optionId, userId]);
    if (check.rows.length === 0) {
      return response.status(403).json({ status: 'error', message: 'Option not found or not a member' }); }
    const { poll_id, chat_id, poll_status } = check.rows[0];

    if (poll_status !== 'open') {
      return response.status(409).json({ status: 'error', message: 'Poll is not open for voting' }); }

    const inserted = await pool.query(
      `INSERT INTO viewing_poll_votes (option_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (option_id, user_id) DO NOTHING
       RETURNING 1`,
      [optionId, userId]);
    let voted: boolean;
    if (inserted.rowCount === 0) {
      await pool.query(
        `DELETE FROM viewing_poll_votes WHERE option_id = $1 AND user_id = $2`,
        [optionId, userId] );
      voted = false;
    } else {
      voted = true; }

    if (voted) {
      const remaining = await pool.query(
        `SELECT COUNT(*)::int AS pending_count
         FROM chat_members cm
         WHERE cm.chat_id = $1
           AND cm.status = 'accepted'
           AND cm.user_id NOT IN (
             SELECT v.user_id
             FROM viewing_poll_votes v
             JOIN viewing_poll_options o ON o.id = v.option_id
             WHERE o.poll_id = $2
           )`,
        [chat_id, poll_id]
      );
      if (remaining.rows[0].pending_count === 0) {
        getIO().to(`chat:${chat_id}`).emit('poll:ready', { pollId: poll_id });
      }  }

    response.json({ status: 'success', voted });
  } catch (err: any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }});

router.post('/:id/confirm', async (request: Request, response: Response) => {
  try {
    const userId = request.session.userId;
    const { id: pollId } = request.params;
    const { option_id } = request.body;

    if (!userId) {
      return response.status(401).json({ status: 'error', message: 'Not authenticated' }); }

    const pollCheck = await pool.query(
      `SELECT id, chat_id, created_by, status FROM viewing_polls WHERE id = $1`,
      [pollId]  );
    if (pollCheck.rows.length === 0) {
      return response.status(404).json({ status: 'error', message: 'Poll not found' });    }
    const poll = pollCheck.rows[0];
    if (poll.created_by !== userId) {
      return response.status(403).json({ status: 'error', message: 'Only the creator can confirm' });
    }

    const optionCheck = await pool.query(
      `SELECT proposed_time FROM viewing_poll_options WHERE id = $1 AND poll_id = $2`,
      [option_id, pollId] );
    if (optionCheck.rows.length === 0) {
      return response.status(400).json({ status: 'error', message: 'Option does not belong to this poll' });  }
const pending = await pool.query(
  `SELECT COUNT(*)::int AS pending_count
   FROM chat_members cm
   WHERE cm.chat_id = $1
     AND cm.status = 'accepted'
     AND cm.user_id NOT IN (
       SELECT v.user_id
       FROM viewing_poll_votes v
       JOIN viewing_poll_options o ON o.id = v.option_id
       WHERE o.poll_id = $2
     )`,
  [poll.chat_id, pollId]);
if (pending.rows[0].pending_count > 0) {
  return response.status(409).json({
    status: 'error',
    message: 'Not all members have voted yet',
  });
      }
      
    await pool.query(
      `UPDATE viewing_polls SET status = 'confirmed', confirmed_option_id = $1 WHERE id = $2`,
      [option_id, pollId]  );

    const messageContent = `📅 Viewing confirmed for ${new Date(optionCheck.rows[0].proposed_time).toLocaleString('en-GB')}`;
    const msgResult = await pool.query(
      `INSERT INTO messages (chat_id, sender_id, content)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [poll.chat_id, userId, messageContent]  );

    const messageRow = await pool.query(
      `SELECT m.id, m.chat_id, m.sender_id, m.content, m.sent_at, u.username AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = $1`,
      [msgResult.rows[0].id]   );
    getIO().to(poll.chat_id.toString()).emit('chat message', messageRow.rows[0]);

    response.json({ status: 'success', data: { pollId, option_id } });
  } catch (err: any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message }); }});

export default router;