import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { all, one, insert, update, seedDatabase, verifyPassword, makePasswordHash } from './db.js';

const app = express();
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'local-development-secret-change-me';
const roles = {
  'creative-editor': { label: 'Creative Editor', departments: ['Projects','Clients'], accent: '#C8F169' },
  'developer': { label: 'Developer', departments: ['Projects'], accent: '#B9A5D6' },
  'account-manager': { label: 'Account Manager', departments: ['Clients','Sales'], accent: '#E9A4A0' },
  'operations-manager': { label: 'Operations Manager', departments: ['Projects','Clients','Finance','Hiring','Sales'], accent: '#E6C66A' },
  'talent-manager': { label: 'Talent Manager', departments: ['Hiring'], accent: '#D0B9E8' }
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
    const user = await one('users', { id: `eq.${payload.sub}` }, 'id,name,role,initials,email,username');
    if (!user) return res.status(401).json({ error:'Account no longer exists. Sign in again.' });
    req.user = { sub:user.id, name:user.name, role:user.role, initials:user.initials, email:user.email, username:user.username };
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
    const user = {id:account.id,name:account.name,role:account.role,initials:account.initials,email:account.email,username:account.username};
    const token = jwt.sign({ sub:user.id }, SECRET, { expiresIn:'8h' });
    res.json({ token, user, permissions:roles[user.role] });
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to sign in right now.'}); }
});
app.get('/api/auth/me', auth, (req,res) => {
  const user = {id:req.user.sub,name:req.user.name,role:req.user.role,initials:req.user.initials,email:req.user.email,username:req.user.username};
  res.json({ user, permissions:roles[req.user.role] });
});

app.patch('/api/auth/profile', auth, async (req,res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const username = String(req.body?.username || '').trim().toLowerCase();
    const currentPassword = req.body?.currentPassword;
    const newPassword = req.body?.newPassword;

    if (typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({ error:'Enter your current password to confirm account changes.' });
    }
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ error:'Your display name must be between 2 and 80 characters.' });
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      return res.status(400).json({ error:'Username must be 3–32 characters and use letters, numbers, dots, underscores or hyphens.' });
    }
    if (newPassword !== undefined && newPassword !== '' && (typeof newPassword !== 'string' || newPassword.length < 10 || newPassword.length > 200)) {
      return res.status(400).json({ error:'A new password must be at least 10 characters.' });
    }

    const account = await one('users', { id:`eq.${req.user.sub}` });
    if (!account || !verifyPassword(currentPassword, account.password_hash)) {
      return res.status(401).json({ error:'Your current password is incorrect.' });
    }

    const duplicate = await one('users', { username:`eq.${username}`, id:`neq.${req.user.sub}` }, 'id');
    if (duplicate) return res.status(409).json({ error:'That username is already in use.' });

    const initials = name.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase();
    const changes = { name, username, initials };
    if (newPassword) changes.password_hash = makePasswordHash(newPassword);
    await update('users', { id:`eq.${req.user.sub}` }, changes);

    const saved = await one('users', { id:`eq.${req.user.sub}` }, 'id,name,username,role,initials,email');
    res.json({ user:saved, message:'Account settings updated.' });
  } catch(error) {
    console.error('Account profile update failed:', error);
    res.status(500).json({ error:'Unable to update account settings right now.' });
  }
});

