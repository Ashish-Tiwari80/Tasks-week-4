import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Card } from '../../types';
import clsx from 'clsx';

export default function CardItem({
  card,
  canEdit,
  onOpen,
}: {
  card: Card;
  canEdit: boolean;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card._id,
    disabled: !canEdit,
    data: { type: 'card', listId: card.listId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const ticketId = `#${card._id.slice(-4).toUpperCase()}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(canEdit ? attributes : {})}
      {...(canEdit ? listeners : {})}
      onClick={onOpen}
      className={clsx(
        'cursor-pointer rounded-md border border-canvas-line bg-canvas-raised p-3 shadow-sm transition-shadow hover:shadow-md',
        isDragging && 'opacity-40'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-snug">{card.title}</p>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="font-mono text-[11px] text-muted-text">{ticketId}</span>
        {card.dueDate && (
          <span className="rounded bg-amber-soft px-1.5 py-0.5 font-mono text-[10px] text-amber">
            {new Date(card.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        )}
      </div>
    </div>
  );
}
