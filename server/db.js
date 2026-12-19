import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be configured on the server.');
}

async function request(table, { method = 'GET', filters = {}, body, order, select = '*' } = {}) {
  const params = new URLSearchParams({ select });
  for (const [key, value] of Object.entries(filters)) params.set(key, value);
  if (order) params.set('order', order);
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, {
    method,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase ${table} request failed (${response.status}): ${text}`);
  return text ? JSON.parse(text) : [];
}

export const all = (table, options = {}) => request(table, options);
export async function one(table, filters = {}, select = '*') {
  const rows = await request(table, { filters: { ...filters, limit: '1' }, select });
  return rows[0] || null;
}
export const insert = (table, body) => request(table, { method: 'POST', body });
export const update = (table, filters, body) => request(table, { method: 'PATCH', filters, body });
export async function upsert(table, rows, ignoreDuplicates = false) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: ignoreDuplicates ? 'resolution=ignore-duplicates,return=representation' : 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify(rows)
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase seed failed (${response.status}): ${text}`);
  return text ? JSON.parse(text) : [];
}

export function makePasswordHash(password) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password, stored) {
  if (!stored || typeof password !== 'string') return false;
  const [scheme, salt, expected] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, 'hex');
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

export async function seedDatabase() {
  const hasSeedData = await one('clients', {}, 'id');
  if (!hasSeedData) {
  await upsert('clients', [
    {id:'c1',name:'Northstar Studio',initials:'NS',industry:'Brand & media',health:'Healthy',owner:'Maya Chen',email:'maya@northstar.studio',phone:'+1 415 555 0142',last_contact:'Today, 10:42 AM',next_meeting:'Today, 3:30 PM',notes:'Retainer renewed in October. Launch assets are the current priority.'},
    {id:'c2',name:'Fieldwork Coffee',initials:'FC',industry:'Food & beverage',health:'At risk',owner:'Arjun Mehta',email:'arjun@fieldwork.coffee',phone:'+1 415 555 0188',last_contact:'Yesterday, 4:18 PM',next_meeting:'Tomorrow, 11:00 AM',notes:'Waiting on final packaging feedback and the second milestone payment.'},
    {id:'c3',name:'Common Ground',initials:'CG',industry:'Community',health:'Healthy',owner:'Maya Chen',email:'hello@commonground.org',phone:'+1 415 555 0103',last_contact:'Dec 16, 2:05 PM',next_meeting:'Dec 22, 1:00 PM',notes:'New campaign is tracking ahead of schedule.'},
    {id:'c4',name:'Forma Objects',initials:'FO',industry:'Retail',health:'Needs attention',owner:'Leo Park',email:'studio@formaobjects.com',phone:'+1 415 555 0194',last_contact:'Dec 17, 9:15 AM',next_meeting:'Dec 21, 10:30 AM',notes:'Product photography has a tight approval window.'}
  ]);
  await upsert('projects', [
    {id:'p1',client_id:'c1',name:'Winter campaign system',department:'Projects',status:'In progress',progress:78,due_date:'2026-12-22',owner:'Maya Chen',priority:'High'},
    {id:'p2',client_id:'c1',name:'Launch film — edit 02',department:'Projects',status:'In review',progress:92,due_date:'2026-12-20',owner:'Leo Park',priority:'Urgent'},
    {id:'p3',client_id:'c2',name:'Packaging refresh',department:'Projects',status:'Blocked',progress:46,due_date:'2026-12-19',owner:'Maya Chen',priority:'Urgent'},
    {id:'p4',client_id:'c3',name:'Community stories',department:'Projects',status:'In progress',progress:64,due_date:'2026-12-27',owner:'Sam Rivera',priority:'Normal'},
    {id:'p5',client_id:'c4',name:'Product image library',department:'Projects',status:'In review',progress:85,due_date:'2026-12-21',owner:'Leo Park',priority:'High'}
  ]);
  await upsert('tasks', [
    {id:'t1',title:'Resolve packaging approval',department:'Projects',status:'Blocked',due_date:'2026-12-19',owner:'Maya Chen',priority:'Urgent',project_id:'p3'},
    {id:'t2',title:'Send revised cut to Northstar',department:'Projects',status:'In progress',due_date:'2026-12-19',owner:'Leo Park',priority:'High',project_id:'p2'},
    {id:'t3',title:'Confirm Fieldwork print specs',department:'Clients',status:'Waiting on client',due_date:'2026-12-19',owner:'Maya Chen',priority:'High',project_id:'p3'},
    {id:'t4',title:'Review Q4 contractor capacity',department:'Hiring',status:'In progress',due_date:'2026-12-20',owner:'Sam Rivera',priority:'Normal',project_id:null},
    {id:'t5',title:'Reconcile Northstar milestone',department:'Finance',status:'Needs review',due_date:'2026-12-20',owner:'Operations',priority:'High',project_id:null},
    {id:'t6',title:'Prepare Common Ground concept',department:'Projects',status:'In progress',due_date:'2026-12-22',owner:'Sam Rivera',priority:'Normal',project_id:'p4'}
  ]);
  await upsert('invoices', [
    {id:'i1',client_id:'c2',number:'INV-2026-084',amount:4800,status:'Overdue',due_date:'2026-12-14'},
    {id:'i2',client_id:'c1',number:'INV-2026-091',amount:7200,status:'Due soon',due_date:'2026-12-21'},
    {id:'i3',client_id:'c3',number:'INV-2026-077',amount:3600,status:'Paid',due_date:'2026-12-10'},
    {id:'i4',client_id:'c4',number:'INV-2026-096',amount:5400,status:'Pending',due_date:'2026-12-28'}
  ]);
  await upsert('activities', [
    {id:'a1',client_id:'c2',type:'message',title:'Client feedback received',detail:'Arjun shared notes on the packaging direction. Final approval is still pending.',happened_at:'Today, 9:24 AM',department:'Clients'},
    {id:'a2',client_id:'c2',type:'finance',title:'Invoice overdue',detail:'INV-2026-084 is 5 days past due.',happened_at:'Today, 8:10 AM',department:'Finance'},
    {id:'a3',client_id:'c2',type:'project',title:'Packaging refresh blocked',detail:'Production is paused until print specifications are confirmed.',happened_at:'Yesterday, 3:45 PM',department:'Projects'},
    {id:'a4',client_id:'c1',type:'message',title:'New client message',detail:'Maya approved the storyboard and requested one final title adjustment.',happened_at:'Today, 10:42 AM',department:'Clients'},
    {id:'a5',client_id:'c1',type:'project',title:'Launch film in review',detail:'Edit 02 is ready for internal sign-off.',happened_at:'Yesterday, 5:30 PM',department:'Projects'},
    {id:'a6',client_id:'c4',type:'project',title:'Photography batch uploaded',detail:'First image batch is ready for client review.',happened_at:'Yesterday, 11:20 AM',department:'Projects'}
  ]);
  await upsert('candidates', [
    {id:'h1',name:'Nina Patel',role:'Senior Motion Designer',stage:'Final interview',availability:'Available Jan 05',score:94},
    {id:'h2',name:'Elliot James',role:'Producer',stage:'Shortlisted',availability:'Available Jan 12',score:87},
    {id:'h3',name:'Rhea Kapoor',role:'Account Executive',stage:'Screening',availability:'Available Jan 08',score:81}
  ]);
  }
  const credentials = [
    ['u1','Alex Morgan','creative-editor','AM','alex@wyrd.studio','creative.editor'],
    ['u2','Jordan Lee','operations-manager','JL','jordan@wyrd.studio','operations'],
    ['u3','Casey Rivera','developer','CR','casey@wyrd.studio','developer'],
    ['u4','Taylor Brooks','account-manager','TB','taylor@wyrd.studio','account.manager'],
    ['u5','Morgan Ellis','talent-manager','ME','morgan@wyrd.studio','talent.manager']
  ];
  const users = credentials.map(([id,name,role,initials,email,username]) => ({
    id,name,role,initials,email,username,password_hash:makePasswordHash('WyrdDemo26!')
  }));
  await upsert('users', users, true);
}
