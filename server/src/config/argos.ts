import axios from "axios";

const ARGOS_BASE_URL = process.env.ARGOS_BASE_URL || "http://127.0.0.1:8009"; // FastAPI service URL

export const translateWithArgos = async (
  text: string,
  from: string = "en",
  to: string = "vi",
  timeoutMs: number = 10000
): Promise<string> => {
  const clean = (text || "").trim();
  if (!clean) return "";
  try {
    const resp = await axios.post(
      `${ARGOS_BASE_URL}/translate`,
      { text: clean, from, to },
      { timeout: timeoutMs, headers: { "Content-Type": "application/json" } }
    );
    const out: string = resp.data?.translated || resp.data?.translatedText || resp.data || "";
    return (out || "").toString();
  } catch (e: any) {
    console.error("Argos translate error:", e?.response?.status || e?.message || e);
    return clean; // graceful fallback
  }
};

export default translateWithArgos;




