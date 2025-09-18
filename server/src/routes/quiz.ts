import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  generateQuiz,
  createManualQuiz,
  createSmartQuiz,
  generateWrongAnswers,
  createQuizFromQuestions,
  createQuizFromFlashcard,
  getQuizDetails,
  startQuizSession,
  submitAnswer,
  exitQuizSession,
  getQuizResults,
  getQuizHistory,
  getQuizAnalytics,
  listUserQuizzes,
  deleteQuiz,
  deleteQuizzesBulk
} from '../controller/quizController';

const router = Router();
router.use(authenticate);

// Generate quiz from flashcard sets
router.post('/generate', generateQuiz);
router.post('/create-manual', createManualQuiz);
router.post('/create-ai', createSmartQuiz);

// New workflow: step-by-step quiz creation
router.post('/generate-wrong-answers', generateWrongAnswers);
router.post('/create-from-questions', createQuizFromQuestions);

// Create quiz from flashcard set
router.post('/create-from-flashcard', createQuizFromFlashcard);

// Start quiz session
router.post('/session/:quizId/start', startQuizSession);

// Submit answer
router.post('/session/:sessionId/answer', submitAnswer);
router.post('/session/:sessionId/exit', exitQuizSession);

// Get quiz details (must be after /list route)
router.get('/details/:quizId', getQuizDetails);
// Delete quiz
router.delete('/:quizId', deleteQuiz);
router.post('/delete-bulk', deleteQuizzesBulk);

// Get quiz results
router.get('/session/:sessionId/results', getQuizResults);

// Get user's quiz history
router.get('/history', getQuizHistory);

// List user's quizzes
router.get('/list', listUserQuizzes);

// Get quiz analytics
router.get('/analytics', getQuizAnalytics);

export default router;
