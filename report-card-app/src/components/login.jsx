import { useState, useRef, useEffect } from 'react'
import { supabase } from '../utils/supabase'

const TEAL = '#1A8385'
const TEAL_DARK = '#0E5F61'
const TEAL_TINT = '#EAF5F4'
const AMBER = '#F4A259'
const AMBER_TEXT = '#B5641E'
const LIGHT_AMBER = '#FDEBD8'
const SAND = '#F7F4EF'
const BORDER = '#E6E0D7'
const INK = '#2C2A27'
const MUTED = '#8A847B'
const STAR = '#F4B400'
const SALE_RED = '#C0392B'
const VIDEO_SRC = 'istockphoto-2219806645-640_adpp_is.mp4'
const YT_ID = '0nGb56b3p2k'
const GIFT_LINK = 'https://buy.stripe.com/6oU9AM9M35h94tIgUm08g01'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [optIn, setOptIn] = useState(false)
  const [listEmail, setListEmail] = useState('')
  const [listDone, setListDone] = useState(false)
  const authRef = useRef(null)
  const emailRef = useRef(null)
  const videoRef = useRef(null)
  const demoRef = useRef(null)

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
        try { await supabase.from('subscribers').upsert({ email, marketing_opt_in: optIn, source: 'signup' }, { onConflict: 'email', ignoreDuplicates: true }) } catch (_) {}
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

  const joinList = async (e) => {
    e.preventDefault()
    if (!listEmail) return
    try { await supabase.from('subscribers').upsert({ email: listEmail, marketing_opt_in: true, source: 'newsletter' }, { onConflict: 'email', ignoreDuplicates: true }) } catch (_) {}
    setListDone(true)
  }

  const scrollToAuth = () => { if (authRef.current) authRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }) }
  const scrollToDemo = () => { if (demoRef.current) demoRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

  const accent = isSignUp ? AMBER : TEAL
  const accentText = isSignUp ? AMBER_TEXT : TEAL

  const Check = ({ lead, children }) => (
    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '14px', fontSize: '16px', lineHeight: 1.55 }}>
      <span style={{ color: TEAL, fontWeight: 700, marginRight: '8px', flexShrink: 0 }}>✓</span>
      <span style={{ flex: 1 }}>
        {lead && <span style={{ color: TEAL_DARK, fontWeight: 600 }}>{lead} — </span>}
        <span style={{ color: INK }}>{children}</span>
      </span>
    </div>
  )

  const tabStyle = (active) => ({
    flex: 1, padding: '0.55rem 0', textAlign: 'center', fontSize: '14px', fontWeight: 600,
    border: 'none', background: active ? '#fff' : 'transparent', color: active ? accentText : MUTED,
    borderRadius: '8px', boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none', cursor: 'pointer', fontFamily: 'inherit'
  })

  const inputStyle = { width: '100%', padding: '.7rem', border: `1px solid ${BORDER}`, borderRadius: '8px', fontSize: '14px', fontFamily: 'inherit', color: INK, background: '#fff', boxSizing: 'border-box' }
  const cardStyle = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column' }
  const pillStyle = { border: '1px solid rgba(255,255,255,.8)', color: '#fff', background: 'rgba(255,255,255,.14)', padding: '8px 18px', borderRadius: '999px', cursor: 'pointer', fontWeight: 600, fontSize: '14px', fontFamily: 'inherit', whiteSpace: 'nowrap' }

  return (
    <div style={{ background: SAND, color: INK }}>
      <style>{`
        .rca-inp:focus { border-color:${TEAL}; outline:none; box-shadow:0 0 0 3px rgba(26,131,133,.15); }
        .rca-cta:hover { filter:brightness(.96); }
        .rca-primary:hover { filter:brightness(.95); }
        .rca-pill:hover { background:rgba(255,255,255,.24); }
        .rca-a:hover { text-decoration:underline; }
        .lp-brand { font-size: clamp(18px, 5vw, 26px); }
        @media (max-width: 600px) {
          .lp-topbar { padding: 12px 16px !important; }
          .lp-section { padding-left: 16px !important; padding-right: 16px !important; } .desktop-br { display: none; }
        }
      `}</style>

      <div style={{ position: 'relative', width: '100%', height: 'clamp(300px, 46vw, 520px)', overflow: 'hidden', background: TEAL_DARK }}>
        <video ref={videoRef} src={VIDEO_SRC} autoPlay muted loop playsInline preload="auto"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(14,95,97,0.25)' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '140px', background: 'linear-gradient(180deg, rgba(14,95,97,0.7), rgba(14,95,97,0))' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '140px', background: 'linear-gradient(0deg, rgba(14,95,97,0.7), rgba(14,95,97,0))' }} />
        <div className="lp-topbar" style={{ position: 'absolute', top: 0, left: 0, right: 0, maxWidth: '1040px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}>
          <span className="lp-brand" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, color: '#fff' }}>Report Card Autopilot 🚀</span>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button className="rca-pill" onClick={scrollToDemo} style={pillStyle}>View demo</button>
            <button className="rca-pill" onClick={scrollToAuth} style={pillStyle}>
              Log in <span style={{ color: 'rgba(255,255,255,.65)', margin: '0 7px' }}>•</span> Sign up
            </button>
          </div>
        </div>
        <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, transform: 'translateY(-50%)', padding: '0 24px', textAlign: 'center' }}>
          <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 'clamp(28px,6vw,52px)', lineHeight: 1.15, color: '#fff', textShadow: '0 2px 14px rgba(0,0,0,.4)', margin: 0 }}>Stop dreading your report cards.</h2>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 16px' }}>
          <div style={{ fontSize: '24px', letterSpacing: '4px', color: STAR }}>★ ★ ★ ★ ★</div>
          <div style={{ marginTop: '8px', color: '#fff', fontSize: '15px', fontWeight: 600, textAlign: 'center' }}>Teacher designed. Teacher tested. Teacher approved.</div>
        </div>
      </div>

      <div className="lp-section" style={{ maxWidth: '780px', margin: '0 auto', padding: '48px 20px 8px', textAlign: 'center' }}>
        <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 'clamp(24px,5vw,32px)', lineHeight: 1.25, marginBottom: '48px' }}>Reports ready AUTOMATICALLY…&nbsp;WITHOUT sacrificing quality or custom tailoring.</h2>
        <p style={{ fontSize: '17px', lineHeight: 1.7, color: INK, marginBottom: '40px', background: TEAL_TINT, border: '1px solid #BFDCDB', borderRadius: '14px', padding: '22px 26px' }}>Report card season has always been an added stress for teachers—until now. <br className="desktop-br" /><br className="desktop-br" /><strong>Report Card Autopilot</strong> 🚀 keeps track of a teacher's marking and aggregates the<br className="desktop-br" />data to produce an overall mark and comment. The program takes what the<br className="desktop-br" />teacher inputs and describes it in language appropriate for the report card,<br className="desktop-br" />saving the teacher hours—if not days—of work.</p>
        <div style={{ maxWidth: '580px', margin: '0 auto', textAlign: 'left' }}>
          <Check lead="Zero learning curve">it looks like the gradebook teachers already use</Check>
          <Check lead="Barely any setup">add a class, marks and assignments, AND THAT'S IT</Check>
          <Check lead="Minutes, not weekends">comments automatically load based on the marks and assignments inputted</Check>
          <Check lead="Fully customized">sensible comments in everyday language, tailored to each student, the assignments and their achievements</Check>
          <Check lead="Marks your way">letter grades, levels or percentages, with unlimited classes and students</Check>
          <Check lead="Easy export">copy comments one by one, or download as CSV or PDF</Check>
        </div>
      </div>

      <div style={{ background: TEAL_TINT, borderTop: `1px solid ${BORDER}`, borderBottom: `1px solid ${BORDER}`, marginTop: '40px' }}>
        <div className="lp-section" style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px', display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'stretch', justifyContent: 'center' }}>

          <div style={{ ...cardStyle, flex: '1 1 300px', background: LIGHT_AMBER }}>
            <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1.5px', color: AMBER_TEXT, marginBottom: '8px' }}>GIVE A GIFT</div>
            <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: '22px', marginBottom: '10px' }}>Know a wonderful teacher? 🎁</h3>
            <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: '34px', marginBottom: '2px' }}>
              <span style={{ color: INK, textDecoration: 'line-through', textDecorationColor: SALE_RED, textDecorationThickness: '3px', fontSize: '22px', fontWeight: 600, marginRight: '8px' }}>$47</span>
              <span style={{ color: SALE_RED }}>$29</span>
              <span style={{ fontSize: '15px', color: MUTED, fontWeight: 600 }}> CAD for one full year</span>
            </div>
            <div style={{ fontSize: '12px', color: MUTED, marginBottom: '16px' }}>One-time payment — not a subscription</div>
            <Check>A printable gift certificate with a unique code<span style={{ whiteSpace: 'nowrap' }}> will be </span>emailed to you within minutes</Check>
            <Check>The teacher redeems it free — the perfect <span style={{ whiteSpace: 'nowrap' }}>end-of-year</span> thank-you</Check>
            <Check>No account needed to buy</Check>
            <a className="rca-cta" href={GIFT_LINK} target="_blank" rel="noreferrer"
              style={{ marginTop: 'auto', marginBottom: '20px', display: 'block', textAlign: 'center', width: '100%', padding: '0.85rem', background: AMBER, color: INK, borderRadius: '10px', fontWeight: 600, fontSize: '15px', fontFamily: "'Poppins', sans-serif", textDecoration: 'none', boxSizing: 'border-box' }}>
              Gift a year — $29 CAD 🎁
            </a>
          </div>

          <div ref={authRef} style={{ ...cardStyle, flex: '1 1 320px', maxWidth: '380px', boxShadow: '0 4px 24px rgba(44,42,39,.06)', padding: '22px', background: isSignUp ? LIGHT_AMBER : '#fff' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1.5px', color: TEAL_DARK, textAlign: 'center', marginBottom: '8px' }}>FOR TEACHERS</div>
            <div style={{ textAlign: 'center', marginBottom: '14px' }}>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: '30px' }}>
                <span style={{ color: INK, textDecoration: 'line-through', textDecorationColor: SALE_RED, textDecorationThickness: '3px', fontSize: '19px', fontWeight: 600, marginRight: '8px' }}>$47</span>
                <span style={{ color: SALE_RED }}>$29</span>
                <span style={{ fontSize: '15px', color: MUTED, fontWeight: 600 }}> CAD/year</span>
              </div>
              <div style={{ fontSize: '12px', color: SALE_RED, fontWeight: 600, marginTop: '2px', marginBottom: '8px' }}>Founding teacher price — locked in for your first year</div>
              <div style={{ fontSize: '12px', color: MUTED }}>30-day free trial · 1 yr auto-renewing subscription <br />· Cancel anytime ·</div>
            </div>
            <div style={{ display: 'flex', gap: '4px', background: SAND, padding: '4px', borderRadius: '10px', marginBottom: '18px' }}>
              <button type="button" onClick={() => setIsSignUp(false)} style={tabStyle(!isSignUp)}>Log in</button>
              <button type="button" onClick={() => setIsSignUp(true)} style={tabStyle(isSignUp)}>Sign up</button>
            </div>
            <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: '17px', marginBottom: '4px' }}>{isSignUp ? 'Create your account' : 'Welcome back'}</h3>
            {isSignUp && <p style={{ color: MUTED, fontSize: '12px', marginBottom: '14px' }}>We'll email you a confirmation link to verify your address.</p>}
            <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', flex: 1, marginTop: isSignUp ? 0 : '10px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 600, fontSize: '13px' }}>Email</label>
              <input ref={emailRef} className="rca-inp" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ ...inputStyle, marginBottom: '14px' }} />
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 600, fontSize: '13px' }}>Password</label>
              <input className="rca-inp" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ ...inputStyle, marginBottom: '14px' }} />
              {isSignUp && (
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13px', color: MUTED, marginBottom: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} style={{ marginTop: '3px' }} />
                  <span>Email me tips, product updates and the occasional discount.</span>
                </label>
              )}
              <button className="rca-primary" type="submit" disabled={loading}
                style={{ marginTop: 'auto', width: '100%', padding: '.85rem', background: accent, color: isSignUp ? INK : '#fff', border: 'none', borderRadius: '8px', cursor: loading ? 'default' : 'pointer', fontWeight: 600, fontSize: '15px', fontFamily: "'Poppins', sans-serif", opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Working…' : isSignUp ? 'Create account' : 'Log in'}
              </button>
            </form>
            <p style={{ fontSize: '11px', color: MUTED, textAlign: 'center', marginTop: '10px', marginBottom: 0 }}>Secure login. Your data stays private.</p>
          </div>

        </div>
      </div>

      <div ref={demoRef} className="lp-section" style={{ maxWidth: '900px', margin: '0 auto', padding: '44px 20px' }}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 'clamp(22px,4vw,28px)', marginBottom: '20px' }}>See how it works</h2>
        </div>
        <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: '14px', overflow: 'hidden', border: `1px solid ${BORDER}`, background: '#000' }}>
          <iframe
            src={`https://www.youtube.com/embed/${YT_ID}`}
            title="Report Card Autopilot demo"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
          />
        </div>
      </div>

      <div style={{ background: TEAL_DARK }}>
        <div className="lp-section" style={{ maxWidth: '700px', margin: '0 auto', padding: '44px 20px', textAlign: 'center', color: '#fff' }}>
          <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 'clamp(22px,4vw,28px)', marginBottom: '8px' }}>Join the list</h2>
          <p style={{ color: 'rgba(255,255,255,.85)', fontSize: '16px', lineHeight: 1.6, marginBottom: '20px' }}>Get launch discounts and first looks at new tools that make teachers' lives easier.</p>
          {listDone ? (
            <div style={{ fontSize: '16px', fontWeight: 600 }}>You're on the list! 🎉</div>
          ) : (
            <form onSubmit={joinList} style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <input type="email" required value={listEmail} onChange={(e) => setListEmail(e.target.value)} placeholder="you@school.ca"
                style={{ flex: '1 1 240px', maxWidth: '320px', padding: '.8rem', border: 'none', borderRadius: '8px', fontSize: '15px', fontFamily: 'inherit', color: INK }} />
              <button type="submit" className="rca-cta"
                style={{ padding: '.8rem 1.6rem', background: AMBER, color: INK, border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '15px', fontFamily: "'Poppins', sans-serif" }}>
                Join
              </button>
            </form>
          )}
          <div style={{ marginTop: '12px', fontSize: '12px', color: 'rgba(255,255,255,.6)' }}>No spam. Unsubscribe anytime.</div>
        </div>
      </div>

      <div style={{ background: '#fff', borderTop: `1px solid ${BORDER}` }}>
        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '28px 20px', textAlign: 'center' }}>
          <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: '16px', color: INK, marginBottom: '8px' }}>Contact us!</div>
          <div style={{ fontSize: '14px', color: MUTED, lineHeight: 1.8 }}>
            Email <a className="rca-a" href="mailto:rebecca@reportcardautopilot.com" style={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>rebecca@reportcardautopilot.com</a><br />
            Instagram <a className="rca-a" href="https://instagram.com/reportcardautopilot" target="_blank" rel="noreferrer" style={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>@reportcardautopilot</a>
          </div>
          <div style={{ marginTop: '14px', fontSize: '13px' }}>
            <a className="rca-a" href="/privacy.html" style={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>Privacy Policy</a>
            <span style={{ color: MUTED, margin: '0 8px' }}>·</span>
            <a className="rca-a" href="/faq.html" style={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>FAQ</a>
          </div>
          <div style={{ marginTop: '14px', fontSize: '12px', color: MUTED }}>Report Card Autopilot 🚀 — mark tracking and report card comments, on autopilot.</div>
        </div>
      </div>

    </div>
  )
}
