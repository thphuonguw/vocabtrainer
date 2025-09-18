import { Request, Response } from 'express';
import { Quiz, QuizSession, IQuiz, IQuizQuestion, IQuizSession } from '../models/Quiz';
import { FlashcardSet } from '../models/Flashcard';
import { Vocabulary } from '../models/Vocabulary';
import { generateQuizWithGroq } from '../config/groq';
import { ResponseHandler, AppError } from '../utils/response';
import { catchAsync } from '../middleware/errorHandler';

// Generate quiz questions from manual word input
const generateQuizQuestionsFromWords = async (
  words: any[], 
  type: string, 
  difficulty: string, 
  count: number
): Promise<IQuizQuestion[]> => {
  const questions: IQuizQuestion[] = [];
  const selectedWords = words.slice(0, count);
  
  console.log(`Starting to generate ${selectedWords.length} quiz questions...`);
  
  for (const word of selectedWords) {
    try {
      console.log(`Processing word:`, word);
      
      // Validate word data
      if (!word.word) {
        console.warn('Skipping word with no word field:', word);
        continue;
      }
      
      // Tạo câu hỏi: "Nghĩa của từ [word] là gì?"
      const question = `Nghĩa của từ "${word.word}" là gì?`;
      const correctAnswer = word.meaning || word.definition || 'Không có nghĩa';
      
      console.log(`Creating question for "${word.word}" with answer: "${correctAnswer}"`);
      
      // Sử dụng AI để tạo 3 đáp án sai giống với nghĩa đúng
      let wrongAnswers: string[] = [];
      try {
        wrongAnswers = await generateWrongAnswersForWord(word.word, correctAnswer, difficulty);
        console.log(`Generated wrong answers for "${word.word}":`, wrongAnswers);
      } catch (aiError) {
        console.error(`AI error for word "${word.word}":`, aiError);
        wrongAnswers = ['Đáp án A', 'Đáp án B', 'Đáp án C'];
      }
      
      // Tạo options với đáp án đúng và 3 đáp án sai
      const options = [correctAnswer, ...wrongAnswers].sort(() => Math.random() - 0.5);
      
      const questionData = {
        id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'multiple_choice' as const,
        question: question,
        options: options,
        correctAnswer: correctAnswer,
        explanation: `Từ "${word.word}" có nghĩa là: ${correctAnswer}`,
        points: getPointsByDifficulty(difficulty),
        difficulty: difficulty as 'easy' | 'medium' | 'hard'
      };
      
      questions.push(questionData);
      console.log(`✅ Added question for "${word.word}"`);
      
    } catch (error) {
      console.error(`❌ Error generating question for word "${word.word}":`, error);
      
      // Fallback: create a simple question
      try {
        const fallbackQuestion = {
          id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'multiple_choice' as const,
          question: `Nghĩa của từ "${word.word}" là gì?`,
          options: [
            word.meaning || word.definition || 'Không có nghĩa',
            'Đáp án A',
            'Đáp án B', 
            'Đáp án C'
          ].sort(() => Math.random() - 0.5),
          correctAnswer: word.meaning || word.definition || 'Không có nghĩa',
          explanation: `Từ "${word.word}" có nghĩa là: ${word.meaning || word.definition || 'Không có nghĩa'}`,
          points: getPointsByDifficulty(difficulty),
          difficulty: difficulty as 'easy' | 'medium' | 'hard'
        };
        
        questions.push(fallbackQuestion);
        console.log(`✅ Added fallback question for "${word.word}"`);
      } catch (fallbackError) {
        console.error(`❌ Even fallback failed for word "${word.word}":`, fallbackError);
        // Skip this word completely
      }
    }
  }
  
  console.log(`Generated ${questions.length} questions from ${selectedWords.length} words`);
  return questions;
};

// Generate wrong answers using AI
const generateWrongAnswersForWord = async (word: string, correctMeaning: string, difficulty: string): Promise<string[]> => {
  try {
    console.log(`Generating wrong answers for word: ${word}, meaning: ${correctMeaning}`);
    
    // Sử dụng generateQuizWithGroq với type 'wrong-answers'
    const response = await generateQuizWithGroq(
      { word: word, meaning: correctMeaning }, 
      'wrong-answers', 
      difficulty
    );
    
    console.log('AI response for wrong answers:', response);
    
    if (response && response.wrongAnswers && Array.isArray(response.wrongAnswers)) {
      const wrongAnswers = response.wrongAnswers
        .map((opt: string) => (opt || '').trim())
        .filter((opt: string) => opt && opt !== correctMeaning)
        .slice(0, 3);
      
      if (wrongAnswers.length >= 3) {
        console.log(`Generated ${wrongAnswers.length} wrong answers:`, wrongAnswers);
        return wrongAnswers;
      }
    }
    
    // Fallback: return generic wrong answers
    console.log('Using fallback wrong answers');
    return ['Đáp án A', 'Đáp án B', 'Đáp án C'];
    
  } catch (error) {
    console.error('Error generating wrong answers:', error);
    // Fallback: return generic wrong answers
    return ['Đáp án A', 'Đáp án B', 'Đáp án C'];
  }
};

