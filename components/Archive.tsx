import ArchiveClient from './ArchiveClient'
import { getProjects } from '../lib/cms'

export const revalidate = 60

export default async function Archive({ isPage = false }: { isPage?: boolean }) {
  const projects = await getProjects()
  return <ArchiveClient projects={projects} isPage={isPage} />
}
