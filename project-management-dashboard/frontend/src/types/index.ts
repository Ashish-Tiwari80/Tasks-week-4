export type Role = 'viewer' | 'editor' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
}

export interface Member {
  userId: string;
  role: Role;
}

export interface Board {
  _id: string;
  title: string;
  description?: string;
  ownerId: string;
  members: Member[];
  createdAt: string;
  updatedAt: string;
}

export interface List {
  _id: string;
  boardId: string;
  title: string;
  order: number;
}

export interface Card {
  _id: string;
  boardId: string;
  listId: string;
  title: string;
  description?: string;
  order: number;
  assignees: string[];
  labels: string[];
  dueDate?: string | null;
  createdBy: string;
}

export interface BoardDetail {
  board: Board;
  lists: List[];
  cards: Card[];
}
