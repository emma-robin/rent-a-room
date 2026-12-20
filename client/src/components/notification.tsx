import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Toast, ToastContainer } from 'react-bootstrap';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';

type PendingInvite = { id: number; chat_name: string; invited_by: string };

type AcceptedEvent = {
  chatId: number;
  chatName: string | null;
  acceptedBy: number;
  acceptedByName: string;
};

type NewMessageEvent = {
  chatId: number;
  content: string;
  senderName: string;
};

type ToastData = {
  kind: 'accepted' | 'message';
  chatId: number;
  text: string;
};

export default function NotificationBell() {
  const { user } = useAuth();
  const socket = useSocket();
const [pending, setPending] = useState<PendingInvite[]>([]);
const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState<ToastData | null>(null);
  const location = useLocation();
  
useEffect(() => {
  if (!user) return;
  axios.get<{ status: string; data: PendingInvite[] }>('/api/chats/pending')
    .then((res) => setPending(res.data.data))
    .catch(() => setPending([]));
  axios.get<{ status: string; data: Array<{ unread_count: number }> }>('/api/chats')
    .then((res) => {
      const total = res.data.data.reduce((sum, c) => sum + Number(c.unread_count), 0);
      setUnread(total);
    })
    .catch(() => setUnread(0));
}, [user, location.pathname]);
  
  
  useEffect(() => {
    if (!socket) return;

    const handleInvite = (invite: PendingInvite) => {
      setPending((prev) => [...prev, invite]);
    };

    const handleAccepted = (data: AcceptedEvent) => {
      setToast({
        kind: 'accepted',
        chatId: data.chatId,
        text: `${data.acceptedByName} accepted your invite${data.chatName ? ` to "${data.chatName}"` : ''}.`,
      });
    };


const handleMessage = (data: NewMessageEvent) => {
  if (window.location.pathname === `/chats/${data.chatId}`) return;
  setToast({
    kind: 'message',
    chatId: data.chatId,
    text: `${data.senderName}: ${data.content.slice(0, 80)}${data.content.length > 80 ? '…' : ''}`,
  });
 axios.get('/api/chats')
    .then((res) => {
      const total = res.data.data.reduce((sum: number, c: any) => sum + Number(c.unread_count), 0);  setUnread(total);
    })
    .catch(() => {});};

    socket.on('new_invite', handleInvite);
    socket.on('invite_accepted', handleAccepted);
    socket.on('new_message_notification', handleMessage);

    return () => {
      socket.off('new_invite', handleInvite);
      socket.off('invite_accepted', handleAccepted);
      socket.off('new_message_notification', handleMessage);
    };
  }, [socket]);

  if (!user) return null;

  return (
    <>
      <Link to="/chats" className="nav-bell position-relative me-3 text-decoration-none">
        <span
          role="img" aria-label="Chat Notifications"    className="d-inline-flex align-items-center"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"  width="16" height="16" fill="white"
            className="bi bi-bell-fill"
          >
            <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2m.995-14.901a1 1 0 1 0-1.99 0A5 5 0 0 0 3 6c0 1.098-.5 6-2 7h14c-1.5-1-2-5.902-2-7 0-2.42-1.72-4.44-4.005-4.901"/>
          </svg>
        </span>
 {(pending.length + unread) > 0 && (
  <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle"
    style={{ fontSize: '0.6rem', padding: '0.2em 0.38em' }}>
    {(pending.length + unread) > 9 ? '9+' : (pending.length + unread)}
  </Badge>
)}
      </Link>

      <ToastContainer position="bottom-end" className="p-3" style={{ position: 'fixed', zIndex: 1080, }}>
        <Toast  show={!!toast} onClose={() => setToast(null)} delay={5000} autohide>
        <Toast.Header closeButton={false}>
  <span className="me-2 text-white">
    {toast?.kind === 'accepted' ? '✓' : '💬'}
  </span>
  <span className="me-auto text-white">
    {toast?.kind === 'accepted' ? 'Invite accepted' : 'New message'}
  </span>
  <button
    type="button"
    className="btn-close btn-close-white"
    onClick={() => setToast(null)}
  />
</Toast.Header>
          <Toast.Body>
            <div className="text-center">
              {toast?.text}{' '}<br /></div>
             <div className="text-end  mt-2">
            <Link className=" text-end text-warning"
            to={`/chats/${toast?.chatId}`} onClick={() => setToast(null)}>
              Open chat
            </Link></div>
          </Toast.Body>
        </Toast>
      </ToastContainer>
    </>
  );
}