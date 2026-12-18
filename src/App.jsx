import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness,
  CalendarDays, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, CircleDollarSign, Clock3, Command, FileText, Filter, FolderKanban,
  LayoutDashboard, LifeBuoy, LogOut, Mail, MessageCircle, MoreHorizontal,
  PanelLeftClose, Plus, Search, Settings2, ShieldCheck, Sparkles, Users,
  UserRoundSearch, Wallet, X, Zap
} from 'lucide-react';

const API = '/api';
const departments = [
  {name:'Projects',color:'#C8F169',icon:FolderKanban,mark:'01'},
  {name:'Clients',color:'#E9A4A0',icon:Users,mark:'02'},
  {name:'Finance',color:'#E6C66A',icon:Wallet,mark:'03'},
  {name:'Hiring',color:'#B9A5D6',icon:UserRoundSearch,mark:'04'},
  {name:'Sales',color:'#E58B62',icon:ArrowUpRight,mark:'05'}
];
const statusClass = s => ({'Blocked':'blocked','Overdue':'blocked','At risk':'blocked','Needs attention':'warning','Waiting on client':'waiting','In progress':'progress','In review':'review','Done':'done','Paid':'done','Healthy':'healthy','Due soon':'warning','Needs review':'warning','Pending':'waiting'}[s] || 'neutral');
const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n || 0);
const dateLabel = d => new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});