// Generate smart quiz from a base word and correct answer
const generateSmartQuizQuestions = async (
  baseWord: string,
  correctAnswer: string,
  difficulty: string,
  count: number
): Promise<IQuizQuestion[]> => {
  const questions: IQuizQuestion[] = [];
  
  // Create smart prompt to generate similar questions
  const aiPrompt = `
    Tạo ${count} câu hỏi trắc nghiệm tiếng Anh với độ khó ${difficulty}.
    
    Ví dụ mẫu:
    - Từ: "${baseWord}"
    - Đáp án đúng: "${correctAnswer}"
    
    Hãy tạo các câu hỏi tương tự với:
    1. Các từ có cùng chủ đề hoặc loại từ
    2. Mỗi câu có 4 đáp án (A, B, C, D)
    3. Đáp án sai phải hợp lý và gây nhầm lẫn
    4. Độ khó phù hợp với level ${difficulty}
    
    Format JSON:
    {
      "questions": [
        {
          "question": "What does 'word' mean?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": "Option A",
          "explanation": "Explanation here"
        }
      ]
    }
  `;

  try {
    // Use smart system to generate questions
    const aiResponse = await generateQuizWithGroq(
      { word: baseWord, meaning: correctAnswer },
      'ai-generated',
      difficulty
    );

    if (aiResponse && aiResponse.questions) {
      for (let i = 0; i < aiResponse.questions.length; i++) {
        const q = aiResponse.questions[i];
        questions.push({
          id: `ai_q_${Date.now()}_${i}`,
          type: 'multiple_choice',
          question: q.question,
          options: q.options || [],
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || '',
          points: getPointsByDifficulty(difficulty),
          difficulty: difficulty as 'easy' | 'medium' | 'hard'
        });
      }
    }
  } catch (error) {
    console.error('Error generating smart quiz questions:', error);
    
    // Fallback: create basic questions manually
    for (let i = 0; i < Math.min(count, 5); i++) {
      questions.push({
        id: `fallback_q_${Date.now()}_${i}`,
        type: 'multiple_choice',
        question: `What does "${baseWord}" mean?`,
        options: [
          correctAnswer,
          `Not ${correctAnswer}`,
          `Similar to ${correctAnswer}`,
          `Opposite of ${correctAnswer}`
        ],
        correctAnswer: correctAnswer,
        explanation: `${baseWord} means ${correctAnswer}`,
        points: getPointsByDifficulty(difficulty),
        difficulty: difficulty as 'easy' | 'medium' | 'hard'
      });
    }
  }
  
  return questions;
};

// Generate quiz from flashcard sets or analyzed vocabulary
// Create manual quiz from user input
export const createManualQuiz = catchAsync(async (req: Request, res: Response) => {
  const { words, type, difficulty, questionCount, title } = req.body;
  const userId = (req as any).user.id;

  console.log(`🎯 Creating manual quiz for user ${userId}`);
  console.log(`📝 Request data:`, { 
    wordCount: words?.length, 
    type, 
    difficulty, 
    questionCount, 
    title: title?.substring(0, 50) + '...' 
  });

  if (!words || !Array.isArray(words) || words.length === 0) {
    throw new AppError('Words array is required and cannot be empty', 400);
  }

  // Validate words data
  const validWords = words.filter(word => word && word.word && (word.meaning || word.definition));
  console.log(`📊 Valid words: ${validWords.length}/${words.length}`);

  if (validWords.length === 0) {
    throw new AppError('No valid words found. Please ensure words have both word and meaning fields.', 400);
  }

  // Generate quiz questions using Groq
  console.log(`🤖 Generating ${questionCount} quiz questions for user ${userId}`);
  console.log(`📚 Words to process:`, validWords.map(w => ({ word: w.word, meaning: w.meaning || w.definition })));
  
  let questions: IQuizQuestion[] = [];
  try {
    questions = await generateQuizQuestionsFromWords(validWords, type, difficulty, questionCount);
    console.log(`✅ Generated ${questions.length} questions`);
  } catch (error) {
    console.error('❌ Error generating questions:', error);
    throw new AppError('Failed to generate quiz questions. Please try again.', 500);
  }

  if (questions.length === 0) {
    throw new AppError('Could not generate any quiz questions from the provided words', 400);
  }

  // Create quiz
  try {
    const quiz = new Quiz({
      userId: userId,
      title: (title && String(title).trim()) || `Quiz thủ công - ${new Date().toLocaleDateString('vi-VN')}`,
      description: `Quiz được tạo thủ công với ${validWords.length} từ vựng`,
      type: type || 'mixed',
      difficulty: difficulty || 'medium',
      questionCount: questions.length,
      questions: questions,
      maxScore: questions.reduce((sum, q) => sum + (q.points || 1), 0),
      createdBy: userId,
      isManual: true,
      status: 'active'
    });

    await quiz.save();
    
    console.log(`🎉 Quiz created successfully: ${quiz._id}`);
    console.log(`📊 Quiz stats:`, {
      id: quiz._id,
      title: quiz.title,
      questionCount: quiz.questionCount,
      maxScore: quiz.maxScore,
      type: quiz.type,
      difficulty: quiz.difficulty
    });

    return ResponseHandler.success(res, {
      quizId: quiz._id,
      title: quiz.title,
      questionCount: quiz.questionCount,
      type: quiz.type,
      difficulty: quiz.difficulty
    }, 'Quiz created successfully', 201);
  } catch (error) {
    console.error('❌ Error saving quiz:', error);
    throw new AppError('Failed to save quiz. Please try again.', 500);
  }
});

