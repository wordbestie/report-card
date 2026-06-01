export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const { studentName, assignments, average } = await req.json()

    const assignmentDetails = assignments
      .map(a => `${a.title}: ${a.mark}% - ${a.description}`)
      .join('\n')

    const prompt = `You are a teacher writing a report card comment for ${studentName}.

STUDENT'S PERFORMANCE:
${assignmentDetails}
Overall average: ${average}%

Write a 2-3 sentence report card comment that:
- References the specific assignments or skills demonstrated
- Uses plain language parents understand
- Is warm, encouraging, and honest
- Identifies both strengths and areas for growth

Comment:`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }]
      })
    })

    const data = await response.json()

    if (data.error) {
      return new Response(JSON.stringify({ error: data.error.message || 'API error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const comment = data.content?.[0]?.text || 'Error generating comment'

    return new Response(JSON.stringify({ comment }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
