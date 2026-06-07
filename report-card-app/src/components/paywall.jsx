import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabase'

const TEAL_DARK = '#0E5F61'
const AMBER = '#F4A259'
const AMBER_TEXT = '#B5641E'
const SAND = '#FAF7F2'
const SALE_RED = '#C0392B'

export default function Paywall({ user }) {
  const [working, setWorking] = useState(false)
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [finalizing, setFinalizing] = useState(window.location.search.includes('checkout=success'))

  useEffect(() => {
    if (!finalizing) return
    let tries = 0
    const timer = setInterval(async () => {
      tries += 1
      const { data } = await supabase
        .from('subscriptions').select('*').eq('user_id', user.id).maybeSingle()
      const ok = data && ['active', 'trialing', 'code'].includes(data.status) &&
        (!data.current_period_end || new Date(data.current_period_end) > new Date())
      if (ok) {
        clearInterval(timer)
        window.location.replace('/')
      } else if (tries > 20) {
        clearInterval(timer)
        setFinalizing(false)
        setMessage('Payment received! Give it a minute, then refresh this page.')
      }
    }, 3000)
    return () => clearInterval(timer)
  }, [finalizing])

  const startTrial = async () => {
    setWorking(true)
    setMessage('')
    try {
      const res = await fetch('/.netlify/functions/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, email: user.email })
      })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        setMessage(data.error || 'Something went wrong. Please try again.')
        setWorking(false)
      }
    } catch (err) {
      setMessage('Something went wrong. Please try again.')
      setWorking(false)
    }
  }

  const redeemCode = async (e) => {
    e.preventDefault()
    if (!code.trim()) return
    setWorking(true)
    setMessage('')
    try {
      const res = await fetch('/.netlify/functions/redeem-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, code: code.trim() })
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        window.location.replace('/')
      } else {
        setMessage(data.error || 'That code did not work. Please try again.')
        setWorking(false)
      }
    } catch (err) {
      setMessage('Something went wrong. Please try again.')
      setWorking(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: SAND, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "'Inter', -apple-system, sans-serif" }}>
      <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', padding: '36px 32px', maxWidth: '440px', width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '2px', color: TEAL_DARK, marginBottom: '6px' }}>
          REPORT CARD AUTOPILOT 🚀
        </div>
        <h1 style={{ fontSize: '26px', color: '#2C2A27', margin: '10px 0 6px' }}>You're almost in!</h1>
        <p style={{ fontSize: '14px', color: '#6b665e', marginBottom: '24px' }}>
          Choose how you'd like to start.
        </p>

        {finalizing && (
          <div style={{ background: '#E8F4F4', color: TEAL_DARK, borderRadius: '8px', padding: '12px', fontSize: '14px', marginBottom: '16px' }}>
            Finalizing your subscription... hang tight!
          </div>
        )}

        <div style={{ fontWeight: 800 }}>
          <span style={{ color: '#2C2A27', textDecoration: 'line-through', textDecorationColor: SALE_RED, textDecorationThickness: '3px', fontSize: '24px', fontWeight: 600, marginRight: '10px' }}>$47</span>
          <span style={{ fontSize: '40px', color: SALE_RED }}>$29</span>
          <span style={{ fontSize: '16px', fontWeight: 500, color: '#8A847B' }}> CAD/year</span>
        </div>
        <button
          onClick={startTrial}
          disabled={working}
          style={{ width: '100%', marginTop: '14px', padding: '14px', background: AMBER, color: '#3D2A12', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 700, cursor: 'pointer' }}
        >
          {working ? 'One moment...' : 'Start my 30-day free trial 🚀'}
        </button>
        <p style={{ fontSize: '12px', color: '#8A847B', marginTop: '10px' }}>
          You won't be charged until your free trial ends. Cancel anytime.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '24px 0' }}>
          <div style={{ flex: 1, height: '1px', background: '#E6E0D7' }}></div>
          <span style={{ fontSize: '12px', color: '#8A847B' }}>OR</span>
          <div style={{ flex: 1, height: '1px', background: '#E6E0D7' }}></div>
        </div>

        <form onSubmit={redeemCode}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#2C2A27', marginBottom: '8px' }}>
            Have a gift or trial code? 🎁
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter your code"
              style={{ flex: 1, padding: '12px', border: '1px solid #E6E0D7', borderRadius: '8px', fontSize: '14px', textTransform: 'uppercase' }}
            />
            <button
              type="submit"
              disabled={working}
              style={{ padding: '12px 18px', background: TEAL_DARK, color: 'white', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
            >
              Redeem
            </button>
          </div>
        </form>

        {message && (
          <p style={{ fontSize: '13px', color: AMBER_TEXT, marginTop: '14px' }}>{message}</p>
        )}

        <button
          onClick={() => supabase.auth.signOut()}
          style={{ marginTop: '26px', background: 'none', border: 'none', color: '#8A847B', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
