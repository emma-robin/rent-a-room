import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../config/db.js';
import bcrypt from 'bcryptjs';

const router = Router();

router.post('/login', async (request: Request, response: Response) => {
  try {
    const { email, password } = request.body;
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
      return response.status(401).json({ message: 'Invalid credentials' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return response.status(401).json({ message: 'Invalid credentials' });
    }

    request.session.userId = user.id;

    response.json({
      status: 'success',
      data: { id: user.id, email: user.email, username: user.username },
    });
  } catch (err: any) {
    response.status(500).json({ message: err.message });
  }
});

router.post('/logout', (request: Request, response: Response) => {
  request.session.destroy((err) => {
    if (err) return response.status(500).json({ message: 'Logout failed' });
    response.clearCookie('connect.sid');
    response.json({ status: 'success' });
  });
});

router.get('/user', async (request: Request, response: Response) => {
  if (!request.session.userId) {
    return response.status(401).json({ message: 'Not authenticated' });
  }
  const result = await pool.query(
    'SELECT id, email, username, user_type FROM users WHERE id = $1',
    [request.session.userId]
  );
  if (!result.rows[0]) {
    return response.status(401).json({ message: 'User not found' });
  }
  response.json({ status: 'success', data: result.rows[0] });
});

export default router;