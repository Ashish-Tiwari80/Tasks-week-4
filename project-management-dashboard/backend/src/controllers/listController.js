import asyncHandler from 'express-async-handler';
import List from '../models/List.js';
import Card from '../models/Card.js';

// @route POST /api/lists   body: { boardId, title, order? }
export const createList = asyncHandler(async (req, res) => {
  const { boardId, title } = req.body;
  if (!title) {
    res.status(400);
    throw new Error('List title is required');
  }

  // default new list to the end of the board
  let { order } = req.body;
  if (order === undefined) {
    const last = await List.findOne({ boardId }).sort({ order: -1 });
    order = last ? last.order + 1000 : 1000;
  }

  const list = await List.create({ boardId, title, order });
  res.status(201).json(list);
});

// @route PATCH /api/lists/:id   body: { title?, order? }
// req.board / req.memberRole already attached by authorizeBoard
export const updateList = asyncHandler(async (req, res) => {
  const { title, order } = req.body;
  const list = await List.findById(req.params.id);
  if (!list) {
    res.status(404);
    throw new Error('List not found');
  }

  if (title !== undefined) list.title = title;
  if (order !== undefined) list.order = order;
  await list.save();

  res.json(list);
});

// @route DELETE /api/lists/:id
export const deleteList = asyncHandler(async (req, res) => {
  const list = await List.findById(req.params.id);
  if (!list) {
    res.status(404);
    throw new Error('List not found');
  }

  await Promise.all([
    List.deleteOne({ _id: list._id }),
    Card.deleteMany({ listId: list._id }),
  ]);

  res.json({ message: 'List and its cards deleted' });
});

// Helper used by authorizeBoard to resolve boardId for list-scoped routes
export const resolveBoardIdFromList = async (req) => {
  if (req.body.boardId) return req.body.boardId; // create
  const list = await List.findById(req.params.id);
  return list?.boardId;
};
