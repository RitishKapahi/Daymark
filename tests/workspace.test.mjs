import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { addDays, dateKey, dueLabel, initialData, parseDate, weekStart } from '../src/data.js'

test('date helpers preserve local dates and Monday week boundaries', () => {
  const date = parseDate('2026-12-28')
  assert.equal(dateKey(date), '2026-12-28')
  assert.equal(dateKey(addDays(date, 3)), '2026-12-31')
  assert.equal(dateKey(weekStart(parseDate('2026-12-31'))), '2026-12-28')
  assert.equal(dueLabel(dateKey()), 'Today')
})

test('new workspace has subjects and no pre-made tasks', () => {
  const { subjects, tasks } = initialData()
  assert.ok(subjects.length > 0)
  assert.equal(tasks.length, 0)
})

test('application starts with an auth bootstrap and auth screen renders', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { default: App } = await server.ssrLoadModule('/src/App.jsx')
    const { default: Auth } = await server.ssrLoadModule('/src/Auth.jsx')
    const boot = renderToString(React.createElement(App))
    assert.ok(boot.includes('Loading your workspace'))
    const html = renderToString(React.createElement(Auth, { onAuthenticated() {} }))
    for (const label of ['daymark', 'Welcome back', 'Email address', 'Log in', 'Sign up']) {
      assert.ok(html.includes(label), `Missing ${label}`)
    }
  } finally {
    await server.close()
  }
})
