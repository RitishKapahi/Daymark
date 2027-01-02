import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Modal, Plus, Search, X, SubjectIcon } from './UI'
import { ChevronDown, Inbox, Upload, Download } from 'lucide-react'
import { COLORS, dueLabel, makeId } from './data'

function parseWorkspaceBackup(raw, currentName) {
  if (raw?.schemaVersion !== undefined && raw.schemaVersion !== 1) throw new Error('This backup version is not supported.')
  const source = raw?.schemaVersion === 1 ? raw.workspace : raw
  const invalid = () => { throw new Error('This file does not match the Daymark backup format.') }
  const isObject = value => value && typeof value === 'object' && !Array.isArray(value)
  const validText = (value, max, allowEmpty = false) => typeof value === 'string' && value.length <= max && (allowEmpty || value.trim().length > 0)
  if (!isObject(source) || !Array.isArray(source.subjects) || source.subjects.length > 100 || !Array.isArray(source.tasks) || source.tasks.length > 5000) invalid()
  if (source.workspaceName !== undefined && !validText(source.workspaceName, 45)) invalid()
  const colors = ['violet','blue','amber','teal','rose','slate']
  const priorities = ['Low','Medium','High']
  const parsed = {
    workspaceName: source.workspaceName?.trim(),
    subjects: source.subjects.map(subject => {
      if (!isObject(subject) || !validText(subject.id, 80) || !validText(subject.name, 60) || !colors.includes(subject.color) || !Array.isArray(subject.categories) || subject.categories.length > 30 || subject.categories.some(category => !validText(category, 60))) invalid()
      return {id:subject.id, name:subject.name.trim(), color:subject.color, categories:subject.categories.map(category => category.trim())}
    }),
    tasks: source.tasks.map(task => {
      if (!isObject(task) || !validText(task.id, 80) || !validText(task.title, 160) || !priorities.includes(task.priority) || typeof task.done !== 'boolean') invalid()
      const description = task.description ?? ''
      const subjectId = task.subjectId ?? ''
      const category = task.category ?? ''
      const due = task.due
      if (!validText(description, 5000, true) || !validText(subjectId, 80, true) || !validText(category, 60, true) || typeof due !== 'string' || !(due === '' || /^\d{4}-\d{2}-\d{2}$/.test(due))) invalid()
      if (task.created !== undefined && (typeof task.created !== 'number' || !Number.isFinite(task.created))) invalid()
      if (task.version !== undefined && (!Number.isInteger(task.version) || task.version < 0)) invalid()
      return {id:task.id, title:task.title.trim(), description, subjectId, category, priority:task.priority, due, done:task.done, created:task.created ?? Date.now(), ...(task.version !== undefined ? {version:task.version} : {})}
    }),
  }
  const subjectIds = new Set(parsed.subjects.map(s => s.id))
  const subjectNames = new Set(parsed.subjects.map(s => s.name.toLocaleLowerCase()))
  if (subjectIds.size !== parsed.subjects.length) throw new Error('The backup contains duplicate subject IDs.')
  if (subjectNames.size !== parsed.subjects.length) throw new Error('The backup contains duplicate subject names.')
  const taskIds = new Set(parsed.tasks.map(t => t.id))
  if (taskIds.size !== parsed.tasks.length) throw new Error('The backup contains duplicate task IDs.')
  for (const task of parsed.tasks) {
    if (task.subjectId && !subjectIds.has(task.subjectId)) throw new Error(`“${task.title}” refers to a subject that is missing from the backup.`)
    const subject = parsed.subjects.find(item => item.id === task.subjectId)
    if (task.category && !subject?.categories.includes(task.category)) throw new Error(`“${task.title}” refers to a subcategory that is missing from its subject.`)
  }
  return { ...parsed, workspaceName: parsed.workspaceName || currentName, taskResetVersion: 2 }
}

