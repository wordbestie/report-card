import { useState, useRef, useEffect } from 'react'
import { supabase } from '../utils/supabase'

const TEAL = '#1A8385'
const TEAL_DARK = '#0E5F61'
const AMBER = '#F4A259'
const SAND = '#F7F4EF'
const BORDER = '#E6E0D7'
const INK = '#2C2A27'
const MUTED = '#8A847B'
const STAR = '#F4B400'
const VIDEO_SRC = '/istockphoto-1365641837-640_adpp_is.mp4'
const DEMO_SRC = ''  // once your walkthrough is uploaded to /public, set this to '/your-demo.mp4'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const authRef = useRef(null)
  const videoRef = useRef(null)

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = true
      const p = videoRef.current.play()
      if (p && p.catch) p.catch(() => {})
    }
  }, [])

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

  const scrollToAuth = () => { if (authRef.current) authRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }) }

  const Check = ({ lead, children }) => (
    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '11px' }}>
      <span style={{ color: TEAL, fontWeight: 700, fontSize: '15px', lineHeight: 1.5, marginRight: '10px' }}>✓</span>
      {lead ? (
        <>
          <span style={{ color: TEAL_DARK, fontWeight: 600, fontSize: '15px', lineHeight: 1.5, whiteSpace: 'nowrap', marginRight: '6px' }}>{lead}</span>
          <span style={{ color: INK, fontSize: '15px', lineHeight: 1.5, marginRight: '6px' }}>—</span>
          <span style={{ color: INK, fontSize: '15px', lineHeight: 1.5, flex: 1 }}>{children}</span>
        </>
      ) : (
        <span style={{ color: INK, fontSize: '15px', lineHeight: 1.5 }}>{children}</span>
      )}
    </div>
  )

  const tabStyle = (active) => ({
    flex: 1, padding: '0.55rem 0', textAlign: 'center', fontSize: '14px', fontWeight: 600,
    border: 'none', background: active ? '#fff' : 'transparent', color: active ? TEAL : MUTED,
    borderRadius: '8px', boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none', cursor: 'pointer', fontFamily: 'inherit'
  })

  const linkStyle = { background: 'none', border: 'none', color: TEAL, fontWeight: 600, cursor: 'pointer', fontSize: '14px', padding: 0, fontFamily: 'inherit' }
  const inputStyle = { width: '100%', padding: '.7rem', border: `1px solid ${BORDER}`, borderRadius: '8px', fontSize: '14px', fontFamily: 'inherit', color: INK, background: '#fff', boxSizing: 'border-box' }

  return (
    <div style={{ minHeight: '100vh', background: SAND, color: INK }}>
      <style>{`
        .rca-inp:focus { border-color:${TEAL}; outline:none; box-shadow:0 0 0 3px rgba(26,131,133,.15); }
        .rca-cta:hover { filter:brightness(.96); }
        .rca-primary:hover { filter:brightness(.95); }
        .rca-pill:hover { background:rgba(255,255,255,.24); }
        .rca-link:hover { text-decoration:underline; }
      `}</style>

      <div style={{ maxWidth: '960px', margin: '0 auto', padding: '22px 18px' }}>

        <div style={{ position: 'relative', aspectRatio: '16 / 9', width: '100%', borderRadius: '16px', overflow: 'hidden', background: TEAL_DARK }}>
          <video ref={videoRef} src={VIDEO_SRC} autoPlay muted loop playsInline preload="auto"
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(14,95,97,0.5)' }} />
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 18px' }}>
            <span style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: '18px', color: '#fff' }}>Report Card Autopilot 🚀</span>
            <button className="rca-pill" onClick={scrollToAuth}
              style={{ border: '1px solid rgba(255,255,255,.8)', color: '#fff', background: 'rgba(255,255,255,.14)', padding: '7px 16px', borderRadius: '999px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', fontFamily: 'inherit' }}>
              Log in <span style={{ color: 'rgba(255,255,255,.65)', margin: '0 7px' }}>•</span> Sign up
            </button>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: '20px', letterSpacing: '3px', color: STAR }}>★ ★ ★ ★ ★</div>
            <div style={{ marginTop: '6px', color: 'rgba(255,255,255,.92)', fontSize: '13px', fontWeight: 600 }}>Five-star simple.</div>
          </div>
        </div>

        <div style={{ maxWidth: '660px', margin: '38px auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 'clamp(22px,4vw,30px)', lineHeight: 1.2, marginBottom: '12px' }}>Stop dreading your report cards.</h2>
          <p style={{ fontSize: '16px', lineHeight: 1.6, color: MUTED, marginBottom: '32px' }}>Get them done way faster WITHOUT sacrificing quality or custom tailoring.</p>
          <div style={{ maxWidth: '560px', margin: '0 auto', textAlign: 'left' }}>
            <Check lead="Zero learning curve">it looks like the gradebook you already use</Check>
            <Check lead="Barely any setup">add a class, some marks and THAT'S IT</Check>
            <Check lead="Minutes, not weekends">comments automatically load based on the marks/assignments you input</Check>
            <Check lead="Fully customized">sensible comments in everyday language tailored to the student, the assignments and their achievements</Check>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'stretch', marginBottom: '40px' }}>
          <div style={{ flex: '1 1 300px', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '16px', padding: '24px' }}>
            <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: '42px', marginBottom: '16px' }}>$47<span style={{ fontSize: '18px', color: MUTED, fontWeight: 600 }}>/year</span></div>
            <Check>Unlimited classes and students</Check>
            <Check>Fully generated comments that adapt as new marks are added</Check>
            <Check>Works for letter grades, levels or percentages</Check>
            <Check>Copy, CSV and PDF export</Check>
            <button className="rca-cta" onClick={() => { setIsSignUp(true); scrollToAuth() }}
              style={{ marginTop: '8px', width: '100%', padding: '0.8rem', background: AMBER, color: INK, border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 600, fontSize: '15px', fontFamily: "'Poppins', sans-serif" }}>
              Get started
            </button>
          </div>

          <div ref={authRef} style={{ flex: '1 1 320px', maxWidth: '380px', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '16px', boxShadow: '0 4px 24px rgba(44,42,39,.06)', padding: '22px' }}>
            <div style={{ display: 'flex', gap: '4px', background: SAND, padding: '4px', borderRadius: '10px', marginBottom: '18px' }}>
              <button type="button" onClick={() => setIsSignUp(false)} style={tabStyle(!isSignUp)}>Log in</button>
              <button type="button" onClick={() => setIsSignUp(true)} style={tabStyle(isSignUp)}>Sign up</button>
            </div>
            <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: '17px', marginBottom: isSignUp ? '4px' : '14px' }}>{isSignUp ? 'Create your account' : 'Welcome back'}</h3>
            {isSignUp && <p style={{ color: MUTED, fontSize: '13px', marginBottom: '16px' }}>Set up your login to start writing comments.</p>}
            <form onSubmit={handleAuth}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 600, fontSize: '13px' }}>Email</label>
              <input className="rca-inp" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ ...inputStyle, marginBottom: '14px' }} />
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 600, fontSize: '13px' }}>Password</label>
              <input className="rca-inp" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ ...inputStyle, marginBottom: '16px' }} />
              <button className="rca-primary" type="submit" disabled={loading}
                style={{ width: '100%', padding: '.75rem', background: isSignUp ? TEAL_DARK : TEAL, color: '#fff', border: 'none', borderRadius: '8px', cursor: loading ? 'default' : 'pointer', fontWeight: 600, fontSize: '15px', fontFamily: "'Poppins', sans-serif", opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Working…' : isSignUp ? 'Create account' : 'Log in'}
              </button>
            </form>
            {isSignUp && <p style={{ textAlign: 'center', color: MUTED, fontSize: '12px', marginTop: '12px' }}>We'll email you a confirmation link to verify your address.</p>}
            <div style={{ textAlign: 'center', marginTop: '16px', paddingTop: '16px', borderTop: `1px solid ${BORDER}`, fontSize: '14px', color: MUTED }}>
              {isSignUp ? (
                <>Already have an account? <button type="button" className="rca-link" onClick={() => setIsSignUp(false)} style={linkStyle}>Log in</button></>
              ) : (
                <>New here? <button type="button" className="rca-link" onClick={() => setIsSignUp(true)} style={linkStyle}>Create an account</button></>
              )}
            </div>
          </div>
        </div>

        <div style={{ maxWidth: '760px', margin: '0 auto 44px', textAlign: 'center' }}>
          <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 'clamp(20px,4vw,26px)', marginBottom: '6px' }}>View demo</h2>
          <p style={{ color: MUTED, fontSize: '15px', marginBottom: '20px' }}>Watch a quick walkthrough of how it works.</p>
          {DEMO_SRC ? (
            <video src={DEMO_SRC} controls playsInline preload="metadata"
              style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: '14px', border: `1px solid ${BORDER}`, background: '#000', display: 'block' }} />
          ) : (
            <div style={{ aspectRatio: '16 / 9', width: '100%', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '14px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: TEAL_DARK }}>
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#fff', border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', color: TEAL, boxShadow: '0 2px 10px rgba(44,42,39,.1)' }}>▶</div>
              <div style={{ marginTop: '12px', fontWeight: 600 }}>Walkthrough coming soon</div>
              <div style={{ fontSize: '13px', color: MUTED }}>Your demo video will play here.</div>
            </div>
          )}
        </div>

        <div style={{ textAlign: 'center', color: MUTED, fontSize: '13px', paddingBottom: '24px' }}>
          Report Card Autopilot 🚀 — mark tracking and report card comments, on autopilot.
        </div>

      </div>
    </div>
  )
}
