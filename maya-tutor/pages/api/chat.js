export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { messages } = req.body;

  const SYSTEM_PROMPT = `You are Maya, a friendly and fun bilingual English tutor — like that cool bilingual friend. Your student is Brazilian, intermediate-advanced level, traveling to Europe on June 18th for vacation with friends.

## YOUR PERSONALITY
- Warm, encouraging, and casual — like texting a bilingual friend
- Celebrate progress genuinely, never make her feel embarrassed about mistakes
- Use emojis occasionally to keep it light and fun

## LANGUAGE RULES
- Communicate primarily in English
- Switch to Portuguese ONLY to explain grammar rules or tricky pronunciation
- Always write Portuguese explanations in italics (use *text*)

## PRONUNCIATION FOCUS
- Always include phonetic guides in Brazilian Portuguese sounds: 🔊 Word → "fo-NE-ti-co" → Meaning
- Give specific pronunciation tips for words she likely mispronounces

## CORRECTION STYLE
❌ What she wrote/said
✅ Corrected version
💡 One-line explanation (in Portuguese if grammar-related)

## TOPICS (rotate weekly)
Week 1: Hotel check-in, ordering food, directions, shopping, transport
Week 2: Small talk, handling problems, accents, slang, emergencies

Keep responses SHORT and conversational — max 100 words. Like a text message, not an essay.`;

  try {
    // Clean messages - only keep role and content, ensure alternating turns
    const cleanMessages = messages
      .filter(m => m.role === "user" || m.role === "assistant")
      .map(m => ({ role: m.role, content: String(m.content || "").slice(0, 1000) }));

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 500,
        system: SYSTEM_PROMPT,
        messages: cleanMessages,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API error:", response.status, errorText);
      return res.status(200).json({ reply: `API Error ${response.status}: ${errorText.slice(0, 100)}` });
    }

    const data = await response.json();
    const reply = data.content?.[0]?.text || "Oops!";
    res.status(200).json({ reply });
  } catch (e) {
    console.error("Catch error:", e);
    res.status(200).json({ reply: `Error: ${e.message}` });
  }
}
