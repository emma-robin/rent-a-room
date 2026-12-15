import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from 'react-bootstrap';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

type PendingInvite = { id: number; chat_name: string; invited_by: string };

export default function NotificationBell() {
  const { user } = useAuth();
  const socket = useSocket();
  const [pending, setPending] = useState<PendingInvite[]>([]);

  useEffect(() => {
    if (!user) return;
    axios.get<{ status: string; data: PendingInvite[] }>('/api/chats/pending')
      .then((res) => setPending(res.data.data))
      .catch(() => setPending([]));
  }, [user]);

  useEffect(() => {
    if (!socket) return;
    const handler = (invite: PendingInvite) => {
      setPending((prev) => [...prev, invite]);
    };
    socket.on('new_invite', handler);
    return () => { socket.off('new_invite', handler); };
  }, [socket]);

  if (!user) return null;

  return (
    <Link to="/chats" className="nav-bell position-relative me-3 text-decoration-none">
      <span
  role="img"
  aria-label="Chat Notifications"
  className="d-inline-flex align-items-center"
  style={{ fontSize: '0.4rem'}}
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    fill="white"
    className="bi bi-bell-fill"
    viewBox="0 0 16 16"
  >
    <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2m.995-14.901a1 1 0 1 0-1.99 0A5 5 0 0 0 3 6c0 1.098-.5 6-2 7h14c-1.5-1-2-5.902-2-7 0-2.42-1.72-4.44-4.005-4.901"/>
  </svg>
</span>
        {pending.length > 0 && (
              <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle"
              style={{ fontSize: '0.6rem', padding: '0.2em 0.38em' }}>
    {pending.length > 9 ? '9+' : pending.length}
  </Badge>
)}
    </Link>
  );
}