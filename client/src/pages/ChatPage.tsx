import { useState, useEffect } from 'react';
import { NavLink, Outlet ,useLocation} from 'react-router-dom';
import axios from 'axios';

type ChatSummary = {
  id: number;
  chat_name: string;
  last_message: string | null;
  last_message_at: string | null;
};

export default function ChatsLayout() {
  const [chats, setChats] = useState<ChatSummary[]>([]);
    const location = useLocation();

  useEffect(() => {
    axios.get<{ status: string; data: ChatSummary[] }>('/api/chats')
      .then((res) => setChats(res.data.data))
      .catch((err) => console.error('Failed to load chats:', err));
  }, [location.pathname]);
    

  return (
    <div style={{ display: 'flex'}}>
      <aside style={{ padding:'20px', borderRight: '1px solid #80c5ee', overflowY: 'auto' }}>
        <h3 >Your chats</h3>
        {chats.map((chat) => (
          <NavLink
            key={chat.id}
            to={`/chats/${chat.id}`}
                             className={({ isActive }) =>
    `d-block p-3 text-decoration-none ${isActive ? 'bg-warning' : ''}`
  }
                style={{  borderBottom: '1px solid #80c5ee' }}
          >
            <strong className=" text-black text-center">{chat.chat_name || `Chat ${chat.id}`}</strong>
            <div className="small text-black text-truncate">
                    {chat.last_message || 'No messages yet'}
            </div>
          </NavLink>
        ))}
      </aside>
      <main style={{ flex: 1, padding: '1rem' }}>
        <Outlet />
      </main>
    </div>
  );
}