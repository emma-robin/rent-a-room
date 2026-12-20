import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

router.get('/', async (request, response) => {
  try {
    const userId = request.session.userId;
    if (!userId) {
      return response.status(401).json({ status: 'error', message: 'Not authenticated' });
    }
    const result = await pool.query(
      `SELECT id, username, user_type
       FROM users
       WHERE id != $1
       ORDER BY username`,
      [userId]
    );
    response.json({ status: 'success', data: result.rows });
  } catch (err: any) {
    response.status(500).json({ status: 'error', message: err.message });
  }
});

export default router;