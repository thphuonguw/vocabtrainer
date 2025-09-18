import { Router } from 'express';
import { addSavedWord, listSavedWords, deleteSavedWord, updateSavedWord } from '../controller/notebookController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require auth
router.post('/', authenticate, addSavedWord);
router.get('/', authenticate, listSavedWords);
router.delete('/:id', authenticate, deleteSavedWord);
router.patch('/:id', authenticate, updateSavedWord);

export default router;






