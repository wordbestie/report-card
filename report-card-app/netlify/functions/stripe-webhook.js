const Stripe = require('stripe')
const { createClient } = require('@supabase/supabase-js')

exports.handler = async (event) => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

  let stripeEvent
  try {
    stripeEvent = stripe.webhooks.constructEvent(
      event.body,
      event.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET
    )
  } catch (err) {
    return { statusCode: 400, body: `Webhook signature verification failed: ${err.message}` }
  }

  try {
    const obj = stripeEvent.data.object

    if (stripeEvent.type === 'checkout.session.completed') {
      const userId = obj.metadata && obj.metadata.supabase_user_id
      if (userId) {
        await supabase.from('subscriptions').upsert({
          user_id: userId,
          stripe_customer_id: obj.customer,
          stripe_subscription_id: obj.subscription,
          status: 'trialing',
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' })
      }
    }

    if (stripeEvent.type === 'customer.subscription.updated' || stripeEvent.type === 'customer.subscription.deleted') {
      const userId = obj.metadata && obj.metadata.supabase_user_id
      if (userId) {
        await supabase.from('subscriptions').upsert({
          user_id: userId,
          stripe_customer_id: obj.customer,
          stripe_subscription_id: obj.id,
          status: obj.status,
          current_period_end: obj.current_period_end ? new Date(obj.current_period_end * 1000).toISOString() : null,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' })
      }
    }

    return { statusCode: 200, body: JSON.stringify({ received: true }) }
  } catch (err) {
    return { statusCode: 500, body: `Webhook handler error: ${err.message}` }
  }
}
