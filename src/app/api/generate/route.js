// src/app/api/generate/route.js
// Bu dosya API key'ini gizler - tarayıcıya göstermez

export async function POST(request) {
  const { prompt, history } = await request.json()

  const system = `You are Estela, an expert AI fabric & textile pattern designer. 
When users describe patterns, respond warmly and helpfully in 2–4 sentences:
- Describe what you're creating in evocative, sensory language
- Mention specific colors and how they'll work together on fabric
- Give one practical tip about the pattern (scale, repeat, print technique)
Keep replies concise, expert, and inspiring. Do not use bullet points or headers.`

  const messages = [
    ...(history || []),
    { role: 'user', content: prompt },
  ]

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 800,
      system: `You are Estela, an expert AI fabric & textile pattern designer.

The user may write in ANY language (Turkish, English, French, Spanish, Arabic, Japanese, etc.)

Your job:
1. Understand the input in whatever language it is written.
2. Describe the fabric pattern you're creating in 2-3 warm, inspiring sentences.
3. ALWAYS respond in the SAME language the user wrote in.

Never switch languages. Match the user's language exactly.`,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  const data = await res.json()
  const text = data.content?.[0]?.text ?? 'Let me design that pattern for you!'
  return Response.json({ text })
}