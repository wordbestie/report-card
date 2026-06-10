import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabase'
import Spreadsheet from './spreadsheet'

const TEAL = '#1A8385'
const TEAL_DARK = '#0E5F61'
const TEAL_TINT = '#EAF5F4'
const SAND = '#F7F4EF'
const BORDER = '#E6E0D7'
const INK = '#2C2A27'
const MUTED = '#8A847B'

export default function Dashboard({ user }) {
  const [classes, setClasses] = useState([])
  const [activeClass, setActiveClass] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadClasses() }, [user])

  const loadClasses = async () => {
    try {
      const { data, error } = await supabase
        .from('classes').select('*').eq('user_id', user.id).order('created_at')
      if (error) throw error
      setClasses(data || [])
      if (data?.length > 0) setActiveClass(data[0].id)
    } catch (error) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const createNewClass = async () => {
    const name = prompt('Class name (e.g., "Period 1 - Grade 5 Math"):')
    if (!name) return
    const gradeChoice = prompt(
      'How are marks recorded in this class?\n\nType 1 for Percentages (e.g., 85)\nType 2 for Letters (e.g., A-, B+)\nType 3 for Levels (e.g., 4-, 3+)',
      '1'
    )
    const gradingMap = { '1': 'percentage', '2': 'letter', '3': 'level' }
    const grading_system = gradingMap[(gradeChoice || '1').trim()] || 'percentage'
    const lengthInput = prompt('How many sentences should each comment be? (2 to 8)', '3')
    let comment_length = parseInt(lengthInput, 10)
    if (isNaN(comment_length)) comment_length = 3
    comment_length = Math.max(2, Math.min(8, comment_length))
    try {
      const { data, error } = await supabase
        .from('classes').insert([{ user_id: user.id, name, grading_system, comment_length }]).select()
      if (error) throw error
      setClasses([...classes, data[0]])
      setActiveClass(data[0].id)
    } catch (error) {
      alert(error.message)
    }
  }

  const duplicateClass = async (classId) => {
    const classItem = classes.find(c => c.id === classId)
    const newName = prompt('New class name:', classItem.name + ' (Copy)')
    if (!newName) return
    try {
      const { data: newClass, error: createError } = await supabase
        .from('classes').insert([{
          user_id: user.id, name: newName,
          grading_system: classItem.grading_system, comment_length: classItem.comment_length
        }]).select()
      if (createError) throw createError
      const { data: students, error: studentError } = await supabase
        .from('students').select('name, pronouns').eq('class_id', classId)
      if (studentError) throw studentError
      if (students?.length > 0) {
        const newStudents = students.map(s => ({ name: s.name, pronouns: s.pronouns, class_id: newClass[0].id }))
        const { error: insertError } = await supabase.from('students').insert(newStudents)
        if (insertError) throw insertError
      }
      setClasses([...classes, newClass[0]])
      setActiveClass(newClass[0].id)
    } catch (error) {
      alert(error.message)
    }
  }

  const renameClass = async (classId) => {
    const classItem = classes.find(c => c.id === classId)
    const newName = prompt('New class name:', classItem.name)
    if (!newName || newName === classItem.name) return
    try {
      const { error } = await supabase.from('classes').update({ name: newName }).eq('id', classId)
      if (error) throw error
      setClasses(classes.map(c => c.id === classId ? { ...c, name: newName } : c))
    } catch (error) {
      alert(error.message)
    }
  }

  const deleteClass = async (classId, e) => {
    if (e) e.stopPropagation()
    const classItem = classes.find(c => c.id === classId)
    if (!confirm(`Delete "${classItem?.name}"?\n\nThis permanently removes the class and any students, marks and comments in it. This cannot be undone.`)) return
    try {
      const { data: assigns } = await supabase.from('assignments').select('id').eq('class_id', classId)
      const assignmentIds = (assigns || []).map(a => a.id)
      await supabase.from('comments').delete().eq('class_id', classId)
      if (assignmentIds.length) await supabase.from('marks').delete().in('assignment_id', assignmentIds)
      await supabase.from('assignments').delete().eq('class_id', classId)
      await supabase.from('students').delete().eq('class_id', classId)
      const { error } = await supabase.from('classes').delete().eq('id', classId)
      if (error) throw error
      const remaining = classes.filter(c => c.id !== classId)
      setClasses(remaining)
      if (activeClass === classId) setActiveClass(remaining[0]?.id || null)
    } catch (error) {
      alert(error.message)
    }
  }

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: MUTED }}>Loading classes...</div>

  return (
    <div style={{ minHeight: '100vh', background: SAND }}>
      <style>{`
        .rca-tab:hover { border-color: ${TEAL}; }
        .rca-mini:hover { background: ${SAND}; }
        .rca-primary:hover { filter: brightness(0.95); }
        .rca-signout:hover { background: ${SAND}; }
        .rca-del:hover { color:#B00020; border-color:#B00020; }
      `}</style>

      <div style={{ background: 'white', padding: '1rem 1.25rem', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <img src="/reportcard-autopilot-logo-dark.png" alt="Report Card Autopilot" style={{ height: 'clamp(44px, 9vw, 80px)', width: 'auto', display: 'block' }} />
        <button className="rca-signout"
          onClick={() => supabase.auth.signOut()}
          style={{ padding: '0.5rem 1rem', background: 'white', border: `1px solid ${BORDER}`, borderRadius: '8px', cursor: 'pointer', color: INK, fontSize: '14px', fontFamily: 'inherit' }}>
          Sign out
        </button>
      </div>

      <div style={{ padding: '0.85rem 1.25rem', background: 'white', borderBottom: `1px solid ${BORDER}`, display: 'flex', gap: '0.75rem', overflowX: 'auto', alignItems: 'flex-start' }}>
        {classes.map(cls => {
          const active = activeClass === cls.id
          return (
            <div key={cls.id} style={{ position: 'relative', alignSelf: 'stretch' }}>
              <button type="button" className="rca-del" onClick={(e) => deleteClass(cls.id, e)} title="Delete this class"
                style={{ position: 'absolute', top: '4px', right: '5px', width: '18px', height: '18px', borderRadius: '50%', border: `1px solid ${BORDER}`, background: '#fff', color: MUTED, cursor: 'pointer', fontSize: '11px', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, zIndex: 2 }}>
                ×
              </button>
              {active ? (
                <div style={{ minWidth: '170px', height: '100%', border: `2px solid ${TEAL}`, background: TEAL_TINT, borderRadius: '10px', padding: '8px' }}>
                  <div style={{ fontFamily: "'Poppins', sans-serif", fontSize: '14px', fontWeight: 600, color: TEAL_DARK, padding: '2px 22px 0 4px', whiteSpace: 'nowrap' }}>
                    {cls.name}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                    <button className="rca-mini" onClick={() => renameClass(cls.id)} title="Rename this class"
                      style={{ flex: 1, padding: '6px 0', background: 'white', border: `1px solid ${BORDER}`, borderRadius: '6px', cursor: 'pointer', fontSize: '11px', color: MUTED, fontFamily: 'inherit' }}>
                      ✏️ Rename
                    </button>
                    <button className="rca-mini" onClick={() => duplicateClass(cls.id)} title="Duplicate this class (copies the student list only)"
                      style={{ flex: 1, padding: '6px 0', background: 'white', border: `1px solid ${BORDER}`, borderRadius: '6px', cursor: 'pointer', fontSize: '11px', color: MUTED, fontFamily: 'inherit' }}>
                      Copy
                    </button>
                  </div>
                </div>
              ) : (
                <button className="rca-tab" onClick={() => setActiveClass(cls.id)}
                  style={{ padding: '0.6rem 1.4rem 0.6rem 1rem', height: '100%', background: 'white', color: INK, border: `1px solid ${BORDER}`, borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
                  {cls.name}
                </button>
              )}
            </div>
          )
        })}
        <button className="rca-primary" onClick={createNewClass}
          style={{ padding: '0.6rem 1rem', background: TEAL, color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap', alignSelf: 'stretch', fontFamily: "'Poppins', sans-serif", fontSize: '13px' }}>
          + New Class
        </button>
      </div>

      {activeClass && <Spreadsheet classId={activeClass} user={user} />}
    </div>
  )
}
