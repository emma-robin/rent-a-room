import { useEffect, useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

type User = { id: number; username: string; user_type: string };

type Props = {
  show: boolean;
  onHide: () => void;
};

export default function NewChatModal({ show, onHide }: Props) {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [chatName, setChatName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!show) return;
    setSelectedIds([]);
    setChatName('');
    setError(null);
    setLoading(true);
    axios.get<{ status: string; data: User[] }>('/api/users')
      .then((res) => setUsers(res.data.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [show]);

  const toggle = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreate = async () => {
    if (selectedIds.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post('/api/chats', {
        invite_user_ids: selectedIds,
        chat_name: chatName || null,
      });
      const newChatId = res.data.data.id;
      onHide();
      navigate(`/chats/${newChatId}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create chat');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Start a new chat</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <div className="alert alert-danger">{error}</div>}
        <Form.Group className="mb-3">
          <Form.Label>Chat name (optional)</Form.Label>
          <Form.Control
            type="text"
            placeholder="e.g. Ormeau Road group"
            value={chatName}
            onChange={(e) => setChatName(e.target.value)}
          />
        </Form.Group>
        <Form.Label>Invite people</Form.Label>
        {loading && users.length === 0 ? (
          <div className="text-center"></div>
        ) : (
          <Form>
            {users.map((u) => (
              <Form.Check
                key={u.id}
                type="checkbox"
                id={`new-chat-user-${u.id}`}
                label={`${u.username} (${u.user_type})`}
                checked={selectedIds.includes(u.id)}
                onChange={() => toggle(u.id)}
              />
            ))}
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>Cancel</Button>
        <Button
          variant="primary"
          onClick={handleCreate}
          disabled={selectedIds.length === 0 || loading}
        >
          {loading ? 'Creating…' : `Create chat (${selectedIds.length})`}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}