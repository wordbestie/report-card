const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)
const { createClient } = require('@supabase/supabase-js')
const { buildCertificatePdf, makeGiftCode } = require('./lib/certificate.cjs')

exports.handler = async (event) => {
  const sig = event.headers['stripe-signature']
  let stripeEvent
  try {
    stripeEvent = stripe.webhooks.constructEvent(event.body, sig, process.env.STRIPE_GIFT_WEBHOOK_SECRET)
  } catch (err) {
    return { statusCode: 400, body: `Webhook error: ${err.message}` }
  }

  if (stripeEvent.type !== 'checkout.session.completed') {
    return { statusCode: 200, body: 'ignored' }
  }

  const session = stripeEvent.data.object

  // Gift purchases are one-time payments. Subscriptions are handled by the other webhook.
  if (session.mode !== 'payment') {
    return { statusCode: 200, body: 'not a gift purchase' }
  }

  try {
    const buyerEmail = (session.customer_details && session.customer_details.email) || session.customer_email
    if (!buyerEmail) throw new Error('No buyer email on session')

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY); try { await supabase.from('subscribers').upsert({ email: buyerEmail, marketing_opt_in: false, source: 'gift-buyer' }, { onConflict: 'email', ignoreDuplicates: true }) } catch (_) {}

    // Mint a fresh single-use 365-day code (retry once in the unlikely event of a clash)
    let code = makeGiftCode()
    const first = await supabase.from('codes').insert({ code: code, duration_days: 365 })
    if (first.error) {
      code = makeGiftCode()
      const retry = await supabase.from('codes').insert({ code: code, duration_days: 365 })
      if (retry.error) throw new Error('Could not create gift code: ' + retry.error.message)
    }

    const pdfBuffer = await buildCertificatePdf(code)

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + process.env.RESEND_API_KEY
      },
      body: JSON.stringify({
        from: 'Report Card Autopilot <gifts@reportcardautopilot.com>',
        to: [buyerEmail],
        bcc: ['rebecca@reportcardautopilot.com'],
        subject: 'Your Report Card Autopilot gift certificate 🎁',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #2C2A27;">
            <h2 style="color: #0E5F61;">Thank you for gifting Report Card Autopilot! 🎁</h2>
            <p>Your printable gift certificate is attached — print it, pop it in a card, and you're done.</p>
            <p style="font-size: 15px;">The gift code (also printed on the certificate) is:</p>
            <p style="font-size: 26px; font-weight: bold; color: #0E5F61; letter-spacing: 2px; text-align: center; background: #EAF5F4; padding: 14px; border-radius: 8px;">${code}</p>
            <p style="font-size: 14px;">To redeem: the teacher signs up free at <a href="https://reportcardautopilot.com" style="color: #0E5F61;">reportcardautopilot.com</a> and enters the code — that unlocks a full year. The code works once, so it's theirs alone.</p>
            <p style="font-size: 13px; color: #8A847B;">Questions? Just reply, or email rebecca@reportcardautopilot.com — happy to help.</p>
          </div>
        `,
        attachments: [
          {
            filename: 'Report-Card-Autopilot-Gift-Certificate.pdf',
            content: pdfBuffer.toString('base64')
          }
        ]
      })
    })

    if (!emailRes.ok) {
      const detail = await emailRes.text()
      throw new Error('Email failed: ' + detail)
    }

    return { statusCode: 200, body: 'gift sent' }
  } catch (err) {
    console.log('Gift webhook error:', err.message)
    return { statusCode: 500, body: err.message }
  }
}