// List user's quizzes (not sessions)
export const listUserQuizzes = catchAsync(async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { page = 1, limit = 12 } = req.query;

  console.log(`Fetching quizzes for user ${user.id}`, { page, limit });

  const [quizzes, total] = await Promise.all([
    Quiz.find({ userId: user.id })
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .select('title type difficulty questionCount isManual status maxScore createdAt updatedAt'),
    Quiz.countDocuments({ userId: user.id })
  ]);

  // Fetch latest session per quiz for this user to compute progress
  const quizIds = quizzes.map(q => q._id);
  const quizIdStrings = quizIds.map(id => String(id));
  const sessions = await QuizSession.find({ userId: user.id, quizId: { $in: quizIdStrings } })
    .sort({ updatedAt: -1, createdAt: -1 })
    .lean()
    .catch(() => [] as any[]);
  // Map by quizId the first (latest) session
  const sessionMap = new Map<string, any>();
  for (const s of sessions) {
    const key = String((s as any).quizId);
    if (!sessionMap.has(key)) sessionMap.set(key, s);
  }

  console.log(`Found ${quizzes.length} quizzes for user ${user.id}`);

  return ResponseHandler.success(res, {
    quizzes: quizzes.map(q => {
      const s = sessionMap.get(String(q._id));
      const total = q.questionCount || 0;
      const idx = s?.currentQuestionIndex ?? 0;
      const progress = total > 0 ? Math.round((idx / total) * 100) : 0;
      const percentage = s?.score && q.maxScore ? Math.round((s.score / q.maxScore) * 100) : undefined;
      return {
        _id: q._id,
        title: q.title,
        type: q.type,
        difficulty: q.difficulty,
        questionCount: q.questionCount,
        isManual: q.isManual,
        status: q.status,
        maxScore: q.maxScore,
        createdAt: (q as any).createdAt,
        updatedAt: (q as any).updatedAt,
        lastSession: s ? {
          sessionId: s._id,
          status: s.status,
          currentQuestionIndex: s.currentQuestionIndex,
          score: s.score || 0,
          timeSpent: s.timeSpent || 0,
          updatedAt: s.updatedAt || s.createdAt
        } : null,
        progress,
        percentage
      };
    }),
    pagination: {
      current: Number(page),
      pages: Math.ceil(total / Number(limit)),
      total
    }
  }, 'Lấy danh sách quiz thành công');
});

export const generateQuiz = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { 
      source = 'flashcards', // 'flashcards' or 'analyzed'
      flashcardSetIds = [], 
      vocabularyIds = [],
      type = 'mixed', 
      difficulty = 'medium', 
      questionCount = 10,
      timeLimit 
    } = req.body;

    let words: any[] = [];

    if (source === 'flashcards') {
      // Get words from flashcard sets
      if (!flashcardSetIds || flashcardSetIds.length === 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Vui lòng chọn ít nhất một bộ flashcard' 
        });
      }

      const flashcardSets = await FlashcardSet.find({
        _id: { $in: flashcardSetIds },
        userId: user.id
      });

      if (flashcardSets.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Không tìm thấy bộ flashcard nào' 
        });
      }

      // Collect words from flashcard sets
      flashcardSets.forEach(set => {
        set.cards.forEach(card => {
          if (card.front?.word && card.back?.meaning) {
            words.push({
              word: card.front.word,
              meaning: card.back.meaning,
              pronunciation: card.front.pronunciation,
              example: (card.front as any).example,
              source: 'flashcard',
              setId: set._id,
              setIdName: set.name
            });
          }
        });
      });
    } else if (source === 'analyzed') {
      // Get words from analyzed vocabulary
      if (!vocabularyIds || vocabularyIds.length === 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Vui lòng chọn từ vựng để tạo quiz' 
        });
      }

      const vocabularies = await Vocabulary.find({
        _id: { $in: vocabularyIds },
        userId: user.id
      });

      if (vocabularies.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Không tìm thấy từ vựng nào' 
        });
      }

      // Convert vocabulary to quiz format
      vocabularies.forEach(vocab => {
        const firstMeaning = vocab.meanings && vocab.meanings.length > 0 ? vocab.meanings[0] : null;
        words.push({
          word: vocab.word,
          meaning: firstMeaning ? firstMeaning.vi.definition : 'Không có định nghĩa',
          pronunciation: vocab.phonetic || '',
          example: firstMeaning?.example || '',
          source: 'analyzed',
          vocabularyId: vocab._id
        });
      });
    }

    if (words.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Không có từ vựng nào để tạo quiz' 
      });
    }

    // Generate quiz questions using Groq
    const questions = await generateQuizQuestionsWithGroq(words, type, difficulty, questionCount);
    
    if (questions.length === 0) {
      return res.status(500).json({ 
        success: false, 
        message: 'Không thể tạo câu hỏi quiz' 
      });
    }

    // Calculate max score
    const maxScore = questions.reduce((sum, q) => sum + q.points, 0);

    // Create quiz
    const quiz = new Quiz({
      userId: user.id,
      title: source === 'flashcards' 
        ? `Quiz từ bộ flashcard` 
        : `Quiz từ vựng phân tích`,
      description: `Quiz ${type} với ${questionCount} câu hỏi`,
      type,
      difficulty,
      questions,
      questionCount: questions.length,
      timeLimit,
      maxScore,
      status: 'active'
    });

    await quiz.save();

    res.json({
      success: true,
      data: {
        quizId: quiz._id,
        title: quiz.title,
        description: quiz.description,
        type: quiz.type,
        difficulty: quiz.difficulty,
        questionCount: quiz.questions.length,
        timeLimit: quiz.timeLimit,
        maxScore: quiz.maxScore
      }
    });

  } catch (error: any) {
    console.error('Generate quiz error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Lỗi tạo quiz' 
    });
  }
};

// Generate quiz questions using smart system
const generateQuizQuestionsWithGroq = async (
  words: any[], 
  type: string, 
  difficulty: string, 
  count: number
): Promise<IQuizQuestion[]> => {
  try {
    // Select random words for quiz
    const selectedWords = words
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(count, words.length));

    const questions: IQuizQuestion[] = [];

    for (const word of selectedWords) {
      try {
        // Generate question using Groq
        // Force multiple_choice for question generation even if 'wrong-answers' is used elsewhere
        const groqType = (type === 'wrong-answers') ? 'multiple_choice' : type;
        const questionData = await generateQuizWithGroq(word, groqType, difficulty);
        
        if (questionData) {
          const question: IQuizQuestion = {
            id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: questionData.type,
            question: questionData.question,
            options: questionData.options,
            correctAnswer: questionData.correctAnswer,
            explanation: questionData.explanation,
            points: getPointsByDifficulty(difficulty),
            difficulty: difficulty as any,
            vocabularyId: word.word
          };
          questions.push(question);
        }
      } catch (error) {
        console.error(`Error generating question for word ${word.word}:`, error);
        // Fallback to simple question
        const fallbackQuestion = createFallbackQuestion(word, type, difficulty);
        if (fallbackQuestion) {
          questions.push(fallbackQuestion);
        }
      }
    }

    return questions;
  } catch (error) {
    console.error('Error generating quiz questions with Groq:', error);
    return [];
  }
};

