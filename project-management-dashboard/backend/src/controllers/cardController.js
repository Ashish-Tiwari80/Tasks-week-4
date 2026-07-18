import asyncHandler from 'express-async-handler';
import Card from '../models/Card.js';
import List from '../models/List.js';

// @route POST /api/cards   body: { boardId, listId, title, order? }
export const createCard = asyncHandler(async (req, res) => {
  const { boardId, listId, title, description, labels, dueDate, assignees } = req.body;
  if (!title || !listId || !boardId) {
    res.status(400);
    throw new Error('boardId, listId, and title are required');
  }

  let { order } = req.body;
  if (order === undefined) {
    const last = await Card.findOne({ listId }).sort({ order: -1 });
    order = last ? last.order + 1000 : 1000;
  }

  const card = await Card.create({
    boardId,
    listId,
    title,
    description,
    labels,
    dueDate,
    assignees,
    order,
    createdBy: req.user._id,
  });

  res.status(201).json(card);
});

// @route PATCH /api/cards/:id
// Handles both field edits AND drag-and-drop moves.
// A move is just: { listId: <newListId>, order: <midpoint value> }
export const updateCard = asyncHandler(async (req, res) => {
  const card = await Card.findById(req.params.id);
  if (!card) {
    res.status(404);
    throw new Error('Card not found');
  }

  const { title, description, labels, dueDate, assignees, listId, order } = req.body;

  if (title !== undefined) card.title = title;
  if (description !== undefined) card.description = description;
  if (labels !== undefined) card.labels = labels;
  if (dueDate !== undefined) card.dueDate = dueDate;
  if (assignees !== undefined) card.assignees = assignees;

  // moving to a different list — validate it belongs to the same board
  if (listId !== undefined && listId !== String(card.listId)) {
    const targetList = await List.findById(listId);
    if (!targetList || String(targetList.boardId) !== String(card.boardId)) {
      res.status(400);
      throw new Error('Target list does not belong to this board');
    }
    card.listId = listId;
  }

  if (order !== undefined) card.order = order;

  await card.save();
  res.json(card);
});

// @route DELETE /api/cards/:id
export const deleteCard = asyncHandler(async (req, res) => {
  const card = await Card.findById(req.params.id);
  if (!card) {
    res.status(404);
    throw new Error('Card not found');
  }
  await Card.deleteOne({ _id: card._id });
  res.json({ message: 'Card deleted' });
});

// Helper used by authorizeBoard to resolve boardId for card-scoped routes
export const resolveBoardIdFromCard = async (req) => {
  if (req.body.boardId) return req.body.boardId; // create
  const card = await Card.findById(req.params.id);
  return card?.boardId;
};
