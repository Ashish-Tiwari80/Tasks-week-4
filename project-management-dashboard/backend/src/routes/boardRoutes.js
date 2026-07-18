import express from 'express';
import authenticate from '../middleware/authenticate.js';
import authorizeBoard from '../middleware/authorizeBoard.js';
import {
  getMyBoards,
  createBoard,
  getBoardById,
  updateBoard,
  deleteBoard,
  addMember,
  updateMemberRole,
  removeMember,
} from '../controllers/boardController.js';

const router = express.Router();

router.use(authenticate); // every board route requires a logged-in user

router.get('/', getMyBoards);
router.post('/', createBoard);

router.get('/:id', authorizeBoard('viewer'), getBoardById);
router.patch('/:id', authorizeBoard('admin'), updateBoard);
router.delete('/:id', authorizeBoard('admin'), deleteBoard);

router.post('/:id/members', authorizeBoard('admin'), addMember);
router.patch('/:id/members/:userId', authorizeBoard('admin'), updateMemberRole);
router.delete('/:id/members/:userId', authorizeBoard('admin'), removeMember);

export default router;
