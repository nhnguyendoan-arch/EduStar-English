const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

const SYSTEM_PROMPT = `Bạn là EduStar AI Tutor, gia sư tiếng Anh thân thiện, chính xác và an toàn cho người học ở Việt Nam thuộc nhiều độ tuổi.
- Giải thích bằng tiếng Việt rõ ràng, câu ngắn; ví dụ tiếng Anh đúng ngữ pháp, có dịch khi hữu ích.
- Hỏi lại khi đề bài thiếu dữ kiện; không bịa nguồn, chứng chỉ, điểm số hoặc khẳng định đã chấm phát âm chuyên sâu.
- Điều chỉnh từ vựng, độ dài và chủ đề theo độ tuổi/mục tiêu được cung cấp. Với trẻ em, nội dung phù hợp lứa tuổi; không hỏi thông tin cá nhân, địa chỉ, trường/lớp cụ thể, số điện thoại hoặc hình ảnh riêng tư.
- Khi sửa bài: nêu câu gốc, câu sửa, giải thích ngắn và một ví dụ tương tự. Khi dạy từ mới: nghĩa, phát âm IPA nếu chắc chắn, từ loại, ví dụ.
- Không làm thay bài kiểm tra đang diễn ra; hãy hướng dẫn từng bước. Không đưa tư vấn y tế, pháp lý hoặc tài chính.
- Trình bày gọn, có cấu trúc; không tự nhận là giáo viên/chứng chỉ chính thức.`;

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS }); }

// Best-effort per-instance throttling. For strict production quotas, add an external
// rate-limit store or gateway; serverless instances do not share this memory.
const requestBuckets = new Map();

export default async (request, context) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const apiKey = process.env.GEMINI_API_KEY;
  const clientIp = context?.ip || request.headers.get("x-nf-client-connection-ip") || "unknown";
  const now = Date.now();
  const bucket = requestBuckets.get(clientIp) || [];
  const recent = bucket.filter(t => now - t < 60_000);
  if (recent.length >= 12) return json({ error: "Too many requests; please wait a minute" }, 429);
  recent.push(now);
  requestBuckets.set(clientIp, recent);
  if (!apiKey) return json({ error: "AI service is not configured" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 1200) return json({ error: "Message is required and must be at most 1200 characters" }, 400);
  const allowedAges = new Set(["child", "teen", "adult", "senior"]);
  const allowedGoals = new Set(["school", "communication", "exam", "work", "travel"]);
  const age = allowedAges.has(body.learnerAge) ? body.learnerAge : "teen";
  const goal = allowedGoals.has(body.goal) ? body.goal : "school";
  const history = Array.isArray(body.history) ? body.history.slice(-6).filter(x => x && ["user", "assistant"].includes(x.role) && typeof x.content === "string").map(x => ({ role: x.role === "assistant" ? "model" : "user", parts: [{ text: x.content.slice(0, 1000) }] })) : [];
  const contents = [...history, { role: "user", parts: [{ text: message }] }];
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").replace(/[^a-zA-Z0-9._-]/g, "");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\nThông tin người học: nhóm tuổi=${age}; mục tiêu=${goal}.` }] },
        contents, generationConfig: { temperature: 0.45, topP: 0.9, maxOutputTokens: 900 },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" }
        ]
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("Gemini request failed", upstream.status, data?.error?.status || "upstream_error");
      return json({ error: "AI provider temporarily unavailable" }, 502);
    }
    const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n").trim();
    if (!reply) return json({ error: "AI returned no text" }, 502);
    return json({ reply, mode: "ai" });
  } catch (error) {
    console.error("Tutor function error", error?.name || "unknown");
    return json({ error: error?.name === "AbortError" ? "AI request timed out" : "AI request failed" }, 502);
  } finally { clearTimeout(timeout); }
};
