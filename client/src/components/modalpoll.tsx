import { useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import axios from 'axios';

type Props = {
  chatId: number;
  show: boolean;
  onHide: () => void;
  onCreated: () => void;
};

export default function CreatePollModal({ chatId, show, onHide, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [times, setTimes] = useState<string[]>(['', '', '']);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const updateTime = (index: number, value: string) => {
    setTimes((prev) => prev.map((t, i) => (i === index ? value : t)));
  };

  const handleCreate = async () => {
    const validTimes = times.filter((t) => t.trim() !== '');
    if (validTimes.length < 2) {
      setError('At least two times are required');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await axios.post(`/api/chats/${chatId}/polls`, {
        title: title.trim() || null,
        options: validTimes,
      });
      setTitle('');
      setTimes(['', '', '']);
      onCreated();
      onHide();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create poll');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Propose viewing times</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <div className="alert alert-danger">{error}</div>}

        <Form.Group className="mb-3">
          <Form.Label>Title (optional)</Form.Label>
          <Form.Control
            type="text"
            value={title}  onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. When and where shall we view?" />
        </Form.Group>

        <Form.Label>Proposed times</Form.Label>
        <p className="small text-muted mb-2">
          Enter at least two times so the others can vote when to attend.</p>

        {times.map((time, i) => (
          <Form.Control
            key={i} type="datetime-local" className="mb-2"  value={time}
            onChange={(e) => updateTime(i, e.target.value)} />
        ))}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={loading}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleCreate} disabled={loading}>
          {loading ? 'Creating…' : 'Create poll'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}