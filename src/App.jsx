import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Brand, Sidebar, ProgressHero, WeekCard, SubjectProgress, TaskRow, SubjectIcon,
  CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck, Menu, Pencil, Dropdown,
  Plus, Search, SlidersHorizontal, X, Sun, Moon,
} from './UI'
import { TaskEditor, SubjectEditor, SearchDialog, SettingsDialog } from './Editors'
import { addDays, dateKey, dueLabel, formatDate, groupTasksByUrgency, parseDate, weekStart } from './data'
import './App.css'
import Auth from './Auth'

const labels = { overview: 'Overview', tasks: 'All tasks', calendar: 'Calendar', completed: 'Completed' }
const today = dateKey()

function CalendarView({ month, setMonth, selected, setSelected, tasks, renderTask, onNew }) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const start = weekStart(first)
  const days = Array.from({length: 42}, (_, i) => addDays(start, i))
  const shift = n => setMonth(new Date(first.getFullYear(), first.getMonth() + n, 1))
  const selectedTasks = tasks.filter(t => t.due === selected)
  return <div className="calendar-layout">
    <section className="panel month-panel">
      <div className="month-heading"><h3>{new Intl.DateTimeFormat('en', {month:'long', year:'numeric'}).format(first)}</h3>
        <div className="arrow-group"><button className="small-icon" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={18}/></button><button className="small-icon" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={18}/></button></div>
      </div>
      <div className="month-grid">
        {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => <span className="month-day-name" key={d}>{d}</span>)}
        {days.map(d => {
          const key = dateKey(d), dayTasks = tasks.filter(t => t.due === key)
          const count = dayTasks.filter(t => !t.done).length
          return <button key={key} data-density={Math.min(count, 6)} className={`month-cell ${d.getMonth() !== first.getMonth() ? 'outside' : ''} ${key === selected ? 'selected' : ''}`} onClick={() => {setSelected(key); if (d.getMonth() !== first.getMonth()) setMonth(new Date(d.getFullYear(), d.getMonth(), 1))}}>
            <span className={key === today ? 'today-number' : ''}>{d.getDate()}</span>{count > 0 && <small>{count} task{count !== 1 ? 's' : ''}</small>}
            {dayTasks.length > 0 && <span className="calendar-preview" role="tooltip">
              <strong>{formatDate(key, {month:'short', day:'numeric'})}</strong>
              {[...dayTasks].sort((a,b) => ['High','Medium','Low'].indexOf(a.priority) - ['High','Medium','Low'].indexOf(b.priority)).map(t => <span className="preview-task" key={t.id}>
                <i className={`preview-dot preview-${t.priority.toLowerCase()}`}/><span>{t.title}{t.done ? ' · Done' : ''}</span><b>{t.priority}</b>
              </span>)}
            </span>}
          </button>
        })}
      </div>
    </section>
    <section className="panel task-panel calendar-tasks">
      <div className="task-panel-heading"><div><div className="section-kicker">Day details</div><h3>{formatDate(selected, {weekday:'long', month:'short', day:'numeric'})}</h3></div><button className="small-icon" onClick={() => onNew({due:selected})} aria-label="Add task for selected day"><Plus size={19}/></button></div>
      {selectedTasks.length ? selectedTasks.map(renderTask) : <div className="empty-state"><CalendarDays size={25}/><strong>Nothing scheduled</strong><span>Add a task for this day.</span></div>}
    </section>
  </div>
}

