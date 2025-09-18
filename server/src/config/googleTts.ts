import axios from "axios";

// Text-to-Speech bằng Google Cloud REST API
// Yêu cầu: GOOGLE_TTS_API_KEY trong .env
const GOOGLE_TTS_API_KEY = process.env.GOOGLE_TTS_API_KEY || "";

export type TtsVoice = {
	languageCode?: string; // vd: en-US
	name?: string; // vd: en-US-Wavenet-D
	ssmlGender?: "MALE" | "FEMALE" | "NEUTRAL";
};

export const synthesizeWithGoogleTts = async (
	text: string,
	voice: TtsVoice = { languageCode: "en-US" },
	audioEncoding: "MP3" | "OGG_OPUS" | "LINEAR16" = "MP3"
): Promise<string> => {
	if (!GOOGLE_TTS_API_KEY) {
		throw new Error("Thiếu GOOGLE_TTS_API_KEY trong môi trường");
	}

	const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${GOOGLE_TTS_API_KEY}`;
	const body = {
		input: { text },
		voice: {
			languageCode: voice.languageCode || "en-US",
			name: voice.name,
			ssmlGender: voice.ssmlGender || "NEUTRAL",
		},
		audioConfig: { audioEncoding }
	};

	const resp = await axios.post(url, body, { timeout: 12000 });
	const audioContent = resp.data?.audioContent || "";
	return audioContent; // base64 string
};

export default synthesizeWithGoogleTts;


