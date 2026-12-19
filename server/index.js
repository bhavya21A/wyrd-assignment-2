import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { all, one, insert, update, seedDatabase, verifyPassword } from './db.js';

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

const ready = seedDatabase().catch(error => {
  console.error('Wyrd database initialisation failed:', error);
  throw error;
});
app.use(async (_req, res, next) => {
  try { await ready; next(); }
  catch { res.status(503).json({ error: 'Workspace database is unavailable. Check the server configuration.' }); }
});

async function auth(req,res,next) {
  const token = req.headers.authorization?.replace(/^Bearer /,'');
  if (!token) return res.status(401).json({ error:'Authentication required' });
  try {
    const payload = jwt.verify(token, SECRET);
    const user = await one('users', { id: `eq.${payload.sub}` }, 'id,name,role,initials,email');
    if (!user) return res.status(401).json({ error:'Account no longer exists. Sign in again.' });
    req.user = { sub:user.id, name:user.name, role:user.role, initials:user.initials, email:user.email };
    next();
  } catch { return res.status(401).json({ error:'Session expired. Sign in again.' }); }
}
function visibleDepartments(role) { return roles[role]?.departments || []; }
function filterDepartment(rows, role) { const allowed = visibleDepartments(role); return rows.filter(row => allowed.includes(row.department)); }

