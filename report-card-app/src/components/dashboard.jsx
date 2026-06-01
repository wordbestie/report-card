import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabase'
import Spreadsheet from './spreadsheet'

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

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading classes...</div>

  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <div style={{ background: 'white', padding: '1rem', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Report Card Autopilot 🚀</h1>
        <button
          onClick={() => supabase.auth.signOut()}
          style={{ padding: '0.5rem 1rem', background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer' }}
        >
          Sign Out
        </button>
      </div>

      <div style={{ padding: '0.75rem 1rem', background: 'white', borderBottom: '1px solid #ddd', display: 'flex', gap: '0.5rem', overflowX: 'auto', alignItems: 'flex-start' }}>
        {classes.map(cls => {
          const active = activeClass === cls.id
          if (!active) {
            return (
              <button
                key={cls.id}
                onClick={() => setActiveClass(cls.id)}
                style={{ padding: '0.6rem 1rem', background: '#f5f5f5', color: '#333', border: '1px solid #ddd', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', alignSelf: 'stretch' }}
              >
                {cls.name}
              </button>
            )
          }
          return (
            <div key={cls.id} style={{ minWidth: '160px', border: '2px solid #4a90e2', background: '#f0f6fe', borderRadius: '8px', padding: '8px' }}>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#1f5fa8', padding: '2px 4px', whiteSpace: 'nowrap' }}>
                {cls.name}
              </div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                <button
                  onClick={() => renameClass(cls.id)}
                  title="Rename this class"
                  style={{ flex: 1, padding: '6px 0', background: 'white', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', color: '#555' }}
                >
                  ✏️ Rename
                </button>
                <button
                  onClick={() => duplicateClass(cls.id)}
                  title="Duplicate this class (copies the student list only)"
                  style={{ flex: 1, padding: '6px 0', background: 'white', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', color: '#555' }}
                >
                  Copy
                </button>
              </div>
            </div>
          )
        })}
        <button
          onClick={createNewClass}
          style={{ padding: '0.6rem 1rem', background: '#4a90e2', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap', alignSelf: 'stretch' }}
        >
          + New Class
        </button>
      </div>

      {activeClass && <Spreadsheet classId={activeClass} user={user} />}
    </div>
  )
}
