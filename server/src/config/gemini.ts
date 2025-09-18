import axios from "axios";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyB_HK__xzUUyjIIDQnbu53W1cQRKvJLhG8";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-1.5-flash"; // model hợp lệ cho generateContent

const callGemini = async (version: "v1beta" | "v1", model: string, prompt: string) => {
	const url = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
	return axios.post(
		url,
		{
			contents: [
				{
					role: "user",
					parts: [{ text: prompt }],
				},
			],
		},
		{ timeout: 15000, headers: { "Content-Type": "application/json" } }
	);
};

export const generateWithGemini = async (prompt: string): Promise<string> => {
	if (!GEMINI_API_KEY) {
		console.warn("GEMINI_API_KEY is not set. Falling back may occur.");
	}

	// Thử tuần tự các endpoint/model phổ biến để tránh lỗi 404
	const attempts: Array<["v1beta" | "v1", string]> = [
		["v1beta", GEMINI_MODEL],
		["v1", GEMINI_MODEL],
		["v1beta", `${GEMINI_MODEL}-latest`],
		["v1", `${GEMINI_MODEL}-latest`],
	];

	for (const [version, model] of attempts) {
		try {
			const resp = await callGemini(version, model, prompt);
			const candidates = resp.data?.candidates;
			if (Array.isArray(candidates) && candidates.length > 0) {
				const parts = candidates[0]?.content?.parts;
				if (Array.isArray(parts) && parts.length > 0) {
					const text = parts
						.map((p: any) => p?.text)
						.filter(Boolean)
						.join("\n");
					return (text || "").trim();
				}
				const textAlt = candidates[0]?.content?.text || candidates[0]?.output_text || "";
				return (textAlt || "").trim();
			}
		} catch (err: any) {
			const status = err?.response?.status;
			const body = err?.response?.data;
			console.error(`Gemini REST API error (${version}/${model}):`, body || err?.message || err);
			// Nếu bị quota 429 thì dừng ngay để fallback sang dịch khác, tránh spam
			if (status === 429) {
				return "";
			}
			// 404: thử endpoint khác; 500/503: thử tiếp
			if (status && [404, 400].includes(status)) {
				continue;
			}
		}
	}

	return "";
};

// Dịch văn bản sử dụng Gemini (trả về chuỗi đã dịch; fallback là văn bản gốc)
export const translateWithGemini = async (
  text: string,
  targetLang: string = "Vietnamese",
  sourceLang: string = "English"
): Promise<string> => {
  const clean = (text || "").trim();
  if (!clean) return "";

  const prompt = `You are a ${targetLang} translator. Translate the following text from ${sourceLang} to ${targetLang}. Only return the ${targetLang} translation, no explanations or extra text.\n\n${sourceLang}: "${clean}"\n${targetLang}:`;

  try {
    const out = await generateWithGemini(prompt);
    return (out && out.trim()) ? out.trim() : clean;
  } catch (e) {
    return clean;
  }
};

// Dịch batch các từ khóa (trả về mảng đã dịch; đảm bảo cùng độ dài với input)
export const translateBatchKeywords = async (
  keywords: string[],
  targetLang: string = "Vietnamese",
  sourceLang: string = "English"
): Promise<string[]> => {
  if (!keywords || keywords.length === 0) return [];
  if (keywords.length === 1) {
    const single = await translateWithGemini(keywords[0], targetLang, sourceLang);
    return [single];
  }

  const combined = keywords.join(", ");
  const prompt = `Translate the following ${sourceLang} words to ${targetLang}. Return only the ${targetLang} words separated by commas, with no extra text.\n\n${sourceLang}: ${combined}\n${targetLang}:`;

  try {
    const out = await generateWithGemini(prompt);
    if (!out) return keywords;
    const parts = out.split(/[;,\n]/).map(s => s.trim()).filter(Boolean);
    const result: string[] = [];
    for (let i = 0; i < keywords.length; i++) {
      result.push(parts[i] ?? keywords[i]);
    }
    return result;
  } catch (e) {
    return keywords;
  }
};

export default generateWithGemini;


