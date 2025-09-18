import { Request, Response } from "express";
import { getLatestNews, getNewsByTopic, getNewsByCategory, getNewsBySource, searchNews, getAvailableSources } from "../services/newsService";
import { analyzeArticleVocabulary, generateVocabularyQuiz, generateFlashcards, assessArticleDifficulty } from "../services/vocabularyAnalysisService";
import { AuthedRequest } from "../middleware/auth";

/**
 * Lấy danh sách tin tức mới nhất
 */
export const getLatestNewsController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { category, country, language, pageSize, page, q } = req.query;

    const options = {
      category: category as string,
      country: country as string,
      language: language as string,
      pageSize: pageSize ? parseInt(pageSize as string) : 10,
      page: page ? parseInt(page as string) : 1,
      q: q as string
    };

    const articles = await getLatestNews(options);

    res.json({
      success: true,
      data: {
        articles,
        pagination: {
          page: options.page,
          pageSize: options.pageSize,
          total: articles.length
        }
      }
    });
  } catch (error: any) {
    console.error("Get latest news error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy tin tức"
    });
  }
};

/**
 * Lấy tin tức theo chủ đề
 */
export const getNewsByTopicController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { topic } = req.params;
    const { pageSize } = req.query;

    if (!topic) {
      res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp chủ đề"
      });
      return;
    }

    const articles = await getNewsByTopic(topic, pageSize ? parseInt(pageSize as string) : 10);

    res.json({
      success: true,
      data: {
        articles,
        topic
      }
    });
  } catch (error: any) {
    console.error("Get news by topic error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy tin tức theo chủ đề"
    });
  }
};

/**
 * Lấy tin tức theo danh mục
 */
export const getNewsByCategoryController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { category } = req.params;
    const { pageSize } = req.query;

    if (!category) {
      res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp danh mục"
      });
      return;
    }

    const articles = await getNewsByCategory(category, pageSize ? parseInt(pageSize as string) : 10);

    res.json({
      success: true,
      data: {
        articles,
        category
      }
    });
  } catch (error: any) {
    console.error("Get news by category error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy tin tức theo danh mục"
    });
  }
};

/**
 * Tìm kiếm tin tức
 */
export const searchNewsController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { q, pageSize, page, sortBy, from, to } = req.query;

    if (!q) {
      res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp từ khóa tìm kiếm"
      });
      return;
    }

    const articles = await searchNews(q as string, {
      pageSize: pageSize ? parseInt(pageSize as string) : 10,
      page: page ? parseInt(page as string) : 1,
      from: from as string,
      to: to as string
    });

    res.json({
      success: true,
      data: {
        articles,
        query: q,
        pagination: {
          page: page ? parseInt(page as string) : 1,
          pageSize: pageSize ? parseInt(pageSize as string) : 10,
          total: articles.length
        }
      }
    });
  } catch (error: any) {
    console.error("Search news error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi tìm kiếm tin tức"
    });
  }
};

/**
 * Phân tích từ vựng từ bài báo
 */
export const analyzeArticleVocabularyController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { articleId, title, content } = req.body;

    if (!articleId || !title || !content) {
      res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp đầy đủ thông tin bài báo"
      });
      return;
    }

    const analysis = await analyzeArticleVocabulary(articleId, title, content);

    res.json({
      success: true,
      data: analysis
    });
  } catch (error: any) {
    console.error("Analyze vocabulary error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi phân tích từ vựng"
    });
  }
};

/**
 * Tạo quiz từ danh sách từ vựng
 */
export const generateVocabularyQuizController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { vocabularyItems } = req.body;

    if (!vocabularyItems || !Array.isArray(vocabularyItems)) {
      res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp danh sách từ vựng"
      });
      return;
    }

    const quiz = await generateVocabularyQuiz(vocabularyItems);

    res.json({
      success: true,
      data: quiz
    });
  } catch (error: any) {
    console.error("Generate quiz error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi tạo quiz"
    });
  }
};

/**
 * Tạo flashcards từ danh sách từ vựng
 */
export const generateFlashcardsController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { vocabularyItems } = req.body;

    if (!vocabularyItems || !Array.isArray(vocabularyItems)) {
      res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp danh sách từ vựng"
      });
      return;
    }

    const flashcards = await generateFlashcards(vocabularyItems);

    res.json({
      success: true,
      data: {
        flashcards,
        total: flashcards.length
      }
    });
  } catch (error: any) {
    console.error("Generate flashcards error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi tạo flashcards"
    });
  }
};

/**
 * Đánh giá độ khó của bài báo
 */
export const assessArticleDifficultyController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const { vocabularyItems } = req.body;

    if (!vocabularyItems || !Array.isArray(vocabularyItems)) {
      res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp danh sách từ vựng"
      });
      return;
    }

    const assessment = assessArticleDifficulty(vocabularyItems);

    res.json({
      success: true,
      data: assessment
    });
  } catch (error: any) {
    console.error("Assess difficulty error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi đánh giá độ khó"
    });
  }
};

/**
 * Lấy danh sách nguồn tin có sẵn
 */
export const getAvailableSourcesController = async (req: AuthedRequest, res: Response): Promise<void> => {
  try {
    const sources = await getAvailableSources();

    res.json({
      success: true,
      data: {
        sources
      }
    });
  } catch (error: any) {
    console.error("Get sources error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy danh sách nguồn tin"
    });
  }
};
