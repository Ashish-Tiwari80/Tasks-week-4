import asyncHandler from 'express-async-handler';
import Board from '../models/Board.js';

const ROLE_RANK = { viewer: 1, editor: 2, admin: 3 };

/**
 * Checks that req.user has at least `minRole` on the board.
 * `getBoardId(req)` lets callers resolve the boardId differently per route
 * (e.g. directly from params, or via a List/Card lookup done in the controller).
 * Attaches req.board and req.memberRole for downstream use.
 */
const authorizeBoard = (minRole, getBoardId = (req) => req.params.boardId || req.params.id) =>
  asyncHandler(async (req, res, next) => {
    const boardId = await getBoardId(req);

    if (!boardId) {
      res.status(400);
      throw new Error('Board could not be resolved for this request');
    }

    const board = await Board.findById(boardId);
    if (!board) {
      res.status(404);
      throw new Error('Board not found');
    }

    const isOwner = board.ownerId.equals(req.user._id);
    const membership = board.members.find((m) => m.userId.equals(req.user._id));

    const effectiveRole = isOwner ? 'admin' : membership?.role;

    if (!effectiveRole || ROLE_RANK[effectiveRole] < ROLE_RANK[minRole]) {
      res.status(403);
      throw new Error('You do not have permission to perform this action');
    }

    req.board = board;
    req.memberRole = effectiveRole;
    next();
  });

export default authorizeBoard;
