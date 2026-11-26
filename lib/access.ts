import type { Dataset } from './types';

/*
 * Role-based access for the demo workspace. Each role sees only the pages its
 * work needs, the same way each Company Brain assistant sees only its own data.
 * Leadership sees everything and can preview any other role.
 */
export type Area =
  | 'org' | 'attribution' | 'team' | 'channels'
  | 'brain' | 'clone' | 'knowledge'
  | 'agents'
  | 'pipeline' | 'contacts' | 'inbox' | 'calendar' | 'dialer'
  | 'sources';

export const ALL_AREAS: Area[] = ['org', 'attribution', 'team', 'channels', 'brain', 'clone', 'knowledge', 'agents', 'pipeline', 'contacts', 'inbox', 'calendar', 'dialer', 'sources'];

const ACCESS: Record<string, Area[]> = {
  Leadership: ALL_AREAS,
  Sales: ['team', 'brain', 'clone', 'knowledge', 'agents', 'pipeline', 'contacts', 'inbox', 'calendar', 'dialer'],
  Coaching: ['brain', 'clone', 'knowledge', 'contacts', 'inbox', 'calendar'],
  Operations: ['org', 'team', 'brain', 'clone', 'knowledge', 'agents', 'pipeline', 'contacts', 'calendar', 'sources'],
  Support: ['brain', 'clone', 'knowledge', 'contacts', 'inbox', 'calendar'],
  'New hires': ['brain', 'clone', 'knowledge'],
};

export const ADMIN_ROLE = 'Leadership';
export const areasFor = (role: string): Area[] => ACCESS[role] || ALL_AREAS;
export const canOpen = (role: string, area: Area | null) => !area || areasFor(role).includes(area);

/** Which area a URL belongs to */
export function areaOf(path: string): Area | null {
  if (path === '/') return 'org';
  const map: [string, Area][] = [
    ['/attribution', 'attribution'], ['/team', 'team'], ['/channels', 'channels'],
    ['/brain', 'brain'], ['/clone', 'clone'], ['/knowledge', 'knowledge'], ['/agents', 'agents'],
    ['/crm/contacts', 'contacts'], ['/crm', 'pipeline'], ['/inbox', 'inbox'], ['/calendar', 'calendar'], ['/dialer', 'dialer'],
    ['/sources', 'sources'],
  ];
  return map.find(([p]) => path.startsWith(p))?.[1] ?? null;
}

const HOME: [Area, string][] = [['org', '/'], ['team', '/team'], ['brain', '/brain'], ['agents', '/agents'], ['pipeline', '/crm'], ['contacts', '/crm/contacts']];
/** The first page a role lands on */
export const homeFor = (role: string) => HOME.find(([a]) => canOpen(role, a))?.[1] || '/brain';

/** Which roles can open an area, for the locked message */
export const rolesFor = (roles: string[], area: Area) => roles.filter(r => canOpen(r, area));

export interface Persona { role: string; name: string; title: string }
/** The person the viewer is signed in as, one per role */
export function personas(ds: Dataset): Persona[] {
  const P = ds.org.profile;
  const closer = ds.reps.find(r => r.role === 'closer');
  const people: Record<string, Omit<Persona, 'role'>> = {
    Leadership: { name: P.clone.name, title: P.clone.role },
    Sales: { name: closer?.name || 'Sales rep', title: P.labels.closer },
    Coaching: { name: 'Sam Lee', title: 'Coach' },
    Operations: { name: 'Lena Ortiz', title: 'Operations manager' },
    Support: { name: 'Kim Nguyen', title: 'Client success' },
    'New hires': { name: 'Chris Park', title: 'Started this week' },
  };
  return P.roles.map(role => ({ role, ...(people[role] || { name: role, title: role }) }));
}
