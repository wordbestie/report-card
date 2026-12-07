import { useState, useEffect } from 'react'
import { supabase } from './utils/supabase'
import Login from './components/login'
import Dashboard from './components/dashboard'
import Paywall from './components/paywall'

// Inaugural year: everyone who signs up gets in free.
// To bring the paywall back later, change true to false.
const FREE_INAUGURAL_YEAR = true

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [access, setAccess] = useState('checking')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )
    return () => subscription?.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) {
      setAccess('checking')
      return
    }
    let cancelled = false
    const checkAccess = async () => {
      const { data } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()
      const ok = data &&
        ['active', 'trialing', 'code'].includes(data.status) &&
        (!data.current_period_end || new Date(data.current_period_end) > new Date())
      if (!cancelled) setAccess(ok ? 'allowed' : 'blocked')
    }
    checkAccess()
    return () => { cancelled = true }
  }, [user])

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
  if (!user) return <Login />
  if (FREE_INAUGURAL_YEAR) return <Dashboard user={user} />
  if (access === 'checking') return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
  if (access === 'blocked') return <Paywall user={user} />
  return <Dashboard user={user} />
}
