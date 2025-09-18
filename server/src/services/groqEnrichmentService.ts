import { generateWithGroq } from '../config/groq';

export interface GroqEnrichmentResult {
  word: string;
  topic?: string;
  sense?: string;
  gloss?: string;
  collocations?: string[];
  exampleAi?: string;
  exampleAiVi?: string;
  cefrAi?: 'A1'|'A2'|'B1'|'B2'|'C1'|'C2';
  usefulness?: number; // 0-100
}

const cache = new Map<string, GroqEnrichmentResult>();

export async function enrichWordsWithGroq(words: string[], context: string): Promise<Record<string, GroqEnrichmentResult>> {
  const results: Record<string, GroqEnrichmentResult> = {};
  const toQuery: string[] = [];
  for (const w of words) {
    const key = `${w.toLowerCase()}::${hash(context)}`;
    if (cache.has(key)) {
      results[w.toLowerCase()] = cache.get(key)!;
    } else {
      toQuery.push(w);
    }
  }

  if (toQuery.length === 0) return results;

  const prompt = buildPrompt(toQuery, context);
  try {
    const raw = await generateWithGroq(prompt);
    const json = safeParseJson(raw);
    if (json && Array.isArray(json.items)) {
      for (const item of json.items) {
        const out: GroqEnrichmentResult = {
          word: String(item.word || '').toLowerCase(),
          topic: item.topic || undefined,
          sense: item.sense || undefined,
          gloss: item.gloss || undefined,
          collocations: (item.collocations || []).slice(0, 6),
          exampleAi: item.example || undefined,
          exampleAiVi: item.exampleVi || undefined,
          cefrAi: item.cefr || undefined,
          usefulness: clamp(Number(item.usefulness) || 0, 0, 100)
        };
        const key = `${out.word}::${hash(context)}`;
        cache.set(key, out);
        results[out.word] = out;
      }
    }
  } catch (e) {
    // fail silently, just return partial results
  }

  return results;
}

function buildPrompt(words: string[], context: string) {
  return `Bạn là trợ lý học từ vựng. Với đoạn văn sau (giữ ngắn gọn):\n---\n${context.slice(0, 1200)}\n---\nHãy enrich các từ sau theo JSON. Quy tắc: ngắn gọn, rõ ràng, JSON hợp lệ.\nYêu cầu cho mỗi từ:\n- topic (1-3 từ, ví dụ: Technology, Daily life, Academic)\n- sense: nghĩa theo ngữ cảnh (tiếng Việt ngắn)\n- gloss: giải thích Anh 1 câu ngắn\n- collocations: 3-6 cụm thường đi với từ (tiếng Anh)\n- example: 1 câu ví dụ tự nhiên liên quan ngữ cảnh\n- exampleVi: bản dịch tiếng Việt của example\n- cefr: A1/A2/B1/B2/C1/C2 (ước lượng)\n- usefulness: 0-100 (độ ưu tiên nên học trong đoạn này)\nTrả về JSON: {"items": [{"word":"...","topic":"...","sense":"...","gloss":"...","collocations":["..."],"example":"...","exampleVi":"...","cefr":"B1","usefulness":78}]}\nTừ: ${words.join(', ')}`;
}

function safeParseJson(text?: string): any | null {
  if (!text) return null;
  const match = text.match(/\{[\s\S]*\}/);
  try { return match ? JSON.parse(match[0]) : null; } catch { return null; }
}

function hash(s: string): string {
  let h = 0; for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; }
  return String(h);
}

function clamp(n: number, min: number, max: number) { return Math.max(min, Math.min(max, n)); }






