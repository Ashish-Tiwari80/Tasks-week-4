import express from 'express';
import authenticate from '../middleware/authenticate.js';
import authorizeBoard from '../middleware/authorizeBoard.js';
import { createList, updateList, deleteList, resolveBoardIdFromList } from '../controllers/listController.js';

const router = express.Router();

router.use(authenticate);

router.post('/', authorizeBoard('editor', resolveBoardIdFromList), createList);
router.patch('/:id', authorizeBoard('editor', resolveBoardIdFromList), updateList);
router.delete('/:id', authorizeBoard('editor', resolveBoardIdFromList), deleteList);

export default router;
