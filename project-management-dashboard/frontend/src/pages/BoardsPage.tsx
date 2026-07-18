import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { boardApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import TextField from '../components/ui/TextField';

export default function BoardsPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');

  const { data: boards, isLoading } = useQuery({
    queryKey: ['boards'],
    queryFn: () => boardApi.list().then((r) => r.data),
  });

  const createBoard = useMutation({
    mutationFn: (title: string) => boardApi.create({ title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
      setModalOpen(false);
      setTitle('');
    },
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim()) createBoard.mutate(title.trim());
  };

  return (
    <div className="min-h-screen bg-canvas">
      <header className="flex items-center justify-between border-b border-canvas-line bg-canvas-raised px-6 py-4">
        <h1 className="font-display text-lg font-bold">Boardwalk</h1>
        <div className="flex items-center gap-3 text-sm text-muted-text">
          <span>{user?.name}</span>
          <Button variant="ghost" onClick={() => logout()}>
            Log out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Your boards</h2>
          <Button onClick={() => setModalOpen(true)}>+ New board</Button>
        </div>

        {isLoading && <p className="text-sm text-muted-text">Loading boards…</p>}

        {boards && boards.length === 0 && (
          <div className="rounded-lg border border-dashed border-canvas-line bg-canvas-raised p-10 text-center">
            <p className="text-sm text-muted-text">No boards yet. Create your first one to get started.</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {boards?.map((board) => (
            <Link
              key={board._id}
              to={`/boards/${board._id}`}
              className="rounded-lg border border-canvas-line bg-canvas-raised p-4 transition-shadow hover:shadow-md"
            >
              <h3 className="font-display font-semibold">{board.title}</h3>
              {board.description && (
                <p className="mt-1 line-clamp-2 text-sm text-muted-text">{board.description}</p>
              )}
              <p className="mt-3 font-mono text-xs text-muted-text">
                {board.members.length} member{board.members.length !== 1 ? 's' : ''}
              </p>
            </Link>
          ))}
        </div>
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create a board">
        <form onSubmit={handleCreate} className="space-y-3">
          <TextField
            placeholder="Board title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            required
          />
          <Button type="submit" className="w-full" disabled={createBoard.isPending}>
            {createBoard.isPending ? 'Creating…' : 'Create board'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
