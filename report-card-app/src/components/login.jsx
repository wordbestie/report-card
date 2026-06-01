import { useState } from 'react'
import { supabase } from '../utils/supabase'

const TEAL = '#1A8385'
const TEAL_DARK = '#0E5F61'
const SAND = '#F7F4EF'
const BORDER = '#E6E0D7'
const INK = '#2C2A27'
const MUTED = '#8A847B'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        alert('Sign up successful! Please check your email to confirm.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (error) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const tabStyle = (active) => ({
    flex: 1,
    padding: '0.6rem 0',
    textAlign: 'center',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    border: 'none',
    background: active ? 'white' : 'transparent',
    color: active ? TEAL : MUTED,
    borderRadius: '8px',
    boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
  })

  return (
    <div style={{ minHeight: '100vh', background: SAND, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
      <style>{`
        .rca-input { width: 100%; padding: 0.75rem; border: 1px solid ${BORDER}; border-radius: 8px; font-size: 14px; font-family: inherit; color: ${INK}; background: #fff; }
        .rca-input:focus { border-color: ${TEAL}; outline: none; box-shadow: 0 0 0 3px rgba(26,131,133,0.15); }
        .rca-primary:hover { filter: brightness(0.95); }
        .rca-link { background: none; border: none; color: ${TEAL}; font-weight: 600; cursor: pointer; font-size: 14px; padding: 0; font-family: inherit; }
        .rca-link:hover { text-decoration: underline; }
      `}</style>

      <div style={{ width: '100%', maxWidth: '420px', background: 'white', borderRadius: '14px', border: `1px solid ${BORDER}`, boxShadow: '0 4px 24px rgba(44,42,39,0.06)', padding: '2.25rem' }}>

        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: '24px', textAlign: 'center', color: TEAL, marginBottom: '0.35rem' }}>
          Report Card Autopilot 🚀
        </h1>
        <p style={{ textAlign: 'center', color: MUTED, fontSize: '13px', marginBottom: '1.5rem' }}>
          Mark tracking and report card comments, on autopilot.
        </p>

        <div style={{ display: 'flex', gap: '4px', background: SAND, padding: '4px', borderRadius: '10px', marginBottom: '1.5rem' }}>
          <button type="button" onClick={() => setIsSignUp(false)} style={tabStyle(!isSignUp)}>Log in</button>
          <button type="button" onClick={() => setIsSignUp(true)} style={tabStyle(isSignUp)}>Sign up</button>
        </div>

        <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: '17px', color: INK, marginBottom: '0.25rem' }}>
          {isSignUp ? 'Create your account' : 'Welcome back'}
        </h2>
        <p style={{ color: MUTED, fontSize: '13px', marginBottom: '1.25rem' }}>
          {isSignUp ? 'Set up your login to start writing comments.' : 'Log in to get back to your gradebook.'}
        </p>

        <form onSubmit={handleAuth}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, fontSize: '13px', color: INK }}>Email</label>
            <input className="rca-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, fontSize: '13px', color: INK }}>Password</label>
            <input className="rca-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>

          <button className="rca-primary" type="submit" disabled={loading}
            style={{ width: '100%', padding: '0.8rem', background: isSignUp ? TEAL_DARK : TEAL, color: 'white', border: 'none', borderRadius: '8px', cursor: loading ? 'default' : 'pointer', fontWeight: 600, fontSize: '15px', fontFamily: "'Poppins', sans-serif", opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Working…' : isSignUp ? 'Create account' : 'Log in'}
          </button>
        </form>

        {isSignUp && (
          <p style={{ textAlign: 'center', color: MUTED, fontSize: '12px', marginTop: '0.85rem' }}>
            We'll email you a confirmation link to verify your address.
          </p>
        )}

        <div style={{ textAlign: 'center', marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: `1px solid ${BORDER}`, fontSize: '14px', color: MUTED }}>
          {isSignUp ? (
            <>Already have an account? <button type="button" className="rca-link" onClick={() => setIsSignUp(false)}>Log in</button></>
          ) : (
            <>New here? <button type="button" className="rca-link" onClick={() => setIsSignUp(true)}>Create an account</button></>
          )}
        </div>
      </div>
    </div>
  )
}
