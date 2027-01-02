import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck,
  ClipboardList, FlaskConical, Layers3, LayoutDashboard, ListTodo, Pencil,
  Plus, Search, Settings2, SlidersHorizontal, Sparkles, X, Menu, Calendar,
  BriefcaseBusiness, GraduationCap, Sun, Moon, LogOut, ChevronDown,
} from 'lucide-react'
import { addDays, dateKey, dueLabel, formatDate, weekStart } from './data'

export { BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck,
  ClipboardList, FlaskConical, Layers3, LayoutDashboard, ListTodo, Pencil,
  Plus, Search, Settings2, SlidersHorizontal, Sparkles, X, Menu, Calendar,
  BriefcaseBusiness, GraduationCap, Sun, Moon, LogOut, ChevronDown }

export function Dropdown({ value, options, onChange, disabled = false, className = '' }) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const itemsRef = useRef(null)
  const normalized = options.map(option => typeof option === 'string' ? {value: option, label: option} : option)
  const selected = normalized.find(option => option.value === value) || normalized[0]
  useEffect(() => {
    if (!open) return
    const outside = event => { if (!rootRef.current?.contains(event.target) && !itemsRef.current?.contains(event.target)) setOpen(false) }
    const escape = event => { if (event.key === 'Escape') { setOpen(false); triggerRef.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    requestAnimationFrame(() => itemsRef.current?.querySelector('[aria-selected="true"]')?.focus())
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  useEffect(() => {
    if (!open) return
    const place = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const below = window.innerHeight - rect.bottom - 12
      const above = rect.top - 12
      const openAbove = below < 170 && above > below
      const maxHeight = Math.max(100, Math.min(190, openAbove ? above : below))
      setPosition({left:rect.left, width:rect.width, maxHeight, ...(openAbove ? {bottom:window.innerHeight - rect.top + 5} : {top:rect.bottom + 5})})
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [open])
  const choose = option => { onChange(option.value); setOpen(false); requestAnimationFrame(() => triggerRef.current?.focus()) }
  const move = (event, step) => {
    const items = [...(itemsRef.current?.querySelectorAll('[role="option"]') || [])]
    const index = items.indexOf(document.activeElement)
    const next = items[(index + step + items.length) % items.length]
    if (next) { event.preventDefault(); next.focus() }
  }
  return <div className={`themed-select ${open ? 'is-open' : ''} ${className}`} ref={rootRef}>
    <button ref={triggerRef} type="button" className="themed-select-trigger" disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
      onClick={() => setOpen(value => !value)} onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true) }
      }}>
      <span>{selected?.label ?? ''}</span><ChevronDown size={16} aria-hidden="true"/>
    </button>
    {open && position && createPortal(<div className="themed-select-menu themed-select-menu-portal" style={position} ref={itemsRef} role="listbox">
      {normalized.map(option => <button type="button" role="option" aria-selected={option.value === value} key={option.value}
        className={`themed-select-option ${option.value === value ? 'selected' : ''}`}
        onKeyDown={event => { if (event.key === 'ArrowDown') move(event, 1); else if (event.key === 'ArrowUp') move(event, -1); else if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); choose(option)} }}
        onClick={() => choose(option)}>{option.label}</button>)}
    </div>, document.body)}
  </div>
}

export function Brand() {
  return <div className="brand">
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none"><path d="M8 20.5 18 8l10 12.5-10 8-10-8Z" fill="currentColor" opacity=".24"/><path d="m8 17 10-9 10 9-10 8-10-8Z" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round"/><path d="m11 23 7 5 7-5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </span>
    <span>daymark<span className="brand-period">.</span></span>
  </div>
}

const subjectIcons = [BookOpen, Layers3, FlaskConical, BriefcaseBusiness, GraduationCap, ClipboardList]
export function SubjectIcon({ subject, size = 17 }) {
  const index = ['violet', 'blue', 'amber', 'teal', 'rose', 'slate'].indexOf(subject.color)
  const Icon = subjectIcons[index] || BookOpen
  return <Icon size={size} strokeWidth={1.8} />
}