function App() {
  const [auth, setAuth] = useState(undefined)
  const [data, setData] = useState(null)
  const workspaceRevision = useRef(0)
  const [startupError, setStartupError] = useState('')
  const [startupAttempt, setStartupAttempt] = useState(0)
  const [syncError, setSyncError] = useState('')
  const [syncConflict, setSyncConflict] = useState(false)
  const [conflictWorkspace, setConflictWorkspace] = useState(null)
  const [syncAttempt, setSyncAttempt] = useState(0)
  const syncQueue = useRef(Promise.resolve())
  const syncGeneration = useRef(0)
  useEffect(() => {
    let cancelled=false
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),12000)
    async function loadWorkspace() {
      try {
        const session=await fetch('/api/auth/me',{credentials:'include',signal:controller.signal})
        if(session.status===401){if(!cancelled){setAuth(null);setData(null);setStartupError('')}return}
        if(!session.ok)throw new Error('Could not check your account')
        const result=await session.json()
        if(cancelled)return
        setAuth(result.user)
        const response=await fetch('/api/workspace',{credentials:'include',signal:controller.signal})
        if(!response.ok)throw new Error('Could not load your workspace')
        const workspace=await response.json()
        if(!cancelled){workspaceRevision.current=workspace.revision ?? 0;setData({...workspace,taskResetVersion:2});setStartupError('')}
      } catch {
        if(!cancelled){setAuth(undefined);setData(null);setStartupError('Your account service could not be reached. Check the server and try again.')}
      } finally {clearTimeout(timeout)}
    }
    loadWorkspace()
    return()=>{cancelled=true;clearTimeout(timeout);controller.abort()}
  },[startupAttempt])
  const [theme, setTheme] = useState(() => {
    try { return sessionStorage.getItem('daymark-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { sessionStorage.setItem('daymark-theme', theme) } catch { /* Session storage may be unavailable. */ }
  }, [theme])
  const [view, setView] = useState('overview')
  const [tab, setTab] = useState('all')
  const [selectedDay, setSelectedDay] = useState(today)
  const [weekAnchor, setWeekAnchor] = useState(new Date())
  const [month, setMonth] = useState(new Date())
  const [modal, setModal] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const filterWrapRef = useRef(null)
  const [priority, setPriority] = useState('All')
  const [sort, setSort] = useState('Priority')
  const [deadlineFilter, setDeadlineFilter] = useState('All deadlines')
  const [taskStatus, setTaskStatus] = useState('All')
  const [subjectFilter, setSubjectFilter] = useState('All subjects')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [storageError, setStorageError] = useState(false)
  useEffect(() => {
    if (!filterOpen) return
    const closeOnOutsideClick = event => {
      if (!filterWrapRef.current?.contains(event.target)) setFilterOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [filterOpen])
  const { subjects = [], tasks = [] } = data || {}
  const workspaceName = data?.workspaceName || auth?.workspaceName || 'Personal workspace'
  const subject = subjects.find(s => s.id === view)
  const pageLabel = subject?.name || labels[view] || 'Overview'

  useEffect(() => {
    if(!auth || !data || syncConflict)return
    const snapshot=data
    const generation=syncGeneration.current
    const timer=setTimeout(()=>{
      syncQueue.current=syncQueue.current.catch(()=>{}).then(()=>generation === syncGeneration.current ? fetch('/api/workspace',{method:'PUT',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({...snapshot,revision:workspaceRevision.current})}) : null)
        .then(async r=>{
          if(!r || generation !== syncGeneration.current)return
          const result=await r.json().catch(()=>({}))
          if(r.status===409 && result.error?.code==='WORKSPACE_CONFLICT'){
            syncGeneration.current+=1
            setConflictWorkspace(result.workspace)
            setSyncConflict(true)
            setSyncError(result.error.message)
            return
          }
          if(!r.ok)throw new Error(result.error?.message||'Sync failed')
          setSyncError('')
          if(Number.isInteger(result.revision)) workspaceRevision.current=result.revision
        })
        .catch(e=>setSyncError(e.message))
    },350)
    return()=>clearTimeout(timer)
  },[data,auth,syncConflict,syncAttempt])
  useEffect(() => {
    const handleKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {e.preventDefault(); setModal({type:'search'}); setMobileOpen(false); return}
      if (e.key === 'Escape') {setModal(null); setMobileOpen(false); setFilterOpen(false); return}
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]') || e.metaKey || e.ctrlKey || e.altKey || modal) return
      if (e.key.toLowerCase() === 'n') {e.preventDefault(); setModal({type:'task', task:{subjectId:subject?.id || ''}})}
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [modal, subject])

  function navigate(next) {
    setView(next); setMobileOpen(false); setFilterOpen(false); setPriority('All'); setCategoryFilter('All'); setSort('Priority'); setDeadlineFilter('All deadlines'); setTaskStatus('All'); setSubjectFilter('All subjects')
    setTab('all')
    setSelectedDay(today)
    if (next === 'calendar') {setMonth(new Date()); setSelectedDay(today)}
    if (next === 'overview') setWeekAnchor(new Date())
    window.scrollTo({top:0, behavior:'smooth'})
  }
  const newTask = (extra = {}) => setModal({type:'task', task:{subjectId:subject?.id || '', ...extra}})
  const editTask = task => setModal({type:'task', task})
  const toggleTask = id => setData(d => ({...d, tasks:d.tasks.map(t => t.id === id ? {...t, done:!t.done} : t)}))
  const saveTask = task => {
    setData(d => ({...d, tasks:d.tasks.some(t => t.id === task.id) ? d.tasks.map(t => t.id === task.id ? task : t) : [...d.tasks, task]}))
    setModal(null)
  }
  const deleteTask = id => {setData(d => ({...d, tasks:d.tasks.filter(t => t.id !== id)})); setModal(null)}
  const saveSubject = saved => {
    const returnDraft = modal?.returnDraft
    setData(d => {
      const exists = d.subjects.some(s => s.id === saved.id)
      return {...d, subjects:exists ? d.subjects.map(s => s.id === saved.id ? saved : s) : [...d.subjects, saved],
        tasks:d.tasks.map(t => t.subjectId === saved.id && t.category && !saved.categories.includes(t.category) ? {...t, category:''} : t)}
    })
    setModal(returnDraft ? {type:'task', task:{...returnDraft, subjectId:saved.id, category:''}} : null)
  }
  const deleteSubject = id => {
    setData(d => ({...d, subjects:d.subjects.filter(s => s.id !== id), tasks:d.tasks.map(t => t.subjectId === id ? {...t, subjectId:'', category:''} : t)}))
    setModal(null); if (view === id) navigate('tasks')
  }
  async function logout() {
    await fetch('/api/auth/logout',{method:'POST',credentials:'include'})
    syncGeneration.current+=1
    setData(null);setAuth(null);workspaceRevision.current=0;setSyncConflict(false);setConflictWorkspace(null)
  }
  const visibleTasks = useMemo(() => {
    let list = tasks.filter(t => {
      if (subject && t.subjectId !== subject.id) return false
      if (view === 'completed' && !t.done) return false
      if (view === 'overview') {
        if (tab === 'day' && t.due !== selectedDay) return false
        if (subjectFilter !== 'All subjects' && t.subjectId !== subjectFilter) return false
        if (taskStatus === 'Open' && t.done) return false
        if (taskStatus === 'Completed' && !t.done) return false
        const nextWeek = dateKey(addDays(new Date(), 7))
        if (deadlineFilter === 'Overdue' && (t.done || !t.due || t.due >= today)) return false
        if (deadlineFilter === 'Due today' && t.due !== today) return false
        if (deadlineFilter === 'Next 7 days' && (!t.due || t.due <= today || t.due > nextWeek)) return false
        if (deadlineFilter === 'Later' && (!t.due || t.due <= nextWeek)) return false
        if (deadlineFilter === 'No deadline' && t.due) return false
      }
      if (view !== 'overview' && view !== 'completed') {
        if (tab === 'open' && t.done) return false
        if (tab === 'done' && !t.done) return false
      }
      if (priority !== 'All' && t.priority !== priority) return false
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false
      return true
    })
    const rank = {High:0, Medium:1, Low:2}
    return [...list].sort((a,b) => {
      if (sort === 'Due date') return (a.due || '9999').localeCompare(b.due || '9999')
      if (sort === 'Priority') return rank[a.priority] - rank[b.priority]
      return (a.due || '9999-12-31').localeCompare(b.due || '9999-12-31') || Number(a.done) - Number(b.done) || a.created - b.created
    })
  }, [tasks, subject, view, tab, selectedDay, priority, categoryFilter, sort, deadlineFilter, taskStatus, subjectFilter])
  const groupedTasks = useMemo(() => groupTasksByUrgency(visibleTasks, today), [visibleTasks])
  if(auth===undefined || (auth && !data)) return <main className="workspace-loading" aria-busy={!startupError}>
    <section className="workspace-loading-card" aria-live="polite">
      <Brand />
      <div className="loading-copy">
        <span className={`loading-status-dot ${startupError ? 'has-error' : ''}`} aria-hidden="true" />
        <h1>{startupError ? 'Still connecting' : 'Loading your workspace'}</h1>
        <p>{startupError || 'Syncing your tasks and subjects'}</p>
      </div>
      {startupError ? <button className="primary-button loading-retry" onClick={()=>{setStartupError('');setStartupAttempt(n=>n+1)}}>Try again</button> :
        <div className="loading-progress" role="progressbar" aria-label="Loading your workspace" aria-valuetext="Loading your workspace"><span /></div>}
    </section>
  </main>
  if(!auth) return <Auth onAuthenticated={async user=>{
    setAuth(user)
    try {
      const response=await fetch('/api/workspace',{credentials:'include'})
      if(!response.ok) throw new Error('Workspace request failed')
      const workspace=await response.json()
      workspaceRevision.current=workspace.revision ?? 0
      setData(workspace)
      setStartupError('')
    } catch {
      // Never autosync an empty placeholder after a failed read; that could erase
      // the account's real workspace on the next PUT.
      setData(null)
      setStartupError('Signed in, but your workspace could not be loaded. Check the connection and try again.')
    }
  }}/>
  function exportData() {
    const backup = {schemaVersion:1, exportedAt:new Date().toISOString(), workspace:data}
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], {type:'application/json'}))
    const a = document.createElement('a'); a.href = url; a.download = 'daymark-backup.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function importData(workspace) {
    setData({...workspace, revision:data?.revision ?? 0, taskResetVersion:2})
    setSyncError('')
    setModal(null)
  }
  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.done).length
  const openTasks = tasks.filter(t => !t.done)
  const overdueTasks = openTasks.filter(t => t.due && t.due < today).length
  const dueSoonTasks = openTasks.filter(t => t.due && t.due >= today && t.due <= dateKey(addDays(new Date(), 7))).length
  const renderTask = task => <TaskRow key={task.id} task={task} subject={subjects.find(s => s.id === task.subjectId)} onToggle={toggleTask} onEdit={editTask}/>
  const overview = view === 'overview'
  const tabs = [['all','All'],['open','Open'],['done','Completed']]
  const selectDay = day => {setSelectedDay(day); setTab('day'); setDeadlineFilter('All deadlines')}
  const headerSubtitle = overview ? 'A clear view of your tasks and progress.' : subject ? 'Your tasks and subcategories for this subject.' : view === 'calendar' ? 'See your schedule, one day at a time.' : view === 'completed' ? 'A record of everything you’ve finished.' : 'Every task in your workspace, in one place.'

  return <div className="app-shell">
    <Sidebar view={view} subjects={subjects} tasks={tasks} workspaceName={workspaceName} navigate={navigate}
      onSubject={s => {setMobileOpen(false); setModal({type:'subject', subject:s})}} onSettings={() => setModal({type:'settings'})} onLogout={logout} mobileOpen={mobileOpen} close={() => setMobileOpen(false)}/>
    <main className="main-area">
      <header className="topbar">
        <div className="breadcrumbs"><button className="icon-button menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><span>Workspace</span><ChevronRight size={15}/><strong>{pageLabel}</strong></div>
        <div className="top-actions">
          <button className="theme-toggle icon-button" onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')} aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'} title={theme === 'light' ? 'Dark theme' : 'Light theme'}>{theme === 'light' ? <Moon size={18}/> : <Sun size={18}/>}</button>
          <button className="search-trigger" onClick={() => setModal({type:'search'})}><Search size={17}/><span>Search anything</span><kbd>Ctrl K</kbd></button>
        </div>
      </header>
      <div className="content">
        <div className="page-heading">
          <div><div className="date-eyebrow"><span className="eyebrow-line"/>{formatDate(today, {weekday:'long', month:'long', day:'numeric'})}</div><h1>{pageLabel}</h1><p>{headerSubtitle}</p></div>
          <div className="heading-actions">{subject && <button className="secondary-button" onClick={() => setModal({type:'subject', subject})}><Pencil size={16}/> Edit subject</button>}
            <button className="primary-button new-task" onClick={() => newTask({due:(overview && tab === 'day') || view === 'calendar' ? selectedDay : ''})}><Plus size={19}/> New task</button></div>
        </div>
        {syncConflict && conflictWorkspace ? <div className="storage-warning sync-conflict" role="alert"><span>{syncError} Your local changes are still here until you choose to load the latest copy.</span><button className="secondary-button" onClick={()=>{workspaceRevision.current=conflictWorkspace.revision ?? 0;setData({...conflictWorkspace,taskResetVersion:2});setConflictWorkspace(null);setSyncConflict(false);setSyncError('')}}>Load latest copy</button></div> : syncError && <div className="storage-warning sync-conflict" role="alert"><span>Sync issue: {syncError}</span><button className="secondary-button" onClick={()=>setSyncAttempt(attempt=>attempt+1)}>Retry sync</button></div>}
        {overview && <ProgressHero completed={completedTasks} total={totalTasks} overdue={overdueTasks} dueSoon={dueSoonTasks}/>}
        {view === 'calendar' ? <CalendarView month={month} setMonth={setMonth} selected={selectedDay} setSelected={setSelectedDay} tasks={tasks} renderTask={renderTask} onNew={newTask}/> :
        <div className={overview ? 'dashboard-grid' : 'single-grid'}>
          <section className="panel task-panel">
            <div className="task-panel-heading">
              <div><div className="section-kicker">{overview ? `${taskStatus} tasks` : 'Task workspace'}</div><h3>{view === 'completed' ? 'Completed tasks' : overview ? 'All tasks' : 'Task list'} <span className="count-badge">{visibleTasks.length}</span></h3></div>
              <div className="filter-wrap" ref={filterWrapRef}><button className={`filter-button ${priority !== 'All' || sort !== 'Priority' || categoryFilter !== 'All' || (overview && (deadlineFilter !== 'All deadlines' || taskStatus !== 'All' || subjectFilter !== 'All subjects')) || filterOpen ? 'filter-active' : ''}`} onClick={() => setFilterOpen(!filterOpen)} aria-expanded={filterOpen}><SlidersHorizontal size={16}/> <span>Filter</span></button>
                {filterOpen && <div className="filter-popover">
                  {overview && <>
                    <label>Show<Dropdown value={taskStatus} onChange={setTaskStatus} options={['Open','Completed','All']}/></label>
                    <label>Deadline<Dropdown value={deadlineFilter} onChange={setDeadlineFilter} options={['All deadlines','Overdue','Due today','Next 7 days','Later','No deadline']}/></label>
                    <label>Subject<Dropdown value={subjectFilter} onChange={setSubjectFilter} options={[{value:'All subjects',label:'All subjects'}, ...subjects.map(item => ({value:item.id,label:item.name}))]}/></label>
                  </>}
                  <label>Priority<Dropdown value={priority} onChange={setPriority} options={['All','High','Medium','Low']}/></label>
                  <label>Sort by<Dropdown value={sort} onChange={setSort} options={['Default','Due date','Priority']}/></label>
                  {subject && <label>Subcategory<Dropdown value={categoryFilter} onChange={setCategoryFilter} options={['All', ...subject.categories]}/></label>}
                  <button className="text-button" onClick={() => {setPriority('All'); setSort('Priority'); setCategoryFilter('All'); setDeadlineFilter('All deadlines'); setTaskStatus('All'); setSubjectFilter('All subjects'); setFilterOpen(false)}}>Reset filters</button>
                </div>}
              </div>
            </div>
            {view !== 'completed' && (!overview || tab === 'day') && <div className="task-tabs">
              {!overview && tabs.map(([id, label]) => <button key={id} className={tab === id ? 'selected' : ''} onClick={() => {setTab(id); setFilterOpen(false)}}>{label}</button>)}
              {tab === 'day' && <button className="selected day-tab" onClick={() => setTab('all')}>{formatDate(selectedDay)} <X size={13}/></button>}
            </div>}
            <div className="task-list">
              {visibleTasks.length ? overview ? groupedTasks.map(group => <section className={`urgency-group urgency-${group.id}`} key={group.id}>
                <header><span>{group.title}</span><b>{group.tasks.length}</b></header>
                {group.tasks.map(renderTask)}
              </section>) : visibleTasks.map(renderTask) : <div className="empty-state"><CircleCheck size={26}/><strong>No tasks here yet</strong><span>Try another filter or add a new task.</span></div>}
            </div>
            {view !== 'completed' && <button className="add-task-row" onClick={() => newTask({due:tab === 'day' ? selectedDay : ''})}><Plus size={17}/> Add a task</button>}
          </section>
          {overview && <div className="right-column">
            <WeekCard anchor={weekAnchor} setAnchor={setWeekAnchor} selected={selectedDay} onSelect={selectDay} tasks={tasks}/>
            <SubjectProgress subjects={subjects} tasks={tasks} onSelect={navigate} onAdd={() => setModal({type:'subject'})}/>
          </div>}
        </div>}
      </div>
    </main>
    {modal?.type === 'task' && <TaskEditor key={modal.task?.id || 'new'} task={modal.task} subjects={subjects} onSave={saveTask} onDelete={deleteTask} onClose={() => setModal(null)} onCreateSubject={draft => setModal({type:'subject', returnDraft: modal.task?.id ? draft : {...draft, id:undefined}})}/>}
    {modal?.type === 'subject' && <SubjectEditor key={modal.subject?.id || 'new'} subject={modal.subject} subjects={subjects} onSave={saveSubject} onDelete={deleteSubject} onClose={() => setModal(modal.returnDraft ? {type:'task', task:modal.returnDraft} : null)}/>}
    {modal?.type === 'search' && <SearchDialog tasks={tasks} subjects={subjects} onClose={() => setModal(null)} onTask={editTask} onSubject={id => {setModal(null); navigate(id)}}/>}
    {modal?.type === 'settings' && <SettingsDialog name={workspaceName} onClose={() => setModal(null)} onExport={exportData} onImport={importData} onSave={name => {setData(d => ({...d, workspaceName:name})); setModal(null)}}/>}
  </div>
}

export default App
