// Vercel normally sets this automatically, but mark serverless imports explicitly
// so the Express module never opens a long-lived listener inside a function.
process.env.VERCEL ??= '1'
const { default: app } = await import('../server/index.js')

// Vercel mounts each file function at its own path. Restore the full Express
// route path explicitly so the shared app keeps using its /api/... routes.
export function expressRoute(routePath) {
  return (req, res) => {
    const queryIndex = req.url?.indexOf('?') ?? -1
    const query = queryIndex >= 0 ? req.url.slice(queryIndex) : ''
    req.url = `${routePath}${query}`
    return app(req, res)
  }
}
