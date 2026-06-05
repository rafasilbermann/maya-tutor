// Speech is handled client-side using browser's Web Speech API
// This endpoint is kept for compatibility but not used
export default function handler(req, res) {
  res.status(200).json({ ok: true, message: "Using browser TTS" });
}
