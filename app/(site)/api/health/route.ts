import config from '@payload-config'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const payload = await getPayload({ config })
    await payload.count({ collection: 'projects', overrideAccess: true })
    return Response.json({ status: 'ok', database: 'connected' })
  } catch {
    return Response.json({ status: 'unavailable', database: 'unavailable' }, { status: 503 })
  }
}