app.get('/api/dashboard', auth, async (req,res) => {
  try {
    const [taskRows, projectRows, clientRows, invoiceRows, candidateRows, activityRows, opportunityRows] = await Promise.all([
      all('tasks',{order:'due_date.asc'}), all('projects',{order:'due_date.asc'}),
      all('clients',{order:'name.asc'}), all('invoices',{order:'due_date.asc'}),
      all('candidates'), all('activities',{order:'happened_at.desc'}),
      ['operations-manager','account-manager'].includes(req.user.role) ? all('opportunities',{order:'expected_close.asc'}) : Promise.resolve([])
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
      tasks,projects,clients,invoices,candidates,activities,opportunities:opportunityRows.map(o=>({...o,client:clientRows.find(c=>c.id===o.client_id)?.name||''}))
    });
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to load workspace data.'}); }
});

app.get('/api/brief/clients', auth, async (req,res) => {
  if (!['operations-manager','creative-editor','account-manager','developer'].includes(req.user.role)) return res.status(403).json({error:'Client access denied'});
  try {
    const projects = filterDepartment(await all('projects'),req.user.role);
    const ids = [...new Set(projects.map(p=>p.client_id).filter(Boolean))];
    const clients = await all('clients',{order:'name.asc'});
    res.json(clients.filter(c=>visibleDepartments(req.user.role).includes('Clients') || ids.includes(c.id)).map(({id,name,initials,industry,owner,email,health,last_contact,next_meeting,notes})=>({id,name,initials,industry,owner,email,health,last_contact,next_meeting,notes})));
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to load briefing clients.'}); }
});
app.get('/api/brief/clients/:id', auth, async (req,res) => {
  if (!['operations-manager','creative-editor','account-manager','developer'].includes(req.user.role)) return res.status(403).json({error:'Client brief access denied'});
  try {
    const client = await one('clients',{id:`eq.${req.params.id}`});
    if (!client) return res.status(404).json({error:'Client not found'});
    const [allProjects,allTasks,allActivities,candidateRows,messages] = await Promise.all([
      all('projects',{filters:{client_id:`eq.${client.id}`},order:'due_date.asc'}),
      all('tasks',{order:'due_date.asc'}),
      all('activities',{filters:{client_id:`eq.${client.id}`},order:'happened_at.desc'}),
      ['operations-manager','talent-manager'].includes(req.user.role) ? all('candidates') : Promise.resolve([]),
      all('client_messages',{filters:{client_id:'eq.'+client.id},order:'sent_at.desc'})
    ]);
    const projects = visibleDepartments(req.user.role).includes('Projects') ? filterDepartment(allProjects,req.user.role) : [];
    if (!projects.length && !visibleDepartments(req.user.role).includes('Clients')) return res.status(403).json({error:'No access for this client.'});
    const projectIds = projects.map(p=>p.id);
    const tasks = visibleDepartments(req.user.role).includes('Projects') ? filterDepartment(allTasks,req.user.role).filter(t=>projectIds.includes(t.project_id)) : [];
    const activities = allActivities.filter(a=>visibleDepartments(req.user.role).includes(a.department) || (visibleDepartments(req.user.role).includes('Clients') && a.client_id===client.id));
    const invoices = req.user.role==='operations-manager' ? await all('invoices',{filters:{client_id:`eq.${client.id}`}}) : [];
    const briefClient = {id:client.id,name:client.name,initials:client.initials,industry:client.industry,owner:client.owner,email:client.email,phone:client.phone,health:client.health,last_contact:client.last_contact,next_meeting:client.next_meeting,notes:client.notes};
    const salesContext = visibleDepartments(req.user.role).includes('Sales') ? {accountHealth:client.health,accountOwner:client.owner,lastContact:client.last_contact,nextMeeting:client.next_meeting,activeProjectCount:projects.filter(p=>p.status!=='Completed').length} : null;
    res.json({client:briefClient,projects,tasks,activities,messages,invoices,candidates:candidateRows,salesContext,permissions:{projects:visibleDepartments(req.user.role).includes('Projects'),clients:visibleDepartments(req.user.role).includes('Clients'),finance:req.user.role==='operations-manager',hiring:['operations-manager','talent-manager'].includes(req.user.role),sales:['operations-manager','account-manager'].includes(req.user.role)}});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to assemble this client brief.'}); }
});

app.get('/api/search', auth, async (req,res) => {
  const q = String(req.query.q || '').trim().slice(0,80).toLowerCase();
  if (q.length < 2) return res.json([]);
  try {
    const allowed = visibleDepartments(req.user.role);
    const [projectRows, taskRows, clientRows, invoiceRows, candidateRows, activityRows] = await Promise.all([
      allowed.includes('Projects') ? all('projects',{order:'due_date.asc'}) : Promise.resolve([]),
      all('tasks',{order:'due_date.asc'}),
      all('clients',{order:'name.asc'}),
      req.user.role === 'operations-manager' ? all('invoices',{order:'due_date.asc'}) : Promise.resolve([]),
      ['operations-manager','talent-manager'].includes(req.user.role) ? all('candidates') : Promise.resolve([]),
      all('activities',{order:'happened_at.desc'})
    ]);
    const projects = filterDepartment(projectRows,req.user.role);
    const linkedClientIds = new Set(projects.map(p => p.client_id).filter(Boolean));
    const clients = allowed.includes('Clients') ? clientRows : req.user.role === 'developer' ? clientRows.filter(c => linkedClientIds.has(c.id)) : [];
    const tasks = filterDepartment(taskRows,req.user.role);
    const projectById = new Map(projectRows.map(p => [p.id,p]));
    const clientById = new Map(clientRows.map(c => [c.id,c]));
    const results = [];
    const matches = value => String(value || '').toLowerCase().includes(q);
    const add = (type,id,title,subtitle,department,clientId) => results.push({type,id,title,subtitle,department,clientId:clientId || null});
    for (const c of clients) {
      if (matches([c.name,c.industry,c.owner,c.email].join(' '))) add('client',c.id,c.name,[c.industry,c.owner].filter(Boolean).join(' · '),allowed.includes('Clients') ? 'Clients' : 'Projects',c.id);
    }
    for (const p of projects) {
      if (matches([p.name,p.status,p.owner].join(' '))) add('project',p.id,p.name,[clientById.get(p.client_id)?.name,p.status,p.owner].filter(Boolean).join(' · '),'Projects',p.client_id);
    }
    for (const t of tasks) {
      if (matches([t.title,t.owner,t.status].join(' '))) {
        const project = projectById.get(t.project_id);
        add('task',t.id,t.title,[t.department,t.status,t.owner,clientById.get(project?.client_id)?.name].filter(Boolean).join(' · '),t.department,project?.client_id);
      }
    }
    for (const invoice of invoiceRows) {
      if (matches([invoice.number,clientById.get(invoice.client_id)?.name,invoice.status].join(' '))) {
        add('invoice',invoice.id,invoice.number,[clientById.get(invoice.client_id)?.name,invoice.status,'$'+Number(invoice.amount).toLocaleString('en-US')].filter(Boolean).join(' · '),'Finance',invoice.client_id);
      }
    }
    for (const person of candidateRows) {
      if (matches([person.name,person.role,person.stage].join(' '))) add('candidate',person.id,person.name,[person.role,person.stage].filter(Boolean).join(' · '),'Hiring',null);
    }
    for (const activity of activityRows) {
      if (allowed.includes(activity.department) && matches([activity.title,activity.detail,clientById.get(activity.client_id)?.name].join(' '))) {
        add('activity',activity.id,activity.title,[clientById.get(activity.client_id)?.name,activity.department].filter(Boolean).join(' · '),activity.department,activity.client_id);
      }
    }
    res.json(results.slice(0,12));
  } catch (error) {
    console.error('Workspace search failed:',error);
    res.status(500).json({error:'Unable to search your workspace.'});
  }
});

app.post('/api/invoices', auth, async (req,res) => {
  if(req.user.role!=='operations-manager')return res.status(403).json({error:'Finance access denied'});
  try{
    const clientId=String(req.body.client_id||'');
    const amount=Number(req.body.amount);
    const dueDate=String(req.body.due_date||'');
    if(!clientId||!Number.isFinite(amount)||amount<=0||amount>100000000||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate))return res.status(400).json({error:'Choose a client, valid amount and due date.'});
    const client=await one('clients',{id:'eq.'+clientId},'id,name');
    if(!client)return res.status(400).json({error:'Choose a valid client.'});
    const existing=await all('invoices');
    const invoice={id:randomUUID(),client_id:clientId,number:'INV-'+new Date().getFullYear()+'-'+String(existing.length+1).padStart(3,'0'),amount,status:'Pending',due_date:dueDate};
    const rows=await insert('invoices',invoice);
    await insert('activities',{id:randomUUID(),client_id:clientId,type:'finance',title:'Invoice registered',detail:invoice.number+' created for '+client.name+'.',happened_at:new Date().toISOString(),department:'Finance'});
    res.status(201).json(rows[0]||invoice);
  }catch(error){console.error(error);res.status(500).json({error:'Unable to register invoice.'});}
});
app.patch('/api/invoices/:id', auth, async (req,res) => {
  if(req.user.role!=='operations-manager')return res.status(403).json({error:'Finance access denied'});
  const status=String(req.body.status||'');
  if(!['Pending','Due soon','Overdue','Paid'].includes(status))return res.status(400).json({error:'Invalid invoice status.'});
  try{
    const invoice=await one('invoices',{id:`eq.${req.params.id}`});
    if(!invoice)return res.status(404).json({error:'Invoice not found.'});
    const rows=await update('invoices',{id:`eq.${invoice.id}`},{status});
    await insert('activities',{id:randomUUID(),client_id:invoice.client_id,type:'finance',title:'Invoice status changed',detail:'Invoice '+invoice.number+' marked '+status+' by '+req.user.name+'.',happened_at:new Date().toISOString(),department:'Finance'});
    res.json(rows[0]||{...invoice,status});
  }catch(error){console.error(error);res.status(500).json({error:'Unable to update invoice.'});}
});
app.post('/api/candidates', auth, async (req,res) => {
  if(!['operations-manager','talent-manager'].includes(req.user.role))return res.status(403).json({error:'Hiring access denied'});
  try{
    const name=String(req.body.name||'').trim();
    const role=String(req.body.role||'').trim();
    const stage=String(req.body.stage||'Screening');
    const availability=String(req.body.availability||'To be confirmed').trim().slice(0,80);
    const score=Math.max(0,Math.min(100,Number(req.body.score)||0));
    if(!name||name.length>100||!role||role.length>120||!['Screening','Shortlisted','Final interview','Offer','Hired','Rejected'].includes(stage))return res.status(400).json({error:'Add a candidate name, role and valid stage.'});
    const candidate={id:randomUUID(),name,role,stage,availability,score};
    const rows=await insert('candidates',candidate);
    await insert('activities',{id:randomUUID(),client_id:null,type:'hiring',title:'Candidate added',detail:name+' added to the '+role+' pipeline.',happened_at:new Date().toISOString(),department:'Hiring'});
    res.status(201).json(rows[0]||candidate);
  }catch(error){console.error(error);res.status(500).json({error:'Unable to add candidate.'});}
});
app.patch('/api/candidates/:id', auth, async (req,res) => {
  if(!['operations-manager','talent-manager'].includes(req.user.role))return res.status(403).json({error:'Hiring access denied'});
  const stage=String(req.body.stage||'');
  if(!['Screening','Shortlisted','Final interview','Offer','Hired','Rejected'].includes(stage))return res.status(400).json({error:'Invalid candidate stage.'});
  try{
    const candidate=await one('candidates',{id:`eq.${req.params.id}`});
    if(!candidate)return res.status(404).json({error:'Candidate not found.'});
    const rows=await update('candidates',{id:`eq.${candidate.id}`},{stage});
    await insert('activities',{id:randomUUID(),client_id:null,type:'hiring',title:'Candidate moved to '+stage,detail:candidate.name+' moved to '+stage+' by '+req.user.name+'.',happened_at:new Date().toISOString(),department:'Hiring'});
    res.json(rows[0]||{...candidate,stage});
  }catch(error){console.error(error);res.status(500).json({error:'Unable to update candidate.'});}
});

app.get('/api/opportunities', auth, async (req,res) => {
  if (!['operations-manager','account-manager'].includes(req.user.role)) return res.status(403).json({error:'Sales access denied'});
  try {
    const rows=await all('opportunities',{order:'expected_close.asc'});
    const clients=await all('clients',{order:'name.asc'});
    res.json(rows.map(o=>({...o,client:clients.find(c=>c.id===o.client_id)?.name||''})));
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to load sales pipeline.'}); }
});
app.post('/api/opportunities', auth, async (req,res) => {
  if (!['operations-manager','account-manager'].includes(req.user.role)) return res.status(403).json({error:'Sales access denied'});
  try {
    const title=String(req.body.title||'').trim();
    const clientId=String(req.body.client_id||'').trim();
    const value=Number(req.body.value);
    const stage=String(req.body.stage||'Discovery');
    const allowedStages=['Discovery','Qualified','Proposal','Negotiation'];
    if(!title||title.length>140||!clientId||!Number.isFinite(value)||value<0||!allowedStages.includes(stage)) return res.status(400).json({error:'Enter a valid opportunity, client, value and stage.'});
    const client=await one('clients',{id:`eq.${clientId}`},'id');
    if(!client)return res.status(400).json({error:'Choose a valid client.'});
    const opportunity={id:randomUUID(),client_id:clientId,title,value,stage,probability:({Discovery:25,Qualified:45,Proposal:70,Negotiation:85})[stage],owner:String(req.body.owner||req.user.name).trim().slice(0,80),expected_close:null};
    const rows=await insert('opportunities',opportunity);
    await insert('activities',{id:randomUUID(),client_id:clientId,type:'sales',title:'New sales opportunity',detail:title+' added to the '+stage+' stage by '+req.user.name+'.',happened_at:new Date().toISOString(),department:'Sales'});
    res.status(201).json(rows[0]||opportunity);
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to create opportunity.'}); }
});
app.patch('/api/opportunities/:id', auth, async (req,res) => {
  if (!['operations-manager','account-manager'].includes(req.user.role)) return res.status(403).json({error:'Sales access denied'});
  const stages=['Discovery','Qualified','Proposal','Negotiation','Won','Lost'];
  const stage=String(req.body.stage||'');
  if(!stages.includes(stage))return res.status(400).json({error:'Invalid pipeline stage.'});
  try {
    const current=await one('opportunities',{id:`eq.${req.params.id}`});
    if(!current)return res.status(404).json({error:'Opportunity not found.'});
    const probability=({Discovery:25,Qualified:45,Proposal:70,Negotiation:85,Won:100,Lost:0})[stage];
    const rows=await update('opportunities',{id:`eq.${current.id}`},{stage,probability});
    await insert('activities',{id:randomUUID(),client_id:current.client_id,type:'sales',title:'Opportunity moved to '+stage,detail:current.title+' updated by '+req.user.name+'.',happened_at:new Date().toISOString(),department:'Sales'});
    res.json(rows[0]||{...current,stage,probability});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to update opportunity.'}); }
});

app.post('/api/clients/:id/messages', auth, async (req,res) => {
  if (!['operations-manager','creative-editor','account-manager'].includes(req.user.role)) return res.status(403).json({error:'Client communication access denied'});
  try {
    const client = await one('clients',{id:'eq.'+req.params.id},'id,name,email,owner');
    if (!client) return res.status(404).json({error:'Client not found.'});
    const direction = req.body.direction === 'outbound' ? 'outbound' : 'inbound';
    const channel = ['email','whatsapp','call','meeting','other'].includes(req.body.channel) ? req.body.channel : 'email';
    const body = String(req.body.body || '').trim();
    const subject = String(req.body.subject || '').trim().slice(0,180);
    if (!body || body.length > 10000) return res.status(400).json({error:'Message must contain 1–10,000 characters.'});
    const message = {id:randomUUID(),client_id:client.id,direction,channel,sender_name:direction==='outbound'?req.user.name:String(req.body.sender_name||'Client contact').trim().slice(0,120),sender_email:direction==='outbound'?req.user.email:String(req.body.sender_email||client.email).trim().slice(0,180),recipient_name:direction==='outbound'?client.owner:req.user.name,recipient_email:direction==='outbound'?client.email:req.user.email,subject,body,sent_at:req.body.sent_at||new Date().toISOString(),delivery_status:direction==='outbound'?'sent':'received',is_summary:false,created_by:req.user.sub};
    const rows=await insert('client_messages',message);
    await insert('activities',{id:randomUUID(),client_id:client.id,type:'message',title:direction==='inbound'?'Client message recorded':'Message sent to client',detail:body.slice(0,500),happened_at:message.sent_at,department:'Clients'});
    res.status(201).json(rows[0]||message);
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to save client message.'}); }
});

app.post('/api/clients', auth, async (req,res) => {
  if(!['operations-manager','creative-editor','account-manager'].includes(req.user.role))return res.status(403).json({error:'Client access denied'});
  try{
    const name=String(req.body.name||'').trim();
    const industry=String(req.body.industry||'').trim();
    const owner=String(req.body.owner||req.user.name).trim().slice(0,80);
    const email=String(req.body.email||'').trim().slice(0,180);
    if(!name||name.length>120||!industry||industry.length>100||!email||!email.includes('@'))return res.status(400).json({error:'Add a client name, industry and valid email.'});
    const initials=name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
    const client={id:randomUUID(),name,initials,industry,owner,email,health:'Healthy',last_contact:'Not contacted',next_meeting:'Not scheduled',notes:String(req.body.notes||'').trim().slice(0,1000)};
    const rows=await insert('clients',client);
    await insert('activities',{id:randomUUID(),client_id:client.id,type:'client',title:'Client added',detail:name+' added to the studio directory.',happened_at:new Date().toISOString(),department:'Clients'});
    res.status(201).json(rows[0]||client);
  }catch(error){console.error(error);res.status(500).json({error:'Unable to add client.'});}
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
    if(task.project_id){const linked=await all('tasks',{filters:{project_id:'eq.'+task.project_id}});const completed=linked.filter(item=>['Done','Completed'].includes(item.id===task.id?req.body.status:item.status)).length;await update('projects',{id:'eq.'+task.project_id},{progress:linked.length?Math.round(completed/linked.length*100):0});}
    const project=task.project_id?await one('projects',{id:'eq.'+task.project_id},'client_id,name'):null;
    await insert('activities',{id:randomUUID(),client_id:project?.client_id||null,type:'project',title:'Deliverable updated',detail:task.title+' moved to '+req.body.status+'.',happened_at:new Date().toISOString(),department:'Projects'});
    res.json(rows[0]||{...task,status:req.body.status});
  } catch(error) { console.error(error); res.status(500).json({error:'Unable to update task.'}); }
});
app.post('/api/projects', auth, async (req,res) => {
  if(!visibleDepartments(req.user.role).includes('Projects'))return res.status(403).json({error:'Projects access denied'});
  try{
    const name=String(req.body.name||'').trim();
    const clientId=String(req.body.client_id||'').trim()||null;
    const owner=String(req.body.owner||req.user.name).trim().slice(0,80);
    const dueDate=String(req.body.due_date||'');
    const priority=['Low','Normal','High','Urgent'].includes(req.body.priority)?req.body.priority:'Normal';
    if(!name||name.length>160||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate))return res.status(400).json({error:'Add a project name and due date.'});
    let client=null;
    if(clientId){client=await one('clients',{id:'eq.'+clientId},'id,name');if(!client)return res.status(400).json({error:'Choose a valid client.'});}
    const project={id:randomUUID(),client_id:clientId,name,department:'Projects',status:'In progress',progress:0,due_date:dueDate,owner,priority};
    const rows=await insert('projects',project);
    await insert('activities',{id:randomUUID(),client_id:clientId,type:'project',title:'Project opened',detail:name+' added to the project library.',happened_at:new Date().toISOString(),department:'Projects'});
    res.status(201).json(rows[0]||project);
  }catch(error){console.error(error);res.status(500).json({error:'Unable to create project.'});}
});
app.post('/api/tasks', auth, async (req,res) => {
  if (!visibleDepartments(req.user.role).includes('Projects')) return res.status(403).json({error:'Projects access denied'});
  try {
    const title=String(req.body.title||'').trim();
    const projectId=String(req.body.project_id||'');
    const dueDate=String(req.body.due_date||'');
    const owner=String(req.body.owner||req.user.name).trim().slice(0,80);
    const priority=['Low','Normal','High','Urgent'].includes(req.body.priority)?req.body.priority:'Normal';
    if(!title||title.length>160||!projectId||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return res.status(400).json({error:'Add a title, project and due date.'});
    const project=await one('projects',{id:'eq.'+projectId,department:'eq.Projects'});
    if(!project)return res.status(404).json({error:'Project not found.'});
    const task={id:randomUUID(),title,department:'Projects',status:'Open',due_date:dueDate,owner,priority,project_id:project.id};
    const rows=await insert('tasks',task);
    await insert('activities',{id:randomUUID(),client_id:project.client_id,type:'project',title:'New deliverable added',detail:title+' added to '+project.name+'.',happened_at:new Date().toISOString(),department:'Projects'});
    res.status(201).json(rows[0]||task);
  } catch(error){console.error(error);res.status(500).json({error:'Unable to add deliverable.'});}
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
if (!process.env.VERCEL && !process.env.NETLIFY) app.listen(PORT, () => console.log(`Wyrd API running on :${PORT}`));
export default app;