app.get('/api/health', (_req,res) => res.json({ status:'ok', service:'wyrd-api', database:'supabase', timestamp:new Date().toISOString() }));
app.post('/api/auth/login', async (req,res) => {
  try {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = req.body?.password;
    if (!username || typeof password !== 'string' || !password || username.length > 80 || password.length > 200) {
      return res.status(400).json({ error:'Enter your username and password.' });
    }
    const account = await one('users', { username: `eq.${username}` });
    if (!account || !verifyPassword(password,account.password_hash)) {
      return res.status(401).json({ error:'Those credentials do not match. Try again.' });
    }
    const user = {id:account.id,name:account.name,role:account.role,initials:account.initials,email:account.email};
    const token = jwt.sign({ sub:user.id }, SECRET, { expiresIn:'8h' });
    res.json({ token, user, permissions:roles[user.role] });
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to sign in right now.'}); }
});
app.get('/api/auth/me', auth, (req,res) => {
  const user = {id:req.user.sub,name:req.user.name,role:req.user.role,initials:req.user.initials,email:req.user.email};
  res.json({ user, permissions:roles[req.user.role] });
});

app.get('/api/dashboard', auth, async (req,res) => {
  try {
    const [taskRows, projectRows, clientRows, invoiceRows, candidateRows, activityRows] = await Promise.all([
      all('tasks',{order:'due_date.asc'}), all('projects',{order:'due_date.asc'}),
      all('clients',{order:'name.asc'}), all('invoices',{order:'due_date.asc'}),
      all('candidates'), all('activities',{order:'happened_at.desc'})
    ]);
    const tasks = filterDepartment(taskRows,req.user.role);
    const projects = filterDepartment(projectRows,req.user.role);
    const projectClientIds = [...new Set(projects.map(p=>p.client_id).filter(Boolean))];
    const clients = visibleDepartments(req.user.role).includes('Clients') ? clientRows : req.user.role==='developer' ? clientRows.filter(c=>projectClientIds.includes(c.id)).map(({id,name,initials,industry,owner,email,health,last_contact,next_meeting,notes})=>({id,name,initials,industry,owner,email,health,last_contact,next_meeting,notes})) : [];
    const invoices = req.user.role === 'operations-manager' ? invoiceRows.map(i=>({...i,client:clientRows.find(c=>c.id===i.client_id)?.name||''})) : [];
    const candidates = ['operations-manager','talent-manager'].includes(req.user.role) ? candidateRows : [];
    const activities = activityRows.map(a=>({...a,client:clientRows.find(c=>c.id===a.client_id)?.name||''})).filter(a=>visibleDepartments(req.user.role).includes(a.department)).slice(0,8);
    res.json({
      user:req.user, role:roles[req.user.role],
      stats:{activeProjects:projects.filter(p=>p.status!=='Completed').length,dueToday:tasks.filter(t=>t.due_date===new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date())).length,blocked:projects.filter(p=>p.status==='Blocked').length,clients:clients.length,overdueInvoices:invoices.filter(i=>i.status==='Overdue').length,openRoles:candidates.length},
      tasks,projects,clients,invoices,candidates,activities
    });
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to load workspace data.'}); }
});

app.get('/api/brief/clients', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Projects')) return res.status(403).json({error:'Project access denied'});
  try {
    const projects = filterDepartment(await all('projects'),req.user.role);
    const ids = [...new Set(projects.map(p=>p.client_id).filter(Boolean))];
    const clients = await all('clients',{order:'name.asc'});
    res.json(clients.filter(c=>ids.includes(c.id)).map(({id,name,initials,industry,owner,email,health,last_contact,next_meeting,notes})=>({id,name,initials,industry,owner,email,health,last_contact,next_meeting,notes})));
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to load briefing clients.'}); }
});
app.get('/api/brief/clients/:id', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Projects')) return res.status(403).json({error:'Project access denied'});
  try {
    const client = await one('clients',{id:`eq.${req.params.id}`});
    if (!client) return res.status(404).json({error:'Client not found'});
    const [allProjects,allTasks,allActivities,candidateRows] = await Promise.all([
      all('projects',{filters:{client_id:`eq.${client.id}`},order:'due_date.asc'}),
      all('tasks',{order:'due_date.asc'}),
      all('activities',{filters:{client_id:`eq.${client.id}`},order:'happened_at.desc'}),
      ['operations-manager','talent-manager'].includes(req.user.role) ? all('candidates') : Promise.resolve([])
    ]);
    const projects = filterDepartment(allProjects,req.user.role);
    if (!projects.length) return res.status(403).json({error:'No project access for this client.'});
    const projectIds = projects.map(p=>p.id);
    const tasks = filterDepartment(allTasks,req.user.role).filter(t=>projectIds.includes(t.project_id));
    const activities = allActivities.filter(a=>visibleDepartments(req.user.role).includes(a.department));
    const invoices = req.user.role==='operations-manager' ? await all('invoices',{filters:{client_id:`eq.${client.id}`}}) : [];
    const briefClient = {id:client.id,name:client.name,initials:client.initials,industry:client.industry,owner:client.owner,email:client.email,phone:client.phone,health:client.health,last_contact:client.last_contact,next_meeting:client.next_meeting,notes:client.notes};
    const salesContext = visibleDepartments(req.user.role).includes('Sales') ? {accountHealth:client.health,accountOwner:client.owner,lastContact:client.last_contact,nextMeeting:client.next_meeting,activeProjectCount:projects.filter(p=>p.status!=='Completed').length} : null;
    res.json({client:briefClient,projects,tasks,activities,invoices,candidates:candidateRows,salesContext,permissions:{projects:true,clients:visibleDepartments(req.user.role).includes('Clients'),finance:req.user.role==='operations-manager',hiring:['operations-manager','talent-manager'].includes(req.user.role),sales:['operations-manager','account-manager'].includes(req.user.role)}});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to assemble this client brief.'}); }
});

app.get('/api/search', auth, async (req,res) => {
  const q=String(req.query.q||'').trim().slice(0,80).toLowerCase();
  if(q.length<2)return res.json([]);
  try {
    const allowed=visibleDepartments(req.user.role);
    const [projectRows,taskRows,clientRows,invoiceRows,candidateRows,activityRows]=await Promise.all([
      allowed.includes('Projects')?all('projects',{order:'due_date.asc'}):Promise.resolve([]),
      all('tasks',{order:'due_date.asc'}),
      all('clients',{order:'name.asc'}),
      req.user.role==='operations-manager'?all('invoices',{order:'due_date.asc'}):Promise.resolve([]),
      ['operations-manager','talent-manager'].includes(req.user.role)?all('candidates'):Promise.resolve([]),
      all('activities',{order:'happened_at.desc'})
    ]);
    const projects=filterDepartment(projectRows,req.user.role);
    const linkedClientIds=new Set(projects.map(p=>p.client_id).filter(Boolean));
    const clients=allowed.includes('Clients')?clientRows:req.user.role==='developer'?clientRows.filter(c=>linkedClientIds.has(c.id)):[];
    const visibleTasks=filterDepartment(taskRows,req.user.role);
    const projectById=new Map(projectRows.map(p=>[p.id,p]));
    const clientById=new Map(clientRows.map(c=>[c.id,c]));
    const results=[];
    const matches=value=>String(value||'').toLowerCase().includes(q);
    const add=(type,id,title,subtitle,department,clientId)=>results.push({type,id,title,subtitle,department,clientId:clientId||null});
    for(const c of clients)if(matches(c.name+' '+c.industry+' '+c.owner+' '+c.email))add('client',c.id,c.name,[c.industry,c.owner].filter(Boolean).join(' · '),allowed.includes('Clients')?'Clients':'Projects',c.id);
    for(const p of projects)if(matches(p.name+' '+p.status+' '+p.owner)){const c=clientById.get(p.client_id);add('project',p.id,p.name,[c?.name,p.status,p.owner].filter(Boolean).join(' · '),'Projects',p.client_id);}
    for(const t of visibleTasks)if(matches(t.title+' '+t.owner+' '+t.status)){const p=projectById.get(t.project_id);const c=clientById.get(p?.client_id);add('task',t.id,t.title,[t.department,t.status,t.owner,c?.name].filter(Boolean).join(' · '),t.department,p?.client_id);}
    for(const i of invoiceRows)if(matches(i.number+' '+clientById.get(i.client_id)?.name+' '+i.status))add('invoice',i.id,i.number,[clientById.get(i.client_id)?.name,i.status,'
  if (!visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'Clients access denied'});
  try { res.json(await all('clients',{order:'name.asc'})); }
  catch(error) { console.error(error); res.status(500).json({error:'Unable to load clients.'}); }
});
app.get('/api/clients/:id', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'Clients access denied'});
  try {
    const client = await one('clients',{id:`eq.${req.params.id}`});
    if (!client) return res.status(404).json({error:'Client not found'});
    const [projects, invoiceRows, activityRows] = await Promise.all([
      all('projects',{filters:{client_id:`eq.${client.id}`}}),
      req.user.role==='operations-manager' ? all('invoices',{filters:{client_id:`eq.${client.id}`}}) : Promise.resolve([]),
      all('activities',{filters:{client_id:`eq.${client.id}`},order:'happened_at.desc'})
    ]);
    res.json({client,projects,invoices:invoiceRows,activities:activityRows.filter(a=>visibleDepartments(req.user.role).includes(a.department))});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to load client details.'}); }
});
app.get('/api/tasks', auth, async (req,res) => {
  try { res.json(filterDepartment(await all('tasks',{order:'due_date.asc'}),req.user.role)); }
  catch(error) { console.error(error); res.status(500).json({error:'Unable to load tasks.'}); }
});
app.patch('/api/tasks/:id', auth, async (req,res) => {
  try {
    const task = await one('tasks',{id:`eq.${req.params.id}`});
    if (!task) return res.status(404).json({error:'Task not found'});
    if (!visibleDepartments(req.user.role).includes(task.department)) return res.status(403).json({error:'Department access denied'});
    const allowed = ['Open','In progress','Waiting on client','Blocked','Done','Needs review'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({error:'Invalid task status'});
    const rows = await update('tasks',{id:`eq.${task.id}`},{status:req.body.status});
    if(task.status!==req.body.status){
      const project=task.project_id?await one('projects',{id:`eq.${task.project_id}`},'id,client_id'):null;
      await insert('activities',{id:randomUUID(),client_id:project?.client_id||null,type:'task',title:task.title+' moved to '+req.body.status,detail:req.user.name+' changed status from '+task.status+' to '+req.body.status+'.',happened_at:new Date().toISOString(),department:task.department});
    }
    res.json(rows[0]||{...task,status:req.body.status});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to update task.'}); }
});
app.post('/api/clients/:id/notes', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients') && !visibleDepartments(req.user.role).includes('Projects')) return res.status(403).json({error:'Workspace access denied'});
  try {
    const client = await one('clients',{id:`eq.${req.params.id}`});
    if (!client) return res.status(404).json({error:'Client not found'});
    if (req.user.role==='developer') {
      const linkedProject = await one('projects',{client_id:`eq.${client.id}`,department:'eq.Projects'},'id');
      if (!linkedProject) return res.status(403).json({error:'No project access for this client.'});
    }
    const note = String(req.body.note || '').trim();
    if (!note || note.length > 1000) return res.status(400).json({error:'Add a note under 1000 characters.'});
    const noteDepartment = req.user.role==='developer' ? 'Projects' : 'Clients';
    const activity = {id:randomUUID(),client_id:client.id,type:'note',title:req.user.role==='developer'?'Product call note added':'Internal note added',detail:note,happened_at:'Just now',department:noteDepartment};
    const rows = await insert('activities',activity);
    res.status(201).json(rows[0]||activity);
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to save note.'}); }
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
+Number(i.amount).toLocaleString('en-US')].filter(Boolean).join(' · '),'Finance',i.client_id);
    for(const person of candidateRows)if(matches(person.name+' '+person.role+' '+person.stage))add('candidate',person.id,person.name,[person.role,person.stage].filter(Boolean).join(' · '),'Hiring',null);
    for(const a of activityRows.filter(x=>allowed.includes(x.department)))if(matches(a.title+' '+a.detail+' '+clientById.get(a.client_id)?.name))add('activity',a.id,a.title,[clientById.get(a.client_id)?.name,a.department].filter(Boolean).join(' · '),a.department,a.client_id);
    res.json(results.slice(0,12));
  } catch(error){console.error(error);res.status(500).json({error:'Unable to search your workspace.'});}
});

