import { useState } from 'react';
import axios from 'axios';
import { Card, Button, Table, Alert } from 'react-bootstrap';

export type PollOption = {
  id: number;
  proposed_time: string;
  voted_by: number[];
  vote_count: number;
};

export type Poll = {
  id: number;
  chat_id: number;
  title: string | null;
  status: string;
  confirmed_option_id: number | null;
  created_at: string;
  created_by: number;
  created_by_name: string;
  options: PollOption[];
};

type Member = {
  user_id: number;
  username: string;
  status: string;
};

type Props = {
  poll: Poll;
  members: Member[];
  currentUserId: number | null;
  onVote: () => void;
  onConfirm: () => void;
};

export default function PollCard({ poll, members, currentUserId, onVote, onConfirm }: Props) {
  const [busy, setBusy] = useState(false);
  const isConfirmed = poll.status === 'confirmed';
  const acceptedMembers = members.filter((m) => m.status === 'accepted');

  const handleVote = async (optionId: number) => {
    if (busy || isConfirmed) return;
    setBusy(true);
    try {
      await axios.post(`/api/polls/${optionId}/vote`);
      onVote();
    } catch (err) {
      console.error('Vote failed:', err);
    } finally {
      setBusy(false);
    }};

  const handleConfirm = async (optionId: number) => {
    if (busy) return;
    setBusy(true);
    try {
      await axios.post(`/api/polls/${poll.id}/confirm`, { option_id: optionId });
      onConfirm();
    } catch (err) {
      console.error('Confirm failed:', err);
    } finally {
      setBusy(false);
    } };

    const allVoted =
    acceptedMembers.length > 0 &&
    acceptedMembers.every((m) =>
      poll.options.some((o) => o.voted_by.includes(m.user_id))
    );

    const isCreator = poll.created_by === currentUserId;
    
    const maxVotes = Math.max(...poll.options.map((o) => o.vote_count), 0);

  return (
    <Card className="mb-3 border-primary">
      <Card.Body>
        <Card.Title>📅 {poll.title || 'Viewing poll'}</Card.Title>
        <Card.Subtitle className=" mb-3">
          Poll by {poll.created_by_name}
          {isConfirmed && ' · Confirmed'}
        </Card.Subtitle>

        <Table bordered size="sm" className="mb-3 text-center align-middle">
          <thead>
            <tr>
              <th className="text-start">Time</th>
              {acceptedMembers.map((m) => (
                <th key={m.user_id}>{m.username}</th>
              ))}
              <th>Votes</th>
            </tr>
          </thead>
          <tbody>
            {poll.options.map((option) => {
              const isConfirmedOption = poll.confirmed_option_id === option.id;
              const isTop = option.vote_count === maxVotes && maxVotes > 0;

              return (
                <tr
                  key={option.id}
                  className={isConfirmedOption ? 'table-success' : ''}
                >
                  <td className="text-start">
                    {new Date(option.proposed_time).toLocaleString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  {acceptedMembers.map((m) => {
                    const voted = option.voted_by.includes(m.user_id);
                    const isUser = m.user_id === currentUserId;

                    return (
                      <td
                        key={m.user_id}
                        style={{
                          cursor: isUser && !isConfirmed ? 'pointer' : 'default',
                        }}
                        onClick={() => {
                          if (isUser && !isConfirmed) handleVote(option.id);
                        }}
                      >
                        {voted ? '✓' : '-'}
                      </td>
                    );
                  })}
                  <td>
                    {option.vote_count}
              
                  </td>  {isTop && !isConfirmed && isCreator && allVoted && (
  <Button
    size="sm" variant="success" className="m-2"
    onClick={() => handleConfirm(option.id)}
    disabled={busy}
  >
    Confirm this date/time
  </Button>
)}
                </tr>
              );
            })}
          </tbody>
              </Table>
              {!isConfirmed && isCreator && !allVoted && (
  <div className="small text-muted mt-2">
    Waiting for all members to vote before you can pick the final time.
  </div>
)}
{!isConfirmed && !isCreator && allVoted && (
  <div className="small text-muted mt-2">
    All votes are in — waiting for {poll.created_by_name} to confirm.
  </div>
              )}
              {isConfirmed && poll.confirmed_option_id && (
  <Alert variant="success" className="mb-0 mt-2">
    Final viewing time:{' '}
    {new Date(
      poll.options.find((o) => o.id === poll.confirmed_option_id)!.proposed_time
    ).toLocaleString('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short',
      hour: '2-digit', minute: '2-digit',
    })}
  </Alert>
)}
      </Card.Body>
    </Card>
  );
}