import type { Access } from 'payload'

export const isAdmin: Access = ({ req }) => {
  const authenticated = Boolean(req.user)
  req.payload.logger.info({ method: req.method, authenticated }, 'Admin access check')
  return authenticated
}

export const publishedOrAdmin: Access = ({ req }) => {
  if (req.user) return true
  return {
    or: [
      { _status: { equals: 'published' } },
      { _status: { exists: false } },
    ],
  }
}

export const firstUserOrAdmin: Access = async ({ req }) => {
  if (req.user) return true
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
  return totalDocs === 0
}