app.get('/api/clients', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'Clients access denied'});
  try { res.json(await all('clients',{order:'name.asc'})); }
  catch(error) { console.error(error); res.status(500).json({error:'Unable to load clients.'}); }
});
app.get('/api/clients/:id', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'Clients access denied'});
  try {
    const client = await one('clients',{id:`eq.${req.params.id}`});
    if (!client) return res.status(404).json({error:'Client not found'});
    const [projects, invoiceRows, activityRows] = await Promise.all([
      all('projects',{filters:{client_id:`eq.${client.id}`}}),
      req.user.role==='operations-manager' ? all('invoices',{filters:{client_id:`eq.${client.id}`}}) : Promise.resolve([]),
      all('activities',{filters:{client_id:`eq.${client.id}`},order:'happened_at.desc'})
    ]);
    res.json({client,projects,invoices:invoiceRows,activities:activityRows.filter(a=>visibleDepartments(req.user.role).includes(a.department))});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to load client details.'}); }
});
app.get('/api/tasks', auth, async (req,res) => {
  try { res.json(filterDepartment(await all('tasks',{order:'due_date.asc'}),req.user.role)); }
  catch(error) { console.error(error); res.status(500).json({error:'Unable to load tasks.'}); }
});
app.patch('/api/tasks/:id', auth, async (req,res) => {
  try {
    const task = await one('tasks',{id:`eq.${req.params.id}`});
    if (!task) return res.status(404).json({error:'Task not found'});
    if (!visibleDepartments(req.user.role).includes(task.department)) return res.status(403).json({error:'Department access denied'});
    const allowed = ['Open','In progress','Waiting on client','Blocked','Done','Needs review'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({error:'Invalid task status'});
    const rows = await update('tasks',{id:`eq.${task.id}`},{status:req.body.status});
    res.json(rows[0]||{...task,status:req.body.status});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to update task.'}); }
});
app.post('/api/clients/:id/notes', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Clients') && !visibleDepartments(req.user.role).includes('Projects')) return res.status(403).json({error:'Workspace access denied'});
  try {
    const client = await one('clients',{id:`eq.${req.params.id}`});
    if (!client) return res.status(404).json({error:'Client not found'});
    if (req.user.role==='developer') {
      const linkedProject = await one('projects',{client_id:`eq.${client.id}`,department:'eq.Projects'},'id');
      if (!linkedProject) return res.status(403).json({error:'No project access for this client.'});
    }
    const note = String(req.body.note || '').trim();
    if (!note || note.length > 1000) return res.status(400).json({error:'Add a note under 1000 characters.'});
    const noteDepartment = req.user.role==='developer' ? 'Projects' : 'Clients';
    const activity = {id:randomUUID(),client_id:client.id,type:'note',title:req.user.role==='developer'?'Product call note added':'Internal note added',detail:note,happened_at:'Just now',department:noteDepartment};
    const rows = await insert('activities',activity);
    res.status(201).json(rows[0]||activity);
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to save note.'}); }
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
