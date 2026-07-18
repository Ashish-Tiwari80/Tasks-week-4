import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import type { Card } from '../../types';

export default function CardDetailModal({
  card,
  canEdit,
  onClose,
  onSave,
  onDelete,
}: {
  card: Card | null;
  canEdit: boolean;
  onClose: () => void;
  onSave: (data: { title: string; description: string; dueDate: string | null }) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(card?.title ?? '');
  const [description, setDescription] = useState(card?.description ?? '');
  const [dueDate, setDueDate] = useState(card?.dueDate ? card.dueDate.slice(0, 10) : '');

  if (!card) return null;

  const ticketId = `#${card._id.slice(-4).toUpperCase()}`;

  const handleSave = () => {
    onSave({ title, description, dueDate: dueDate || null });
    onClose();
  };

  return (
    <Modal open={!!card} onClose={onClose} title={ticketId}>
      <div className="space-y-3">
        <TextField
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={!canEdit}
          placeholder="Card title"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={!canEdit}
          placeholder="Description…"
          rows={4}
          className="w-full rounded-md border border-canvas-line bg-canvas-raised px-3 py-2 text-sm outline-none placeholder:text-muted-text focus:border-amber focus:ring-1 focus:ring-amber disabled:opacity-60"
        />
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-text">Due date</label>
          <TextField
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={!canEdit}
          />
        </div>

        {canEdit && (
          <div className="flex items-center justify-between pt-2">
            <Button variant="danger" onClick={onDelete}>
              Delete card
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
