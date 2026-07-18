import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import Board, { ROLES } from '../models/Board.js';
import List from '../models/List.js';
import Card from '../models/Card.js';
import User from '../models/User.js';

// @route GET /api/boards
// Boards the current user owns OR is a member of.
export const getMyBoards = asyncHandler(async (req, res) => {
  const boards = await Board.find({
    $or: [{ ownerId: req.user._id }, { 'members.userId': req.user._id }],
  }).sort({ updatedAt: -1 });

  res.json(boards);
});

// @route POST /api/boards
export const createBoard = asyncHandler(async (req, res) => {
  const { title, description } = req.body;
  if (!title) {
    res.status(400);
    throw new Error('Board title is required');
  }

  const board = await Board.create({
    title,
    description,
    ownerId: req.user._id,
    members: [{ userId: req.user._id, role: 'admin' }],
  });

  res.status(201).json(board);
});

// @route GET /api/boards/:id
// (authorizeBoard('viewer') already ran and attached req.board)
export const getBoardById = asyncHandler(async (req, res) => {
  const lists = await List.find({ boardId: req.board._id }).sort({ order: 1 });
  const cards = await Card.find({ boardId: req.board._id }).sort({ order: 1 });

  res.json({ board: req.board, lists, cards });
});

// @route PATCH /api/boards/:id  (admin)
export const updateBoard = asyncHandler(async (req, res) => {
  const { title, description } = req.body;
  if (title !== undefined) req.board.title = title;
  if (description !== undefined) req.board.description = description;
  await req.board.save();
  res.json(req.board);
});

// @route DELETE /api/boards/:id  (admin)
export const deleteBoard = asyncHandler(async (req, res) => {
  const boardId = req.board._id;
  await Promise.all([
    Board.deleteOne({ _id: boardId }),
    List.deleteMany({ boardId }),
    Card.deleteMany({ boardId }),
  ]);
  res.json({ message: 'Board and its lists/cards deleted' });
});

// @route POST /api/boards/:id/members  (admin)
export const addMember = asyncHandler(async (req, res) => {
  const { email, role = 'editor' } = req.body;

  if (!ROLES.includes(role)) {
    res.status(400);
    throw new Error(`Role must be one of: ${ROLES.join(', ')}`);
  }

  const user = await User.findOne({ email: email?.toLowerCase() });
  if (!user) {
    res.status(404);
    throw new Error('No user found with that email');
  }

  const alreadyMember = req.board.members.some((m) => m.userId.equals(user._id));
  if (alreadyMember) {
    res.status(409);
    throw new Error('User is already a member of this board');
  }

  req.board.members.push({ userId: user._id, role });
  await req.board.save();
  res.status(201).json(req.board);
});

// @route PATCH /api/boards/:id/members/:userId  (admin)
export const updateMemberRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const { userId } = req.params;

  if (!ROLES.includes(role)) {
    res.status(400);
    throw new Error(`Role must be one of: ${ROLES.join(', ')}`);
  }
  if (req.board.ownerId.equals(userId) && role !== 'admin') {
    res.status(400);
    throw new Error("Cannot change the board owner's role");
  }

  const member = req.board.members.find((m) => m.userId.equals(userId));
  if (!member) {
    res.status(404);
    throw new Error('That user is not a member of this board');
  }

  member.role = role;
  await req.board.save();
  res.json(req.board);
});

// @route DELETE /api/boards/:id/members/:userId  (admin)
export const removeMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (req.board.ownerId.equals(userId)) {
    res.status(400);
    throw new Error('Cannot remove the board owner');
  }

  req.board.members = req.board.members.filter((m) => !m.userId.equals(userId));
  await req.board.save();
  res.json(req.board);
});

export const _isValidObjectId = mongoose.isValidObjectId;
