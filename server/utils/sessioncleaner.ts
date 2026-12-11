//from https://byui-cse.github.io/cse340-new-course/unit-3/prove/login-form.html

import db from '../config/db.js';

type PgError = { code: string };

const isPgError = (err: unknown): err is PgError =>
  typeof err === 'object' && err !== null && 'code' in err;

const cleanupExpiredSessions = async () => {
  try {
    const result = await db.query(
      `DELETE FROM user_sessions WHERE expire < NOW()`
    );
    if ((result.rowCount ?? 0) > 0) {
      console.log(`Cleaned up ${result.rowCount} expired sessions`);
    }
  } catch (error) {
    if (isPgError(error) && error.code === '42P01') {
      console.log('Session table does not exist yet:\n→ It will be created when the first session is initialized.');
      return;
    }
    console.error('Error cleaning up sessions:', error);
  }
};

const startSessionCleanup = () => {
  cleanupExpiredSessions();
  const twelveHours = 12 * 60 * 60 * 1000;
  setInterval(cleanupExpiredSessions, twelveHours);
  console.log('Session cleanup scheduled to run every 12 hours');
};

export { startSessionCleanup };