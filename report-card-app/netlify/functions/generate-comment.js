export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const { studentName, assignments, pronouns, commentLength } = await req.json()

    const length = commentLength || 3
    const pn = pronouns || 'auto'
    const pronounMap = { she: 'she/her', he: 'he/him', they: 'they/them' }
    const pronounInstruction = pn === 'auto'
      ? "Infer the most likely pronouns from the student's first name. If the name is ambiguous or could belong to any gender, use they/them."
      : `Use ${pronounMap[pn] || 'they/them'} pronouns for the student throughout.`

    const assignmentLines = assignments
      .map(a => `- "${a.title}" (mark: ${a.mark}). What the work involved: ${a.description}`)
      .join('\n')

    const prompt = `Write a report card comment about a student named ${studentName}.

DATA — the student's assignments and marks:
${assignmentLines}

A mark may be a percentage, a letter grade, or a level. They all map to the same five performance bands:
- TOP: 80-100% | A-, A, A+ | Level 4-, 4, 4+
- STRONG: 70-79% | B-, B, B+ | Level 3-, 3, 3+
- DEVELOPING: 60-69% | C-, C, C+ | Level 2-, 2, 2+
- BEGINNING: 50-59% | D-, D, D+ | Level 1-, 1, 1+
- BELOW: under 50% | F | R
Two special marks are NOT graded performance:
- "I" = Incomplete: the work was not submitted or attempted.
- "R" = Remedial: the work was attempted but understanding was not demonstrated (in the levels system, R also means below level 1).

Determine the student's overall performance from all the marks together, and set the overall tone to match.

QUALIFIERS — describe HOW the student performed on each assignment using a phrase that matches its band. Vary the wording so the comment does not sound formulaic:
- TOP: "with a high degree of effectiveness", "comprehensively", "thoroughly and with consistent accuracy", "with a solid, secure understanding", "with confidence"
- STRONG: "with considerable effectiveness", "mostly", "competently and with a clear understanding", "accurately in most areas"
- DEVELOPING: "with some effectiveness", "somewhat", "with a developing understanding", "with growing but inconsistent accuracy"
- BEGINNING: "with limited effectiveness", "with emerging understanding and frequent support needed", "inconsistently across key skills"
- BELOW: "with considerable difficulty", "with substantial support required", "with understanding not yet evident"

TONE by overall performance:
- TOP: celebrate strengths and mastery; you may add one positive stretch or enrichment idea; never imply the student is struggling.
- STRONG: affirm what is working; note at most one or two specific areas to strengthen, framed encouragingly.
- DEVELOPING: balance genuine strengths with clear, specific next steps; constructive and supportive.
- BEGINNING: be honest about the challenge but kind; name specific skills to focus on; still recognise something genuine.
- BELOW: be compassionate and honest; identify concrete focus areas; never be harsh and never label the student.
- For any Incomplete (I) assignment: state factually that the work was not submitted and achievement could not be assessed; do not invent praise and do not scold.
- For any Remedial (R) assignment: acknowledge the attempt, note that understanding was not yet demonstrated on that task, and identify the skill area to focus on.

RULES — follow every one:
- Begin immediately with the student's first name. Never write an introduction such as "Here is a comment".
- Write in the third person as an objective observer. Never use "I", "you", or "we".
- Do not use contractions (write "does not", not "doesn't").
- Keep the language natural and readable but professional — neither colloquial nor stiff.
- Refer to the actual assignments and skills described above. Do NOT state the numeric mark, letter, or level itself.
- Never contradict the student's performance level.
- ${pronounInstruction}
- Write exactly ${length} ${length === 1 ? 'sentence' : 'sentences'}.

Output only the comment text — nothing before or after it.`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 600,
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
