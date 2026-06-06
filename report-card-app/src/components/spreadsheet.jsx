import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabase'

const TEAL = '#1A8385'
const TEAL_DARK = '#0E5F61'
const TEAL_TINT = '#EAF5F4'
const COMMENT_INK = '#2E5654'
const SAND = '#F7F4EF'
const BORDER = '#E6E0D7'
const INK = '#2C2A27'
const MUTED = '#8A847B'

export default function Spreadsheet({ classId, user }) {
  const [students, setStudents] = useState([])
  const [assignments, setAssignments] = useState([])
  const [marks, setMarks] = useState({})
  const [comments, setComments] = useState({})
  const [generatingComments, setGeneratingComments] = useState({})
  const [classSettings, setClassSettings] = useState({ grading_system: 'percentage', comment_length: 3 })
  const [loading, setLoading] = useState(true)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [copiedId, setCopiedId] = useState(null)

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

  const namedStudents = () => students.filter(s => s.name && s.name.trim())
 const classCumulativeAverage = () => {
    const avgs = students.map(s => calculateAverage(s.id)).filter(n => n !== null)
    if (avgs.length === 0) return null
    return avgs.reduce((x, y) => x + y, 0) / avgs.length
  }
  const copyOne = async (studentId) => {
    const text = comments[studentId]
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(studentId)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      alert('Could not copy automatically. Try selecting the comment text manually.')
    }
  }

  const copyComments = async () => {
    const lines = namedStudents().filter(s => comments[s.id]).map(s => `${s.name}: ${comments[s.id]}`)
    setShowExportMenu(false)
    if (lines.length === 0) { alert('No comments to copy yet.'); return }
    try {
      await navigator.clipboard.writeText(lines.join('\n\n'))
      alert(`Copied ${lines.length} comment(s) to your clipboard.`)
    } catch {
      alert('Could not copy automatically. Your browser may have blocked it — try selecting the comments manually.')
    }
  }

  const csvEscape = (val) => {
    const s = String(val ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const downloadCSV = () => {
    setShowExportMenu(false)
    const rows = namedStudents()
    if (rows.length === 0) { alert('No students to export yet.'); return }
    const header = ['Student', ...assignments.map(a => a.title), 'Cumulative Average', 'Report Card Comment']
    const body = rows.map(s => {
      const markCells = assignments.map(a => marks[`${s.id}-${a.id}`] || '')
      const avg = numberToDisplay(calculateAverage(s.id), classSettings.grading_system)
      return [s.name, ...markCells, avg, comments[s.id] || '']
    })
    const csv = [header, ...body].map(r => r.map(csvEscape).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'report-card-export.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const printSheet = () => {
    setShowExportMenu(false)
    const rows = namedStudents()
    if (rows.length === 0) { alert('No students to print yet.'); return }
    const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const headCells = ['Student', ...assignments.map(a => esc(a.title)), 'Cumulative Avg', 'Comment'].map(h => `<th>${h}</th>`).join('')
    const bodyRows = rows.map(s => {
      const markCells = assignments.map(a => `<td>${esc(marks[`${s.id}-${a.id}`] || '')}</td>`).join('')
      const avg = esc(numberToDisplay(calculateAverage(s.id), classSettings.grading_system))
      return `<tr><td>${esc(s.name)}</td>${markCells}<td>${avg}</td><td class="comment">${esc(comments[s.id] || '')}</td></tr>`
    }).join('')
    const html = `<!DOCTYPE html><html><head><title>Report Card Autopilot</title><style>
      body { font-family: -apple-system, Segoe UI, Roboto, sans-serif; padding: 24px; color: #2C2A27; }
      h1 { font-size: 18px; margin-bottom: 16px; color: #1A8385; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; vertical-align: top; }
      th { background: #1A8385; color: #fff; }
      td.comment { width: 45%; }
      @media print { body { padding: 0; } }
    </style></head><body><h1>Report Card Autopilot</h1>
      <table><thead><tr>${headCells}</tr></thead><tbody>${bodyRows}</tbody></table></body></html>`
    const w = window.open('', '_blank')
    if (!w) { alert('Your browser blocked the print window. Please allow pop-ups for this site, then try again.'); return }
    w.document.write(html)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print() }, 300)
  }

  const exportItemStyle = { display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', background: 'white', border: 'none', borderBottom: `1px solid ${BORDER}`, cursor: 'pointer', fontSize: '13px', color: INK, whiteSpace: 'nowrap', fontFamily: 'inherit' }

  const systemLabel = classSettings.grading_system === 'letter' ? 'letters (A+ to F)'
    : classSettings.grading_system === 'level' ? 'levels (4+ to 1, or R)'
    : 'percentages (0 to 100)'
  const markPlaceholder = classSettings.grading_system === 'letter' ? 'A–F'
    : classSettings.grading_system === 'level' ? '1–4' : '0–100'

  const thStyle = { padding: '10px', fontWeight: 600, fontSize: '11px', background: TEAL, color: 'white', borderRight: '1px solid rgba(255,255,255,0.25)' }

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: MUTED }}>Loading...</div>

  return (
    <div style={{ padding: '1rem' }}>
      <style>{`
        .rca-cell { border: 1px solid ${BORDER}; border-radius: 4px; font-family: inherit; color: ${INK}; background: #fff; }
        .rca-cell:focus { border-color: ${TEAL}; outline: none; box-shadow: 0 0 0 3px rgba(26,131,133,0.15); }
        .rca-primary:hover { filter: brightness(0.95); }
        .rca-secondary:hover { background: ${SAND}; }
        .rca-exportitem:hover { background: ${SAND}; }
        .rca-copy:hover { background: ${TEAL_TINT}; }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '12px', flexWrap: 'wrap' }}>
        <div style={{ fontSize: '12px', color: MUTED }}>
          Enter marks as {systemLabel}. You can also type <strong style={{ color: INK }}>I</strong> (Incomplete) or <strong style={{ color: INK }}>R</strong> (Remedial). Click an assignment header to edit it.
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <button className="rca-secondary" onClick={() => setShowExportMenu(v => !v)}
              style={{ padding: '0.5rem 1rem', background: 'white', color: INK, border: `1px solid ${BORDER}`, borderRadius: '8px', cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
              Export ▾
            </button>
            {showExportMenu && (
              <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 4px)', background: 'white', border: `1px solid ${BORDER}`, borderRadius: '8px', boxShadow: '0 4px 16px rgba(44,42,39,0.12)', zIndex: 50, minWidth: '210px', overflow: 'hidden' }}>
                <button className="rca-exportitem" style={exportItemStyle} onClick={copyComments}>Copy all comments</button>
                <button className="rca-exportitem" style={exportItemStyle} onClick={downloadCSV}>Download as CSV (Excel)</button>
                <button className="rca-exportitem" style={{ ...exportItemStyle, borderBottom: 'none' }} onClick={printSheet}>Print / Save as PDF</button>
              </div>
            )}
          </div>
          {assignments.length < 10 && (
            <button className="rca-primary" onClick={() => { setEditingAssignmentIndex(assignments.length); openAssignmentModal(assignments.length) }}
              style={{ padding: '0.5rem 1rem', background: TEAL, color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
              + Add Assignment
            </button>
          )}
        </div>
      </div>
      <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', border: `1px solid ${BORDER}` }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, textAlign: 'left', minWidth: '150px' }}>Student</th>
                {assignments.map((a, idx) => (
                  <th key={a.id} onClick={() => openAssignmentModal(idx)} title="Click to edit"
                    style={{ ...thStyle, textAlign: 'center', minWidth: '110px', cursor: 'pointer' }}>
                    <div style={{ fontSize: '11px', fontWeight: 600 }}>{a.title}</div>
                    <div style={{ fontSize: '9px', color: '#BFE3E2', fontWeight: 'normal' }}>(click to edit)</div>
                  </th>
                ))}
                <th style={{ ...thStyle, textAlign: 'center', minWidth: '90px' }}>Cumulative Avg</th>
                <th style={{ ...thStyle, textAlign: 'left', minWidth: '240px', borderRight: 'none' }}>Report Card Comment</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, idx) => (
                <tr key={idx} style={{ borderBottom: `1px solid ${BORDER}` }}>
                  <td style={{ padding: '8px', minWidth: '150px' }}>
                    <input className="rca-cell" type="text" value={student.name} onChange={(e) => handleNameChange(idx, e.target.value)} onBlur={() => handleNameBlur(idx)} placeholder={`Student ${idx + 1}`}
                      style={{ width: '100%', padding: '6px', fontSize: '12px' }} />
                    <select value={student.pronouns || 'auto'} onChange={(e) => updatePronoun(idx, e.target.value)}
                      style={{ marginTop: '4px', width: '100%', fontSize: '10px', padding: '2px', border: `1px solid ${BORDER}`, borderRadius: '3px', color: MUTED, fontFamily: 'inherit', background: '#fff' }}>
                      <option value="auto">Pronouns: auto</option>
                      <option value="she">she/her</option>
                      <option value="he">he/him</option>
                      <option value="they">they/them</option>
                    </select>
                  </td>
                  {assignments.map(a => (
                    <td key={`${student.id}-${a.id}`} style={{ padding: '4px', minWidth: '110px', textAlign: 'center', borderRight: `1px solid ${BORDER}` }}>
                      <input className="rca-cell" type="text" value={marks[`${student.id}-${a.id}`] || ''} onChange={(e) => updateMark(student.id, a.id, e.target.value)} placeholder={markPlaceholder}
                        style={{ width: '64px', padding: '6px', textAlign: 'center', fontSize: '12px', textTransform: 'uppercase' }} />
                    </td>
                  ))}
                  <td style={{ padding: '8px', minWidth: '90px', textAlign: 'center', background: SAND, borderRight: `1px solid ${BORDER}`, fontWeight: 600, color: INK }}>
                    {numberToDisplay(calculateAverage(student.id), classSettings.grading_system)}
                  </td>
                  <td style={{ padding: '8px', minWidth: '240px', fontSize: '11px', lineHeight: '1.5', background: TEAL_TINT, color: COMMENT_INK }}>
                    {generatingComments[student.id] ? (
                      <span style={{ color: MUTED, fontStyle: 'italic' }}>Generating...</span>
                    ) : comments[student.id] ? (
                      <div>
                        <div>{comments[student.id]}</div>
                        <button className="rca-copy" onClick={() => copyOne(student.id)}
                          style={{ marginTop: '6px', fontSize: '10px', padding: '3px 10px', background: 'white', border: `1px solid ${BORDER}`, borderRadius: '4px', cursor: 'pointer', color: TEAL, fontWeight: 600, fontFamily: 'inherit' }}>
                          {copiedId === student.id ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                    ) : ('')}
                  </td>
                </tr>
              ))}
              <tr style={{ background: SAND, fontWeight: 600, fontSize: '11px', borderTop: `2px solid ${BORDER}`, color: INK }}>
                <td style={{ padding: '8px', minWidth: '150px' }}>Class Avg</td>
                {assignments.map(a => (
                  <td key={`avg-${a.id}`} style={{ padding: '8px', minWidth: '110px', textAlign: 'center', borderRight: `1px solid ${BORDER}` }}>
                    {numberToDisplay(calculateClassAverage(a.id), classSettings.grading_system)}
                  </td>
                ))}
               <td style={{ padding: '8px', minWidth: '90px', textAlign: 'center', borderRight: `1px solid ${BORDER}` }}>{numberToDisplay(classCumulativeAverage(), classSettings.grading_system)}</td>
                <td style={{ padding: '8px', minWidth: '240px' }}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {showAssignmentModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(44,42,39,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '2rem', borderRadius: '12px', maxWidth: '500px', width: '90%', maxHeight: '90vh', overflowY: 'auto', border: `1px solid ${BORDER}`, boxShadow: '0 10px 40px rgba(44,42,39,0.18)' }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '18px', fontFamily: "'Poppins', sans-serif", fontWeight: 600, color: INK }}>{editingAssignmentIndex < assignments.length ? 'Edit Assignment' : 'Add Assignment'}</h2>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '13px', color: INK }}>Assignment Title</label>
              <input className="rca-cell" type="text" value={assignmentTitle} onChange={(e) => setAssignmentTitle(e.target.value)} placeholder="e.g., Math Quiz, Essay, Project"
                style={{ width: '100%', padding: '0.75rem', fontSize: '13px' }} />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '13px', color: INK }}>Describe the assignment (what students did)</label>
              <textarea className="rca-cell" value={assignmentDescription} onChange={(e) => setAssignmentDescription(e.target.value)} placeholder="E.g., Students completed a 20-question quiz on fractions, converting decimals to percentages, and money word problems."
                style={{ width: '100%', padding: '0.75rem', fontSize: '13px', minHeight: '100px', resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="rca-secondary" onClick={() => setShowAssignmentModal(false)} style={{ padding: '0.75rem 1.5rem', background: 'white', border: `1px solid ${BORDER}`, borderRadius: '8px', cursor: 'pointer', fontSize: '13px', color: INK, fontFamily: 'inherit' }}>Cancel</button>
              <button className="rca-primary" onClick={saveAssignment} style={{ padding: '0.75rem 1.5rem', background: TEAL, color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, fontFamily: 'inherit' }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
