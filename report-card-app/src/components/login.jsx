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
const VIDEO_SRC = '/istockphoto-1365641837-640_adpp_is.mp4'
const YT_ID = '0nGb56b3p2k'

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
  const startSignUp = () => {
    setIsSignUp(true)
    scrollToAuth()
    setTimeout(() => { if (emailRef.current) emailRef.current.focus() }, 400)
  }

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
          .lp-section { padding-left: 16px !important; padding-right: 16px !important; }
        }
      `}</style>

      <div style={{ position: 'relative', width: '100%', height: 'clamp(300px, 46vw, 520px)', overflow: 'hidden', background: TEAL_DARK }}>
        <video ref={videoRef} src={VIDEO_SRC} autoPlay muted loop playsInline preload="auto"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '140px', background: 'linear-gradient(180deg, rgba(14,95,97,0.7), rgba(14,95,97,0))' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '140px', background: 'linear-gradient(0deg, rgba(14,95,97,0.7), rgba(14,95,97,0))' }} />
        <div className="lp-topbar" style={{ position: 'absolute', top: 0, left: 0, right: 0, maxWidth: '1040px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}>
          <span className="lp-brand" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, color: '#fff' }}>Report Card Autopilot 🚀</span>
          <button className="rca-pill" onClick={scrollToAuth}
            style={{ border: '1px solid rgba(255,255,255,.8)', color: '#fff', background: 'rgba(255,255,255,.14)', padding: '8px 18px', borderRadius: '999px', cursor: 'pointer', fontWeight: 600, fo
