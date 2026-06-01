import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabase'

export default function Spreadsheet({ classId, user }) {
  const [students, setStudents] = useState([])
  const [assignments, setAssignments] = useState([])
  const [marks, setMarks] = useState({})
  const [comments, setComments] = useState({})
  const [generatingComments, setGeneratingComments] = useState({})
  const [classSettings, setClassSettings] = useState({ grading_system: 'percentage', comment_length: 3 })
  const [loading, setLoading] = useState(true)

  const [showAssignmentModal, setShowAssignmentModal] = useState(false)
  const [editingAssignmentIndex, setEditingAssignmentIndex] = useState(null)
  const [assignmentTitle, setAssignmentTitle] = useState('')
  const [assignmentDescription, setAssignmentDescription] = useState('')

  const NUM_ROWS = 35

  useEffect(() => { loadData() }, [classId])

  const loadData = async () => {
    try {
      setLoading(true)
      const { data: classRow } = await supabase
        .from('classes').select('grading_system, comment_length').eq('id', classId).maybeSingle()
      if (classRow) {
        setClassSettings({
          grading_system: classRow.grading_system || 'percentage',
          comment_length: classRow.comment_length || 3
        })
      }
      const { data: studentsData, error: studentsError } = await supabase
        .from('students').select('*').eq('class_id', classId).order('created_at')
      if (studentsError) throw studentsError
      const paddedStudents = [
        ...(studentsData || []),
        ...Array(Math.max(0, NUM_ROWS - (studentsData?.length || 0))).fill(null).map((_, i) => ({
          id: `temp-${i}`, name: '', pronouns: 'auto', class_id: classId, temp: true
        }))
      ]
      setStudents(paddedStudents)
      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from('assignments').select('*').eq('class_id', classId).order('created_at')
      if (assignmentsError) throw assignmentsError
      setAssignments(assignmentsData || [])
      const { data: marksData, error: marksError } = await supabase
        .from('marks').select('*').in('assignment_id', (assignmentsData || []).map(a => a.id))
      if (marksError) throw marksError
      const marksMap = {}
      marksData?.forEach(m => { marksMap[`${m.student_id}-${m.assignment_id}`] = m.mark })
      setMarks(marksMap)
      const { data: commentsData, error: commentsError } = await supabase
        .from('comments').select('*').eq('class_id', classId)
      if (commentsError) throw commentsError
      const commentsMap = {}
      commentsData?.forEach(c => { commentsMap[c.student_id] = c.comment_text })
      setComments(commentsMap)
    } catch (error) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const markToNumber = (raw, system) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return null
    const v = String(raw).trim().toUpperCase().replace(/\s+/g, '')
    if (v === 'I' || v === 'R' || v === 'F') return 0
    if (system === 'letter') {
      const map = { 'A+':95,'A':87,'A-':83,'B+':78,'B':75,'B-':71,'C+':68,'C':65,'C-':61,'D+':58,'D':55,'D-':51 }
      return v in map ? map[v] : null
    }
    if (system === 'level') {
      const map = { '4+':95,'4':87,'4-':83,'3+':78,'3':75,'3-':71,'2+':68,'2':65,'2-':61,'1+':58,'1':55,'1-':51 }
      return v in map ? map[v] : null
    }
    const n = parseFloat(v)
    return isNaN(n) ? null : n
  }

  const numberToDisplay = (avg, system) => {
    if (avg === null || avg === undefined) return '—'
    if (system === 'percentage') return `${Math.round(avg * 10) / 10}%`
    let base, suffix
    if (avg >= 80) { base = 4; suffix = avg >= 90 ? '+' : avg >= 85 ? '' : '-' }
    else if (avg >= 70) { base = 3; suffix = avg >= 77 ? '+' : avg >= 73 ? '' : '-' }
    else if (avg >= 60) { base = 2; suffix = avg >= 67 ? '+' : avg >= 63 ? '' : '-' }
    else if (avg >= 50) { base = 1; suffix = avg >= 57 ? '+' : avg >= 53 ? '' : '-' }
    else { return system === 'level' ? 'R' : 'F' }
    if (system === 'level') return `${base}${suffix}`
    const letters = { 4: 'A', 3: 'B', 2: 'C', 1: 'D' }
    return `${letters[base]}${suffix}`
  }

  const handleNameChange = (index, newName) => {
    const updated = [...students]
    updated[index] = { ...updated[index], name: newName }
    setStudents(updated)
  }

  const handleNameBlur = async (index) => {
    const student = students[index]
    const name = (student.name || '').trim()
    if (!name) return
    if (student.temp) {
      try {
        const { data, error } = await supabase
          .from('students').insert([{ name, class_id: classId, pronouns: student.pronouns || 'auto' }]).select()
        if (error) throw error
        const updated = [...students]
        updated[index] = data[0]
        setStudents(updated)
      } catch (e) { alert(e.message) }
    } else {
      try {
        await supabase.from('students').update({ name }).eq('id', student.id)
      } catch (e) { alert(e.message) }
    }
  }

  const updatePronoun = async (index, value) => {
    const student = students[index]
    const updated = [...students]
    updated[index] = { ...student, pronouns: value }
    setStudents(updated)
    if (!student.temp && student.id) {
      try {
        await supabase.from('students').update({ pronouns: value }).eq('id', student.id)
        generateComment(student.id, marks, value)
      } catch (e) { alert(e.message) }
    }
  }

  const openAssignmentModal = (index) => {
    setEditingAssignmentIndex(index)
    if (index < assignments.length) {
      setAssignmentTitle(assignments[index].title)
      setAssignmentDescription(assignments[index].description || '')
    } else {
      setAssignmentTitle(''); setAssignmentDescription('')
    }
    setShowAssignmentModal(true)
  }

  const saveAssignment = async () => {
    if (!assignmentTitle.trim() || !assignmentDescription.trim()) {
      alert('Please enter both title and description'); return
    }
    try {
      if (editingAssignmentIndex < assignments.length) {
        const { error } = await supabase
          .from('assignments').update({ title: assignmentTitle.trim(), description: assignmentDescription.trim() }).eq('id', assignments[editingAssignmentIndex].id)
        if (error) throw error
        const updated = [...assignments]
        updated[editingAssignmentIndex] = { ...assignments[editingAssignmentIndex], title: assignmentTitle.trim(), description: assignmentDescription.trim() }
        setAssignments(updated)
      } else {
        const { data, error } = await supabase
          .from('assignments').insert([{ class_id: classId, title: assignmentTitle.trim(), description: assignmentDescription.trim() }]).select()
        if (error) throw error
        setAssignments([...assignments, data[0]])
      }
      setShowAssignmentModal(false)
      students.forEach((student) => { if (student.name && !student.temp) generateComment(student.id) })
    } catch (error) { alert(error.message) }
  }

  const updateMark = async (studentId, assignmentId, rawValue) => {
    const value = (rawValue || '').trim().toUpperCase()
    const key = `${studentId}-${assignmentId}`
    const updatedMarks = { ...marks }
    if (value) { updatedMarks[key] = value } else { delete updatedMarks[key] }
    setMarks(updatedMarks)
    if (String(studentId).startsWith('temp')) return
    try {
      const { data: existing } = await supabase
        .from('marks').select('id').eq('student_id', studentId).eq('assignment_id', assignmentId).maybeSingle()
      if (existing) {
        if (value) { await supabase.from('marks').update({ mark: value }).eq('id', existing.id) }
        else { await supabase.from('marks').delete().eq('id', existing.id) }
      } else if (value) {
        await supabase.from('marks').insert([{ student_id: studentId, assignment_id: assignmentId, mark: value }])
      }
      generateComment(studentId, updatedMarks)
    } catch (error) { alert(error.message) }
  }

  const calculateAverage = (studentId) => {
    const nums = assignments.map(a => markToNumber(marks[`${studentId}-${a.id}`], classSettings.grading_system)).filter(n => n !== null)
    if (nums.length === 0) return null
    return nums.reduce((x, y) => x + y, 0) / nums.length
  }

  const calculateClassAverage = (assignmentId) => {
    const nums = students.map(s => markToNumber(marks[`${s.id}-${assignmentId}`], classSettings.grading_system)).filter(n => n !== null)
    if (nums.length === 0) return null
    return nums.reduce((x, y) => x + y, 0) / nums.length
  }

  const generateComment = async (studentId, marksData = marks, pronounsOverride = null) => {
    const student = students.find(s => s.id === studentId)
    if (!student || !student.name) return
    const pronouns = pronounsOverride || student.pronouns || 'auto'
    const studentAssignments = assignments
      .map(a => ({ title: a.title, description: a.description, mark: marksData[`${studentId}-${a.id}`] }))
      .filter(a => a.mark !== undefined && a.mark !== '')
    if (studentAssignments.length === 0) return
    setGeneratingComments(prev => ({ ...prev, [studentId]: true }))
    try {
      const response = await fetch('/.netlify/functions/generate-comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: student.name,
          assignments: studentAssignments,
          pronouns,
          commentLength: classSettings.comment_length || 3
        })
      })
      const data = await response.json()
      if (data.comment) {
        setComments(prev => ({ ...prev, [studentId]: data.comment }))
        const { data: existing } = await supabase
          .from('comments').select('id').eq('student_id', studentId).eq('class_id', classId).maybeSingle()
        if (existing) {
          await supabase.from('comments').update({ comment_text: data.comment, updated_at: new Date() }).eq('id', existing.id)
        } else {
          await supabase.from('comments').insert([{ student_id: studentId, class_id: classId, comment_text: data.comment }])
        }
      }
    } catch (error) {
      console.error('Error generating comment:', error)
    } finally {
      setGeneratingComments(prev => ({ ...prev, [studentId]: false }))
    }
  }

  const systemLabel = classSettings.grading_system === 'letter' ? 'letters (A+ to F)'
    : classSettings.grading_system === 'level' ? 'levels (4+ to 1, or R)'
    : 'percentages (0 to 100)'
  const markPlaceholder = classSettings.grading_system === 'letter' ? 'A–F'
    : classSettings.grading_system === 'level' ? '1–4' : '0–100'

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>

  return (
    <div style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '12px', flexWrap: 'wrap' }}>
        <div style={{ fontSize: '12px', color: '#666' }}>
          Enter marks as {systemLabel}. You can also type <strong>I</strong> (Incomplete) or <strong>R</strong> (Remedial). Click an assignment header to edit it.
        </div>
        {assignments.length < 10 && (
          <button onClick={() => { setEditingAssignmentIndex(assignments.length); openAssignmentModal(assignments.length) }}
            style={{ padding: '0.5rem 1rem', background: '#4a90e2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap' }}>
            + Add Assignment
          </button>
        )}
      </div>
      <div style={{ background: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#f0f0f0', borderBottom: '1px solid #ddd' }}>
                <th style={{ padding: '10px', textAlign: 'left', minWidth: '150px', fontWeight: 500 }}>Student</th>
                {assignments.map((a, idx) => (
                  <th key={a.id} onClick={() => openAssignmentModal(idx)} title="Click to edit"
                    style={{ padding: '10px', textAlign: 'center', minWidth: '110px', fontWeight: 500, cursor: 'pointer', background: '#f0f0f0', borderRight: '1px solid #ddd' }}>
                    <div style={{ fontSize: '11px', fontWeight: 500 }}>{a.title}</div>
                    <div style={{ fontSize: '9px', color: '#666', fontWeight: 'normal' }}>(click to edit)</div>
                  </th>
                ))}
                <th style={{ padding: '10px', textAlign: 'center', minWidth: '90px', fontWeight: 500, background: '#f0f0f0', borderRight: '1px solid #ddd' }}>Cumulative Avg</th>
                <th style={{ padding: '10px', textAlign: 'left', minWidth: '240px', fontWeight: 500, background: '#f0f0f0' }}>Report Card Comment</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '8px', minWidth: '150px' }}>
                    <input type="text" value={student.name} onChange={(e) => handleNameChange(idx, e.target.value)} onBlur={() => handleNameBlur(idx)} placeholder={`Student ${idx + 1}`}
                      style={{ width: '100%', padding: '6px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '12px' }} />
                    <select value={student.pronouns || 'auto'} onChange={(e) => updatePronoun(idx, e.target.value)}
                      style={{ marginTop: '4px', width: '100%', fontSize: '10px', padding: '2px', border: '1px solid #eee', borderRadius: '3px', color: '#666' }}>
                      <option value="auto">Pronouns: auto</option>
                      <option value="she">she/her</option>
                      <option value="he">he/him</option>
                      <option value="they">they/them</option>
                    </select>
                  </td>
                  {assignments.map(a => (
                    <td key={`${student.id}-${a.id}`} style={{ padding: '4px', minWidth: '110px', textAlign: 'center', borderRight: '1px solid #ddd' }}>
                      <input type="text" value={marks[`${student.id}-${a.id}`] || ''} onChange={(e) => updateMark(student.id, a.id, e.target.value)} placeholder={markPlaceholder}
                        style={{ width: '64px', padding: '6px', border: '1px solid #ddd', borderRadius: '4px', textAlign: 'center', fontSize: '12px', textTransform: 'uppercase' }} />
                    </td>
                  ))}
                  <td style={{ padding: '8px', minWidth: '90px', textAlign: 'center', background: '#f9f9f9', borderRight: '1px solid #ddd', fontWeight: 500 }}>
                    {numberToDisplay(calculateAverage(student.id), classSettings.grading_system)}
                  </td>
                  <td style={{ padding: '8px', minWidth: '240px', fontSize: '11px', lineHeight: '1.4', background: '#fffbf0' }}>
                    {generatingComments[student.id] ? (<span style={{ color: '#999', fontStyle: 'italic' }}>Generating...</span>) : (comments[student.id] || '')}
                  </td>
                </tr>
              ))}
              <tr style={{ background: '#f5f5f5', fontWeight: 500, fontSize: '11px', borderTop: '2px solid #ddd' }}>
                <td style={{ padding: '8px', minWidth: '150px', fontWeight: 500 }}>Class Avg</td>
                {assignments.map(a => (
                  <td key={`avg-${a.id}`} style={{ padding: '8px', minWidth: '110px', textAlign: 'center', borderRight: '1px solid #ddd' }}>
                    {numberToDisplay(calculateClassAverage(a.id), classSettings.grading_system)}
                  </td>
                ))}
                <td style={{ padding: '8px', minWidth: '90px', borderRight: '1px solid #ddd' }}></td>
                <td style={{ padding: '8px', minWidth: '240px' }}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {showAssignmentModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '500px', width: '90%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 40px rgba(0,0,0,0.15)' }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '18px' }}>{editingAssignmentIndex < assignments.length ? 'Edit Assignment' : 'Add Assignment'}</h2>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '13px' }}>Assignment Title</label>
              <input type="text" value={assignmentTitle} onChange={(e) => setAssignmentTitle(e.target.value)} placeholder="e.g., Math Quiz, Essay, Project"
                style={{ width: '100%', padding: '0.75rem', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px', fontFamily: 'inherit' }} />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '13px' }}>Describe the assignment (what students did)</label>
              <textarea value={assignmentDescription} onChange={(e) => setAssignmentDescription(e.target.value)} placeholder="E.g., Students completed a 20-question quiz on fractions, converting decimals to percentages, and money word problems."
                style={{ width: '100%', padding: '0.75rem', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px', fontFamily: 'inherit', minHeight: '100px', resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowAssignmentModal(false)} style={{ padding: '0.75rem 1.5rem', background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>Cancel</button>
              <button onClick={saveAssignment} style={{ padding: '0.75rem 1.5rem', background: '#4a90e2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
