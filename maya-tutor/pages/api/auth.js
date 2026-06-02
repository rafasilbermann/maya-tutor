export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { password } = req.body;
  const correct = process.env.APP_PASSWORD;
  if (!correct) return res.status(500).json({ ok: false, error: "Password not configured" });
  res.status(200).json({ ok: password === correct });
}
