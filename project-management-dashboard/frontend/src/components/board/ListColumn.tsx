import { useState, type FormEvent } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import type { Card, List } from '../../types';
import CardItem from './CardItem';
import clsx from 'clsx';

export default function ListColumn({
  list,
  cards,
  canEdit,
  onAddCard,
  onOpenCard,
  onRename,
  onDelete,
}: {
  list: List;
  cards: Card[];
  canEdit: boolean;
  onAddCard: (title: string) => void;
  onOpenCard: (card: Card) => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(list.title);

  // the column itself is sortable (list reordering) …
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: list._id,
    disabled: !canEdit,
    data: { type: 'list' },
  });

  // …and also a drop target for cards, so an empty list can receive one
  const { setNodeRef: setDroppableRef } = useDroppable({
    id: `list-drop-${list._id}`,
    data: { type: 'list-drop', listId: list._id },
  });

  const style = { transform: CSS.Transform.toString(transform), transition };

  const submitAdd = (e: FormEvent) => {
    e.preventDefault();
    if (newTitle.trim()) {
      onAddCard(newTitle.trim());
      setNewTitle('');
      setAdding(false);
    }
  };

  const submitRename = (e: FormEvent) => {
    e.preventDefault();
    if (titleDraft.trim() && titleDraft !== list.title) onRename(titleDraft.trim());
    setEditingTitle(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx(
        'flex w-72 shrink-0 flex-col rounded-lg bg-ink-soft/[0.04] p-2',
        isDragging && 'opacity-40'
      )}
    >
      <div
        {...(canEdit ? attributes : {})}
        {...(canEdit ? listeners : {})}
        className="mb-2 flex items-center justify-between px-1 py-1"
      >
        {editingTitle ? (
          <form onSubmit={submitRename} className="flex-1">
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={submitRename}
              className="w-full rounded border border-amber bg-canvas-raised px-1.5 py-0.5 text-sm font-semibold outline-none"
            />
          </form>
        ) : (
          <h3
            className="cursor-text font-display text-sm font-semibold"
            onClick={() => canEdit && setEditingTitle(true)}
          >
            {list.title}
          </h3>
        )}
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-muted-text">{cards.length}</span>
          {canEdit && (
            <button
              onClick={onDelete}
              className="text-muted-text hover:text-red-600"
              aria-label="Delete list"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div ref={setDroppableRef} className="flex min-h-[20px] flex-col gap-2">
        <SortableContext items={cards.map((c) => c._id)} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <CardItem key={card._id} card={card} canEdit={canEdit} onOpen={() => onOpenCard(card)} />
          ))}
        </SortableContext>
      </div>

      {canEdit &&
        (adding ? (
          <form onSubmit={submitAdd} className="mt-2">
            <input
              autoFocus
              placeholder="Card title…"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onBlur={() => !newTitle && setAdding(false)}
              className="w-full rounded-md border border-canvas-line bg-canvas-raised px-2 py-1.5 text-sm outline-none focus:border-amber"
            />
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="mt-2 rounded-md px-2 py-1.5 text-left text-sm text-muted-text hover:bg-canvas-line"
          >
            + Add card
          </button>
        ))}
    </div>
  );
}
