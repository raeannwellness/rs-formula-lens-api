export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY is not set');
    return res.status(500).json({ error: 'Server not configured' });
  }

  try {
    const { system, user } = req.body;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 8000,
        system: system,
        messages: [{ role: 'user', content: user }]
      })
    });

    const data = await response.json();

    // Surface API errors instead of passing them through as success
    if (!response.ok) {
      console.error('Anthropic API error', response.status, JSON.stringify(data));
      return res.status(502).json({
        error: 'Analysis service error',
        detail: data?.error?.message || 'Unknown error'
      });
    }

    // Warn if the model still ran out of room
    if (data?.stop_reason === 'max_tokens') {
      console.warn('Output hit max_tokens — response may be truncated');
    }

    console.log('Analysis OK', {
      stop_reason: data?.stop_reason,
      output_tokens: data?.usage?.output_tokens
    });

    return res.status(200).json(data);

  } catch (error) {
    console.error('Handler threw', error);
    return res.status(500).json({ error: 'Something went wrong' });
  }
}