const navItems = [
  ['overview', 'Overview', LayoutDashboard],
  ['tasks', 'All tasks', ListTodo],
  ['calendar', 'Calendar', CalendarDays],
  ['completed', 'Completed', CircleCheck],
]
export function Sidebar({ view, subjects, tasks, workspaceName, navigate, onSubject, onSettings, onLogout, mobileOpen, close }) {
  return <>
    {mobileOpen && <div className="sidebar-backdrop" onClick={close} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Brand /><button className="icon-button mobile-close" onClick={close} aria-label="Close navigation"><X size={19}/></button></div>
      <div className="side-scroll">
        <div className="side-label">Workspace</div>
        <nav className="main-nav" aria-label="Workspace">
          {navItems.map(([id, label, Icon]) => <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => navigate(id)}>
            <Icon size={19} strokeWidth={1.8}/><span>{label}</span>
          </button>)}
        </nav>
        <div className="side-divider" />
        <div className="side-label side-label-row"><span>Subjects</span><button className="small-icon" onClick={() => onSubject()} aria-label="Create subject" title="Create subject"><Plus size={17}/></button></div>
        <div className="subject-nav">
          {subjects.map(subject => <div className={`subject-nav-row ${view === subject.id ? 'active' : ''}`} key={subject.id}>
            <button className="subject-link" onClick={() => navigate(subject.id)}>
              <span className={`subject-icon tone-${subject.color}`}><SubjectIcon subject={subject}/></span>
              <span className="subject-name">{subject.name}</span>
              <span className="subject-count">{tasks.filter(t => t.subjectId === subject.id && !t.done).length}</span>
            </button>
          </div>)}
          <button className="add-subject" onClick={() => onSubject()}><span className="add-subject-icon"><Plus size={15}/></span>Add subject</button>
        </div>
      </div>
      <button className="workspace-switch" onClick={onSettings}>
        <span className="workspace-avatar"><Layers3 size={20}/></span>
        <span className="workspace-copy"><strong>{workspaceName}</strong><small>Synced to your account</small></span>
        <Settings2 size={17} className="workspace-settings"/>
      </button>
      <button className="sidebar-logout" onClick={onLogout}><LogOut size={16}/> Log out</button>
    </aside>
  </>
}

export function ProgressHero({ completed, total, overdue = 0, dueSoon = 0 }) {
  const percent = total ? Math.round(completed / total * 100) : 0
  const headline = !total ? 'A fresh start.' : completed === total ? 'All caught up.' : percent >= 50 ? 'You’re building momentum.' : 'Make room for progress.'
  const progressHue = 265 - percent * 0.95
  return <section className="progress-hero" style={{'--progress-hue': progressHue}} aria-label="Overall task progress">
    <div className="hero-content">
      <div className="hero-eyebrow"><Sparkles size={14}/> Overall progress</div>
      <h2>{headline}</h2>
      <p>{total ? <><strong>{completed} of {total}</strong> tasks completed.</> : 'Add your first task and start building momentum.'}</p>
      <div className="hero-track"><span style={{ width: `${percent}%` }}/></div>
      <div className="hero-stats" aria-label={`${total} total tasks, ${overdue} overdue, ${dueSoon} due soon`}>
        <span><i className="stat-open"/><b>{total}</b> {total === 1 ? 'task' : 'tasks'}</span><span><i className="stat-overdue"/><b>{overdue}</b> overdue</span><span><i className="stat-soon"/><b>{dueSoon}</b> due soon</span>
      </div>
    </div>
    <svg className="hero-art" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ringGradient" x1="0" x2="1" y1="0" y2="1"><stop stopColor="hsl(var(--progress-hue) 75% 88%)"/><stop offset="1" stopColor="hsl(calc(var(--progress-hue) + 18) 78% 72%)"/></linearGradient>
        <radialGradient id="discGradient"><stop stopColor="#51376b"/><stop offset="1" stopColor="#39234e"/></radialGradient>
      </defs>
      <g transform="rotate(-24 206 110)" fill="none" stroke="#d3aaff" strokeWidth="1" opacity=".28">
        {Array.from({length: 12}, (_, i) => <ellipse key={i} cx="206" cy="110" rx={77 + i * 12} ry={42 + i * 6}/>)}
      </g>
      <g fill="#e9ceff" opacity=".85"><path d="M69 54l2.1 6.1 6.1 2.1-6.1 2.1L69 71l-2.1-6.7-6.1-2.1 6.1-2.1Z"/><path d="m333 147 1.6 4.5 4.4 1.5-4.4 1.5-1.6 4.5-1.5-4.5-4.5-1.5 4.5-1.5Z"/><circle cx="309" cy="42" r="2"/><circle cx="101" cy="171" r="2"/></g>
      <circle cx="206" cy="110" r="89" fill="none" stroke="#e2d5ff" strokeWidth="1.5" opacity=".24"/>
      <circle cx="206" cy="110" r="78" fill="#e8dcff" opacity=".11"/>
      <circle cx="206" cy="110" r="73" fill="url(#discGradient)" stroke="#d8c3ff" strokeOpacity=".58"/>
      <circle cx="206" cy="110" r="65" fill="none" stroke="#745392" strokeWidth="8"/>
      <circle className="progress-ring" cx="206" cy="110" r="65" fill="none" stroke="url(#ringGradient)" strokeWidth="8" strokeLinecap="round" style={{strokeDasharray:`${percent * 4.084} 408.4`}} transform="rotate(-90 206 110)"/>
      <text x="206" y="109" textAnchor="middle" fill="#fff" fontSize="32" fontWeight="700" fontFamily="inherit">{percent}%</text>
      <text x="206" y="130" textAnchor="middle" fill="#e4d9f5" fontSize="10" letterSpacing="1.3" fontWeight="650" fontFamily="inherit">COMPLETE</text>
    </svg>
  </section>
}

