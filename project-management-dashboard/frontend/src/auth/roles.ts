import type { Board, Role } from '../types';

const RANK: Record<Role, number> = { viewer: 1, editor: 2, admin: 3 };

export function getRole(board: Board, userId: string | undefined): Role | null {
  if (!userId) return null;
  if (board.ownerId === userId) return 'admin';
  return board.members.find((m) => m.userId === userId)?.role ?? null;
}

export function hasAtLeast(role: Role | null, min: Role): boolean {
  if (!role) return false;
  return RANK[role] >= RANK[min];
}

export const roleColor: Record<Role, string> = {
  admin: 'bg-role-admin/10 text-role-admin',
  editor: 'bg-role-editor/10 text-role-editor',
  viewer: 'bg-role-viewer/10 text-role-viewer',
};
