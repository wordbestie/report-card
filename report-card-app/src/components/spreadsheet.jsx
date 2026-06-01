import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabase'

export default function Spreadsheet({ classId, user }) {
  const [students, setStudents] = useState([])
  const [assignments, setAssignments] = useState([])
  const [marks, setMarks] = useState({})
  const [comments, setComments] = useState({})
  const [generatingComments, setGeneratingComments] = useState({})
  const [loading, setLoading] = useState(true)

  const [showAssignmentModal, setShowAssignmentModal] = useState(false)
  const [editingAssignmentIndex, setEditingAssignmentIndex] = useState(null)
  const [assignmentTitle, setAssignmentTitle] = useState('')
  const [assignmentDescription, setAssignmentDescription] = useState('')

  const NUM_ROWS = 35

  useEffect(() => {
    loadData()
  }, [classId])

  const loadData = async () => {
    try {
      setLoading(true)

      const { data: studentsData, error: studentsError } = await supabase
        .from('students')
        .select('*')
        .eq('class_id', classId)
        .order('created_at')

      if (studentsError) throw studentsError

      const paddedStudents = [
        ...(studentsData || []),
        ...Array(NUM_ROWS - (studentsData?.length || 0)).fill(null).map((_, i) => ({
          id: `temp-${i}`,
          name: '',
          class_id: classId,
          temp: true
        }))
      ]

      setStudents(paddedStudents)

      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from('assignments')
        .select('*')
        .eq('class_id', classId)
        .order('created_at')

      if (assignmentsError) throw assignmentsError
      setAssignments(assignmentsData || [])

      const { data: marksData, error: marksError } = await supabase
        .from('marks')
        .select('*')
        .in('assignment_id', (assignmentsData || []).map(a => a.id))

      if (marksError) throw marksError

      const marksMap = {}
      marksData?.forEach(m => {
        marksMap[`${m.student_id}-${m.assignment_id}`] = m.mark
      })
      setMarks(marksMap)

      const { data: commentsData, error: commentsError } = await supabase
        .from('comments')
        .select('*')
        .eq('class_id', classId)

      if (commentsError) throw commentsError

      const commentsMap = {}
      commentsData?.forEach(c => {
        commentsMap[c.student_id] = c.comment_text
      })
      setComments(commentsMap)
    } catch (error) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const updateStudentName = async (index, newName) => {
    const student = students[index]
    const updatedStudents = [...students]
    updatedStudents[index] = { ...student, name: newName }
    setStudents(updatedStudents)

    if (student.temp && newName.trim()) {
      try {
        const { data, error } = await supabase
          .from('students')
          .insert([{ name: newName.trim(), class_id: classId }])
          .select()

        if (error) throw error

        updatedStudents[index] = data[0]
        setStudents(updatedStudents)
      } catch (error) {
        alert(error.message)
      }
    } else if (!student.temp && newName.trim()) {
      try {
        const { error } = await supabase
          .from('students')
          .update({ name: newName.trim() })
          .eq('id', student.id)

        if (error) throw error
      } catch (error) {
        alert(error.message)
      }
    }
  }

  const openAssignmentModal = (index) => {
    setEditingAssignmentIndex(index)
    if (index < assignments.length) {
      setAssignmentTitle(assignments[index].title)
      setAssignmentDescription(assignments[index].description || '')
    } else {
      setAssignmentTitle('')
      setAssignmentDescription('')
    }
    setShowAssignmentModal(true)
  }

  const saveAssignment = async () => {
    if (!assignmentTitle.trim() || !assignmentDescription.trim()) {
      alert('Please enter both title and description')
      return
    }

    try {
      if (editingAssignmentIndex < assignments.length) {
        const { error } = await supabase
          .from('assignments')
          .update({
            title: assignmentTitle.trim(),
            description: assignmentDescription.trim()
          })
          .eq('id', assignments[editingAssignmentIndex].id)

        if (error) throw error

        const updatedAssignments = [...assignments]
        updatedAssignments[editingAssignmentIndex] = {
          ...assignments[editingAssignmentIndex],
          title: assignmentTitle.trim(),
          description: assignmentDescription.trim()
        }
        setAssignments(updatedAssignments)
      } else {
        const { data, error } = await supabase
          .from('assignments')
          .insert([{
            class_id: classId,
            title: assignmentTitle.trim(),
            description: assignmentDescription.trim()
          }])
          .select()

        if (error) throw error
        setAssignments([...assignments, data[0]])
      }

      setShowAssignmentModal(false)
      students.forEach((student) => {
        if (student.name && !student.temp) {
          generateComment(student.id)
        }
      })
    } catch (error) {
      alert(error.message)
    }
  }

  const updateMark = async (studentId, assignmentId, value) => {
    const mark = value ? parseFloat(value) : null
    const key = `${studentId}-${assignmentId}`

    const updatedMarks = { ...marks }
    if (mark) {
      updatedMarks[key] = mark
    } else {
      delete updatedMarks[key]
    }
    setMarks(updatedMarks)

    try {
      const { data: existing } = await supabase
        .from('marks')
        .select('id')
        .eq('student_id', studentId)
        .eq('assignment_id', assignmentId)
        .single()

      if (existing) {
        if (mark) {
          const { error } = await supabase
            .from('marks')
            .update({ mark })
            .eq('id', existing.id)

          if (error) throw error
        } else {
          const { error } = await supabase
            .from('marks')
            .delete()
            .eq('id', existing.id)

          if (error) throw error
        }
      } else if (mark) {
        const { error } = await supabase
          .from('marks')
          .insert([{ student_id: studentId, assignment_id: assignmentId, mark }])

        if (error) throw error
      }

      generateComment(studentId)
    } catch (error) {
      alert(error.message)
    }
  }

  const calculateAverage = (studentId) => {
    const studentMarks = assignments
      .map(a => marks[`${studentId}-${a.id}`])
      .filter(m => m !== undefined)

    if (studentMarks.length === 0) return 0
    return Math.round((studentMarks.reduce((a, b) => a + b) / studentMarks.length) * 10) / 10
  }

  const calculateClassAverage = (assignmentId) => {
    const classMarks = students
      .map(s => marks[`${s.id}-${assignmentId}`])
      .filter(m => m !== undefined)

    if (classMarks.length === 0) return 0
    return Math.round((classMarks.reduce((a, b) => a + b) / classMarks.length) * 10) / 10
  }

  const generateComment = async (studentId) => {
    const student = students.find(s => s.id === studentId)
    if (!student || !student.name) return

    const studentAssignments = assignments
      .map(a => ({
        title: a.title,
        description: a.description,
        mark: marks[`${studentId}-${a.id}`]
      }))
      .filter(a => a.mark !== undefined)

    if (studentAssignments.length === 0) return

    const average = calculateAverage(studentId)

    setGeneratingComments({ ...generatingComments, [studentId]: true })

    try {
      const response = await fetch('/.netlify/functions/generate-comment', {
        method: 'POST',
        body: JSON.stringify({
          studentName: student.name,
          assignments: studentAssignments,
          average
        })
      })

      const data = await response.json()
      if (data.comment) {
        setComments({ ...comments, [studentId]: data.comment })

        const { data: existing } = await supabase
          .from('comments')
          .select('id')
          .eq('student_id', studentId)
          .eq('class_id', classId)
          .single()

        if (existing) {
          await supabase
            .from('comments')
            .update({ comment_text: data.comment, updated_at: new Date() })
            .eq('id', existing.id)
        } else {
          await supabase
            .from('comments')
            .insert([{
              student_id: studentId,
              class_id: classId,
              comment_text: data.comment
            }])
        }
      }
    } catch (error) {
      console.error('Error generating comment:', error)
    } finally {
      setGeneratingComments({ ...generatingComments, [studentId]: false })
    }
  }

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>

  return (
    <div style={{ padding: '1rem' }}>
      <div style={{ background: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#f0f0f0', borderBottom: '1px solid #ddd' }}>
                <th style={{ padding: '10px', textAlign: 'left', minWidth: '120px', fontWeight: 500 }}>Student</th>
                {assignments.map((a, idx) => (
                  <th
                    key={a.id}
                    onClick={() => openAssignmentModal(idx)}
                    style={{
                      padding: '10px',
                      textAlign: 'center',
                      minWidth: '110px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      background: '#f0f0f0',
                      borderRight: '1px solid #ddd'
                    }}
                    title="Click to edit"
                  >
                    <div style={{ fontSize: '11px', fontWeight: 500 }}>{a.title}</div>
                    <div style={{ fontSize: '9px', color: '#666', fontWeight: 'normal' }}>(click to edit)</div>
                  </th>
                ))}
                <th style={{ padding: '10px', textAlign: 'center', minWidth: '90px', fontWeight: 500, background: '#f0f0f0', borderRight: '1px solid #ddd' }}>
                  Cumulative Avg
                </th>
                <th style={{ padding: '10px', textAlign: 'left', minWidth: '220px', fontWeight: 500, background: '#f0f0f0' }}>
                  Report Card Comment
                </th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, idx) => (
                <tr key={student.id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '8px', minWidth: '120px' }}>
                    <input
                      type="text"
                      value={student.name}
                      onChange={(e) => updateStudentName(idx, e.target.value)}
                      placeholder={`Student ${idx + 1}`}
                      style={{
                        width: '100%',
                        padding: '6px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        fontSize: '12px'
                      }}
                    />
                  </td>
                  {assignments.map(a => (
                    <td key={`${student.id}-${a.id}`} style={{ padding: '4px', minWidth: '110px', textAlign: 'center', borderRight: '1px solid #ddd' }}>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={marks[`${student.id}-${a.id}`] || ''}
                        onChange={(e) => updateMark(student.id, a.id, e.target.value)}
                        placeholder="—"
                        style={{
                          width: '60px',
                          padding: '6px',
                          border: '1px solid #ddd',
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontSize: '12px'
                        }}
                      />
                    </td>
                  ))}
                  <td style={{ padding: '8px', minWidth: '90px', textAlign: 'center', background: '#f9f9f9', borderRight: '1px solid #ddd', fontWeight: 500 }}>
                    {calculateAverage(student.id) > 0 ? `${calculateAverage(student.id)}%` : '—'}
                  </td>
                  <td style={{ padding: '8px', minWidth: '220px', fontSize: '11px', lineHeight: '1.4', background: '#fffbf0' }}>
                    {generatingComments[student.id] ? (
                      <span style={{ color: '#999', fontStyle: 'italic' }}>Generating...</span>
                    ) : comments[student.id] ? (
                      comments[student.id]
                    ) : (
                      ''
                    )}
                  </td>
                </tr>
              ))}

              <tr style={{ background: '#f5f5f5', fontWeight: 500, fontSize: '11px', borderTop: '2px solid #ddd' }}>
                <td style={{ padding: '8px', minWidth: '120px', fontWeight: 500 }}>Class Avg</td>
                {assignments.map(a => (
                  <td key={`avg-${a.id}`} style={{ padding: '8px', minWidth: '110px', textAlign: 'center', borderRight: '1px solid #ddd' }}>
                    {calculateClassAverage(a.id) > 0 ? `${calculateClassAverage(a.id)}%` : '—'}
                  </td>
                ))}
                <td style={{ padding: '8px', minWidth: '90px', borderRight: '1px solid #ddd' }}></td>
                <td style={{ padding: '8px', minWidth: '220px' }}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {assignments.length < 10 && (
        <button
          onClick={() => {
            setEditingAssignmentIndex(assignments.length)
            openAssignmentModal(assignments.length)
          }}
          style={{
            marginTop: '1rem',
            padding: '0.75rem 1.5rem',
            background: '#4a90e2',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 500
          }}
        >
          + Add Assignment
        </button>
      )}

      {showAssignmentModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 10px 40px rgba(0,0,0,0.15)'
          }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '18px' }}>
              {editingAssignmentIndex < assignments.length ? 'Edit Assignment' : 'Add Assignment'}
            </h2>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '13px' }}>
                Assignment Title
              </label>
              <input
                type="text"
                value={assignmentTitle}
                onChange={(e) => setAssignmentTitle(e.target.value)}
                placeholder="e.g., Math Quiz, Essay, Project"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '13px' }}>
                Describe the assignment (what students did)
              </label>
              <textarea
                value={assignmentDescription}
                onChange={(e) => setAssignmentDescription(e.target.value)}
                placeholder="E.g., Students completed a 20-question multiple choice quiz on fractions, converting decimals to percentages, and solving word problems involving money."
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontFamily: 'inherit',
                  minHeight: '100px',
                  resize: 'vertical'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowAssignmentModal(false)}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#f5f5f5',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '13px'
                }}
              >
                Cancel
              </button>
              <button
                onClick={saveAssignment}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#4a90e2',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: 500
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
