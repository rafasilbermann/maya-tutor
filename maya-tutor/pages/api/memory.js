// Simple memory storage using Vercel KV-style with filesystem fallback
// We'll use a simple approach: store in memory with session ID

const memories = {};

export default function handler(req, res) {
  if (req.method === "GET") {
    const { userId } = req.query;
    return res.status(200).json({ 
      summary: memories[userId]?.summary || null,
      history: memories[userId]?.history || []
    });
  }
  
  if (req.method === "POST") {
    const { userId, summary, history } = req.body;
    memories[userId] = { summary, history, updatedAt: new Date().toISOString() };
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
