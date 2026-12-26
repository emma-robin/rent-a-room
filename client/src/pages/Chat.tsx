import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useOutletContext } from 'react-router-dom';
import { Alert , Button} from 'react-bootstrap';
import { io } from 'socket.io-client';
import axios from 'axios';
import ModalInvite from '../components/modalinvite';
import PollCard, { type Poll } from '../components/pollcard';
import CreatePollModal from '../components/modalpoll';

type Message = {
  id: number;
  chat_id: number;
  chat_name: string; 
  content: string;
  sent_at: string;
  sender_name: string;
};

type MemberStatus = {
  user_id: number;
  username: string;
  status: string
};

type OutletContext = { refreshChats: () => void };

export default function ChatWindow() {
  const { id } = useParams();
  const chatId = Number(id);
  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<MemberStatus[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [socket] = useState(() => io({ withCredentials: true }));
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const { refreshChats } = useOutletContext<OutletContext>();
  const [polls, setPolls] = useState<Poll[]>([]);
  
  const refreshPolls = useCallback(async () => {
    try {
      const res = await axios.get<{ status: string; data: Poll[] }>(
        `/api/chats/${chatId}/polls`
      );
      setPolls(res.data.data);
    } catch (err) {
      console.error('Failed to refresh polls:', err);
    }
  }, [chatId]);

    useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  useEffect(() => {
    let cancelled = false;
    
    const loadAndSubscribe = async () => {

      try {
   
        const res = await axios.get<{ status: string; data: Message[]; members: MemberStatus[]; currentUserId: number }>(
          `/api/chats/${chatId}/messages` );
    
        if (!cancelled) {
          setMessages(res.data.data);
          setMembers(res.data.members);
          setCurrentUserId(res.data.currentUserId);
        }
      } catch (err) {
        console.error('Failed to load messages:', err);
      }
      try {
        const pollsRes = await axios.get<{ status: string; data: Poll[] }>(`/api/chats/${chatId}/polls`);
        if (!cancelled) setPolls(pollsRes.data.data);
      } catch (err) {
        console.error('Failed to load polls:', err);
      }
      axios.patch(`/api/chats/${chatId}/read`).then(() => {
        if (!cancelled) refreshChats();
      }).catch(() => { });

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

    useEffect(() => {
    if (!socket) return;
    const onChanged = () => refreshPolls();
    socket.on('poll:ready', onChanged);
    socket.on('poll:confirmed', onChanged);
    return () => {
      socket.off('poll:ready', onChanged);
      socket.off('poll:confirmed', onChanged);
    };
  }, [socket, chatId, refreshPolls]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    socket.emit('chat message', { chatId, content: trimmed });
    setInput('');
  };

  const refreshMembers = async () => {
    try {
      const res = await axios.get<{
        status: string;
        data: Message[];
        members: MemberStatus[];
        currentUserId: number;
      }>(`/api/chats/${chatId}/messages`);
      setMembers(res.data.members);
    } catch (err) {
      console.error('Failed to refresh members:', err);
    }
  };
  
  const findUserId = members.find(m => m.user_id === currentUserId);
  const isRecieverLoggedIn = findUserId?.status === 'pending';
  const pendingUsers = members.filter(m => m.status === 'pending' && m.user_id !== currentUserId);
  const isSenderLoggedIn = pendingUsers.length > 0;

  return (
    <div>
      
      <h3 className='text-center'>{messages[0]?.chat_name || `Let's Start Talking!`}</h3>
      
      <div className="row align-items-center my-3">
          <div className="col-9">
            <h6 className="text-primary m-3 text-center">
              Say hello {members.map(m => `${m.username}${m.status === 'pending' ? ' (pending)' : ''}`).join(' + ')}!
            </h6>
          </div>
          <div className="col-3 text-end">
            <Button variant="primary" size="sm" className="mb-2" onClick={() => setShowInvite(true)}>
              Missing Anyone?
            </Button>
            <Button variant="primary" size="sm" className="mb-2" onClick={() => setShowPollModal(true)}>
              📅 Propose viewing times
            </Button></div></div>

      <ModalInvite
        chatId={chatId}
        show={showInvite}
        onHide={() => setShowInvite(false)}
        onInvited={refreshMembers}
      />
      <CreatePollModal
        chatId={chatId}
        show={showPollModal}
        onHide={() => setShowPollModal(false)}
        onCreated={refreshPolls}
      />


      {isRecieverLoggedIn && (
        <Alert variant="warning">
          <strong>You have not accepted this chat yet. Please accept it to reply or reject if necessary.</strong>
        </Alert>
      )}

      {!isRecieverLoggedIn && isSenderLoggedIn && (
        <Alert variant="warning">
          <strong>Waiting for chat invite to be accepted by {pendingUsers.map(u => u.username).join(', ')}</strong>
        </Alert>
      )}
      {polls.map((poll) => (
        <PollCard
          key={poll.id}  poll={poll}  members={members}
          currentUserId={currentUserId} onVote={refreshPolls} onConfirm={refreshPolls}  />
      ))}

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