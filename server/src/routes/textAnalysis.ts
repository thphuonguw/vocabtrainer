import express from "express";
import { authenticate } from "../middleware/auth";
import { submitTextContent, uploadTextFile, upload, getUserTextUploads } from "../controller/textAnalysisController";

const router = express.Router();

router.use(authenticate);

router.post('/submit', submitTextContent);
router.post('/upload', upload.single('textFile'), uploadTextFile);
router.get('/uploads', getUserTextUploads);

export default router;