// Create fallback question if Groq fails
const createFallbackQuestion = (
  word: any, 
  type: string, 
  difficulty: string
): IQuizQuestion | null => {
  const questionId = `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  if (type === 'multiple_choice' || type === 'mixed') {
    return {
      id: questionId,
      type: 'multiple_choice',
      question: `Nghĩa của từ "${word.word}" là gì?`,
      options: [
        word.meaning,
        'A. Không biết',
        'B. Từ khác',
        'C. Nghĩa khác'
      ],
      correctAnswer: word.meaning,
      explanation: `"${word.word}" có nghĩa là "${word.meaning}"`,
      points: getPointsByDifficulty(difficulty),
      difficulty: difficulty as any,
      vocabularyId: word.word
    };
  }
  
  return null;
};

// Get points based on difficulty
const getPointsByDifficulty = (difficulty: string): number => {
  switch (difficulty) {
    case 'easy': return 1;
    case 'medium': return 2;
    case 'hard': return 3;
    default: return 1;
  }
};

// Start quiz session
export const startQuizSession = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { quizId } = req.params;

    const quiz = await Quiz.findOne({ _id: quizId, userId: user.id });
    if (!quiz) {
      return res.status(404).json({ 
        success: false, 
        message: 'Không tìm thấy quiz' 
      });
    }

    if (quiz.status !== 'active') {
      quiz.status = 'active';
      await quiz.save();
    }

    // Check if there's an existing active session
    const existingSession = await QuizSession.findOne({
      userId: user.id,
      quizId,
      status: 'in_progress'
    });

    // Helper to sanitize placeholder options to meaningful ones
    const sanitizeQuestion = (q: any) => {
      if (!q || !Array.isArray(q.options)) return q;
      const correct = String(q.correctAnswer || '').trim();
      const placeholder = (s: string) => /^(đáp án( sai)?\s*\d+)$/i.test((s || '').trim());
      let options = q.options.map((o: string) => (o || '').replace(/^[A-D]\.\s*/, '').trim());
      if (options.some(placeholder) || options.length < 4) {
        options = [
          correct,
          `Không phải ${correct}`,
          `Tương tự ${correct}`,
          `Trái nghĩa với ${correct}`
        ];
      }
      if (!options.includes(correct)) {
        options[0] = correct;
      }
      return { ...q.toObject?.() ?? q, options };
    };

    if (existingSession) {
      return res.json({
        success: true,
        data: {
          sessionId: existingSession._id,
          quiz: {
            id: quiz._id,
            title: quiz.title,
            type: quiz.type,
            difficulty: quiz.difficulty,
            timeLimit: quiz.timeLimit,
            maxScore: quiz.maxScore
          },
          currentQuestion: sanitizeQuestion(quiz.questions[existingSession.currentQuestionIndex]),
          currentQuestionIndex: existingSession.currentQuestionIndex,
          totalQuestions: quiz.questions.length,
          progress: (existingSession.currentQuestionIndex / quiz.questions.length) * 100
        }
      });
    }

    // Create new session
    const session = new QuizSession({
      userId: user.id,
      quizId,
      startTime: new Date(),
      status: 'in_progress'
    });

    await session.save();

    res.json({
      success: true,
      data: {
        sessionId: session._id,
        quiz: {
          id: quiz._id,
          title: quiz.title,
          type: quiz.type,
          difficulty: quiz.difficulty,
          timeLimit: quiz.timeLimit,
          maxScore: quiz.maxScore
        },
        currentQuestion: sanitizeQuestion(quiz.questions[0]),
        currentQuestionIndex: 0,
        totalQuestions: quiz.questions.length,
        progress: 0
      }
    });

  } catch (error: any) {
    console.error('Start quiz session error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Lỗi bắt đầu quiz' 
    });
  }
};

// Submit answer
export const submitAnswer = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { sessionId } = req.params;
    const { questionId, answer, timeSpent } = req.body;

    const session = await QuizSession.findOne({
      _id: sessionId,
      userId: user.id,
      status: 'in_progress'
    });

    if (!session) {
      return res.status(404).json({ 
        success: false, 
        message: 'Không tìm thấy phiên quiz' 
      });
    }

    const quiz = await Quiz.findById(session.quizId);
    if (!quiz) {
      return res.status(404).json({ 
        success: false, 
        message: 'Không tìm thấy quiz' 
      });
    }

    const question = quiz.questions.find(q => q.id === questionId);
    if (!question) {
      return res.status(404).json({ 
        success: false, 
        message: 'Không tìm thấy câu hỏi' 
      });
    }

    // Check if already answered
    const existingAnswer = session.answers.find(a => a.questionId === questionId);
    if (existingAnswer) {
      return res.status(400).json({ 
        success: false, 
        message: 'Câu hỏi đã được trả lời' 
      });
    }

    // Check answer
    const isCorrect = checkAnswer(question, answer);
    const points = isCorrect ? question.points : 0;

    // Add answer to session
    session.answers.push({
      questionId,
      answer,
      isCorrect,
      points,
      timeSpent: timeSpent || 0,
      answeredAt: new Date()
    });

    // Update current question index
    session.currentQuestionIndex += 1;

    // Check if quiz is complete
    if (session.currentQuestionIndex >= quiz.questions.length) {
      session.status = 'completed';
      session.endTime = new Date();
      session.score = session.answers.reduce((sum, a) => sum + a.points, 0);
      session.timeSpent = Math.floor((session.endTime.getTime() - session.startTime.getTime()) / 1000);
    }

    await session.save();

    res.json({
      success: true,
      data: {
        isCorrect,
        points,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        isComplete: session.status === 'completed',
        nextQuestion: session.status === 'completed' ? null : quiz.questions[session.currentQuestionIndex],
        currentQuestionIndex: session.currentQuestionIndex,
        totalQuestions: quiz.questions.length,
        progress: (session.currentQuestionIndex / quiz.questions.length) * 100,
        score: session.score || 0,
        maxScore: quiz.maxScore
      }
    });

  } catch (error: any) {
    console.error('Submit answer error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Lỗi nộp câu trả lời' 
    });
  }
};

// Exit/abandon quiz session and save current progress
export const exitQuizSession = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { sessionId } = req.params;
    const { currentQuestionIndex = 0 } = req.body as { currentQuestionIndex?: number };

    const session = await QuizSession.findOne({ _id: sessionId, userId: user.id });
    if (!session) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phiên quiz' });
    }

    // Mark as abandoned if not completed
    if (session.status !== 'completed') {
      session.status = 'abandoned';
      session.endTime = new Date();
      session.timeSpent = Math.floor((session.endTime.getTime() - session.startTime.getTime()) / 1000);
      session.currentQuestionIndex = currentQuestionIndex;
      session.score = session.answers.reduce((sum, a) => sum + a.points, 0);
      await session.save();
    }

    const quiz = await Quiz.findById(session.quizId);
    const totalQuestions = quiz?.questions?.length || 0;

    return res.json({
      success: true,
      data: {
        sessionId: session._id,
        status: session.status,
        score: session.score || 0,
        maxScore: quiz?.maxScore || 0,
        progress: totalQuestions ? (session.currentQuestionIndex / totalQuestions) * 100 : 0
      }
    });
  } catch (error: any) {
    console.error('Exit quiz session error:', error);
    res.status(500).json({ success: false, message: error.message || 'Lỗi thoát quiz' });
  }
};

// Check answer correctness
const checkAnswer = (question: IQuizQuestion, answer: string | string[]): boolean => {
  if (question.type === 'multiple_choice') {
    return question.correctAnswer === answer;
  } else if (question.type === 'fill_blank') {
    return (question.correctAnswer as string).toLowerCase() === (answer as string).toLowerCase();
  } else if (question.type === 'matching') {
    const correctAnswer = question.correctAnswer as string[];
    const userAnswer = answer as string[];
    return correctAnswer.length === userAnswer.length && 
           correctAnswer.every((item, index) => item === userAnswer[index]);
  }
  return false;
};

// Get quiz results
export const getQuizResults = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { sessionId } = req.params;

    const session = await QuizSession.findOne({
      _id: sessionId,
      userId: user.id
    });

    if (!session) {
      return res.status(404).json({ 
        success: false, 
        message: 'Không tìm thấy phiên quiz' 
      });
    }

    const quiz = await Quiz.findById(session.quizId);
    if (!quiz) {
      return res.status(404).json({ 
        success: false, 
        message: 'Không tìm thấy quiz' 
      });
    }

    // Calculate detailed results
    const results = {
      sessionId: session._id,
      quizId: quiz._id,
      title: quiz.title,
      type: quiz.type,
      difficulty: quiz.difficulty,
      totalQuestions: quiz.questions.length,
      answeredQuestions: session.answers.length,
      correctAnswers: session.answers.filter(a => a.isCorrect).length,
      score: session.score || 0,
      maxScore: quiz.maxScore,
      percentage: Math.round(((session.score || 0) / quiz.maxScore) * 100),
      timeSpent: session.timeSpent,
      timeLimit: quiz.timeLimit,
      status: session.status,
      completedAt: session.endTime,
      answers: session.answers.map(answer => {
        const question = quiz.questions.find(q => q.id === answer.questionId);
        return {
          questionId: answer.questionId,
          question: question?.question,
          userAnswer: answer.answer,
          correctAnswer: question?.correctAnswer,
          isCorrect: answer.isCorrect,
          points: answer.points,
          timeSpent: answer.timeSpent,
          explanation: question?.explanation
        };
      })
    };

    res.json({
      success: true,
      data: results
    });

  } catch (error: any) {
    console.error('Get quiz results error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Lỗi lấy kết quả quiz' 
    });
  }
};

// Get user's quiz history
export const getQuizHistory = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { page = 1, limit = 10 } = req.query;

    const sessions = await QuizSession.find({ userId: user.id })
      .populate('quizId', 'title type difficulty')
      .sort({ createdAt: -1 })
      .limit(Number(limit) * 1)
      .skip((Number(page) - 1) * Number(limit));

    const total = await QuizSession.countDocuments({ userId: user.id });

    res.json({
      success: true,
      data: {
        sessions: sessions.map(session => ({
          sessionId: session._id,
          quizId: String(session.quizId),
          quizTitle: (session.quizId as any)?.title,
          type: (session.quizId as any)?.type,
          difficulty: (session.quizId as any)?.difficulty,
          score: session.score || 0,
          maxScore: (session.quizId as any)?.maxScore,
          percentage: session.score ? Math.round((session.score / (session.quizId as any)?.maxScore) * 100) : 0,
          timeSpent: session.timeSpent,
          status: session.status,
          completedAt: session.endTime,
          createdAt: (session as any).createdAt
        })),
        pagination: {
          current: Number(page),
          pages: Math.ceil(total / Number(limit)),
          total
        }
      }
    });

  } catch (error: any) {
    console.error('Get quiz history error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Lỗi lấy lịch sử quiz' 
    });
  }
};

// Get quiz analytics
export const getQuizAnalytics = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Get user's quiz sessions
    const sessions = await QuizSession.find({ 
      userId: user.id, 
      status: 'completed' 
    }).populate('quizId', 'type difficulty maxScore');

    if (sessions.length === 0) {
      return res.json({
        success: true,
        data: {
          totalQuizzes: 0,
          averageScore: 0,
          totalTimeSpent: 0,
          accuracyByDifficulty: { easy: 0, medium: 0, hard: 0 },
          accuracyByType: { multiple_choice: 0, fill_blank: 0, matching: 0 },
          weakAreas: [],
          strongAreas: [],
          recentPerformance: [],
          improvementSuggestions: []
        }
      });
    }

    // Calculate analytics
    const totalQuizzes = sessions.length;
    const totalScore = sessions.reduce((sum, s) => sum + (s.score || 0), 0);
    const totalMaxScore = sessions.reduce((sum, s) => sum + ((s.quizId as any)?.maxScore || 0), 0);
    const averageScore = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;
    const totalTimeSpent = sessions.reduce((sum, s) => sum + s.timeSpent, 0);

    res.json({
      success: true,
      data: {
        totalQuizzes,
        averageScore,
        totalTimeSpent,
        accuracyByDifficulty: { easy: 0, medium: 0, hard: 0 },
        accuracyByType: { multiple_choice: 0, fill_blank: 0, matching: 0 },
        weakAreas: [],
        strongAreas: [],
        recentPerformance: [],
        improvementSuggestions: []
      }
    });

  } catch (error: any) {
    console.error('Get quiz analytics error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Lỗi lấy phân tích quiz' 
    });
  }
};

// Create smart-generated quiz
export const createSmartQuiz = catchAsync(async (req: Request, res: Response) => {
  const { baseWord, correctAnswer, difficulty, questionCount, title } = req.body;
  const userId = (req as any).user.id;

  console.log(`Creating smart quiz for user ${userId}`, { baseWord, correctAnswer, difficulty, questionCount });

  if (!baseWord || !correctAnswer) {
    throw new AppError('Vui lòng nhập từ và đáp án', 400);
  }

  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    throw new AppError('Độ khó không hợp lệ', 400);
  }

  const count = Math.min(Math.max(questionCount || 10, 5), 20); // Between 5-20 questions

  try {
    // Generate smart questions
    const questions = await generateSmartQuizQuestions(
      baseWord.trim(),
      correctAnswer.trim(),
      difficulty,
      count
    );

    if (questions.length === 0) {
      throw new AppError('Không thể tạo câu hỏi. Vui lòng thử lại.', 500);
    }

    // Calculate max score
    const maxScore = questions.reduce((sum, q) => sum + q.points, 0);

    // Create quiz
    const quiz = new Quiz({
      title: title || `Smart Quiz - ${baseWord}`,
      description: `Quiz được tạo thông minh từ từ "${baseWord}" với đáp án "${correctAnswer}"`,
      type: 'ai-generated',
      difficulty,
      questions,
      maxScore,
      questionCount: questions.length,
      userId,
      status: 'active',
      metadata: {
        aiGenerated: true,
        baseWord,
        correctAnswer,
        generatedAt: new Date()
      }
    });

    await quiz.save();

    console.log(`Smart Quiz created successfully: ${quiz._id}`);

    return ResponseHandler.success(res, {
      quizId: quiz._id,
      title: quiz.title,
      description: quiz.description,
      questionCount: quiz.questionCount,
      maxScore: quiz.maxScore,
      difficulty: quiz.difficulty,
      message: 'Quiz thông minh đã được tạo thành công!'
    }, 'Tạo quiz thông minh thành công', 201);

  } catch (error: any) {
    console.error('Error creating smart quiz:', error);
    throw new AppError(error.message || 'Lỗi khi tạo quiz thông minh', 500);
  }
});

// Generate wrong answers for a single question
export const generateWrongAnswers = catchAsync(async (req: Request, res: Response) => {
  const { word, correctAnswer, difficulty } = req.body;
  const userId = (req as any).user.id;

  console.log(`Generating wrong answers for user ${userId}`, { word, correctAnswer, difficulty });

  if (!word || !correctAnswer) {
    throw new AppError('Vui lòng nhập từ và đáp án đúng', 400);
  }

  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    throw new AppError('Độ khó không hợp lệ', 400);
  }

  try {
    // Use smart system to generate 3 wrong answers
    const aiResponse = await generateQuizWithGroq(
      { word: word.trim(), meaning: correctAnswer.trim() },
      'multiple_choice',
      difficulty
    );

    let wrongAnswers = [];
    let pronunciation = '';

    console.log('Smart Response:', aiResponse);

    if (aiResponse && aiResponse.options && Array.isArray(aiResponse.options)) {
      // Extract wrong answers from options (exclude correct answer)
      wrongAnswers = aiResponse.options
        .filter((option: string) => {
          // Remove any prefix like "A. ", "B. ", etc.
          const cleanOption = option.replace(/^[A-D]\.\s*/, '').trim();
          return cleanOption !== correctAnswer.trim();
        })
        .map((option: string) => option.replace(/^[A-D]\.\s*/, '').trim())
        .slice(0, 3);
      console.log('Smart generated wrong answers:', wrongAnswers);
    } else {
      console.log('Smart response format not as expected, using fallback');
    }

    // Get pronunciation (you can integrate with pronunciation API here)
    try {
      // Simple pronunciation generation - you can enhance this
      pronunciation = `/${word.toLowerCase()}/`;
    } catch (error) {
      console.log('Could not get pronunciation:', error);
    }

    // Fallback wrong answers if smart system fails
    if (wrongAnswers.length === 0) {
      console.log('Using fallback wrong answers');
      wrongAnswers = [
        `Không phải ${correctAnswer}`,
        `Tương tự ${correctAnswer}`,
        `Trái nghĩa với ${correctAnswer}`
      ];
    }

    console.log(`Generated wrong answers for "${word}":`, wrongAnswers);

    return ResponseHandler.success(res, {
      word,
      correctAnswer,
      wrongAnswers,
      pronunciation,
      difficulty,
      message: 'Tạo đáp án sai thành công!'
    }, 'Tạo đáp án sai thành công');

  } catch (error: any) {
    console.error('Error generating wrong answers:', error);
    throw new AppError(error.message || 'Lỗi khi tạo đáp án sai', 500);
  }
});

// Create quiz from prepared questions
export const createQuizFromQuestions = catchAsync(async (req: Request, res: Response) => {
  const { title, difficulty, questions } = req.body;
  const userId = (req as any).user.id;

  console.log(`Creating quiz from questions for user ${userId}`, { title, difficulty, questionCount: questions?.length });

  if (!title || !title.trim()) {
    throw new AppError('Vui lòng nhập tên quiz', 400);
  }

  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    throw new AppError('Vui lòng thêm ít nhất 1 câu hỏi', 400);
  }

  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    throw new AppError('Độ khó không hợp lệ', 400);
  }

  try {
    // Convert questions to quiz format
    const quizQuestions: IQuizQuestion[] = questions.map((q: any, index: number) => {
      // Create options array with correct answer and wrong answers
      const options = [q.correctAnswer, ...q.wrongAnswers].sort(() => Math.random() - 0.5);
      
      return {
        id: `q_${Date.now()}_${index}`,
        type: 'multiple_choice',
        question: `What does "${q.word}" mean?`,
        options,
        correctAnswer: q.correctAnswer,
        explanation: `${q.word} means ${q.correctAnswer}`,
        points: getPointsByDifficulty(difficulty),
        difficulty: difficulty as 'easy' | 'medium' | 'hard',
        vocabularyId: q.word
      };
    });

    // Calculate max score
    const maxScore = quizQuestions.reduce((sum, q) => sum + q.points, 0);

    // Create quiz
    const quiz = new Quiz({
      title: title.trim(),
      description: `Quiz được tạo từ ${questions.length} câu hỏi thông minh`,
      type: 'ai-generated',
      difficulty,
      questions: quizQuestions,
      maxScore,
      questionCount: quizQuestions.length,
      userId,
      status: 'active',
      metadata: {
        createdFromQuestions: true,
        originalQuestions: questions,
        generatedAt: new Date()
      }
    });

    await quiz.save();

    console.log(`Quiz created successfully from questions: ${quiz._id}`);

    return ResponseHandler.success(res, {
      quizId: quiz._id,
      title: quiz.title,
      description: quiz.description,
      questionCount: quiz.questionCount,
      maxScore: quiz.maxScore,
      difficulty: quiz.difficulty,
      message: 'Quiz đã được tạo thành công!'
    }, 'Tạo quiz thành công', 201);

  } catch (error: any) {
    console.error('Error creating quiz from questions:', error);
    throw new AppError(error.message || 'Lỗi khi tạo quiz', 500);
  }
});

// Get quiz details by ID
export const getQuizDetails = catchAsync(async (req: Request, res: Response) => {
  const { quizId } = req.params;
  const userId = (req as any).user.id;

  console.log(`Getting quiz details for user ${userId}, quiz ${quizId}`);

  if (!quizId) {
    throw new AppError('Quiz ID không hợp lệ', 400);
  }

  try {
    const quiz = await Quiz.findOne({
      _id: quizId,
      userId: userId
    }).select('-__v');

    if (!quiz) {
      throw new AppError('Không tìm thấy quiz', 404);
    }

    console.log(`Quiz found: ${quiz.title}`);

    return ResponseHandler.success(res, {
      _id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      type: quiz.type,
      difficulty: quiz.difficulty,
      questionCount: quiz.questionCount,
      questions: quiz.questions,
      timeLimit: quiz.timeLimit,
      maxScore: quiz.maxScore,
      status: quiz.status,
      createdAt: quiz.createdAt,
      updatedAt: quiz.updatedAt
    }, 'Lấy thông tin quiz thành công');

  } catch (error: any) {
    console.error('Error getting quiz details:', error);
    throw new AppError(error.message || 'Lỗi khi lấy thông tin quiz', 500);
  }
});

// Create quiz from flashcard set
export const createQuizFromFlashcard = catchAsync(async (req: Request, res: Response) => {
  const { flashcardSetId, title, difficulty, questionCount } = req.body;
  const userId = (req as any).user.id;

  console.log(`Creating quiz from flashcard set ${flashcardSetId} for user ${userId}`);

  if (!flashcardSetId || !title || !difficulty) {
    throw new AppError('Vui lòng cung cấp đầy đủ thông tin', 400);
  }

  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    throw new AppError('Độ khó không hợp lệ', 400);
  }

  try {
    // Find flashcard set
    const flashcardSet = await FlashcardSet.findOne({
      _id: flashcardSetId,
      userId: userId
    }).populate('cards');

    if (!flashcardSet) {
      throw new AppError('Không tìm thấy bộ flashcard', 404);
    }

    if (!flashcardSet.cards || flashcardSet.cards.length === 0) {
      throw new AppError('Bộ flashcard không có thẻ nào', 400);
    }

    console.log(`Found flashcard set with ${flashcardSet.cards.length} cards`);

    // Convert flashcard data to quiz format
    const words = flashcardSet.cards.map((card: any) => ({
      word: card.front.word,
      meaning: card.back.meaning, // Use meaning as correct answer
      pronunciation: card.front.pronunciation || '',
      partOfSpeech: card.front.partOfSpeech || 'noun'
    }));

    // Limit questions based on available cards
    const maxQuestions = Math.min(questionCount || 10, words.length);
    const selectedWords = words.slice(0, maxQuestions);

    console.log(`Creating quiz with ${selectedWords.length} questions`);

    // Generate quiz questions
    const questions: IQuizQuestion[] = [];
    
    for (const word of selectedWords) {
      try {
        // Generate wrong answers using smart system
        const aiResponse = await generateQuizWithGroq(
          { word: word.word, meaning: word.meaning },
          'wrong-answers',
          difficulty
        );

        let wrongAnswers: string[] = [];
        if (aiResponse && Array.isArray(aiResponse.wrongAnswers)) {
          wrongAnswers = aiResponse.wrongAnswers
            .map((opt: string) => (opt || '').trim())
            .filter((opt: string) => opt && opt !== word.meaning)
            .slice(0, 3);
        }
        // Fallback nếu AI trả về placeholder hoặc thiếu
        if (!wrongAnswers || wrongAnswers.length < 3 || wrongAnswers.some((w: string) => /^đáp án( sai)?\s*\d+$/i.test(w))) {
          // Thử lấy nghĩa của các từ khác trong cùng bộ làm đáp án sai
          const pool = selectedWords
            .filter(w => w.word !== word.word)
            .map(w => w.meaning)
            .filter(m => typeof m === 'string' && m.trim() && m.trim() !== word.meaning);
          // xáo trộn
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          wrongAnswers = pool.slice(0, 3);
          // nếu vẫn thiếu, bổ sung distractor chung
          const generic = ['khởi đầu','kết thúc','tiếp tục','chấm dứt','giảm bớt','tăng lên','phát triển','suy giảm']
            .filter(x => x !== word.meaning);
          while (wrongAnswers.length < 3) {
            const next = generic[Math.floor(Math.random() * generic.length)];
            if (!wrongAnswers.includes(next)) wrongAnswers.push(next);
          }
        }

        // Create question - Từ tiếng Anh là câu hỏi, nghĩa tiếng Việt là đáp án đúng
        const questionText = word.pronunciation 
          ? `"${word.word}" /${word.pronunciation}/ (${word.partOfSpeech}) có nghĩa là gì?`
          : `"${word.word}" (${word.partOfSpeech}) có nghĩa là gì?`;
          
        const question: IQuizQuestion = {
          id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'multiple_choice',
          question: questionText,
          options: [
            word.meaning,
            wrongAnswers[0],
            wrongAnswers[1],
            wrongAnswers[2]
          ].sort(() => Math.random() - 0.5), // Shuffle options
          correctAnswer: word.meaning,
          explanation: `"${word.word}" có nghĩa là "${word.meaning}"`,
          points: getPointsByDifficulty(difficulty),
          difficulty: difficulty as 'easy' | 'medium' | 'hard',
          vocabularyId: word.word
        };

        questions.push(question);
      } catch (error) {
        console.error('Error generating question for word:', word.word, error);
        // Fallback: tạo câu hỏi cơ bản nếu AI lỗi
        try {
          const questionText = word.pronunciation 
            ? `"${word.word}" /${word.pronunciation}/ (${word.partOfSpeech}) có nghĩa là gì?`
            : `"${word.word}" (${word.partOfSpeech}) có nghĩa là gì?`;
          const fallbackQuestion: IQuizQuestion = {
            id: `fallback_q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'multiple_choice',
            question: questionText,
            options: [
              `Không phải ${word.meaning}`,
              word.meaning,
              `Tương tự ${word.meaning}`,
              `Trái nghĩa với ${word.meaning}`
            ].sort(() => Math.random() - 0.5),
            correctAnswer: word.meaning,
            explanation: `"${word.word}" có nghĩa là "${word.meaning}"`,
            points: getPointsByDifficulty(difficulty),
            difficulty: difficulty as 'easy' | 'medium' | 'hard',
            vocabularyId: word.word
          };
          questions.push(fallbackQuestion);
        } catch {}
      }
    }

    if (questions.length === 0) {
      throw new AppError('Không thể tạo câu hỏi nào từ bộ flashcard', 500);
    }

    // Create quiz
    const quiz = new Quiz({
      title,
      description: `Quiz được tạo từ bộ flashcard "${flashcardSet.name}" với ${questions.length} câu hỏi`,
      type: 'ai-generated',
      difficulty,
      questions,
      questionCount: questions.length,
      maxScore: questions.reduce((sum, q) => sum + q.points, 0),
      userId,
      isManual: false,
      status: 'active',
      timeLimit: 15 // 15 minutes default
    });

    await quiz.save();

    console.log(`Quiz created successfully: ${quiz._id}`);

    return ResponseHandler.success(res, {
      _id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      type: quiz.type,
      difficulty: quiz.difficulty,
      questionCount: quiz.questionCount,
      maxScore: quiz.maxScore,
      status: quiz.status,
      createdAt: quiz.createdAt
    }, 'Tạo quiz từ flashcard thành công');

  } catch (error: any) {
    console.error('Error creating quiz from flashcard:', error);
    throw new AppError(error.message || 'Lỗi khi tạo quiz từ flashcard', 500);
  }
});

