import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';

type Message = {
  id: number;
  chat_id: number;
  chat_name: string; 
  content: string;
  sent_at: string;
  sender_name: string;
};

export default function ChatWindow() {
  const { id } = useParams();
  const chatId = Number(id);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [socket] = useState(() => io({ withCredentials: true }));
  const messagesEndRef = useRef<HTMLDivElement>(null);
  

useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
}, [messages]);
  
  useEffect(() => {
    let cancelled = false;

    const loadAndSubscribe = async () => {
      try {
        const res = await axios.get<{ status: string; data: Message[] }>(`/api/chats/${chatId}/messages`);
        if (!cancelled) setMessages(res.data.data);
      } catch (err) {
        console.error('Failed to load messages:', err);
      }

      if (!cancelled) {
        socket.emit('join chat', chatId);
        socket.on('chat message', (msg: Message) => {
          setMessages((prev) => [...prev, msg]);
        });
      }
    };

    loadAndSubscribe();

    return () => {
      cancelled = true;
      socket.off('chat message');
    };
  }, [socket, chatId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    socket.emit('chat message', { chatId, content: trimmed });
    setInput('');
  };

  

  return (
    <div>
      <h3>{messages[0]?.chat_name || `Let's Start Talking!`}</h3>
      <ul style={{ listStyle: 'none', }}>
        {messages.map((msg) => (
          <li key={msg.id} className="mb-2">
             <div className="small text-muted text-start">
  {new Date(msg.sent_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} </div>
          <strong>{msg.sender_name}:</strong> {msg.content}
           
          </li>
        ))}<div ref={messagesEndRef} />  
      </ul>
      <form onSubmit={handleSubmit} className="d-flex gap-2">
        <input
          className="form-control"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
        />
        <button type="submit" className=" btn-primary">Send</button>
      </form>
    </div>
  );
}