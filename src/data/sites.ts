/** SIMULATED cooling-site registry and outreach teams for Port Calder. */

export type SiteType = 'library' | 'community' | 'senior' | 'recreation' | 'transit' | 'retail' | 'school' | 'popup';
export type SiteStatus = 'open' | 'standby' | 'unavailable';

export const SITE_TYPE_LABEL: Record<SiteType, string> = {
  library: 'Library',
  community: 'Community centre',
  senior: 'Senior centre',
  recreation: 'Recreation & pool',
  transit: 'Transit hub',
  retail: 'Retail partner',
  school: 'School gym',
  popup: 'Pop-up shelter',
};

export const SITE_STATUS_LABEL: Record<SiteStatus, string> = {
  open: 'Open',
  standby: 'Standby',
  unavailable: 'Unavailable',
};

export interface Site {
  id: string;
  name: string;
  type: SiteType;
  districtId: string;
  x: number;
  y: number;
  capacity: number;
  /** Standard opening hours (24 = midnight). */
  open: number;
  close: number;
  status: SiteStatus;
  /** Why a site is unavailable, shown in UI. */
  note?: string;
  accessible: boolean;
  /** Staff needed per open hour. */
  staff: number;
}

/** Reach radius in map units (1 unit ≈ 15 m). Transit hubs draw people from further away. */
export const reachRadius = (s: Pick<Site, 'type'>) => (s.type === 'transit' ? 175 : s.type === 'retail' ? 130 : 105);

export const SEED_SITES: Site[] = [
  { id: 'harbourside-library', name: 'Harbourside Library', type: 'library', districtId: 'harbourside', x: 312, y: 378, capacity: 120, open: 9, close: 20, status: 'open', accessible: true, staff: 3 },
  { id: 'quay-community', name: 'Lantern Quay Community Hall', type: 'community', districtId: 'lantern-quay', x: 330, y: 236, capacity: 90, open: 10, close: 19, status: 'open', accessible: true, staff: 2 },
  { id: 'calder-terminal', name: 'Calder Ferry Terminal', type: 'transit', districtId: 'harbourside', x: 262, y: 330, capacity: 260, open: 10, close: 20, status: 'standby', accessible: true, staff: 4 },
  { id: 'central-library', name: 'Port Calder Central Library', type: 'library', districtId: 'market-square', x: 448, y: 372, capacity: 300, open: 9, close: 21, status: 'open', accessible: true, staff: 6 },
  { id: 'market-arcade', name: 'Market Arcade (retail partner)', type: 'retail', districtId: 'market-square', x: 470, y: 410, capacity: 180, open: 10, close: 21, status: 'open', accessible: true, staff: 2 },
  { id: 'tannery-senior', name: 'Tannery Lane Senior Centre', type: 'senior', districtId: 'tannery-lane', x: 398, y: 500, capacity: 70, open: 9, close: 17, status: 'open', accessible: true, staff: 3 },
  { id: 'foundry-baths', name: 'Foundry Row Public Baths', type: 'recreation', districtId: 'foundry-row', x: 548, y: 330, capacity: 150, open: 8, close: 20, status: 'open', accessible: false, staff: 4 },
  { id: 'cobble-school', name: 'Cobble End Primary (gym)', type: 'school', districtId: 'cobble-end', x: 528, y: 470, capacity: 160, open: 10, close: 18, status: 'standby', accessible: true, staff: 3 },
  { id: 'kestrel-community', name: 'Kestrel Flats Community Centre', type: 'community', districtId: 'kestrel-flats', x: 578, y: 552, capacity: 110, open: 10, close: 19, status: 'open', accessible: true, staff: 3 },
  { id: 'saltmarsh-popup', name: 'Saltmarsh Pop-up Shelter', type: 'popup', districtId: 'saltmarsh', x: 336, y: 584, capacity: 80, open: 12, close: 22, status: 'standby', accessible: true, staff: 3 },
  { id: 'old-mill-library', name: 'Old Mill Library', type: 'library', districtId: 'old-mill', x: 622, y: 396, capacity: 90, open: 9, close: 19, status: 'unavailable', note: 'Cooling plant failure — repair due Friday', accessible: true, staff: 2 },
  { id: 'riverside-station', name: 'Riverside Central Station', type: 'transit', districtId: 'riverside', x: 716, y: 292, capacity: 240, open: 6, close: 23, status: 'open', accessible: true, staff: 4 },
  { id: 'northgate-leisure', name: 'Northgate Leisure Centre', type: 'recreation', districtId: 'northgate', x: 444, y: 140, capacity: 200, open: 7, close: 21, status: 'open', accessible: true, staff: 5 },
  { id: 'glasshouse-mall', name: 'Glasshouse Galleria', type: 'retail', districtId: 'glasshouse', x: 690, y: 176, capacity: 220, open: 10, close: 22, status: 'open', accessible: true, staff: 2 },
  { id: 'eastwick-senior', name: 'Eastwick Senior Centre', type: 'senior', districtId: 'eastwick', x: 872, y: 344, capacity: 60, open: 9, close: 16, status: 'open', accessible: true, staff: 2 },
  { id: 'eastwick-school', name: 'Eastwick Academy (gym)', type: 'school', districtId: 'eastwick', x: 900, y: 312, capacity: 180, open: 10, close: 18, status: 'standby', accessible: true, staff: 3 },
  { id: 'sundial-pavilion', name: 'Sundial Park Pavilion', type: 'community', districtId: 'sundial-park', x: 680, y: 508, capacity: 70, open: 10, close: 18, status: 'open', accessible: false, staff: 2 },
  { id: 'westshore-library', name: 'Westshore Library', type: 'library', districtId: 'westshore', x: 230, y: 458, capacity: 80, open: 9, close: 18, status: 'open', accessible: true, staff: 2 },
  { id: 'orchard-community', name: 'Orchard Rise Hub', type: 'community', districtId: 'orchard-rise', x: 860, y: 560, capacity: 90, open: 10, close: 19, status: 'open', accessible: true, staff: 2 },
];

export interface Team {
  id: string;
  name: string;
  /** Vulnerable residents a team can reach per active hour (water, checks, transport). */
  reachPerHour: number;
}

export const TEAMS: Team[] = [
  { id: 't1', name: 'Team 1 · Harbour', reachPerHour: 160 },
  { id: 't2', name: 'Team 2 · Central', reachPerHour: 160 },
  { id: 't3', name: 'Team 3 · East', reachPerHour: 160 },
  { id: 't4', name: 'Team 4 · South', reachPerHour: 160 },
  { id: 't5', name: 'Team 5 · North', reachPerHour: 140 },
  { id: 't6', name: 'Team 6 · Mobile van', reachPerHour: 200 },
];

/** Outreach teams work 09:00–21:00 on assigned days. */
export const OUTREACH_START = 9;
export const OUTREACH_END = 21;
export const OUTREACH_STAFF = 3;