async function request(path, token, options={}) {
  const res = await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers}});
  const data = await res.json();
  if(!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
function Avatar({name='Team member',small=false}) {
  const initials=name.split(' ').map(x=>x[0]).slice(0,2).join('');
  return <span className={'avatar '+(small?'avatar-sm':'')}>{initials}</span>;
}
function Status({children}) { return <span className={'status '+statusClass(children)}><i />{children}</span>; }
function SectionTitle({eyebrow,title,action}) { return <div className="section-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{action}</div>; }
function App() {
  const [token,setToken]=useState(localStorage.getItem('wyrd-token')||'');
  const [user,setUser]=useState(null);
  const [dashboard,setDashboard]=useState(null);
  const [page,setPage]=useState('Home');
  const [selectedClient,setSelectedClient]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [search,setSearch]=useState('');
  const [note,setNote]=useState('');
  const [saving,setSaving]=useState(false);
  const [toast,setToast]=useState('');
  const [mobileNav,setMobileNav]=useState(false);
  const [sidebarCollapsed,setSidebarCollapsed]=useState(false);
  const role=user?.role || 'creative-editor';
  const allowed=dashboard?.role?.departments || (role==='creative-editor'?['Projects','Clients']:departments.map(d=>d.name));
  const activeDepartment=departments.find(d=>d.name===page);
  const accent=activeDepartment?.color || dashboard?.role?.accent || '#C8F169';

  async function load(t=token) {
    if(!t){setLoading(false);return;}
    try {
      const data=await request('/dashboard',t);
      setDashboard(data); setUser(data.user); setError('');
    } catch(e) { setError(e.message); setToken(''); setUser(null); setDashboard(null); localStorage.removeItem('wyrd-token'); }
    finally {setLoading(false);}
  }
  useEffect(()=>{load();},[]);
  async function signIn(username,password) {
    setLoading(true); setError('');
    try {
      const data=await request('/auth/login','',{method:'POST',body:JSON.stringify({username,password})});
      const workspace=await request('/dashboard',data.token);
      localStorage.setItem('wyrd-token',data.token);setToken(data.token);setUser(workspace.user);setDashboard(workspace);setPage('Home');setSelectedClient(null);
    } catch(e){setError(e.message);throw e;}
    finally{setLoading(false);}
  }
  async function updateTask(task,status) {
    try {await request('/tasks/'+task.id,token,{method:'PATCH',body:JSON.stringify({status})});await load();setToast('Task updated');}
    catch(e){setToast(e.message);}
  }
  async function addNote() {
    if(!note.trim()||!selectedClient)return;
    setSaving(true);
    try {await request('/clients/'+selectedClient.id+'/notes',token,{method:'POST',body:JSON.stringify({note})});setNote('');await openClient(selectedClient.id);setToast('Note saved to client activity');}
    catch(e){setToast(e.message);}
    finally{setSaving(false);}
  }
  async function openClient(id) {
    try {const data=await request('/clients/'+id,token);setSelectedClient(data);setPage('Before the client call');}
    catch(e){setToast(e.message);}
  }
  function signOut(){localStorage.removeItem('wyrd-token');setToken('');setUser(null);setDashboard(null);setPage('Home');setError('');}
  const nav=[{label:'WORKSPACE',items:[['Home',LayoutDashboard],['Projects',FolderKanban],['Clients',Users]]},{label:'BUSINESS',items:[['Finance',Wallet],['Hiring',UserRoundSearch],['Sales',ArrowUpRight]]},{label:'SYSTEM',items:[['Before the client call',MessageCircle],['Design system',Command]]}];
  const visibleNav=nav.map(group=>({...group,items:group.items.filter(([name])=>name==='Home'||name==='Design system'||(name==='Before the client call'?allowed.includes('Clients'):allowed.includes(name)))})).filter(g=>g.items.length);
  if(loading) return <div className="loading-screen"><div className="loader-mark">w.</div><div className="loader-track"><span/></div><span className="mono muted">INITIALISING WORKSPACE</span></div>;
  if(!token||!user) return <Login onLogin={signIn} error={error}/>;
  return <div className="app-shell" style={{'--accent':accent}}>
    <aside className={'sidebar '+(mobileNav?'mobile-open ':'')+(sidebarCollapsed?'sidebar-collapsed':'')}>
      <div className="brand"><div className="brand-symbol">w.</div><div><strong>wyrd<span>®</span></strong><small>AGENCY OS <i> / </i> 01</small></div><button className="icon-btn collapse" onClick={()=>setSidebarCollapsed(v=>!v)} aria-label={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'} title={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'}><PanelLeftClose size={17}/></button></div>
      <div className="workspace-switch"><div className="workspace-avatar">W</div><div><b>Wyrd Studio</b><small>Workspace / San Francisco</small></div><ChevronDown size={15}/></div>
      
      <nav className="nav-groups">{visibleNav.map(group=><div className="nav-group" key={group.label}>{group.items.map(([name,Icon])=><button key={name} className={'nav-item '+(page===name?'active':'')} onClick={()=>{setPage(name);setSelectedClient(null);setMobileNav(false);}}><Icon size={17}/><span>{name}</span>{name==='Clients'&&<em>{dashboard?.clients?.length||0}</em>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="storage"><div className="storage-head"><span>WORKSPACE HEALTH</span><span>86%</span></div><div className="storage-bar"><i/></div><small>All systems operational</small></div><button className="nav-item" title="Help & support"><LifeBuoy size={17}/><span>Help & support</span></button><div className="profile"><Avatar name={user.name}/><div><b>{user.name}</b><small>{dashboard?.role?.label}</small></div><button className="icon-btn" onClick={signOut} title="Sign out"><LogOut size={16}/></button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-btn" onClick={()=>setMobileNav(!mobileNav)}><PanelLeftClose size={18}/></button><div className="breadcrumbs"><span>Wyrd Studio</span><i>/</i><b>{page}</b></div><div className="top-actions"><label className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search anything..."/><kbd>⌘ K</kbd></label><button className="icon-btn notification" aria-label="Notifications"><Bell size={18}/><i/></button><Avatar name={user.name} small/><button className="top-logout" onClick={signOut}><LogOut size={15}/><span>Log out</span></button></div></header>
      <div className="content">
        {page==='Home'&&<Home data={dashboard} user={user} role={role} onOpenClient={openClient} onUpdateTask={updateTask} onNavigate={setPage} search={search}/>}
        {page==='Before the client call'&&<ClientCall data={selectedClient} clients={dashboard?.clients||[]} onOpen={openClient} note={note} setNote={setNote} onSave={addNote} saving={saving} role={role}/>}
        {page==='Design system'&&<DesignSystem/>}
        {page==='Projects'&&<DepartmentPage name="Projects" data={dashboard?.projects||[]} search={search} onUpdateTask={updateTask}/>}
        {page==='Clients'&&<ClientsPage clients={dashboard?.clients||[]} onOpen={openClient} search={search}/>}
        {page==='Finance'&&<FinancePage invoices={dashboard?.invoices||[]}/>}
        {page==='Hiring'&&<HiringPage candidates={dashboard?.candidates||[]}/>}
        {page==='Sales'&&<SalesPage clients={dashboard?.clients||[]}/>}
      </div>
      <footer className="app-footer"><span>WYRD OPERATING SYSTEM <i>•</i> BUILD 01.26</span><span>MADE FOR WORK IN MOTION <Sparkles size={12}/></span></footer>
    </main>
    {toast&&<button className="toast" onClick={()=>setToast('')}><Check size={15}/>{toast}<X size={14}/></button>}
  </div>;
}
function Login({onLogin,error}) {
  const [modalOpen,setModalOpen]=useState(false);
  const [username,setUsername]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [formError,setFormError]=useState('');
  useEffect(()=>{
    if(!modalOpen)return;
    const closeOnEscape=e=>{if(e.key==='Escape')setModalOpen(false);};
    window.addEventListener('keydown',closeOnEscape);
    return()=>window.removeEventListener('keydown',closeOnEscape);
  },[modalOpen]);
  async function submit(e){
    e.preventDefault();setBusy(true);setFormError('');
    try{await onLogin(username.trim(),password);setModalOpen(false);}
    catch(err){setFormError(err.message||'Unable to sign in. Check your details.');}
    finally{setBusy(false);}
  }
  return <div className="landing-page">
    <header className="landing-header">
      <a className="landing-brand" href="/" aria-label="Wyrd home"><span className="brand-symbol">w.</span><span><strong>wyrd<span>®</span></strong><small>AGENCY OPERATING SYSTEM</small></span></a>
      <button className="landing-login" onClick={()=>{setFormError('');setModalOpen(true);}}>Log in <ArrowUpRight size={15}/></button>
    </header>
    <main className="landing-hero">
      <div className="landing-copy">
        <span className="eyebrow"><i className="landing-live-dot"/> THE STUDIO OPERATING SYSTEM / 001</span>
        <h1>Make work<br/>move <em>differently.</em></h1>
        <p>One connected space for the people, projects and decisions that move a creative studio forward.</p>
        <button className="landing-enter" onClick={()=>{setFormError('');setModalOpen(true);}}>Enter the studio <ArrowRight size={17}/></button>
        <span className="landing-coordinate mono">WORK IN MOTION / WYRD STUDIO</span>
      </div>
      <div className="landing-art landing-team-art">
        <img src="/images/wyrd-team.png" alt="The Wyrd Studio team of five creative professionals" />
      </div>
      <div className="landing-side-note mono">A PLACE FOR<br/>WORK TO HAPPEN.</div>
    </main>
    <footer className="landing-footer"><span>WYRD STUDIO <i>•</i> © 2026</span><span>BUILT FOR WORK IN MOTION <b>↗</b></span></footer>
    {modalOpen&&<div className="login-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModalOpen(false);}}>
      <section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button className="login-close icon-btn" onClick={()=>setModalOpen(false)} aria-label="Close login"><X size={18}/></button>
        <div className="login-modal-mark">w.</div>
        <span className="eyebrow">STUDIO ACCESS / SECURE SIGN IN</span>
        <h2 id="login-title">Welcome <em>back.</em></h2>
        <p>Sign in with the credentials assigned to your workspace.</p>
        <form className="login-form" onSubmit={submit}>
          <label><span>USERNAME</span><input autoComplete="username" autoFocus required value={username} onChange={e=>setUsername(e.target.value)} placeholder="Your username"/></label>
          <label><span>PASSWORD</span><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>
          {(formError||error)&&<p className="error-text" role="alert">{formError||error}</p>}
          <button className="primary-btn login-submit" type="submit" disabled={busy}>{busy?'Signing in…':'Sign in'} <ArrowRight size={16}/></button>
        </form>
        <div className="login-modal-foot"><span>WYRD / ACCESS CONTROL</span><span>ROLE-BASED WORKSPACE</span></div>
      </section>
    </div>}
  </div>;
}
function Home({data,user,role,onOpenClient,onUpdateTask,onNavigate,search}) {
  if(!data)return null;
  const tasks=(data.tasks||[]).filter(t=>(t.title+' '+t.owner+' '+t.department).toLowerCase().includes(search.toLowerCase()));
  const attention=tasks.filter(t=>['Blocked','Needs review','Waiting on client'].includes(t.status)||t.priority==='Urgent');
  const roleViews = {
    'creative-editor': {eyebrow:'CREATIVE DESK',title:'Make the work worth looking at.',description:'Creative projects, review queue and client feedback.',items:[['IN REVIEW',data.projects.filter(p=>p.status==='In review').length,'Projects'],['CREATIVE TASKS',tasks.filter(t=>t.department==='Projects').length,'Projects'],['CLIENT TOUCHPOINTS',data.activities.filter(a=>a.department==='Clients').length,'Clients']]},
    'developer': {eyebrow:'BUILD DESK',title:'Ship clean. Keep things moving.',description:'Build work, delivery progress and technical blockers.',items:[['ACTIVE BUILDS',data.projects.filter(p=>p.status!=='Completed').length,'Projects'],['OPEN TASKS',tasks.length,'Projects'],['BLOCKED ITEMS',tasks.filter(t=>t.status==='Blocked').length,'Projects']]},
    'account-manager': {eyebrow:'CLIENT DESK',title:'Keep every relationship moving.',description:'Client health, delivery commitments and conversations.',items:[['CLIENT ACCOUNTS',data.clients.length,'Clients'],['AT-RISK CLIENTS',data.clients.filter(c=>['At risk','Needs attention'].includes(c.health)).length,'Clients'],['OPEN PROJECTS',data.projects.filter(p=>p.status!=='Completed').length,'Projects']]},
    'operations-manager': {eyebrow:'OPERATIONS DESK',title:'See the whole studio clearly.',description:'A cross-department view of delivery, money and people.',items:[['BLOCKED WORK',data.stats.blocked,'Projects'],['OVERDUE INVOICES',data.stats.overdueInvoices,'Finance'],['HIRING PIPELINE',data.candidates.length,'Hiring']]},
    'talent-manager': {eyebrow:'PEOPLE DESK',title:'Build the team behind the work.',description:'Candidate pipeline, hiring activity and delivery needs.',items:[['CANDIDATES',data.candidates.length,'Hiring'],['HIRING TASKS',tasks.filter(t=>t.department==='Hiring').length,'Hiring'],['ACTIVE PROJECTS',data.projects.length,'Projects']]}
  };
  const focus=roleViews[role]||roleViews['creative-editor'];
  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow"><span className="live-dot"/> {focus.eyebrow} <span className="heading-divider">/</span> PERSONAL WORKSPACE</div><h1>Good morning, {user.name.split(' ')[0]}<span className="heading-period">.</span></h1><p>{focus.description}</p></div><button className="outline-btn" onClick={()=>onNavigate('Design system')}><Command size={15}/> Design system</button></div>
    <section className="panel role-focus-panel"><div className="role-focus-copy"><span className="eyebrow">YOUR WORKSPACE / {focus.eyebrow}</span><h2>{focus.title}</h2><p>{focus.description}</p></div><div className="role-focus-metrics">{focus.items.map(([label,value,target])=><button className="role-focus-metric" key={label} onClick={()=>onNavigate(target)}><small>{label}</small><strong>{value}</strong><span>Open {target} ↗</span></button>)}</div></section>
    <div className="hero-strip"><div className="hero-copy"><span className="eyebrow">TODAY'S SIGNAL</span><h2>{attention.length} things need<br/>your <em>attention.</em></h2><p>{data.stats.blocked} blocked project{data.stats.blocked===1?'':'s'} · {data.stats.dueToday} tasks due today · {role==='operations-manager'?data.stats.overdueInvoices+' overdue invoices':'Client feedback pending'}</p></div><div className="hero-graphic"><div className="graphic-ring ring-a"/><div className="graphic-ring ring-b"/></div></div>
    <div className="metric-grid"><Metric label="ACTIVE PROJECTS" value={data.stats.activeProjects} detail="Across your workspace" icon={FolderKanban} tone="pistachio"/><Metric label="DUE TODAY" value={data.stats.dueToday} detail="Tasks need a decision" icon={CalendarDays} tone="rose"/><Metric label="BLOCKED WORK" value={data.stats.blocked} detail="Needs an unblock" icon={CircleAlert} tone="terracotta"/>{role==='operations-manager'?<Metric label="OVERDUE INVOICES" value={data.stats.overdueInvoices} detail="Finance needs a look" icon={CircleDollarSign} tone="saffron"/>:<Metric label="CLIENT ACCOUNTS" value={data.stats.clients} detail="Across active work" icon={Users} tone="lilac"/>}</div>
    <div className="home-columns"><section className="panel task-panel"><SectionTitle eyebrow="PRIORITY QUEUE / 01" title="Needs attention" action={<button className="text-btn" onClick={()=>onNavigate('Projects')}>All work <ArrowRight size={14}/></button>}/><div className="task-list">{attention.slice(0,5).map(task=><div className="task-row" key={task.id}><span className={'task-dept-dot '+task.department.toLowerCase()}/><div className="task-main"><b>{task.title}</b><small>{task.department} <i>·</i> {task.owner}</small></div><div className="task-meta"><Status>{task.status}</Status><small>{dateLabel(task.due_date)}</small></div><select aria-label="Update task status" value={task.status} onChange={e=>onUpdateTask(task,e.target.value)}><option>{task.status}</option>{['Open','In progress','Waiting on client','Blocked','Done','Needs review'].filter(s=>s!==task.status).map(s=><option key={s}>{s}</option>)}</select></div>)}{!attention.length&&<div className="empty-state">Nothing urgent. You're in a good place.</div>}</div></section>
    <section className="panel activity-panel"><SectionTitle eyebrow="CROSS-DEPARTMENT / 02" title="Recent activity" action={<span className="live-tag"><i/> LIVE</span>}/><div className="activity-list">{(data.activities||[]).slice(0,5).map(a=><div className="activity-row" key={a.id}><div className={'activity-icon '+a.department.toLowerCase()}>{a.type==='message'?<MessageCircle size={15}/>:a.type==='finance'?<Wallet size={15}/>:<FolderKanban size={15}/>}</div><div><b>{a.title}</b><p>{a.client} — {a.detail}</p><small>{a.happened_at}</small></div></div>)}</div></section></div>
    <section className="panel projects-panel"><SectionTitle eyebrow="IN MOTION / 03" title="Project pulse" action={<button className="text-btn" onClick={()=>onNavigate('Projects')}>View projects <ArrowRight size={14}/></button>}/><div className="project-table"><div className="table-head"><span>PROJECT</span><span>CLIENT</span><span>STATUS</span><span>PROGRESS</span><span>DUE DATE</span></div>{data.projects.slice(0,5).map(p=><div className="project-row" key={p.id}><b>{p.name}</b><span>{data.clients.find(c=>c.id===p.client_id)?.name}</span><Status>{p.status}</Status><div className="progress-cell"><div className="progress-track"><i style={{width:p.progress+'%'}}/></div><small>{p.progress}%</small></div><span className="mono">{dateLabel(p.due_date)}</span></div>)}</div></section>
    {role==='operations-manager'&&<div className="ops-bottom"><button className="ops-tile" onClick={()=>onNavigate('Finance')}><span className="tile-icon saffron"><Wallet size={18}/></span><span><small>FINANCE / 04</small><b>{money(data.invoices.filter(i=>i.status==='Overdue').reduce((s,i)=>s+i.amount,0))} overdue</b></span><ArrowUpRight size={17}/></button><button className="ops-tile" onClick={()=>onNavigate('Hiring')}><span className="tile-icon lilac"><UserRoundSearch size={18}/></span><span><small>HIRING / 05</small><b>{data.candidates.length} candidates in pipeline</b></span><ArrowUpRight size={17}/></button></div>}
  </div>;
}
function Metric({label,value,detail,icon:Icon,tone}) {return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className={'metric-icon '+tone}><Icon size={16}/></span></div><strong>{value}</strong><small>{detail}</small></div>;}
function ClientCall({data,clients,onOpen,note,setNote,onSave,saving,role}) {
  const [tab,setTab]=useState('Overview');
  const [clientId,setClientId]=useState(data?.client?.id||clients[0]?.id||'');
  useEffect(()=>{if(data?.client?.id)setClientId(data.client.id);},[data?.client?.id]);
  const current=data?.client?.id===clientId?data:null;
  useEffect(()=>{if(clientId&&(!data||data.client.id!==clientId))onOpen(clientId);},[clientId]);
  if(!current)return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">CLIENT INTELLIGENCE / 01</div><h1>Before the client call<span className="heading-period">.</span></h1><p>Everything you need, in one place.</p></div></div><div className="panel loading-panel">Gathering client context…</div></div>;
  const c=current.client;
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">CLIENT INTELLIGENCE / PRE-CALL BRIEF</div><h1>Know before<br/><em>you go in.</em></h1><p>A connected view of the relationship, the work and what needs a decision.</p></div><button className="outline-btn"><CalendarDays size={15}/> Schedule call</button></div>
    <div className="client-selector"><span className="eyebrow">SELECT CLIENT</span><select value={clientId} onChange={e=>setClientId(e.target.value)}>{clients.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select><span className="client-selector-meta"><Status>{c.health}</Status><span>Account owner: <b>{c.owner}</b></span></span></div>
    <div className="client-hero"><div className="client-monogram">{c.initials}</div><div className="client-identity"><span className="eyebrow">{c.industry.toUpperCase()} / CLIENT SINCE 2024</span><h2>{c.name}</h2><div className="client-contact"><span><Mail size={13}/>{c.email}</span><span><Clock3 size={13}/>Last contact {c.last_contact}</span></div></div><div className="next-call"><span className="eyebrow">NEXT SCHEDULED CALL</span><b>{c.next_meeting}</b><small>Local workspace time</small></div></div>
    <div className="call-alert"><div className="alert-symbol"><Zap size={18}/></div><div><b>Call prep — what matters right now</b><p>{c.notes}</p></div><span className="mono">BRIEF / 01</span></div>
    <div className="tabs">{['Overview','Projects','Finance','Activity'].map(t=><button className={tab===t?'active':''} onClick={()=>setTab(t)} key={t}>{t}{t==='Projects'&&<span>{current.projects.length}</span>}</button>)}</div>
    {tab==='Overview'&&<div className="client-columns"><section className="panel"><SectionTitle eyebrow="DELIVERY / 01" title="Project status"/>{current.projects.map(p=><div className="client-project" key={p.id}><div><b>{p.name}</b><Status>{p.status}</Status></div><div className="progress-track"><i style={{width:p.progress+'%'}}/></div><small>{p.progress}% complete <i>·</i> Due {dateLabel(p.due_date)}</small></div>)}</section><section className="panel"><SectionTitle eyebrow="RELATIONSHIP / 02" title="Recent signals"/>{current.activities.slice(0,4).map(a=><div className="signal-row" key={a.id}><span className={'signal-dot '+a.department.toLowerCase()}/><div><b>{a.title}</b><p>{a.detail}</p><small>{a.happened_at} · {a.department}</small></div></div>)}</section></div>}
    {tab==='Projects'&&<div className="panel"><SectionTitle eyebrow="DELIVERY / 01" title="All client projects"/>{current.projects.map(p=><div className="project-row expanded" key={p.id}><b>{p.name}</b><span>{p.owner}</span><Status>{p.status}</Status><span>{p.progress}% complete</span><span className="mono">{dateLabel(p.due_date)}</span></div>)}</div>}
    {tab==='Finance'&&(role==='operations-manager'?<div className="panel"><SectionTitle eyebrow="ACCOUNTS / 03" title="Invoices & payments"/>{current.invoices.map(i=><div className="invoice-row" key={i.id}><b>{i.number}</b><span>{money(i.amount)}</span><Status>{i.status}</Status><span className="mono">Due {dateLabel(i.due_date)}</span></div>)}</div>:<div className="locked-panel"><ShieldCheck size={20}/><b>Finance is restricted for this role.</b><span>Ask an Operations Manager for invoice details.</span></div>)}
    {tab==='Activity'&&<div className="panel"><SectionTitle eyebrow="TIMELINE / 04" title="Account history"/>{current.activities.map(a=><div className="signal-row" key={a.id}><span className="signal-dot clients"/><div><b>{a.title}</b><p>{a.detail}</p><small>{a.happened_at} · {a.department}</small></div></div>)}</div>}
    <section className="panel note-panel"><div><span className="eyebrow">PRIVATE WORKSPACE NOTE</span><h3>Add context for your team</h3><p>Notes are saved to this client's activity timeline.</p></div><div className="note-input"><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Add a call note, risk or follow-up…"/><button className="primary-btn" disabled={!note.trim()||saving} onClick={onSave}>{saving?'Saving…':'Save note'} <ArrowRight size={15}/></button></div></section>
  </div>;
}
function ClientsPage({clients,onOpen,search}) {const list=clients.filter(c=>(c.name+' '+c.industry+' '+c.owner).toLowerCase().includes(search.toLowerCase()));return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">RELATIONSHIPS / 02</div><h1>People make<br/><em>the work.</em></h1><p>Every relationship, with the context to move it forward.</p></div><span className="count-stamp">{list.length}<small>ACCOUNTS</small></span></div><div className="client-grid">{list.map(c=><button className="client-card" key={c.id} onClick={()=>onOpen(c.id)}><div className="client-card-top"><span className="client-monogram small">{c.initials}</span><Status>{c.health}</Status></div><h3>{c.name}</h3><p>{c.industry}</p><div className="client-card-foot"><span>{c.owner}</span><ArrowUpRight size={16}/></div></button>)}</div></div>;}
function DepartmentPage({name,data,search,onUpdateTask}) {const [filter,setFilter]=useState('All');const rows=data.filter(x=>(x.name+' '+(x.title||'')+' '+x.owner).toLowerCase().includes(search.toLowerCase())).filter(x=>filter==='All'||x.status===filter);return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">DEPARTMENT / {departments.find(d=>d.name===name)?.mark}</div><h1>{name}<span className="heading-period">.</span></h1><p>Work in motion, without losing the details.</p></div><span className="count-stamp">{data.length}<small>RECORDS</small></span></div><div className="filter-row"><span className="eyebrow">FILTER BY STATUS</span>{['All',...new Set(data.map(x=>x.status))].map(s=><button className={filter===s?'active':''} onClick={()=>setFilter(s)} key={s}>{s}</button>)}</div><div className="panel"><div className="project-table"><div className="table-head"><span>WORK ITEM</span><span>OWNER</span><span>STATUS</span><span>PROGRESS / PRIORITY</span><span>DUE</span></div>{rows.map(x=><div className="project-row" key={x.id}><b>{x.name||x.title}</b><span>{x.owner}</span><Status>{x.status}</Status><span>{x.progress!==undefined?x.progress+'%':x.priority}</span><span className="mono">{dateLabel(x.due_date)}</span></div>)}</div>{!rows.length&&<div className="empty-state">No records match this filter.</div>}</div></div>;}
function FinancePage({invoices}) {const total=invoices.reduce((s,i)=>s+i.amount,0);return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">MONEY / 03</div><h1>Finance<span className="heading-period">.</span></h1><p>Cash flow, without the spreadsheet archaeology.</p></div></div><div className="metric-grid"><Metric label="INVOICE VALUE" value={money(total)} detail="Across visible invoices" icon={Wallet} tone="saffron"/><Metric label="OVERDUE" value={invoices.filter(i=>i.status==='Overdue').length} detail="Needs follow-up" icon={CircleAlert} tone="terracotta"/><Metric label="PAID" value={money(invoices.filter(i=>i.status==='Paid').reduce((s,i)=>s+i.amount,0))} detail="Received" icon={CheckCheck} tone="pistachio"/><Metric label="OPEN" value={invoices.filter(i=>i.status!=='Paid').length} detail="Awaiting settlement" icon={Clock3} tone="lilac"/></div><div className="panel"><SectionTitle eyebrow="RECEIVABLES / 01" title="Invoice register"/>{invoices.map(i=><div className="invoice-row" key={i.id}><b>{i.number}</b><span>{i.client}</span><strong>{money(i.amount)}</strong><Status>{i.status}</Status><span className="mono">{dateLabel(i.due_date)}</span></div>)}</div></div>;}
function HiringPage({candidates}) {return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">PEOPLE / 04</div><h1>Find your<br/><em>next great.</em></h1><p>Talent, availability and momentum in one view.</p></div></div><div className="candidate-grid">{candidates.map(c=><div className="candidate-card" key={c.id}><Avatar name={c.name}/><div><h3>{c.name}</h3><p>{c.role}</p><Status>{c.stage}</Status></div><div className="candidate-score"><b>{c.score}</b><small>MATCH</small></div><span className="candidate-availability">{c.availability}</span></div>)}</div></div>;}
function SalesPage({clients}) {return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">MOMENTUM / 05</div><h1>Sales<span className="heading-period">.</span></h1><p>Relationships that could become the next great project.</p></div></div><div className="panel"><SectionTitle eyebrow="ACCOUNT OPPORTUNITIES / 01" title="Active relationships"/>{clients.map(c=><div className="sales-row" key={c.id}><span className="client-monogram small">{c.initials}</span><b>{c.name}</b><span>{c.industry}</span><Status>{c.health}</Status><span className="muted">{c.owner}</span></div>)}</div></div>;}
function DesignSystem() {return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">FOUNDATIONS / 00</div><h1>A system with<br/><em>personality.</em></h1><p>One operating system. Five department identities. Multiple role-based experiences.</p></div><span className="count-stamp">v1.0<small>DESIGN TOKENS</small></span></div><section className="design-section"><SectionTitle eyebrow="01 / DEPARTMENT IDENTITIES" title="Five ways to work"/><div className="department-grid">{departments.map(d=><div className="department-swatch" key={d.name} style={{'--swatch':d.color}}><div className="swatch-top"><span>{d.mark}</span><d.icon size={21}/></div><h3>{d.name}</h3><span>{d.color}</span><div className="swatch-bar"/></div>)}</div></section><section className="design-section"><SectionTitle eyebrow="02 / ROLE ATMOSPHERES" title="The workspace responds"/><div className="role-theme-grid"><div className="role-theme creative"><span className="eyebrow">01 / PRODUCTION</span><h3>Creative Editor</h3><p>Editorial focus. Visual timelines. Delivery first.</p><div className="theme-preview"><i/><i/><i/><i/></div></div><div className="role-theme operations"><span className="eyebrow">02 / OPERATIONS</span><h3>Operations Manager</h3><p>Cross-team visibility. Bottlenecks. Decisions.</p><div className="theme-preview"><i/><i/><i/><i/></div></div></div></section><section className="design-section"><SectionTitle eyebrow="03 / STATUS LANGUAGE" title="Meaning never changes"/><div className="status-showcase">{['In progress','In review','Blocked','Waiting on client','Done','Needs review'].map(s=><Status key={s}>{s}</Status>)}</div></section><section className="design-section"><SectionTitle eyebrow="04 / TYPOGRAPHY" title="Clear, considered, human"/><div className="type-specimen"><span className="eyebrow">DISPLAY / MANROPE EXTRA BOLD</span><h2>Work in motion.</h2><span className="eyebrow">BODY / DM SANS</span><p>Good systems make complex work feel simple. The interface should help teams see what matters, then get out of the way.</p><span className="eyebrow">UTILITY / DM MONO</span><code>WYRD / 019 / 2026</code></div></section><section className="design-section"><SectionTitle eyebrow="05 / COMPONENTS" title="Built to be reused"/><div className="component-showcase"><button className="primary-btn">Primary action <ArrowRight size={15}/></button><button className="outline-btn">Secondary action</button><Status>In progress</Status><Status>Blocked</Status><span className="metric-icon pistachio"><FolderKanban size={17}/></span><span className="metric-icon rose"><Users size={17}/></span></div></section></div>;}
export default App;