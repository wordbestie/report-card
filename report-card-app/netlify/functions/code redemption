const { createClient } = require('@supabase/supabase-js')

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) }
  }
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
    const { userId, code } = JSON.parse(event.body)
    if (!userId || !code) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing information.' }) }
    }

    const cleaned = code.trim().toUpperCase()
    const { data: row } = await supabase.from('codes').select('*').eq('code', cleaned).maybeSingle()

    if (!row) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Code not found. Check the spelling and try again.' }) }
    }
    if (!row.active || row.uses >= row.max_uses) {
      return { statusCode: 400, body: JSON.stringify({ error: 'This code has already been used or is no longer active.' }) }
    }

    const expires = new Date(Date.now() + row.duration_days * 24 * 60 * 60 * 1000).toISOString()
    const { error: subError } = await supabase.from('subscriptions').upsert({
      user_id: userId,
      status: 'code',
      current_period_end: expires,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' })
    if (subError) {
      return { statusCode: 500, body: JSON.stringify({ error: subError.message }) }
    }

    await supabase.from('codes').update({ uses: row.uses + 1 }).eq('code', cleaned)

    return { statusCode: 200, body: JSON.stringify({ ok: true, days: row.duration_days }) }
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) }
  }
}
