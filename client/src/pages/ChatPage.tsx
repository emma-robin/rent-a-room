import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { Button} from 'react-bootstrap';
import axios from 'axios';
import NewChat from '../components/newchat';

type ChatSummary = {
  id: number;
  chat_name: string;
  last_message: string | null;
  last_message_at: string | null;
   unread_count: number;
};

type PendingChats = {
  id: number;
  chat_name: string;
  invited_by: string | null;
};

export default function ChatsLayout() {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [pending, setPending] = useState<PendingChats[]>([]);
  const location = useLocation();
    const [showNewChat, setShowNewChat] = useState(false);
  
  
  const fetchMessages = () => {
    axios.get<{ status: string; data: ChatSummary[] }>('/api/chats')
      .then((res) => setChats(res.data.data))
      .catch((err) => console.error('Failed to load any chats:', err));

    axios.get<{ status: string; data: PendingChats[] }>('/api/chats/pending')
      .then((res) => setPending(res.data.data))
      .catch((err) => console.error('Failed to load pending chats:', err));
  };

  useEffect(() => {
    fetchMessages();
  }, [location.pathname]);
    
const handleAccept = async (chatId: number) => {
    try {
      await axios.patch(`/api/chats/${chatId}/accept`);
      fetchMessages(); 
    } catch (err) {
      console.error('Failed to accept', err);
    }
  };

  const handleReject = async (chatId: number) => {
    try {
      await axios.patch(`/api/chats/${chatId}/reject`);
      fetchMessages(); 
    } catch (err) {
      console.error('Failed to reject', err);
    }
  };

  return (
    <div style={{ display: 'flex' }}>
    
      <aside style={{ padding:'20px', borderRight: '1px solid #4CA5E2', overflowY: 'auto' }}>  
    <div className='d-flex justify-content-end'><Button
  variant="primary"
  className="mb-3 rounded-pill"
  onClick={() => setShowNewChat(true)}
        >
  Create a chat
</Button>

<NewChat
  show={showNewChat}
  onHide={() => setShowNewChat(false)}
/></div>
        {pending.length > 0 && (
          <div className='mb-3'>
            <h3 style={{ color: '#4CA5E2' }}>Pending chats</h3>
            {pending.map((pendingChat) => (
             
             <NavLink
                key={pendingChat.id}
                to={`/chats/${pendingChat.id}`}
                className={({ isActive }) =>
                  `d-block p-3 text-decoration-none ${isActive ? 'bg-warning' : ''}`
                }
                style={{ borderBottom: '1px solid #80c5ee' }}
              >
                <strong className=" text-black text-center">{pendingChat.chat_name || `Chat ${pendingChat.id}`}</strong>
                <div className="small text-muted mb-2">From: {pendingChat.invited_by}</div>
                <Button variant="success" onClick={() => handleAccept(pendingChat.id)}>
                  Accept
                </Button>
                <Button className='ms-2' variant="danger" onClick={() => handleReject(pendingChat.id)}>
                  Reject
                </Button>
              </NavLink>
            ))}
          </div>
        )}
        
        <h3 style={{ color: '#4CA5E2' }} className='mt-3'>Your chats</h3>
        {chats.map((chat) => (
          <NavLink
  key={chat.id}
  to={`/chats/${chat.id}`}
  className={({ isActive }) =>
    `d-block p-3 text-decoration-none ${isActive ? 'bg-warning' : ''}`
  }
  style={{ borderBottom: '1px solid #80c5ee' }}
>
<div className="d-flex align-items-center">
  {chat.unread_count > 0 && (
               <span
        className="me-2 rounded-circle"
        style={{  width: '8px', height: '8px',  backgroundColor: '#4CA5E2', display: 'inline-block',}}>
    </span>
  )}
  <strong className="text-black">{chat.chat_name || `Chat ${chat.id}`}</strong>
</div>
  <div className="small text-black text-truncate">
    {chat.last_message || 'No messages yet'}
  </div>
</NavLink>
        ))}
      </aside>
      <main style={{ flex: 1, padding: '1rem' }}>
        <Outlet context={{ refreshChats: fetchMessages }} />
      </main>
    </div>
  );
}