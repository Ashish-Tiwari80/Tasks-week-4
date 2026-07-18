import { api } from './client';
import type { Board, BoardDetail, Card, List, Role, User } from '../types';

// ---- auth ----
export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post<{ user: User; accessToken: string }>('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post<{ user: User; accessToken: string }>('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get<{ user: User }>('/auth/me'),
};

// ---- boards ----
export const boardApi = {
  list: () => api.get<Board[]>('/boards'),
  create: (data: { title: string; description?: string }) => api.post<Board>('/boards', data),
  get: (id: string) => api.get<BoardDetail>(`/boards/${id}`),
  update: (id: string, data: Partial<Pick<Board, 'title' | 'description'>>) =>
    api.patch<Board>(`/boards/${id}`, data),
  remove: (id: string) => api.delete(`/boards/${id}`),
  addMember: (boardId: string, data: { email: string; role: Role }) =>
    api.post<Board>(`/boards/${boardId}/members`, data),
  updateMemberRole: (boardId: string, userId: string, role: Role) =>
    api.patch<Board>(`/boards/${boardId}/members/${userId}`, { role }),
  removeMember: (boardId: string, userId: string) =>
    api.delete<Board>(`/boards/${boardId}/members/${userId}`),
};

// ---- lists ----
export const listApi = {
  create: (data: { boardId: string; title: string; order?: number }) =>
    api.post<List>('/lists', data),
  update: (id: string, data: Partial<Pick<List, 'title' | 'order'>>) =>
    api.patch<List>(`/lists/${id}`, data),
  remove: (id: string) => api.delete(`/lists/${id}`),
};

// ---- cards ----
export const cardApi = {
  create: (data: {
    boardId: string;
    listId: string;
    title: string;
    order?: number;
  }) => api.post<Card>('/cards', data),
  update: (
    id: string,
    data: Partial<Pick<Card, 'title' | 'description' | 'listId' | 'order' | 'labels' | 'dueDate' | 'assignees'>>
  ) => api.patch<Card>(`/cards/${id}`, data),
  remove: (id: string) => api.delete(`/cards/${id}`),
};
