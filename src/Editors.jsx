import React, { useState } from 'react'
import { Check, Modal, Plus, Search, X, SubjectIcon } from './UI'
import { COLORS, dateKey, dueLabel, makeId } from './data'

export function TaskEditor({ task, subjects, onSave, onDelete, onClose, onCreateSubject }) {
  const [draft, setDraft] = useState(() => ({
    id: task?.id || makeId(), title: task?.title || '', description: task?.description || '',
    subjectId: task?.subjectId || '', category: task?.category || '', priority: task?.priority || 'Medium',
    due: task?.due ?? dateKey(), done: task?.done || false, created: task?.created || Date.now(),
  }))
  const [confirmDelete, setConfirmDelete] = useState(false)
  const subject = subjects.find(s => s.id === draft.subjectId)
  const update = (key, value) => setDraft(d => ({...d, [key]: value}))
  return <Modal title={task?.id ? 'Edit task' : 'New task'} subtitle="Give your task a place in your workspace." onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); if (draft.title.trim()) onSave({...draft, title: draft.title.trim(), description: draft.description.trim()}) }}>
      <div className="form-fields">
        <label>Task name<input autoFocus required maxLength={160} value={draft.title} onChange={e => update('title', e.target.value)} placeholder="What needs to get done?"/></label>
        <label>Details <span className="optional">Optional</span><textarea rows={3} value={draft.description} onChange={e => update('description', e.target.value)} placeholder="Add notes or a description"/></label>
        <div className="form-grid">
          <label>Subject<select value={draft.subjectId} onChange={e => {
            if (e.target.value === '__new') onCreateSubject(draft)
            else setDraft(d => ({...d, subjectId: e.target.value, category: ''}))
          }}>
            <option value="">Inbox</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="__new">+ Create subject</option>
          </select></label>
          <label>Subcategory<select value={draft.category} onChange={e => update('category', e.target.value)} disabled={!subject}>
            <option value="">None</option>
            {subject?.categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select></label>
          <label>Due date<input type="date" value={draft.due} onChange={e => update('due', e.target.value)}/></label>
          <label>Priority<select value={draft.priority} onChange={e => update('priority', e.target.value)}>
            {['Low','Medium','High'].map(p => <option key={p}>{p}</option>)}
          </select></label>
        </div>
        {task?.id && <label className="checkbox-label"><input type="checkbox" checked={draft.done} onChange={e => update('done', e.target.checked)}/> Mark as completed</label>}
      </div>
      <div className="modal-actions">
        {task?.id && <button type="button" className="danger-button" onClick={() => confirmDelete ? onDelete(draft.id) : setConfirmDelete(true)}>{confirmDelete ? 'Confirm delete' : 'Delete task'}</button>}
        <span className="spacer"/><button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
        <button className="primary-button" type="submit"><Check size={16}/> Save task</button>
      </div>
    </form>
  </Modal>
}

