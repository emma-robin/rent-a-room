import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';

type Message = {
  id: number;
  chat_id: number;
  sender_id: number;
  content: string;
  sent_at: string;
};

export default function ChatWindow() {
  const { id } = useParams();
  const chatId = Number(id);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [socket] = useState(() => io());
  //mind to change
  const senderId = 1;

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
    socket.emit('chat message', { chatId, content: trimmed, senderId });
    setInput('');
  };

  return (
    <div>
      <h3>Chat {chatId}</h3>
      <ul style={{ listStyle: 'none', }}>
        {messages.map((msg) => (
          <li key={msg.id} className="mb-2">
             <div className="small text-muted text-start">
  {new Date(msg.sent_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} </div>
            <strong>User {msg.sender_id}:</strong> {msg.content}
           
          </li>
        ))}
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