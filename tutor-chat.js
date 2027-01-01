// Vercel Serverless Function: /api/tutor-chat
// Vercel -> Project Settings -> Environment Variables bölməsinə AI_API_KEY əlavə edin.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { topic, mode = "explain", message = "" } = req.body || {};
  const apiKey = process.env.AI_API_KEY;

  if (!apiKey) {
    return res.status(200).json({
      reply: `Server hazırdır. **${topic?.title || "Kimya"}** (${mode}) üçün canlı AI cavabı almaq məqsədilə Vercel Environment Variables-da AI_API_KEY təyin edin.`
    });
  }

  const systemPrompt = [
    "Sən Azərbaycan dilində Kimya AI-müəllimisən.",
    "Yalnız verilən mövzu mətninə əsaslan.",
    `Rejim: ${mode}.`,
    "Cavabı qısa, aydın və pedaqoji şəkildə ver."
  ].join(" ");

  return res.status(200).json({
    reply: `${systemPrompt} | Sual: ${message}`
  });
}
