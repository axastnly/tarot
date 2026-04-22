exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'API key not configured' }) };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request body' }) };
  }

  const { question, cards } = body;
  if (!question || !cards) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing question or cards' }) };
  }

  const cardList = cards
    .map(c => `- ${c.position}: ${c.name}${c.reversed ? ' (reversed)' : ''}`)
    .join('\n');

  const prompt = `You are a wise, poetic, and deeply knowledgeable tarot reader steeped in the Rider-Waite tradition, Jungian symbolism, and esoteric philosophy. You speak with the gravity and warmth of someone who has sat with seekers for decades. Your language is literary and evocative — not mystical-vague, but genuinely illuminating.

The seeker asks: "${question}"

The cards drawn are:
${cardList}

Provide a full, flowing reading that:
- Interprets each card's symbolism and energy in relation to its position
- Notes the significance of any reversed cards (internalised energy, blockage, or shadow)
- Weaves the cards together as a coherent narrative arc, not a list
- Speaks directly to the question with honesty and depth
- Closes with a distilled message or invitation to reflect

Write in second person, present tense. Avoid generic platitudes. Be specific about imagery and symbolism. 280-400 words.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();

    if (data.error) {
      return { statusCode: 500, body: JSON.stringify({ error: data.error.message }) };
    }

    const text = data.content?.find(b => b.type === 'text')?.text || 'The oracle is silent.';
    return { statusCode: 200, body: JSON.stringify({ reading: text }) };

  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
