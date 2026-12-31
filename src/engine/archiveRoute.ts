export type ArchiveRoute = 'finished-sets' | 'milestones';

export function readArchiveRoute(location: Pick<Location, 'pathname' | 'hash'> = window.location): ArchiveRoute | null {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/finished-sets' || path.endsWith('/finished-sets')) return 'finished-sets';
  if (path === '/milestones' || path.endsWith('/milestones')) return 'milestones';
  const hash = location.hash.replace(/^#/, '');
  if (hash === '/finished-sets' || hash === 'finished-sets') return 'finished-sets';
  if (hash === '/milestones' || hash === 'milestones') return 'milestones';
  return null;
}

export function archivePath(route: ArchiveRoute): string {
  return `/${route}`;
}
