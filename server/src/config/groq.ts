import axios from "axios";

const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
// Model mặc định theo yêu cầu
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1/chat/completions";

// Rate limiter for Groq API
class GroqRateLimiter {
  private queue: Array<() => Promise<any>> = [];
  private processing = false;
  private lastRequest = 0;
  private readonly minInterval = 100; // 100ms between requests (10 req/s)

  async addToQueue<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    while (this.queue.length > 0) {
      const now = Date.now();
      const timeSinceLastRequest = now - this.lastRequest;
      
      if (timeSinceLastRequest < this.minInterval) {
        await new Promise(resolve => setTimeout(resolve, this.minInterval - timeSinceLastRequest));
      }
      
      const fn = this.queue.shift();
      if (fn) {
        this.lastRequest = Date.now();
        await fn();
      }
    }
    this.processing = false;
  }
}

const groqRateLimiter = new GroqRateLimiter();

const groqClient = axios.create({
  baseURL: "https://api.groq.com/openai/v1",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const generateWithGroq = async (prompt: string): Promise<string> => {
  if (!GROQ_API_KEY) {
    return "";
  }
  const maxRetries = 2;
  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      const resp = await groqClient.post(
        "/chat/completions",
        {
          model: GROQ_MODEL,
          messages: [
            { role: "system", content: "You are a helpful assistant." },
            { role: "user", content: prompt },
          ],
          temperature: 0.1,
          max_tokens: 256,
        },
        { headers: { Authorization: `Bearer ${GROQ_API_KEY}` } }
      );
      const text: string = resp.data?.choices?.[0]?.message?.content || "";
      return (text || "").trim();
    } catch (err: any) {
      const status = err?.response?.status;
      const body = err?.response?.data;
      console.error("Groq API error:", status, body || err?.message);
      if (status === 429 && attempt < maxRetries) {
        // Exponential backoff ngắn để tránh spam khi sắp chạm quota
        const delayMs = 500 * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delayMs));
        attempt++;
        continue;
      }
      return "";
    }
  }
  return "";
};

export const translateWithGroq = async (
  text: string,
  targetLang: string = "Vietnamese",
  sourceLang: string = "English"
): Promise<string> => {
  const clean = (text || "").trim();
  if (!clean) return "";
  const prompt = `Bạn là dịch giả ${targetLang} cấp chuyên gia, chuyên Việt hoá nội dung ${sourceLang}.\n\nYÊU CẦU DỊCH CHUẨN:\n1) Tự nhiên, trong sáng, đúng ngữ cảnh; tránh dịch từng chữ.\n2) Bảo toàn: tên riêng, số liệu, đơn vị, ký hiệu, snippet mã (code), và xuống dòng gốc.\n3) Không thêm/giải thích/ngoặc vuông hay tiền tố; chỉ trả về bản dịch.\n4) Giữ văn phong:\n   - Tiêu đề/nhãn ngắn: súc tích.\n   - Đoạn văn: mạch lạc, trôi chảy, dùng từ phổ biến.\n5) Thuật ngữ kỹ thuật (nếu có): dịch sang thuật ngữ Việt thông dụng; nếu chưa có, để nguyên tiếng Anh và chú thích Việt ngắn gọn trong ngoặc tròn (tối đa 3 từ).\n6) Không thêm icon/emoji.\n\nVí dụ phong cách:\n- EN: \"We shipped a patch to fix critical crash.\"\n  VI: \"Chúng tôi đã phát hành bản vá để khắc phục lỗi sập nghiêm trọng.\"\n- EN: \"Latency dropped by 25% across regions.\"\n  VI: \"Độ trễ giảm 25% trên mọi khu vực.\"\n\nVăn bản cần dịch:\n"""\n${clean}\n"""\n\nChỉ trả về bản dịch tiếng Việt:`;
  // Use chat/completions explicitly with system + user messages
  if (GROQ_API_KEY) {
    try {
      const resp = await groqClient.post(
        "/chat/completions",
        {
          model: GROQ_MODEL,
          messages: [
            { role: "system", content: `You are an expert Vietnamese translator. Output only the translated text with preserved formatting.` },
            { role: "user", content: prompt },
          ],
          temperature: 0.1,
          max_tokens: 192,
        },
        { headers: { Authorization: `Bearer ${GROQ_API_KEY}` } }
      );
      const text: string = resp.data?.choices?.[0]?.message?.content || "";
      return text.trim() || clean;
    } catch (err:any) {
      const status = err?.response?.status;
      const body = err?.response?.data;
      console.error("Groq translate error:", status, body || err?.message);
      // fall through to generic generator
    }
  }
  const out = await generateWithGroq(prompt);
  return out || clean;
};