export function SubjectEditor({ subject, subjects, onSave, onDelete, onClose }) {
  const [name, setName] = useState(subject?.name || '')
  const [color, setColor] = useState(subject?.color || COLORS[subjects.length % COLORS.length])
  const [categories, setCategories] = useState(subject?.categories || [])
  const [category, setCategory] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')
  const addCategory = () => {
    const value = category.trim()
    if (value && !categories.some(c => c.toLowerCase() === value.toLowerCase())) setCategories(c => [...c, value])
    setCategory('')
  }
  return <Modal title={subject ? 'Edit subject' : 'Create subject'} subtitle="Organize related tasks under a subject." onClose={onClose}>
    <form onSubmit={e => {
      e.preventDefault()
      if (!name.trim()) return
      if (subjects.some(s => s.id !== subject?.id && s.name.toLowerCase() === name.trim().toLowerCase())) { setError('A subject with this name already exists.'); return }
      const extra = category.trim()
      const finalCategories = extra && !categories.some(c => c.toLowerCase() === extra.toLowerCase()) ? [...categories, extra] : categories
      onSave({id: subject?.id || makeId(), name: name.trim(), color, categories: finalCategories})
    }}>
      <div className="form-fields">
        <label>Subject name<input required maxLength={60} value={name} onChange={e => {setName(e.target.value); setError('')}} placeholder="e.g. Biology"/></label>
        {error && <p className="form-error">{error}</p>}
        <fieldset><legend>Color</legend><div className="color-options">
          {COLORS.map(c => <button type="button" key={c} aria-label={c} aria-pressed={color === c} className={`color-option fill-${c} ${color === c ? 'chosen' : ''}`} onClick={() => setColor(c)}>{color === c && <Check size={16}/>}</button>)}
        </div></fieldset>
        <fieldset><legend>Subcategories <span className="optional">Optional</span></legend>
          <div className="category-input"><input maxLength={40} value={category} onChange={e => setCategory(e.target.value)} placeholder="Add a subcategory" onKeyDown={e => {if (e.key === 'Enter') {e.preventDefault(); addCategory()}}}/><button type="button" className="secondary-button" onClick={addCategory}><Plus size={16}/> Add</button></div>
          <div className="category-chips">{categories.map(c => <span key={c}>{c}<button type="button" onClick={() => setCategories(items => items.filter(v => v !== c))} aria-label={`Remove ${c}`}><X size={13}/></button></span>)}</div>
        </fieldset>
      </div>
      <div className="modal-actions">
        {subject && <button type="button" className="danger-button" onClick={() => confirmDelete ? onDelete(subject.id) : setConfirmDelete(true)}>{confirmDelete ? 'Confirm delete & move tasks to Inbox' : 'Delete subject'}</button>}
        <span className="spacer"/><button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
        <button type="submit" className="primary-button"><Check size={16}/> Save subject</button>
      </div>
    </form>
  </Modal>
}

export function SearchDialog({ tasks, subjects, onClose, onTask, onSubject }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const foundTasks = q ? tasks.filter(t => `${t.title} ${t.category} ${t.description}`.toLowerCase().includes(q)).slice(0, 8) : []
  const foundSubjects = q ? subjects.filter(s => s.name.toLowerCase().includes(q)).slice(0, 5) : []
  return <Modal title="Search workspace" onClose={onClose}>
    <div className="search-input"><Search size={18}/><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks and subjects…"/></div>
    <div className="search-results">
      {!q && <p className="empty-hint">Type a task name or subject to search.</p>}
      {q && !foundTasks.length && !foundSubjects.length && <p className="empty-hint">No matching tasks or subjects.</p>}
      {foundSubjects.map(s => <button key={s.id} className="search-result" onClick={() => onSubject(s.id)}><span className={`subject-icon tone-${s.color}`}><SubjectIcon subject={s}/></span><span>{s.name}<small>Subject</small></span></button>)}
      {foundTasks.map(t => <button key={t.id} className="search-result" onClick={() => onTask(t)}><span>{t.title}<small>Task · {dueLabel(t.due)}</small></span></button>)}
    </div>
  </Modal>
}

export function SettingsDialog({ name, onSave, onClose, onExport }) {
  const [draft, setDraft] = useState(name)
  return <Modal title="Workspace settings" subtitle="Manage your local workspace." onClose={onClose}>
    <form onSubmit={e => {e.preventDefault(); if (draft.trim()) onSave(draft.trim())}}>
      <div className="form-fields">
        <label>Workspace name<input required maxLength={45} value={draft} onChange={e => setDraft(e.target.value)}/></label>
        <div className="export-box"><div><strong>Export workspace</strong><p>Download your tasks and subjects as a JSON file.</p></div><button type="button" className="secondary-button" onClick={onExport}>Export</button></div>
      </div>
      <div className="modal-actions"><span className="spacer"/><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit">Save changes</button></div>
    </form>
  </Modal>
}
