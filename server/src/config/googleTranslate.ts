import axios from "axios";

// Dịch bằng Google Translate API v2 REST
// Yêu cầu: đặt GOOGLE_TRANSLATE_API_KEY trong .env
const GOOGLE_TRANSLATE_API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY || "";

export const translateWithGoogle = async (
	text: string,
	source = "en",
	target = "vi"
): Promise<string> => {
	if (!GOOGLE_TRANSLATE_API_KEY) {
		throw new Error("Thiếu GOOGLE_TRANSLATE_API_KEY trong môi trường");
	}

	const url = `https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_TRANSLATE_API_KEY}`;
	const resp = await axios.post(
		url,
		{ q: text, source, target, format: "text" },
		{ timeout: 12000, headers: { "Content-Type": "application/json" } }
	);
	const tr = resp.data?.data?.translations?.[0]?.translatedText || "";
	return (tr || "").trim();
};

export default translateWithGoogle;