function SubjectPicker({ value, subjects, onChange, onCreate }) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const selected = subjects.find(s => s.id === value)
  const menuId = 'subject-picker-options'

  useLayoutEffect(() => {
    if (!open) return
    const placeMenu = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const width = Math.min(rect.width, window.innerWidth - 24)
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))
      const below = window.innerHeight - rect.bottom - 16
      const above = rect.top - 16
      const openAbove = below < 190 && above > below
      const maxHeight = Math.max(120, Math.min(280, openAbove ? above : below))
      setPosition({ left, width, maxHeight, ...(openAbove ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }) })
    }
    placeMenu()
    window.addEventListener('resize', placeMenu)
    window.addEventListener('scroll', placeMenu, true)
    return () => {
      window.removeEventListener('resize', placeMenu)
      window.removeEventListener('scroll', placeMenu, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const closeOutside = event => {
      if (!rootRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    requestAnimationFrame(() => {
      const options = menuRef.current?.querySelectorAll('[role="option"]')
      const selectedOption = [...(options || [])].find(option => option.getAttribute('aria-selected') === 'true')
      ;(selectedOption || options?.[0])?.focus()
    })
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  const close = () => { setOpen(false); requestAnimationFrame(() => triggerRef.current?.focus()) }
  const choose = id => { onChange(id); close() }
  const moveOption = (event, direction) => {
    const options = [...(menuRef.current?.querySelectorAll('[role="option"]') || [])]
    const index = options.indexOf(document.activeElement)
    const next = options[(index + direction + options.length) % options.length]
    if (next) { event.preventDefault(); next.focus() }
  }

  return <div className="subject-select-wrap" ref={rootRef}>
    <button ref={triggerRef} type="button" className={`subject-select-trigger ${open ? 'is-open' : ''}`}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={menuId}
      onClick={() => setOpen(value => !value)}
      onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen(true) } }}>
      <span className="subject-select-value">
        {selected ? <span className={`subject-icon tone-${selected.color}`}><SubjectIcon subject={selected} size={15}/></span> : <span className="subject-select-inbox"><Inbox size={15}/></span>}
        <span>{selected?.name || 'Inbox · no subject'}</span>
      </span>
      <ChevronDown className="subject-select-chevron" size={17}/>
    </button>
    {open && position && createPortal(<div className="subject-select-popover" style={position} ref={menuRef}>
      <div id={menuId} className="subject-select-options" role="listbox" aria-label="Choose a subject"
        onKeyDown={event => {
          if (event.key === 'ArrowDown') moveOption(event, 1)
          else if (event.key === 'ArrowUp') moveOption(event, -1)
          else if (event.key === 'Escape') { event.preventDefault(); close() }
          else if (event.key === 'Tab') setOpen(false)
        }}>
        <button type="button" role="option" aria-selected={!value} className={`subject-select-option ${!value ? 'selected' : ''}`} onClick={() => choose('')}>
          <span className="subject-select-inbox"><Inbox size={15}/></span><span>Inbox · no subject</span>{!value && <Check size={15} className="subject-option-check"/>}
        </button>
        {subjects.map(item => <button type="button" role="option" aria-selected={value === item.id} key={item.id}
          className={`subject-select-option ${value === item.id ? 'selected' : ''}`} onClick={() => choose(item.id)}>
          <span className={`subject-icon tone-${item.color}`}><SubjectIcon subject={item} size={15}/></span><span>{item.name}</span>{value === item.id && <Check size={15} className="subject-option-check"/>}
        </button>)}
      </div>
      <div className="subject-select-divider" />
      <button type="button" className="subject-select-create" onClick={() => { setOpen(false); onCreate() }}><Plus size={15}/> Create subject</button>
    </div>, document.body)}
  </div>
}

export function TaskEditor({ task, subjects, onSave, onDelete, onClose, onCreateSubject }) {
  const [draft, setDraft] = useState(() => ({
    id: task?.id || makeId(), title: task?.title || '', description: task?.description || '',
    subjectId: task?.subjectId || '', category: task?.category || '', priority: task?.priority || 'Medium',
    due: task?.due ?? '', done: task?.done || false, created: task?.created || Date.now(),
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
          <label>Subject<SubjectPicker value={draft.subjectId} subjects={subjects} onChange={id => setDraft(d => ({...d, subjectId:id, category:''}))} onCreate={() => onCreateSubject(draft)}/></label>
          <label>Subcategory<select value={draft.category} onChange={e => update('category', e.target.value)} disabled={!subject}>
            <option value="">None</option>
            {subject?.categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select></label>
          <label>Deadline <span className="optional">Optional</span><input type="date" value={draft.due} onChange={e => update('due', e.target.value)}/></label>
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

export function SettingsDialog({ name, onSave, onClose, onExport, onImport }) {
  const [draft, setDraft] = useState(name)
  const [importError, setImportError] = useState('')
  const [importBackup, setImportBackup] = useState(null)
  const fileInput = useRef(null)
  const readBackup = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportError('')
    setImportBackup(null)
    if (file.size > 25 * 1024 * 1024) { setImportError('This backup is too large. Choose a file under 25 MB.'); return }
    try {
      const backup = parseWorkspaceBackup(JSON.parse(await file.text()), name)
      setImportBackup({fileName:file.name, workspace:backup})
    } catch (error) {
      setImportError(error instanceof SyntaxError
        ? 'This file is not a JSON backup. Choose a .json file exported from Daymark.'
        : error.message || 'This file could not be read.')
    }
  }
  return <Modal title="Workspace settings" subtitle="Your tasks sync with your account across devices." onClose={onClose}>
    <form onSubmit={e => {e.preventDefault(); if (draft.trim()) onSave(draft.trim())}}>
      <div className="form-fields">
        <label>Workspace name<input required maxLength={45} value={draft} onChange={e => setDraft(e.target.value)}/></label>
        <div className="backup-tools">
          <div className="export-box"><div><strong>Export backup</strong><p>Save a copy of your tasks and subjects as JSON.</p></div><button type="button" className="secondary-button" onClick={onExport}><Download size={15}/> Export</button></div>
          <div className="export-box"><div><strong>Restore backup</strong><p>Import a Daymark JSON backup into this account.</p></div><input ref={fileInput} className="backup-file-input" type="file" accept=".json,application/json" onChange={readBackup}/><button type="button" className="secondary-button" onClick={()=>fileInput.current?.click()}><Upload size={15}/> Import</button></div>
          {importError && <p className="form-error" role="alert">{importError}</p>}
          {importBackup && <div className="import-confirm">
            <strong>Replace this workspace?</strong>
            <p>{importBackup.fileName} contains {importBackup.workspace.tasks.length} task{importBackup.workspace.tasks.length === 1 ? '' : 's'} and {importBackup.workspace.subjects.length} subject{importBackup.workspace.subjects.length === 1 ? '' : 's'}. Importing replaces the current tasks and subjects, then syncs them to this account.</p>
            <div><button type="button" className="text-button" onClick={()=>setImportBackup(null)}>Cancel</button><button type="button" className="primary-button" onClick={()=>onImport(importBackup.workspace)}>Replace workspace</button></div>
          </div>}
        </div>
      </div>
      <div className="modal-actions"><span className="spacer"/><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit">Save changes</button></div>
    </form>
  </Modal>
}