// Delete a quiz by id (and its sessions)
export const deleteQuiz = catchAsync(async (req: Request, res: Response) => {
  const { quizId } = req.params;
  const userId = (req as any).user.id;

  if (!quizId) throw new AppError('Quiz ID không hợp lệ', 400);

  const quiz = await Quiz.findOneAndDelete({ _id: quizId, userId });
  if (!quiz) throw new AppError('Không tìm thấy quiz', 404);

  await QuizSession.deleteMany({ quizId, userId }).catch(() => {});

  return ResponseHandler.success(res, { deleted: true, quizId }, 'Đã xóa quiz');
});

// Bulk delete quizzes
export const deleteQuizzesBulk = catchAsync(async (req: Request, res: Response) => {
  const { quizIds } = req.body as { quizIds?: string[] };
  const userId = (req as any).user.id;

  if (!Array.isArray(quizIds) || quizIds.length === 0) {
    throw new AppError('Vui lòng gửi danh sách quizIds cần xóa', 400);
  }

  const del = await Quiz.deleteMany({ _id: { $in: quizIds }, userId });
  await QuizSession.deleteMany({ quizId: { $in: quizIds }, userId }).catch(() => {});

  return ResponseHandler.success(res, { deletedCount: del.deletedCount }, 'Đã xóa các quiz');
});