export const COLORS = ['violet', 'blue', 'amber', 'teal', 'rose', 'slate']
export const DEFAULT_CATEGORIES = ['Notes', 'Assignment', 'Practical']

export function dateKey(date = new Date()) {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function parseDate(value) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function addDays(date, amount) {
  const d = new Date(date)
  d.setDate(d.getDate() + amount)
  return d
}
export function weekStart(date) {
  return addDays(date, -((date.getDay() + 6) % 7))
}
export function formatDate(value, options = { month: 'short', day: 'numeric' }) {
  return value ? new Intl.DateTimeFormat('en', options).format(parseDate(value)) : 'No date'
}
export function dueLabel(value) {
  if (!value) return 'No deadline'
  const today = dateKey()
  if (value === today) return 'Today'
  if (value === dateKey(addDays(new Date(), 1))) return 'Tomorrow'
  return formatDate(value)
}
export function groupTasksByUrgency(tasks, today = dateKey()) {
  const nextWeek = dateKey(addDays(parseDate(today), 7))
  const groups = [
    {id:'overdue', title:'Overdue', tasks:[]},
    {id:'soon', title:'Due soon', tasks:[]},
    {id:'later', title:'Later', tasks:[]},
    {id:'no-deadline', title:'No deadline', tasks:[]},
    {id:'completed', title:'Completed', tasks:[]},
  ]
  for (const task of tasks) {
    const group = task.done ? groups[4] : !task.due ? groups[3] : task.due < today ? groups[0] : task.due <= nextWeek ? groups[1] : groups[2]
    group.tasks.push(task)
  }
  return groups.filter(group => group.tasks.length)
}
export function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
export function initialData() {
  const subjects = [
    { id: 'math', name: 'Mathematics', color: 'violet', categories: [...DEFAULT_CATEGORIES] },
    { id: 'cs', name: 'Computer Science', color: 'blue', categories: [...DEFAULT_CATEGORIES] },
    { id: 'physics', name: 'Physics', color: 'amber', categories: [...DEFAULT_CATEGORIES] },
    { id: 'personal', name: 'Personal', color: 'teal', categories: ['Errands', 'Planning'] },
  ]
  return { subjects, tasks: [], taskResetVersion: 2 }
}

export const STORAGE_KEY = 'daymark-workspace-v1'
export function demoTasks() {
  const entries = [
    ['Review project brief', 'math', 'Notes', 'High', 0],
    ['Finish practice questions', 'math', 'Assignment', 'Medium', 0],
    ['Prepare lab observations', 'physics', 'Practical', 'High', 0],
    ['Read chapter summary', 'cs', 'Notes', 'Low', 0],
    ['Outline assignment', 'cs', 'Assignment', 'Medium', 0],
    ['Update study timetable', 'personal', 'Planning', 'Low', 0],
    ['Revise motion formulas', 'physics', 'Notes', 'Medium', 1],
    ['Practice calculus problems', 'math', 'Assignment', 'High', 2],
    ['Plan next week’s schedule', 'personal', 'Planning', 'Low', 4],
  ]
  return entries.map(([title, subjectId, category, priority, offset], index) => ({
    id: `demo-v3-${index}`, title, subjectId, category, priority, due: dateKey(addDays(new Date(), offset)),
    done: false, description: 'Sample task for testing. Edit or delete it anytime.', created: Date.now() + index,
  }))
}
export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(saved?.subjects) && Array.isArray(saved?.tasks)) {
      const migrated = saved.taskResetVersion === 2 ? saved : { ...saved, tasks: [], taskResetVersion: 2 }
      if (migrated.demoVersion === 3) return migrated
      const available = (import.meta.env?.DEV ? demoTasks() : []).filter(t => !migrated.tasks.some(existing => existing.id === t.id)).map(t => {
        const subject = migrated.subjects.find(s => s.id === t.subjectId)
        return subject ? { ...t, category: subject.categories?.includes(t.category) ? t.category : '' } : { ...t, subjectId: '', category: '' }
      })
      return { ...migrated, tasks: [...migrated.tasks, ...available], demoVersion: 3 }
    }
  } catch { /* Start with the example workspace if saved data is unavailable. */ }
  return { ...initialData(), tasks: import.meta.env?.DEV ? demoTasks() : [], demoVersion: 3 }
}