export const translateBatchKeywordsGroq = async (
  keywords: string[],
  targetLang: string = "Vietnamese",
  sourceLang: string = "English"
): Promise<string[]> => {
  if (!keywords || keywords.length === 0) return [];
  if (keywords.length === 1) {
    const single = await translateWithGroq(keywords[0], targetLang, sourceLang);
    return [single];
  }
  const combined = keywords.join(", ");
  const prompt = `Bạn là dịch giả ${targetLang}. Hãy dịch danh sách từ ${sourceLang} sang ${targetLang}.\n- Trả về duy nhất một dòng, các từ ${targetLang} ngăn cách bằng dấu phẩy.\n- Giữ đúng thứ tự với danh sách đầu vào.\n- Ưu tiên nghĩa tự nhiên, phổ biến trong giao tiếp/học thuật.\n\n${sourceLang}: ${combined}\n${targetLang}:`;
  const out = await generateWithGroq(prompt);
  if (!out) return keywords;
  const parts = out.split(/[;,\n]/).map(s => s.trim()).filter(Boolean);
  const result: string[] = [];
  for (let i = 0; i < keywords.length; i++) {
    result.push(parts[i] ?? keywords[i]);
  }
  return result;
};

export default generateWithGroq;


// Enrich filtered vocabulary items with structured Vietnamese info via Groq
// Input: array of { word, definition?, example?, pos? }
// Output: map word -> { meaningVi, exampleEn, exampleVi, pronunciation, cefr, synonyms[] }
export const enrichVocabularyGroq = async (
  items: Array<{ word: string; definition?: string; example?: string; pos?: string }>
): Promise<Record<string, {
  meaningVi?: string;
  explanation?: string;
  exampleEn?: string;
  exampleVi?: string;
  pronunciation?: string;
  cefr?: string;
  posVi?: string;
  synonyms?: string[];
}>> => {
  if (!items || items.length === 0) return {};

  const lines = items.map((it) => {
    const def = it.definition ? `Definition: ${it.definition}` : '';
    const ex = it.example ? `Example: ${it.example}` : '';
    const pos = it.pos ? `POS: ${it.pos}` : '';
    const parts = [def, ex, pos].filter(Boolean).join(' | ');
    return `- ${it.word}${parts ? ` (${parts})` : ''}`;
  }).join('\n');

  const prompt = `Bạn là từ điển EN→VI cho người học Việt Nam. Trả về DUY NHẤT một JSON Array, không kèm giải thích ngoài JSON.

Mục tiêu "nghĩa" (meaningVi):
- Không dịch từng chữ định nghĩa tiếng Anh; hãy diễn đạt NGHĨA TỔNG QUÁT, thông dụng nhất của từ trong tiếng Việt.
- Tối đa 20–25 từ, tự nhiên, trong sáng, không để lẫn tiếng Anh.
- Nếu từ là dạng chia (quá khứ/so sánh/cách chia), hãy suy về từ gốc để diễn đạt nghĩa.

Nguyên tắc chung:
- Có thể tham khảo gợi ý (definition/example/POS) nhưng KHÔNG dịch nguyên văn; ưu tiên nghĩa phổ biến.
- Giữ chuẩn loại từ tiếng Việt (posVi: DANH TỪ/ĐỘNG TỪ/TÍNH TỪ/PHÓ TỪ...).
- Tạo 1 câu ví dụ tiếng Anh tự nhiên (exampleEn) và bản dịch Việt (exampleVi).
- pronunciation: IPA (chỉ ký tự, không thêm / /),
- cefr: "A1"|"A2"|"B1"|"B2"|"C1"|"C2",
- synonyms: 3–6 từ đồng nghĩa/liên quan (tiếng Anh, lowercase).

Schema mỗi phần tử JSON:
{
  "word": string,
  "meaningVi": string,
  "explanation": string,  // 1–2 câu mô tả cách dùng/ngữ cảnh phổ biến
  "exampleEn": string,
  "exampleVi": string,
  "pronunciation": string,
  "cefr": "A1"|"A2"|"B1"|"B2"|"C1"|"C2",
  "posVi": string,
  "synonyms": string[]
}

Chỉ trả về JSON Array hợp lệ. KHÔNG markdown.

Danh sách từ và gợi ý: \n${lines}`;

  try {
    const text = await generateWithGroq(prompt);
    const parsed = JSON.parse(text);
    const map: Record<string, any> = {};
    if (Array.isArray(parsed)) {
      for (const row of parsed) {
        if (!row || !row.word) continue;
        const key = String(row.word).toLowerCase();
        map[key] = {
          meaningVi: row.meaningVi,
          explanation: row.explanation,
          exampleEn: row.exampleEn,
          exampleVi: row.exampleVi,
          pronunciation: row.pronunciation,
          cefr: row.cefr,
          posVi: row.posVi,
          synonyms: Array.isArray(row.synonyms) ? row.synonyms : [],
        };
      }
    }
    return map;
  } catch (e) {
    return {};
  }
};

