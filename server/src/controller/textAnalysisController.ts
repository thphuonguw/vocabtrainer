import { Request, Response } from "express";
import multer from "multer";
import { TextUpload } from "../models/TextUpload";
import { ResponseHandler, AppError } from "../utils/response";
import { catchAsync } from "../middleware/errorHandler";

// Multer dùng memory storage để tránh lỗi quyền file trên Windows
export const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});

export const submitTextContent = catchAsync(async (req: Request, res: Response) => {
	const { content } = req.body as { content?: string };
	const user = (req as any).user;
	
	console.log(`Text analysis request from user ${user?.id}`);

	if (!user) {
		throw new AppError('Chưa đăng nhập', 401);
	}

	// Enhanced validation
	if (!content || typeof content !== "string" || content.trim().length === 0) {
		throw new AppError('Vui lòng nhập nội dung văn bản', 400);
	}

	if (content.length < 3) {
		throw new AppError('Nội dung quá ngắn (tối thiểu 3 ký tự)', 400);
	}

	if (content.length > 10000) {
		throw new AppError('Nội dung quá dài (tối đa 10,000 ký tự)', 400);
	}

	// Check for meaningful content (not just spaces/special chars)
	const wordCount = content.trim().split(/\s+/).length;
	if (wordCount < 3) {
		throw new AppError('Nội dung cần có ít nhất 3 từ', 400);
	}

	console.log(`Creating TextUpload for user ${user.id}`, { 
		contentLength: content.length, 
		wordCount 
	});

	const textUpload = new TextUpload({
		userId: user.id,
		firebaseUid: user.uid,
		content: content.trim(),
		source: "textarea",
		metadata: {
			wordCount,
			characterCount: content.length,
			submittedAt: new Date()
		}
	});
	
	await textUpload.save();
	
	console.log(`TextUpload created successfully: ${textUpload._id}`);

	return ResponseHandler.success(res, {
		id: textUpload._id,
		textUploadId: textUpload._id,
		contentLength: textUpload.content.length,
		wordCount,
		status: textUpload.status,
		message: "Văn bản đã được phân tích và lưu trữ"
	}, 'Tải lên văn bản thành công', 201);
});

export const uploadTextFile = catchAsync(async (req: Request, res: Response) => {
	const user = (req as any).user;
	
	console.log(`File upload request from user ${user?.id}`);

	if (!user) {
		throw new AppError('Chưa đăng nhập', 401);
	}

	const file = (req as any).file as Express.Multer.File | undefined;
	if (!file) {
		throw new AppError('Vui lòng chọn file để tải lên', 400);
	}

	const fileName = file.originalname || "upload.txt";
	
	// Enhanced file validation
	if (!fileName.toLowerCase().endsWith(".txt")) {
		throw new AppError('Chỉ hỗ trợ file định dạng .txt', 400);
	}

	if (file.size > 2 * 1024 * 1024) { // 2MB limit
		throw new AppError('File quá lớn (tối đa 2MB)', 400);
	}

	if (file.size === 0) {
		throw new AppError('File trống', 400);
	}

	let content: string;
	try {
		content = file.buffer.toString("utf8");
	} catch (error) {
		throw new AppError('Không thể đọc nội dung file. Vui lòng kiểm tra định dạng UTF-8', 400);
	}

	// Validate content
	if (!content || content.trim().length === 0) {
		throw new AppError('File không có nội dung', 400);
	}

	if (content.length < 10) {
		throw new AppError('Nội dung file quá ngắn (tối thiểu 10 ký tự)', 400);
	}

	const wordCount = content.trim().split(/\s+/).length;
	if (wordCount < 3) {
		throw new AppError('File cần có ít nhất 3 từ', 400);
	}

	console.log(`Processing file upload for user ${user.id}`, {
		fileName,
		fileSize: file.size,
		contentLength: content.length,
		wordCount
	});

	const textUpload = new TextUpload({
		userId: user.id,
		firebaseUid: user.uid,
		content: content.trim(),
		source: "file",
		fileName: fileName,
		fileSize: file.size,
		metadata: {
			wordCount,
			characterCount: content.length,
			uploadedAt: new Date(),
			originalFileName: fileName
		}
	});
	
	await textUpload.save();

	console.log(`File upload successful: ${textUpload._id}`);

	return ResponseHandler.success(res, {
		id: textUpload._id,
		textUploadId: textUpload._id,
		contentLength: textUpload.content.length,
		wordCount,
		status: textUpload.status,
		fileName: textUpload.fileName,
		fileSize: textUpload.fileSize,
		message: "File đã được tải lên và phân tích thành công"
	}, 'Tải file thành công', 201);
});

export const getUserTextUploads = catchAsync(async (req: Request, res: Response) => {
	const user = (req as any).user;
	
	if (!user) {
		throw new AppError('Chưa đăng nhập', 401);
	}

	// Enhanced pagination
	const page = parseInt(req.query.page as string) || 1;
	const limit = Math.min(parseInt(req.query.limit as string) || 20, 50); // Max 50 items
	const skip = (page - 1) * limit;

	console.log(`Fetching text uploads for user ${user.id}`, { page, limit });

	// Get total count for pagination
	const total = await TextUpload.countDocuments({ userId: user.id });

	// Fetch uploads with optimized query
	const list = await TextUpload.find({ userId: user.id })
		.select('content fileName fileSize source status createdAt updatedAt metadata')
		.sort({ createdAt: -1 })
		.skip(skip)
		.limit(limit)
		.lean(); // Use lean() for better performance

	// Calculate pagination info
	const totalPages = Math.ceil(total / limit);
	const hasNext = page < totalPages;
	const hasPrev = page > 1;

	console.log(`Found ${list.length} text uploads for user ${user.id}`);

	return ResponseHandler.success(res, {
		uploads: list.map(upload => ({
			...upload,
			contentPreview: upload.content?.substring(0, 100) + (upload.content?.length > 100 ? '...' : ''),
			wordCount: (upload as any).metadata?.wordCount || upload.content?.split(/\s+/).length || 0
		})),
		pagination: {
			page,
			limit,
			total,
			totalPages,
			hasNext,
			hasPrev
		}
	}, 'Lấy danh sách văn bản thành công');
});


