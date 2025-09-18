import { Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult, ValidationChain } from 'express-validator';
import { ResponseHandler } from '../utils/response';

// Middleware to handle validation errors
export const handleValidationErrors = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.param,
      message: error.msg,
      value: error.value
    }));
    return ResponseHandler.validationError(res, 'Validation failed', errorMessages);
  }
  next();
};

// Common validation rules
export const commonValidators = {
  mongoId: param('id').isMongoId().withMessage('Invalid ID format'),
  email: body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  password: body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  text: (field: string, min: number = 1, max: number = 1000) => 
    body(field).isLength({ min, max }).trim().withMessage(`${field} must be between ${min} and ${max} characters`),
  optional: (field: string) => body(field).optional(),
  boolean: (field: string) => body(field).optional().isBoolean().withMessage(`${field} must be boolean`),
  number: (field: string, min?: number, max?: number) => {
    let validator = body(field).isNumeric().withMessage(`${field} must be a number`);
    if (min !== undefined) validator = validator.custom(val => val >= min).withMessage(`${field} must be >= ${min}`);
    if (max !== undefined) validator = validator.custom(val => val <= max).withMessage(`${field} must be <= ${max}`);
    return validator;
  }
};

// Auth validators
export const authValidators = {
  register: [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('name').isLength({ min: 2, max: 50 }).trim().withMessage('Name must be between 2 and 50 characters'),
    handleValidationErrors
  ],
  login: [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidationErrors
  ],
  changePassword: [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
    handleValidationErrors
  ]
};

// Quiz validators
export const quizValidators = {
  createQuiz: [
    body('title').isLength({ min: 1, max: 200 }).trim().withMessage('Title must be between 1 and 200 characters'),
    body('type').isIn(['personal', 'recent', 'random']).withMessage('Invalid quiz type'),
    body('difficulty').optional().isIn(['easy', 'medium', 'hard']).withMessage('Invalid difficulty level'),
    body('questionCount').optional().isInt({ min: 1, max: 50 }).withMessage('Question count must be between 1 and 50'),
    body('timeLimit').optional().isInt({ min: 30, max: 3600 }).withMessage('Time limit must be between 30 and 3600 seconds'),
    handleValidationErrors
  ],
  submitAnswer: [
    param('sessionId').isMongoId().withMessage('Invalid session ID'),
    body('questionId').isMongoId().withMessage('Invalid question ID'),
    body('answer').notEmpty().trim().withMessage('Answer is required'),
    body('timeSpent').optional().isInt({ min: 0 }).withMessage('Time spent must be non-negative'),
    handleValidationErrors
  ],
  getQuizSession: [
    param('sessionId').isMongoId().withMessage('Invalid session ID'),
    handleValidationErrors
  ]
};

// Flashcard validators
export const flashcardValidators = {
  createSet: [
    body('name').isLength({ min: 1, max: 100 }).trim().withMessage('Set name must be between 1 and 100 characters'),
    body('description').optional().isLength({ max: 500 }).trim().withMessage('Description must be less than 500 characters'),
    body('cards').isArray({ min: 1 }).withMessage('At least one card is required'),
    body('cards.*.front').isLength({ min: 1, max: 200 }).trim().withMessage('Card front must be between 1 and 200 characters'),
    body('cards.*.back').isLength({ min: 1, max: 500 }).trim().withMessage('Card back must be between 1 and 500 characters'),
    body('cards.*.level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid card level'),
    handleValidationErrors
  ],
  updateSet: [
    param('id').isMongoId().withMessage('Invalid set ID'),
    body('name').optional().isLength({ min: 1, max: 100 }).trim().withMessage('Set name must be between 1 and 100 characters'),
    body('description').optional().isLength({ max: 500 }).trim().withMessage('Description must be less than 500 characters'),
    handleValidationErrors
  ],
  addCard: [
    param('setId').isMongoId().withMessage('Invalid set ID'),
    body('front').isLength({ min: 1, max: 200 }).trim().withMessage('Card front must be between 1 and 200 characters'),
    body('back').isLength({ min: 1, max: 500 }).trim().withMessage('Card back must be between 1 and 500 characters'),
    body('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid card level'),
    handleValidationErrors
  ]
};

// Text analysis validators
export const textAnalysisValidators = {
  analyzeText: [
    body('text').isLength({ min: 10, max: 10000 }).trim().withMessage('Text must be between 10 and 10000 characters'),
    body('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
    handleValidationErrors
  ],
  analyzeFile: [
    body('fileType').isIn(['txt', 'pdf', 'docx']).withMessage('Invalid file type'),
    body('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
    handleValidationErrors
  ]
};

// News validators
export const newsValidators = {
  searchNews: [
    query('query').optional().isLength({ min: 1, max: 100 }).trim().withMessage('Search query must be between 1 and 100 characters'),
    query('category').optional().isIn(['general', 'business', 'technology', 'science', 'health', 'sports', 'entertainment']).withMessage('Invalid category'),
    query('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    handleValidationErrors
  ]
};

// Pronunciation validators
export const pronunciationValidators = {
  uploadAudio: [
    body('word').isLength({ min: 1, max: 100 }).trim().withMessage('Word must be between 1 and 100 characters'),
    body('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
    handleValidationErrors
  ]
};

// Generic validators
export const genericValidators = {
  pagination: [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    handleValidationErrors
  ],
  mongoId: [
    param('id').isMongoId().withMessage('Invalid ID format'),
    handleValidationErrors
  ]
};

// Helper function to create custom validators
export const createValidator = (validations: ValidationChain[]) => [
  ...validations,
  handleValidationErrors
];

// Sanitization helpers
export const sanitizers = {
  trim: (fields: string[]) => fields.map(field => body(field).trim()),
  escape: (fields: string[]) => fields.map(field => body(field).escape()),
  normalizeEmail: (field: string) => body(field).normalizeEmail(),
  toInt: (field: string) => body(field).toInt(),
  toFloat: (field: string) => body(field).toFloat(),
  toBoolean: (field: string) => body(field).toBoolean()
};
