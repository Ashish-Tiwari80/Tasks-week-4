import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { boardApi, cardApi, listApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { getRole, hasAtLeast, roleColor } from '../auth/roles';
import { midpointOrder } from '../utils/order';
import type { BoardDetail, Card, Role } from '../types';
import ListColumn from '../components/board/ListColumn';
import CardItem from '../components/board/CardItem';
import CardDetailModal from '../components/board/CardDetailModal';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import TextField from '../components/ui/TextField';

export default function BoardPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const queryKey = ['board', boardId];

  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [openCard, setOpenCard] = useState<Card | null>(null);
  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [membersOpen, setMembersOpen] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => boardApi.get(boardId!).then((r) => r.data),
    enabled: !!boardId,
  });

  const role: Role | null = data ? getRole(data.board, user?._id) : null;
  const canEdit = hasAtLeast(role, 'editor');
  const canAdmin = hasAtLeast(role, 'admin');

  const sortedLists = useMemo(() => (data ? [...data.lists].sort((a, b) => a.order - b.order) : []), [data]);
  const cardsByList = useMemo(() => {
    const map: Record<string, Card[]> = {};
    if (!data) return map;
    for (const list of data.lists) map[list._id] = [];
    for (const card of data.cards) map[card.listId]?.push(card);
    for (const listId in map) map[listId].sort((a, b) => a.order - b.order);
    return map;
  }, [data]);

  const createList = useMutation({
    mutationFn: (title: string) => listApi.create({ boardId: boardId!, title }),
    onSuccess: (res) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) =>
        old ? { ...old, lists: [...old.lists, res.data] } : old
      );
    },
  });

  const renameList = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => listApi.update(id, { title }),
    onSuccess: (res) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) =>
        old ? { ...old, lists: old.lists.map((l) => (l._id === res.data._id ? res.data : l)) } : old
      );
    },
  });

  const reorderList = useMutation({
    mutationFn: ({ id, order }: { id: string; order: number }) => listApi.update(id, { order }),
  });

  const deleteList = useMutation({
    mutationFn: (id: string) => listApi.remove(id),
    onSuccess: (_res, id) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) =>
        old
          ? { ...old, lists: old.lists.filter((l) => l._id !== id), cards: old.cards.filter((c) => c.listId !== id) }
          : old
      );
    },
  });

  const createCard = useMutation({
    mutationFn: (vars: { listId: string; title: string }) =>
      cardApi.create({ boardId: boardId!, listId: vars.listId, title: vars.title }),
    onSuccess: (res) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) =>
        old ? { ...old, cards: [...old.cards, res.data] } : old
      );
    },
  });

  const updateCard = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Card> }) => cardApi.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BoardDetail>(queryKey);
      queryClient.setQueryData<BoardDetail>(queryKey, (old) =>
        old ? { ...old, cards: old.cards.map((c) => (c._id === id ? { ...c, ...data } : c)) } : old
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
  });

  const deleteCard = useMutation({
    mutationFn: (id: string) => cardApi.remove(id),
    onSuccess: (_res, id) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) =>
        old ? { ...old, cards: old.cards.filter((c) => c._id !== id) } : old
      );
      setOpenCard(null);
    },
  });

  const addMember = useMutation({
    mutationFn: (vars: { email: string; role: Role }) => boardApi.addMember(boardId!, vars),
    onSuccess: (res) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) => (old ? { ...old, board: res.data } : old));
    },
  });

  const updateMemberRole = useMutation({
    mutationFn: (vars: { userId: string; role: Role }) =>
      boardApi.updateMemberRole(boardId!, vars.userId, vars.role),
    onSuccess: (res) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) => (old ? { ...old, board: res.data } : old));
    },
  });

  const removeMember = useMutation({
    mutationFn: (userId: string) => boardApi.removeMember(boardId!, userId),
    onSuccess: (res) => {
      queryClient.setQueryData<BoardDetail>(queryKey, (old) => (old ? { ...old, board: res.data } : old));
    },
  });

  const handleDragStart = (event: DragStartEvent) => {
    const type = event.active.data.current?.type;
    if (type === 'card') {
      const card = data?.cards.find((c) => c._id === event.active.id);
      setActiveCard(card ?? null);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveCard(null);
    const { active, over } = event;
    if (!over || !data) return;

    const activeType = active.data.current?.type;

    if (activeType === 'list') {
      if (active.id === over.id) return;
      const oldIndex = sortedLists.findIndex((l) => l._id === active.id);
      const newIndex = sortedLists.findIndex((l) => l._id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = [...sortedLists];
      const [moved] = reordered.splice(oldIndex, 1);
      reordered.splice(newIndex, 0, moved);

      const prev = reordered[newIndex - 1]?.order;
      const next = reordered[newIndex + 1]?.order;
      const newOrder = midpointOrder(prev, next);

      queryClient.setQueryData<BoardDetail>(queryKey, (old) =>
        old ? { ...old, lists: old.lists.map((l) => (l._id === moved._id ? { ...l, order: newOrder } : l)) } : old
      );
      reorderList.mutate({ id: moved._id, order: newOrder });
      return;
    }

    if (activeType === 'card') {
      const cardId = String(active.id);
      const card = data.cards.find((c) => c._id === cardId);
      if (!card) return;

      const overType = over.data.current?.type;
      const destListId =
        overType === 'list-drop'
          ? (over.data.current!.listId as string)
          : overType === 'card'
            ? data.cards.find((c) => c._id === over.id)?.listId
            : undefined;

      if (!destListId) return;

      const destCards = cardsByList[destListId]?.filter((c) => c._id !== cardId) ?? [];

      let insertIndex = destCards.length;
      if (overType === 'card') {
        insertIndex = destCards.findIndex((c) => c._id === over.id);
        if (insertIndex === -1) insertIndex = destCards.length;
      }

      const prevOrder = destCards[insertIndex - 1]?.order;
      const nextOrder = destCards[insertIndex]?.order;
      const newOrder = midpointOrder(prevOrder, nextOrder);

      if (card.listId === destListId && card.order === newOrder) return;

      updateCard.mutate({ id: cardId, data: { listId: destListId, order: newOrder } });
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center font-mono text-sm text-muted-text">
        loading board…
      </div>
    );
  }

  if (!data) {
    return <div className="flex h-screen items-center justify-center text-sm">Board not found.</div>;
  }

  return (
    <div className="flex h-screen flex-col bg-canvas">
      <header className="flex items-center justify-between border-b border-canvas-line bg-ink px-6 py-3 text-white">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/boards')} className="text-white/60 hover:text-white">
            ←
          </button>
          <h1 className="font-display text-base font-semibold">{data.board.title}</h1>
          {role && (
            <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${roleColor[role]}`}>
              {role}
            </span>
          )}
        </div>
        <Button variant="ghost" className="text-white hover:bg-white/10" onClick={() => setMembersOpen(true)}>
          Members ({data.board.members.length})
        </Button>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <main className="flex-1 overflow-x-auto p-4">
          <div className="flex h-full items-start gap-3">
            <SortableContext items={sortedLists.map((l) => l._id)} strategy={horizontalListSortingStrategy}>
              {sortedLists.map((list) => (
                <ListColumn
                  key={list._id}
                  list={list}
                  cards={cardsByList[list._id] ?? []}
                  canEdit={canEdit}
                  onAddCard={(title) => createCard.mutate({ listId: list._id, title })}
                  onOpenCard={(card) => setOpenCard(card)}
                  onRename={(title) => renameList.mutate({ id: list._id, title })}
                  onDelete={() => deleteList.mutate(list._id)}
                />
              ))}
            </SortableContext>

            {canEdit &&
              (addingList ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newListTitle.trim()) {
                      createList.mutate(newListTitle.trim());
                      setNewListTitle('');
                      setAddingList(false);
                    }
                  }}
                  className="w-72 shrink-0"
                >
                  <TextField
                    autoFocus
                    placeholder="List title…"
                    value={newListTitle}
                    onChange={(e) => setNewListTitle(e.target.value)}
                    onBlur={() => !newListTitle && setAddingList(false)}
                  />
                </form>
              ) : (
                <button
                  onClick={() => setAddingList(true)}
                  className="w-72 shrink-0 rounded-lg border border-dashed border-canvas-line bg-canvas-raised/50 p-3 text-left text-sm text-muted-text hover:bg-canvas-raised"
                >
                  + Add list
                </button>
              ))}
          </div>
        </main>

        <DragOverlay>
          {activeCard ? <CardItem card={activeCard} canEdit={canEdit} onOpen={() => {}} /> : null}
        </DragOverlay>
      </DndContext>

      <CardDetailModal
        card={openCard}
        canEdit={canEdit}
        onClose={() => setOpenCard(null)}
        onSave={(payload) => openCard && updateCard.mutate({ id: openCard._id, data: payload })}
        onDelete={() => openCard && deleteCard.mutate(openCard._id)}
      />

      <MembersModal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        board={data.board}
        canAdmin={canAdmin}
        currentUserId={user?._id}
        onAdd={(email, r) => addMember.mutate({ email, role: r })}
        onRoleChange={(userId, r) => updateMemberRole.mutate({ userId, role: r })}
        onRemove={(userId) => removeMember.mutate(userId)}
      />
    </div>
  );
}

function MembersModal({
  open,
  onClose,
  board,
  canAdmin,
  currentUserId,
  onAdd,
  onRoleChange,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  board: BoardDetail['board'];
  canAdmin: boolean;
  currentUserId?: string;
  onAdd: (email: string, role: Role) => void;
  onRoleChange: (userId: string, role: Role) => void;
  onRemove: (userId: string) => void;
}) {
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('editor');

  return (
    <Modal open={open} onClose={onClose} title="Board members">
      <div className="space-y-3">
        {board.members.map((m) => (
          <div key={m.userId} className="flex items-center justify-between text-sm">
            <span className="font-mono text-xs text-muted-text">
              {m.userId === board.ownerId ? 'Owner' : m.userId.slice(-6)}
              {m.userId === currentUserId ? ' (you)' : ''}
            </span>
            {canAdmin && m.userId !== board.ownerId ? (
              <div className="flex items-center gap-2">
                <select
                  value={m.role}
                  onChange={(e) => onRoleChange(m.userId, e.target.value as Role)}
                  className="rounded border border-canvas-line bg-canvas-raised px-1.5 py-1 text-xs"
                >
                  <option value="viewer">viewer</option>
                  <option value="editor">editor</option>
                  <option value="admin">admin</option>
                </select>
                <button onClick={() => onRemove(m.userId)} className="text-red-500 hover:underline">
                  remove
                </button>
              </div>
            ) : (
              <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${roleColor[m.role]}`}>
                {m.userId === board.ownerId ? 'admin' : m.role}
              </span>
            )}
          </div>
        ))}

        {canAdmin && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) {
                onAdd(email.trim(), inviteRole);
                setEmail('');
              }
            }}
            className="flex items-center gap-2 border-t border-canvas-line pt-3"
          >
            <TextField
              type="email"
              placeholder="Invite by email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Role)}
              className="rounded border border-canvas-line bg-canvas-raised px-1.5 py-2 text-xs"
            >
              <option value="viewer">viewer</option>
              <option value="editor">editor</option>
              <option value="admin">admin</option>
            </select>
            <Button type="submit">Add</Button>
          </form>
        )}
      </div>
    </Modal>
  );
}
