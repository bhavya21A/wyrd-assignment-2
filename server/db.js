import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const file = process.env.DATABASE_PATH || (process.env.VERCEL ? '/tmp/wyrd.sqlite' : './data/wyrd.sqlite');
fs.mkdirSync(path.dirname(file), { recursive: true });
export const db = new Database(file);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
  initials TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  username TEXT UNIQUE, password_hash TEXT
);
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, initials TEXT NOT NULL,
  industry TEXT NOT NULL, health TEXT NOT NULL, owner TEXT NOT NULL,
  email TEXT NOT NULL, phone TEXT NOT NULL, last_contact TEXT NOT NULL,
  next_meeting TEXT NOT NULL, notes TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
  name TEXT NOT NULL, department TEXT NOT NULL, status TEXT NOT NULL,
  progress INTEGER NOT NULL, due_date TEXT NOT NULL, owner TEXT NOT NULL,
  priority TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, department TEXT NOT NULL,
  status TEXT NOT NULL, due_date TEXT NOT NULL, owner TEXT NOT NULL,
  priority TEXT NOT NULL, project_id TEXT REFERENCES projects(id)
);
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
  number TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL,
  due_date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
  type TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL,
  happened_at TEXT NOT NULL, department TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
  stage TEXT NOT NULL, availability TEXT NOT NULL, score INTEGER NOT NULL
);
`);

const userColumns = db.prepare('PRAGMA table_info(users)').all().map(column => column.name);
if (!userColumns.includes('username')) db.exec('ALTER TABLE users ADD COLUMN username TEXT');
if (!userColumns.includes('password_hash')) db.exec('ALTER TABLE users ADD COLUMN password_hash TEXT');

function makePasswordHash(password) {
  const salt = randomBytes(16).toString('hex');
  return 'scrypt$'+salt+'$'+scryptSync(password,salt,64).toString('hex');
}
const count = db.prepare('SELECT COUNT(*) AS n FROM clients').get().n;
if (!count) {
  const seed = db.transaction(() => {
    const clients = [
      ['c1','Northstar Studio','NS','Brand & media','Healthy','Maya Chen','maya@northstar.studio','+1 415 555 0142','Today, 10:42 AM','Today, 3:30 PM','Retainer renewed in October. Launch assets are the current priority.'],
      ['c2','Fieldwork Coffee','FC','Food & beverage','At risk','Arjun Mehta','arjun@fieldwork.coffee','+1 415 555 0188','Yesterday, 4:18 PM','Tomorrow, 11:00 AM','Waiting on final packaging feedback and the second milestone payment.'],
      ['c3','Common Ground','CG','Community','Healthy','Maya Chen','hello@commonground.org','+1 415 555 0103','Dec 16, 2:05 PM','Dec 22, 1:00 PM','New campaign is tracking ahead of schedule.'],
      ['c4','Forma Objects','FO','Retail','Needs attention','Leo Park','studio@formaobjects.com','+1 415 555 0194','Dec 17, 9:15 AM','Dec 21, 10:30 AM','Product photography has a tight approval window.']
    ];
    const insertClient = db.prepare('INSERT INTO clients VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    clients.forEach(x => insertClient.run(...x));
    const projects = [
      ['p1','c1','Winter campaign system','Projects','In progress',78,'2026-12-22','Maya Chen','High'],
      ['p2','c1','Launch film — edit 02','Projects','In review',92,'2026-12-20','Leo Park','Urgent'],
      ['p3','c2','Packaging refresh','Projects','Blocked',46,'2026-12-19','Maya Chen','Urgent'],
      ['p4','c3','Community stories','Projects','In progress',64,'2026-12-27','Sam Rivera','Normal'],
      ['p5','c4','Product image library','Projects','In review',85,'2026-12-21','Leo Park','High']
    ];
    const insertProject = db.prepare('INSERT INTO projects VALUES (?,?,?,?,?,?,?,?,?)');
    projects.forEach(x => insertProject.run(...x));
    const tasks = [
      ['t1','Resolve packaging approval','Projects','Blocked','2026-12-19','Maya Chen','Urgent','p3'],
      ['t2','Send revised cut to Northstar','Projects','In progress','2026-12-19','Leo Park','High','p2'],
      ['t3','Confirm Fieldwork print specs','Clients','Waiting on client','2026-12-19','Maya Chen','High','p3'],
      ['t4','Review Q4 contractor capacity','Hiring','In progress','2026-12-20','Sam Rivera','Normal',null],
      ['t5','Reconcile Northstar milestone','Finance','Needs review','2026-12-20','Operations','High',null],
      ['t6','Prepare Common Ground concept','Projects','In progress','2026-12-22','Sam Rivera','Normal','p4']
    ];
    const insertTask = db.prepare('INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?)');
    tasks.forEach(x => insertTask.run(...x));
    const invoices = [
      ['i1','c2','INV-2026-084',4800,'Overdue','2026-12-14'],
      ['i2','c1','INV-2026-091',7200,'Due soon','2026-12-21'],
      ['i3','c3','INV-2026-077',3600,'Paid','2026-12-10'],
      ['i4','c4','INV-2026-096',5400,'Pending','2026-12-28']
    ];
    const insertInvoice = db.prepare('INSERT INTO invoices VALUES (?,?,?,?,?,?)');
    invoices.forEach(x => insertInvoice.run(...x));
    const activities = [
      ['a1','c2','message','Client feedback received','Arjun shared notes on the packaging direction. Final approval is still pending.','Today, 9:24 AM','Clients'],
      ['a2','c2','finance','Invoice overdue','INV-2026-084 is 5 days past due.','Today, 8:10 AM','Finance'],
      ['a3','c2','project','Packaging refresh blocked','Production is paused until print specifications are confirmed.','Yesterday, 3:45 PM','Projects'],
      ['a4','c1','message','New client message','Maya approved the storyboard and requested one final title adjustment.','Today, 10:42 AM','Clients'],
      ['a5','c1','project','Launch film in review','Edit 02 is ready for internal sign-off.','Yesterday, 5:30 PM','Projects'],
      ['a6','c4','project','Photography batch uploaded','First image batch is ready for client review.','Yesterday, 11:20 AM','Projects']
    ];
    const insertActivity = db.prepare('INSERT INTO activities VALUES (?,?,?,?,?,?,?)');
    activities.forEach(x => insertActivity.run(...x));
    const candidates = [
      ['h1','Nina Patel','Senior Motion Designer','Final interview','Available Jan 05',94],
      ['h2','Elliot James','Producer','Shortlisted','Available Jan 12',87],
      ['h3','Rhea Kapoor','Account Executive','Screening','Available Jan 08',81]
    ];
    const insertCandidate = db.prepare('INSERT INTO candidates VALUES (?,?,?,?,?,?)');
    candidates.forEach(x => insertCandidate.run(...x));
    db.prepare('INSERT INTO users (id,name,role,initials,email) VALUES (?,?,?,?,?)').run('u1','Alex Morgan','creative-editor','AM','alex@wyrd.studio');
    db.prepare('INSERT INTO users (id,name,role,initials,email) VALUES (?,?,?,?,?)').run('u2','Jordan Lee','operations-manager','JL','jordan@wyrd.studio');
  });
  seed();
}

// Add the remaining demo identities even when an existing database is reused.
const demoUsers = [
  ['u3','Casey Rivera','developer','CR','casey@wyrd.studio'],
  ['u4','Taylor Brooks','account-manager','TB','taylor@wyrd.studio'],
  ['u5','Morgan Ellis','talent-manager','ME','morgan@wyrd.studio']
];
const insertDemoUser = db.prepare('INSERT OR IGNORE INTO users (id,name,role,initials,email) VALUES (?,?,?,?,?)');
demoUsers.forEach(user => insertDemoUser.run(...user));

const demoCredentials = [
  ['u1','creative.editor'],['u2','operations'],['u3','developer'],
  ['u4','account.manager'],['u5','talent.manager']
];
const saveCredentials = db.prepare('UPDATE users SET username=?, password_hash=COALESCE(password_hash, ?) WHERE id=?');
demoCredentials.forEach(([id,username]) => saveCredentials.run(username,makePasswordHash('WyrdDemo26!'),id));

export function verifyPassword(password, stored) {
  if (!stored || typeof password !== 'string') return false;
  const [scheme,salt,expected] = stored.split('  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const actual = scryptSync(password,salt,64);
  const expectedBuffer = Buffer.from(expected,'hex');
  return actual.length === expectedBuffer.length && (awaitSafeEqual(actual,expectedBuffer));
}
function awaitSafeEqual(a,b) {
  return (a.length === b.length) && timingSafeEqual(a,b);
}

export const query = (sql, ...params) => db.prepare(sql).all(...params);
export const one = (sql, ...params) => db.prepare(sql).get(...params);
export const run = (sql, ...params) => db.prepare(sql).run(...params););
  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const actual = scryptSync(password,salt,64);
  const expectedBuffer = Buffer.from(expected,'hex');
  return actual.length === expectedBuffer.length && (awaitSafeEqual(actual,expectedBuffer));
}
function awaitSafeEqual(a,b) {
  return (a.length === b.length) && timingSafeEqual(a,b);
}

export const query = (sql, ...params) => db.prepare(sql).all(...params);
export const one = (sql, ...params) => db.prepare(sql).get(...params);
export const run = (sql, ...params) => db.prepare(sql).run(...params);