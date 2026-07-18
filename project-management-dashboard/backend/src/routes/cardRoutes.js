import express from 'express';
import authenticate from '../middleware/authenticate.js';
import authorizeBoard from '../middleware/authorizeBoard.js';
import { createCard, updateCard, deleteCard, resolveBoardIdFromCard } from '../controllers/cardController.js';

const router = express.Router();

router.use(authenticate);

router.post('/', authorizeBoard('editor', resolveBoardIdFromCard), createCard);
router.patch('/:id', authorizeBoard('editor', resolveBoardIdFromCard), updateCard);
router.delete('/:id', authorizeBoard('editor', resolveBoardIdFromCard), deleteCard);

export default router;