export function WeekCard({ anchor, setAnchor, selected, onSelect, tasks }) {
  const start = weekStart(anchor)
  const days = Array.from({length: 7}, (_, i) => addDays(start, i))
  const end = days[6]
  const range = start.getMonth() === end.getMonth()
    ? `${new Intl.DateTimeFormat('en', {month: 'short'}).format(start)} ${start.getDate()}–${end.getDate()}`
    : `${new Intl.DateTimeFormat('en', {month: 'short', day: 'numeric'}).format(start)} – ${new Intl.DateTimeFormat('en', {month: 'short', day: 'numeric'}).format(end)}`
  return <section className="panel week-card">
    <div className="card-heading"><div><div className="section-kicker">Schedule</div><h3>Weekly planner</h3></div><span className="heading-icon"><CalendarDays size={19}/></span></div>
    <div className="week-range"><span>{range}</span><div className="arrow-group">
      <button className="small-icon" onClick={() => setAnchor(addDays(start, -7))} aria-label="Previous week"><ChevronLeft size={16}/></button>
      <button className="small-icon" onClick={() => setAnchor(addDays(start, 7))} aria-label="Next week"><ChevronRight size={16}/></button>
    </div></div>
    <div className="week-days">
      {days.map(d => {
        const key = dateKey(d)
        const hasTasks = tasks.some(t => t.due === key && !t.done)
        return <button key={key} className={`day-cell ${key === selected ? 'selected' : ''} ${key === dateKey() ? 'is-today' : ''}`} onClick={() => onSelect(key)} aria-label={formatDate(key, {weekday:'long', month:'long', day:'numeric'})} aria-pressed={key === selected}>
          <span>{new Intl.DateTimeFormat('en', {weekday:'short'}).format(d).slice(0, 2)}</span><strong>{d.getDate()}</strong><i className={hasTasks ? 'has-tasks' : ''}/>
        </button>
      })}
    </div>
    <div className="planner-legend"><span className="legend-dot"/> Tasks scheduled</div>
  </section>
}

export function SubjectProgress({ subjects, tasks, onSelect, onAdd }) {
  return <section className="panel subject-progress">
    <div className="card-heading"><div><div className="section-kicker">Breakdown</div><h3>Subject progress</h3></div><span className="heading-icon"><Layers3 size={19}/></span></div>
    <div className="progress-list">
      {subjects.map(subject => {
        const all = tasks.filter(t => t.subjectId === subject.id)
        const done = all.filter(t => t.done).length
        const percent = all.length ? Math.round(done / all.length * 100) : 0
        return <button className="progress-item" key={subject.id} onClick={() => onSelect(subject.id)}>
          <span className="progress-label"><span className={`color-dot dot-${subject.color}`}/><strong>{subject.name}</strong><small>{done}/{all.length}</small></span>
          <span className="subject-track"><i className={`fill-${subject.color}`} style={{width: `${percent}%`}}/></span>
        </button>
      })}
      {!subjects.length && <button className="text-button" onClick={onAdd}><Plus size={15}/> Add your first subject</button>}
    </div>
  </section>
}

export function TaskRow({ task, subject, onToggle, onEdit }) {
  return <div className={`task-row ${task.done ? 'task-done' : ''}`}>
    <button className="task-check" onClick={() => onToggle(task.id)} aria-label={`${task.done ? 'Mark incomplete' : 'Complete'}: ${task.title}`} aria-pressed={task.done}>{task.done && <Check size={15} strokeWidth={2.6}/>}</button>
    <button className="task-body" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}>
      <strong>{task.title}</strong>
      <span className="task-meta">
        <span className={`meta-subject tone-${subject?.color || 'slate'}`}><i className={`color-dot dot-${subject?.color || 'slate'}`}/>{subject?.name || 'Inbox'}</span>
        {task.category && <><i className="meta-divider"/> <span>{task.category}</span></>}
        <><i className="meta-divider"/> <span className={task.due && task.due < dateKey() && !task.done ? 'overdue' : ''}>{task.due && task.due < dateKey() && !task.done ? `Overdue · ${formatDate(task.due)}` : task.due ? `Due ${dueLabel(task.due)}` : 'No deadline'}</span></>
      </span>
    </button>
    <span className={`priority priority-${task.priority.toLowerCase()}`}><i/>{task.priority}</span>
    <button className="row-edit small-icon" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}><Pencil size={15}/></button>
  </div>
}

export function Modal({ title, subtitle, onClose, children, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const prior = document.activeElement
    const timer = setTimeout(() => (ref.current?.querySelector('input, textarea, select') || ref.current?.querySelector('button'))?.focus(), 30)
    return () => { clearTimeout(timer); prior?.focus?.() }
  }, [])
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
      <div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19}/></button></div>
      {children}
    </section>
  </div>
}
