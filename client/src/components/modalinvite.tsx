import { useEffect, useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import axios from 'axios';

type User = { id: number; username: string; user_type: string };

type Props = {
  chatId: number;
  show: boolean;
  onHide: () => void;
  onInvited: () => void;
};

export default function ModalInvite({ chatId, show, onHide, onInvited }: Props) {
    const [users, setUsers] = useState<User[]>([]);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!show) return;
        setSelectedIds([]);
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

    const handleInvite = async () => {
        if (selectedIds.length === 0) return;
        setLoading(true);
        setError(null);
        try {
            await axios.post(`/api/chats/${chatId}/invite`, { invite_user_ids: selectedIds });
            onInvited(); onHide();
        } catch (err: any) {
            setError(err.response?.data?.message || 'Invite failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>Add people to this chat</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {error && <div className="alert alert-danger">{error}</div>}
                {loading && users.length === 0 ? (
                    <div className="text-center"></div>
                ) : (
                    <Form>
                        {users.map((u) => (
                <Form.Check key={u.id} type="checkbox"
                  id={`user-${u.id}`} label={`${u.username} (${u.user_type})`} checked={selectedIds.includes(u.id)} onChange={() => toggle(u.id)}
                            /> ))}
                    </Form>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>Cancel</Button>
                <Button variant="primary" onClick={handleInvite} disabled={selectedIds.length === 0 || loading}>
                    {loading ? 'Inviting…' : `Invite ${selectedIds.length || ''}`}
                </Button>
            </Modal.Footer></Modal>
    );
}