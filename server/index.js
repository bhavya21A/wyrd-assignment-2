import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { query, one, run, verifyPassword } from './db.js';

const app = express();
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'local-development-secret-change-me';
const roles = {
  'creative-editor': { label: 'Creative Editor', departments: ['Projects','Clients'], accent: '#C8F169' },
  'developer': { label: 'Developer', departments: ['Projects'], accent: '#B9A5D6' },
  'account-manager': { label: 'Account Manager', departments: ['Projects','Clients','Sales'], accent: '#E9A4A0' },
  'operations-manager': { label: 'Operations Manager', departments: ['Projects','Clients','Finance','Hiring','Sales'], accent: '#E6C66A' },
  'talent-manager': { label: 'Talent Manager', departments: ['Projects','Clients','Hiring'], accent: '#D0B9E8' }
};
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '1mb' }));

function auth(req,res,next) {
  const token = req.headers.authorization?.replace(/^Bearer /,'');
  if (!token) return res.status(401).json({ error:'Authentication required' });
  try {
    const payload = jwt.verify(token, SECRET);
    const user = one('SELECT id,name,role,initials,email FROM users WHERE id=?', payload.sub);
    if (!user) return res.status(401).json({ error:'Account no longer exists. Sign in again.' });
    req.user = { sub:user.id, name:user.name, role:user.role, initials:user.initials, email:user.email };
    next();
  } catch { return res.status(401).json({ error:'Session expired. Sign in again.' }); }
}
function allow(...allowed) {
  return (req,res,next) => allowed.includes(req.user.role) ? next() : res.status(403).json({ error:'Your role does not have access to this department.' });
}
function visibleDepartments(role) { return roles[role]?.departments || []; }
function filterDepartment(rows, role) { const allowed = visibleDepartments(role); return rows.filter(row => allowed.includes(row.department)); }

app.get('/api/health', (_req,res) => res.json({ status:'ok', service:'wyrd-api', timestamp:new Date().toISOString() }));
app.post('/api/auth/login', (req,res) => {
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = req.body?.password;
  if (!username || typeof password !== 'string' || !password || username.length > 80 || password.length > 200) {
    return res.status(400).json({ error:'Enter your username and password.' });
  }
  const account = one('SELECT id,name,role,initials,email,password_hash FROM users WHERE username=?', username);
  if (!account || !verifyPassword(password,account.password_hash)) {
    return res.status(401).json({ error:'Those credentials do not match. Try again.' });
  }
  const user = {id:account.id,name:account.name,role:account.role,initials:account.initials,email:account.email};
  const token = jwt.sign({ sub:user.id }, SECRET, { expiresIn:'8h' });
  res.json({ token, user, permissions:roles[user.role] });
});
app.get('/api/auth/me', auth, (req,res) => {
  const user = {id:req.user.sub,name:req.user.name,role:req.user.role,initials:req.user.initials,email:req.user.email};
  res.json({ user, permissions:roles[req.user.role] });
});

app.get('/api/dashboard', auth, (req,res) => {
  const tasks = filterDepartment(query('SELECT * FROM tasks ORDER BY due_date'), req.user.role);
  const projects = filterDepartment(query('SELECT * FROM projects ORDER BY due_date'), req.user.role);
  const clients = visibleDepartments(req.user.role).includes('Clients') ? query('SELECT * FROM clients ORDER BY name') : [];
  const invoices = req.user.role === 'operations-manager' ? query('SELECT i.*,c.name AS client FROM invoices i JOIN clients c ON c.id=i.client_id ORDER BY due_date') : [];
  const candidates = ['operations-manager','talent-manager'].includes(req.user.role) ? query('SELECT * FROM candidates') : [];
  const activities = query('SELECT a.*,c.name AS client FROM activities a JOIN clients c ON c.id=a.client_id ORDER BY a.rowid DESC LIMIT 8').filter(a => visibleDepartments(req.user.role).includes(a.department));
  res.json({
    user:req.user, role:roles[req.user.role],
    stats:{ activeProjects:projects.filter(p=>p.status!=='Completed').length, dueToday:tasks.filter(t=>t.due_date==='2026-12-19').length, blocked:projects.filter(p=>p.status==='Blocked').length, clients:clients.length, overdueInvoices:invoices.filter(i=>i.status==='Overdue').length, openRoles:candidates.length },
    tasks, projects, clients, invoices, candidates, activities
  });
});
app.get('/api/clients', auth, (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'Clients access denied'});
  res.json(query('SELECT * FROM clients ORDER BY name'));
});
app.get('/api/clients/:id', auth, (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'Clients access denied'});
  const client = one('SELECT * FROM clients WHERE id=?', req.params.id);
  if (!client) return res.status(404).json({error:'Client not found'});
  const projects = query('SELECT * FROM projects WHERE client_id=?', client.id);
  const invoices = req.user.role === 'operations-manager' ? query('SELECT * FROM invoices WHERE client_id=?', client.id) : [];
  const activities = query('SELECT * FROM activities WHERE client_id=? ORDER BY rowid DESC', client.id).filter(a => visibleDepartments(req.user.role).includes(a.department));
  res.json({client,projects,invoices,activities});
});
app.get('/api/tasks', auth, (req,res) => res.json(filterDepartment(query('SELECT * FROM tasks ORDER BY due_date'),req.user.role)));
app.patch('/api/tasks/:id', auth, (req,res) => {
  const task = one('SELECT * FROM tasks WHERE id=?',req.params.id);
  if (!task) return res.status(404).json({error:'Task not found'});
  if (!visibleDepartments(req.user.role).includes(task.department)) return res.status(403).json({error:'Department access denied'});
  const allowed = ['Open','In progress','Waiting on client','Blocked','Done','Needs review'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({error:'Invalid task status'});
  run('UPDATE tasks SET status=? WHERE id=?',req.body.status,task.id);
  res.json(one('SELECT * FROM tasks WHERE id=?',task.id));
});
app.post('/api/clients/:id/notes', auth, (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'Clients access denied'});
  const client = one('SELECT * FROM clients WHERE id=?',req.params.id);
  if (!client) return res.status(404).json({error:'Client not found'});
  const note = String(req.body.note || '').trim();
  if (!note || note.length > 1000) return res.status(400).json({error:'Add a note under 1000 characters.'});
  const id = randomUUID();
  run('INSERT INTO activities VALUES (?,?,?,?,?,?,?)',id,client.id,'note','Internal note added',note,'Just now','Clients');
  res.status(201).json({id,client_id:client.id,type:'note',title:'Internal note added',detail:note,happened_at:'Just now',department:'Clients'});
});
app.use('/api', (_req,res) => res.status(404).json({error:'API route not found'}));
const distPath = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req,res,next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}
if (!process.env.VERCEL) app.listen(PORT, () => console.log(`Wyrd API running on :${PORT}`));

export default app;