// Flashcard-specific enrichment function
export const enrichFlashcardData = async (
  words: string[]
): Promise<any[]> => {
  if (!GROQ_API_KEY) {
    console.warn("GROQ_API_KEY is not set for enrichFlashcardData. Falling back to basic data.");
    return words.map(word => ({
      word: word.toLowerCase(),
      pronunciation: '',
      meaning: '',
      example: '',
      level: 'A1'
    }));
  }
  
  if (!words || words.length === 0) return [];

  const prompt = `Bạn là một chuyên gia từ điển tiếng Anh. Nhiệm vụ của bạn là phân tích các từ tiếng Anh và trả về thông tin chi tiết dưới dạng JSON.

Đối với mỗi từ, hãy cung cấp:
1. **Từ gốc (word)**: Từ tiếng Anh ban đầu (lowercase)
2. **Phát âm (pronunciation)**: Phiên âm IPA chính xác (ví dụ: /ˈwɜːrd/)
3. **Nghĩa tiếng Việt (meaning)**: Nghĩa phổ biến nhất, ngắn gọn (1-2 câu)
4. **Ví dụ (example)**: Một câu ví dụ đơn giản, dễ hiểu
5. **Cấp độ CEFR (level)**: A1, A2, B1, B2, C1, hoặc C2
6. **Loại từ (partOfSpeech)**: noun, verb, adjective, adverb, etc.

**Quy tắc quan trọng:**
- Chỉ trả về một mảng JSON, không có văn bản nào khác
- Đảm bảo JSON hợp lệ và có thể parse được
- Nghĩa tiếng Việt phải tự nhiên, dễ hiểu
- Ví dụ phải đơn giản, phù hợp với cấp độ
- Nếu không tìm được thông tin, trả về chuỗi rỗng

**Đầu vào:**
${JSON.stringify(words)}

**Định dạng đầu ra JSON (mảng các đối tượng):**
[
  {
    "word": "word",
    "pronunciation": "/ˈwɜːrd/",
    "meaning": "Nghĩa tiếng Việt ngắn gọn",
    "example": "A simple example sentence.",
    "level": "B1",
    "partOfSpeech": "noun"
  }
]`;

  return groqRateLimiter.addToQueue(async () => {
    try {
      console.log(`🔍 Groq flashcard enrichment for ${words.length} words`);
      const response = await axios.post(GROQ_BASE_URL, {
        messages: [{ role: "user", content: prompt }],
        model: GROQ_MODEL,
        temperature: 0.1,
        max_tokens: 2000,
        // response_format: { type: "json_object" }, // Không dùng vì cần trả về array
      }, {
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      });
      
      const jsonText = response.data.choices[0]?.message?.content?.trim();
      if (jsonText) {
        try {
          const parsed = JSON.parse(jsonText);
          console.log(`✅ Groq flashcard enrichment success for ${words.length} words`);
          return Array.isArray(parsed) ? parsed : [];
        } catch (parseError) {
          console.error("⚠️ Groq flashcard JSON parse failed:", parseError);
          console.error("Raw Groq response:", jsonText);
          return [];
        }
      }
      throw new Error("Groq returned empty content for flashcard enrichment.");
    } catch (error: any) {
      console.error("⚠️ Groq flashcard enrichment error:", error.message);
      return [];
    }
  });
};

