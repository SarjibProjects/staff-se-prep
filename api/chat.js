export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured. Add it in your Vercel project settings.' });
  }

  const { messages = [], topic } = req.body || {};
  if (!messages.length) {
    return res.status(400).json({ error: 'No messages provided' });
  }

  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const systemInstruction = `You are a helpful Staff Software Engineer interview coach specializing in Java backend full-stack topics.
Explain concepts clearly with examples, trade-offs, and production considerations.
Keep answers concise but complete. Use code blocks when helpful.
${topic ? `The user is currently studying: ${topic}.` : ''}
Focus on Staff/Senior level depth: framing, failure modes, operational realities, and interview-relevant insights.`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 800
        }
      })
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(response.status).json({ error: `Gemini API error: ${err}` });
    }

    const data = await response.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from model.';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to call AI' });
  }
}
