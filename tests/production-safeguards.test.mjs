import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { authenticateCredentials } from '../server/src/authenticate.js'
import { persistWorkspaceSnapshot } from '../server/src/workspaceSync.js'
import { groupTasksByUrgency } from '../src/data.js'

const snapshot = {
  revision: 7,
  workspaceName: 'Personal workspace',
  subjects: [{ id: 'subject-1', name: 'Research', color: 'teal', categories: ['Notes'] }],
  tasks: [{ id: 'task-1', title: 'Write report', description: '', subjectId: 'subject-1', category: 'Notes', priority: 'High', due: '', done: false }],
}

test('urgency grouping preserves every task and places completed work separately', () => {
  const tasks = [
    {id:'old',due:'2026-12-27',done:false},
    {id:'today',due:'2026-12-28',done:false},
    {id:'next',due:'2027-01-10',done:false},
    {id:'none',due:'',done:false},
    {id:'finished',due:'2026-12-20',done:true},
  ]
  const grouped = groupTasksByUrgency(tasks, '2026-12-28')
  assert.deepEqual(grouped.map(group => group.id), ['overdue','soon','later','no-deadline','completed'])
  assert.deepEqual(grouped.flatMap(group => group.tasks.map(task => task.id)).sort(), tasks.map(task => task.id).sort())
})

test('login accepts only a matching password and never distinguishes missing users', async () => {
  let compared = false
  const user = { email: 'person@example.com', passwordHash: 'hash' }
  const User = { findOne: query => {
    assert.deepEqual(query, { email: 'person@example.com' })
    return { select: field => { assert.equal(field, '+passwordHash'); return Promise.resolve(user) } }
  } }
  const good = await authenticateCredentials('person@example.com', 'correct-password', { User, comparePassword: async (password, hash) => { compared = true; return password === 'correct-password' && hash === 'hash' } })
  assert.equal(good, user)
  assert.equal(compared, true)
  const bad = await authenticateCredentials('person@example.com', 'wrong-password', { User, comparePassword: async () => false })
  assert.equal(bad, null)
  let comparedMissing = false
  const missing = await authenticateCredentials('missing@example.com', 'any-password', {
    User: { findOne: () => ({ select: async () => null }) },
    comparePassword: async () => { comparedMissing = true; return false },
  })
  assert.equal(missing, null)
  assert.equal(comparedMissing, false)
})

test('workspace writes are scoped to the authenticated owner for every document operation', async () => {
  const ownerId = 'user-123'
  const seen = { subjects: [], tasks: [], subjectDelete: null, taskDelete: null, userFilter: null }
  const models = {
    User: { updateOne: async filter => { seen.userFilter = filter; return { matchedCount: 1 } } },
    Subject: {
      bulkWrite: async ops => { seen.subjects = ops },
      deleteMany: async filter => { seen.subjectDelete = filter },
    },
    Task: {
      bulkWrite: async ops => { seen.tasks = ops },
      deleteMany: async filter => { seen.taskDelete = filter },
    },
  }
  assert.equal(await persistWorkspaceSnapshot(snapshot, ownerId, models, {}), true)
  assert.equal(seen.userFilter._id, ownerId)
  assert.equal(seen.subjects[0].updateOne.filter.ownerId, ownerId)
  assert.equal(seen.tasks[0].updateOne.filter.ownerId, ownerId)
  assert.equal(seen.subjectDelete.ownerId, ownerId)
  assert.equal(seen.taskDelete.ownerId, ownerId)
})

test('stale workspace revision is rejected before any task or subject writes', async () => {
  let writes = 0
  const models = {
    User: { updateOne: async () => ({ matchedCount: 0 }) },
    Subject: { bulkWrite: async () => writes++, deleteMany: async () => writes++ },
    Task: { bulkWrite: async () => writes++, deleteMany: async () => writes++ },
  }
  assert.equal(await persistWorkspaceSnapshot(snapshot, 'user-123', models, {}), false)
  assert.equal(writes, 0)
})

test('database sync failure propagates so the route can return an error and transaction can abort', async () => {
  const models = {
    User: { updateOne: async () => ({ matchedCount: 1 }) },
    Subject: { bulkWrite: async () => {}, deleteMany: async () => {} },
    Task: { bulkWrite: async () => { throw new Error('simulated database outage') }, deleteMany: async () => {} },
  }
  await assert.rejects(persistWorkspaceSnapshot(snapshot, 'user-123', models, {}), /simulated database outage/)
})

test('mobile workspace breakpoints and reduced-motion safeguards remain present', async () => {
  const css = await readFile(new URL('../src/App.css', import.meta.url), 'utf8')
  const aurora = await readFile(new URL('../src/Aurora.css', import.meta.url), 'utf8')
  assert.match(css, /@media\s*\(max-width:\s*740px\)/)
  assert.match(css, /@media\s*\(max-width:\s*520px\)/)
  assert.match(aurora, /prefers-reduced-motion:\s*reduce/)
  assert.match(css, /\.dashboard-grid\s*\{[^}]*grid-template-columns/s)
})