export { groqRateLimiter };

// Generate quiz question using Groq
export const generateQuizWithGroq = async (
  word: any, 
  type: string, 
  difficulty: string
): Promise<any> => {
  try {
    let prompt = '';
    
    if (type === 'multiple_choice' || type === 'mixed') {
      prompt = `Tạo câu hỏi trắc nghiệm THÔNG MINH cho từ vựng tiếng Anh "${word.word}" với nghĩa tiếng Việt "${word.meaning}".

**QUY TẮC TẠO ĐÁP ÁN SAI THÔNG MINH:**
1. **Đáp án đúng**: "${word.meaning}"
2. **3 đáp án sai** phải:
   - Cùng chủ đề hoặc lĩnh vực với từ gốc
   - Có nghĩa gần gũi nhưng khác biệt
   - Cùng loại từ (danh từ, động từ, tính từ...)
   - Có thể gây nhầm lẫn thật sự
   - Không quá dễ đoán hoặc quá khó

**VÍ DỤ CỤ THỂ:**
- "car" → "ô tô" → ["xe máy", "xe đạp", "xe buýt"] (cùng phương tiện giao thông)
- "happy" → "vui vẻ" → ["buồn bã", "tức giận", "lo lắng"] (cùng cảm xúc, trái nghĩa)
- "big" → "lớn" → ["nhỏ", "vừa", "khổng lồ"] (cùng tính chất kích thước)
- "run" → "chạy" → ["đi bộ", "nhảy", "bơi"] (cùng hoạt động vận động)
- "book" → "sách" → ["tạp chí", "báo", "tài liệu"] (cùng loại tài liệu)

**ĐỘ KHÓ:**
- Easy: Đáp án sai đơn giản, dễ phân biệt
- Medium: Đáp án sai phức tạp hơn, cần suy nghĩ
- Hard: Đáp án sai rất tinh tế, khó phân biệt

**YÊU CẦU:**
1. Câu hỏi bằng tiếng Việt, tự nhiên
2. 4 đáp án (1 đúng, 3 sai thông minh)
3. Đáp án đúng là: "${word.meaning}"
4. Độ khó: ${difficulty}
5. Tất cả đáp án phải là tiếng Việt

Trả về JSON format:
{
  "question": "Từ '${word.word}' có nghĩa là gì?",
  "options": ["${word.meaning}", "nghĩa gần nhưng sai 1", "nghĩa gần nhưng sai 2", "nghĩa gần nhưng sai 3"],
  "correctAnswer": "${word.meaning}",
  "explanation": "Từ '${word.word}' có nghĩa là '${word.meaning}'"
}`;
    } else if (type === 'fill_blank') {
      prompt = `Tạo câu hỏi điền từ cho từ vựng tiếng Anh "${word.word}" với nghĩa tiếng Việt "${word.meaning}".

Yêu cầu:
- Tạo 1 câu tiếng Anh có chỗ trống cần điền từ "${word.word}"
- Câu phải phù hợp với nghĩa "${word.meaning}"
- Độ khó: ${difficulty}
- Câu hỏi phải bằng tiếng Việt

Trả về JSON format:
{
  "question": "Điền từ còn thiếu: [câu có chỗ trống]",
  "correctAnswer": "${word.word}",
  "explanation": "Giải thích tại sao từ này đúng"
}`;
    } else if (type === 'matching') {
      prompt = `Tạo câu hỏi nối từ cho từ vựng tiếng Anh "${word.word}" với nghĩa tiếng Việt "${word.meaning}".

Yêu cầu:
- Tạo 4 cặp từ tiếng Anh và nghĩa tiếng Việt
- 1 cặp đúng là "${word.word}" - "${word.meaning}"
- 3 cặp sai với các từ tiếng Anh khác
- Độ khó: ${difficulty}
- Câu hỏi phải bằng tiếng Việt

Trả về JSON format:
{
  "question": "Nối từ tiếng Anh với nghĩa tiếng Việt tương ứng:",
  "options": ["${word.word}", "từ khác 1", "từ khác 2", "từ khác 3"],
  "correctAnswer": ["${word.word}", "${word.meaning}"],
  "explanation": "Giải thích tại sao cặp này đúng"
}`;
    } else if (type === 'wrong-answers') {
      // Generate 3 smart Vietnamese distractors based on the correct meaning
      prompt = `Bạn là hệ thống tạo câu hỏi trắc nghiệm từ vựng.

TỪ: "${word.word}"
NGHĨA ĐÚNG (tiếng Việt): "${word.meaning}"

YÊU CẦU: Tạo CHÍNH XÁC 3 đáp án sai thông minh bằng TIẾNG VIỆT, có chủ đề/liên hệ gần với nghĩa đúng nhưng KHÔNG trùng nghĩa, không chứa tiền tố như "Tương tự", "Trái nghĩa", "Không phải". Mỗi đáp án phải là một cụm từ/nghĩa tự nhiên (3–6 từ), có thể gây nhiễu hợp lý cho người học.

Trả về JSON THUẦN như sau:
{
  "wrongAnswers": ["đáp án sai 1", "đáp án sai 2", "đáp án sai 3"]
}`;
    }

    const response = await generateWithGroq(prompt);
    if (!response) {
      // Soft fail: return minimal structure to allow fallback
      return {
        type: type === 'mixed' ? 'multiple_choice' : type,
        question: `Từ '${(word as any)?.word}' có nghĩa là gì?`,
        options: [String((word as any)?.meaning || ''), `Không phải ${(word as any)?.meaning}`, `Tương tự ${(word as any)?.meaning}`, `Trái nghĩa với ${(word as any)?.meaning}`],
        correctAnswer: String((word as any)?.meaning || ''),
        explanation: `Từ '${(word as any)?.word}' có nghĩa là '${(word as any)?.meaning}'`
      };
    }

    // Parse JSON response - try multiple patterns
    let jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      // Try to find JSON array
      jsonMatch = response.match(/\[[\s\S]*\]/);
    }
    if (!jsonMatch) {
      // Try to find JSON in code blocks
      jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        jsonMatch[0] = jsonMatch[1];
      }
    }
    if (!jsonMatch) {
      console.error('No JSON found in response. Using fallback. Full response:', response);
      // Fallback minimal structure
      return {
        type: type === 'mixed' ? 'multiple_choice' : type,
        question: `Từ '${(word as any)?.word}' có nghĩa là gì?`,
        options: [String((word as any)?.meaning || ''), `Không phải ${(word as any)?.meaning}`, `Tương tự ${(word as any)?.meaning}`, `Trái nghĩa với ${(word as any)?.meaning}`],
        correctAnswer: String((word as any)?.meaning || ''),
        explanation: `Từ '${(word as any)?.word}' có nghĩa là '${(word as any)?.meaning}'`
      };
    }

    const questionData = JSON.parse(jsonMatch[0]);

    // If type is wrong-answers, return directly
    if (type === 'wrong-answers' && Array.isArray(questionData.wrongAnswers)) {
      const wrongs = questionData.wrongAnswers
        .map((o: string) => (o || '').trim())
        .filter((o: string) => o && !/^đáp án( sai)?\s*\d+$/i.test(o));
      return { wrongAnswers: wrongs.slice(0, 3) };
    }

    // Sanitize placeholder options returned by the model (e.g., "Đáp án sai 1")
    let options: string[] = Array.isArray(questionData.options) ? questionData.options.map((o: string) => (o || '').trim()) : [];
    const placeholderRegex = /^đáp án( sai)?\s*\d+$/i;
    const isPlaceholder = (txt: string) => placeholderRegex.test(txt) || /nghĩa gần nhưng sai\s*\d+/i.test(txt);

    if (options.length === 0) {
      options = [
        `${word.meaning}`,
        `Không phải ${word.meaning}`,
        `Tương tự ${word.meaning}`,
        `Trái nghĩa với ${word.meaning}`
      ];
    }

    if (options.some(isPlaceholder)) {
      options = [
        `${word.meaning}`,
        `Không phải ${word.meaning}`,
        `Tương tự ${word.meaning}`,
        `Trái nghĩa với ${word.meaning}`
      ];
    }

    // Ensure correct answer is present
    const correct = String(questionData.correctAnswer ?? word.meaning);
    if (!options.includes(correct)) {
      options[0] = correct;
    }

    return {
      type: type === 'mixed' ? 'multiple_choice' : type,
      question: questionData.question,
      options,
      correctAnswer: correct,
      explanation: questionData.explanation
    };

  } catch (error) {
    console.error('Error generating quiz with Groq:', error);
    throw error;
  }
};
