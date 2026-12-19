import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import FOG from 'vanta/dist/vanta.fog.min';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness,
  CalendarDays, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, CircleDollarSign, Clock3, Command, FileText, Filter, FolderKanban,
  LayoutDashboard, LifeBuoy, LogOut, Mail, Menu, MessageCircle, MoreHorizontal,
  PanelLeftClose, Plus, Search, Settings2, ShieldCheck, Sparkles, Users, Printer, FolderOpen,
  UserRoundSearch, Wallet, X, Zap, Sun, Moon
} from 'lucide-react';

const API = '/api';
const departments = [
  {name:'Projects',color:'#BCE36B',icon:FolderKanban,mark:'01'},
  {name:'Clients',color:'#F18FA8',icon:Users,mark:'02'},
  {name:'Finance',color:'#62C7B5',icon:Wallet,mark:'03'},
  {name:'Hiring',color:'#F2B66F',icon:UserRoundSearch,mark:'04'},
  {name:'Sales',color:'#8F9FF5',icon:ArrowUpRight,mark:'05'}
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
  return <span className={'avatar figurine-avatar '+(small?'avatar-sm':'')} aria-label={name}><i/><b>{initials}</b></span>;
}
function Status({children}) { return <span className={'status '+statusClass(children)}><i />{children}</span>; }
function SectionTitle({eyebrow,title,action}) { return <div className="section-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{action}</div>; }
function AppWorkspaceHeader({department,onHome,onCall}) {
  const nav={
    Projects:[['Overview','app-overview'],['Tasks','app-tasks']],
    Clients:[['Directory','app-directory'],['Call brief','call-brief']],
    Finance:[['Overview','app-overview'],['Invoices','app-invoices']],
    Hiring:[['Overview','app-overview'],['Candidates','app-candidates']],
    Sales:[['Overview','app-overview'],['Pipeline','app-pipeline']]
  }[department.name]||[['Overview','app-overview']];
  const [active,setActive]=useState(nav[0][0]);
  const Icon=department.icon;
  function go(label,target){
    setActive(label);
    if(target==='call-brief'){onCall();return;}
    document.getElementById(target)?.scrollIntoView({behavior:'smooth',block:'start'});
  }
  return <section className="app-workspace-launch" style={{'--app-accent':department.color}} data-app={department.name.toLowerCase()}>
    <div className="app-workspace-topline">
      <div className="app-workspace-identity">
        <span className="app-workspace-icon"><Icon size={21}/></span>
        <div><h2>{department.name}</h2></div>
      </div>
      <button type="button" className="app-return-home" onClick={onHome}><ArrowDownRight size={15}/> Wyrd</button>
    </div>
    <nav className="app-internal-nav" aria-label={department.name+' workspace navigation'}>
      {nav.map(([label,target])=><button type="button" key={target} className={active===label?'active':''} onClick={()=>go(label,target)}>{label}</button>)}
    </nav>
  </section>;
}
function LaunchArtwork({name}) {
 if(name==='Projects') return <div className="launch-art launch-files" aria-hidden="true"><div className="file-stream">{Array.from({length:6},(_,i)=><span className="launch-file" key={i} style={{'--i':i}}/>)}</div></div>;
 if(name==='Clients') return <div className="launch-art launch-bike" aria-hidden="true"><svg viewBox="0 0 48 30" role="presentation"><g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1"><g transform="translate(9.5,19)"><circle className="bike__tire" r="9" strokeDasharray="56.549 56.549"/><g className="bike__spokes-spin" strokeDasharray="31.416 31.416" strokeDashoffset="-23.562"><circle className="bike__spokes" r="5"/><circle className="bike__spokes" r="5" transform="rotate(180 0 0)"/></g></g><g transform="translate(24,19)"><g className="bike__pedals-spin" strokeDasharray="25.133 25.133" strokeDashoffset="-21.991" transform="rotate(67.5 0 0)"><circle className="bike__pedals" r="4"/><circle className="bike__pedals" r="4" transform="rotate(180 0 0)"/></g></g><g transform="translate(38.5,19)"><circle className="bike__tire" r="9" strokeDasharray="56.549 56.549"/><g className="bike__spokes-spin" strokeDasharray="31.416 31.416" strokeDashoffset="-23.562"><circle className="bike__spokes" r="5"/><circle className="bike__spokes" r="5" transform="rotate(180 0 0)"/></g></g><polyline className="bike__seat" points="14 3 18 3" strokeDasharray="5 5"/><polyline className="bike__body" points="16 3 24 19 9.5 19 18 8 34 7 24 19" strokeDasharray="79 79"/><path className="bike__handlebars" d="m30 2h6s1 0 1 1-1 1-1 1" strokeDasharray="10 10"/><polyline className="bike__front" points="32.5 2 38.5 19" strokeDasharray="19 19"/></g></svg></div>;
 if(name==='Finance') return <div className="launch-art launch-cube" aria-hidden="true"><div className="cube-shadow"/><div className="cube-jumper"><div className="cube-spinner"><div className="cube-scaler"><div className="cube-loader"><div className="cube-solid">{Array.from({length:6},(_,i)=><i key={i}/>)}</div></div></div></div></div></div>;
 if(name==='Hiring') return <div className="launch-art launch-bricks" aria-hidden="true"><svg viewBox="0 0 420 420"><defs><symbol id="wyrd-brick"><polygon fill="var(--brick-top)" points="70 0 140 39 70 125 0 39"/><polygon fill="var(--brick-left)" points="0 39 70 78 71 78 70 125 0 86"/><polygon points="70 78 140 39 140 86 70 125"/><use href="#wyrd-studs"/></symbol><symbol id="wyrd-stud"><rect y="1" rx="14" ry="8" width="28" height="24"/><ellipse fill="var(--brick-top)" cx="14" cy="8" rx="14" ry="8"/></symbol><symbol id="wyrd-studs"><use href="#wyrd-stud" transform="translate(21 22)"/><use href="#wyrd-stud" transform="translate(56 3)"/><use href="#wyrd-stud" transform="translate(56 41)"/><use href="#wyrd-stud" transform="translate(91 22)"/></symbol></defs><g transform="translate(140 218)"><g className="brick-group"><g className="brick-group brick-group--1"><use className="brick brick--blue" href="#wyrd-brick"/><g className="brick-group brick-group--2" transform="translate(0 -47)"><use className="brick brick--green" href="#wyrd-brick"/><g className="brick-group brick-group--3" transform="translate(0 -47)"><use className="brick brick--orange" href="#wyrd-brick"/><g className="brick-group brick-group--4" transform="translate(0 -47)"><use className="brick brick--red" href="#wyrd-brick"/></g></g></g></g></g></g></svg></div>;
 return <div className="launch-art launch-cuboids" aria-hidden="true"><div className="cuboid-grid">{Array.from({length:16},(_,i)=><div className="launch-cuboid" key={i} style={{'--n':i}}>{Array.from({length:6},(_,j)=><i key={j}/>)}</div>)}</div></div>;
}
function AppLaunchScreen({department}) {
 return <div className={'app-launch-screen launch-'+department.name.toLowerCase()} style={{'--launch-accent':department.color}} role="status" aria-label={'Opening '+department.name}><div className="launch-scene"><div className="launch-scene-backdrop"/><LaunchArtwork name={department.name}/></div><div className="launch-progress"><i/></div></div>;
}
function App() {
  const [siteIntro,setSiteIntro]=useState(true);
  useEffect(()=>{const timer=window.setTimeout(()=>setSiteIntro(false),2700);return()=>window.clearTimeout(timer);},[]);
  // Keep the final translucent green-glass atmosphere over the landing page.
  const [token,setToken]=useState('');
  const [user,setUser]=useState(null);
  const [dashboard,setDashboard]=useState(null);
  const [page,setPage]=useState('Home');
  const [selectedClient,setSelectedClient]=useState(null);
  const [loading,setLoading]=useState(true);
  const [entryTransition,setEntryTransition]=useState(false);
  const [launchingApp,setLaunchingApp]=useState(null);
  const [error,setError]=useState('');
  const [search,setSearch]=useState('');
  const searchInputRef=useRef(null);
  const [globalResults,setGlobalResults]=useState([]);
  const [searchLoading,setSearchLoading]=useState(false);
  const [searchOpen,setSearchOpen]=useState(false);
  const [updatesOpen,setUpdatesOpen]=useState(false);
  const [profileOpen,setProfileOpen]=useState(false);
  const [profileBusy,setProfileBusy]=useState(false);
  const [profileError,setProfileError]=useState('');
  const [profileSuccess,setProfileSuccess]=useState('');
  const [profileForm,setProfileForm]=useState({name:'',username:'',currentPassword:'',newPassword:''});
  const profileMenuRef=useRef(null);
  const [note,setNote]=useState('');
  const [saving,setSaving]=useState(false);
  const [savingMessage,setSavingMessage]=useState(false);
  const [toast,setToast]=useState('');
  const [mobileNav,setMobileNav]=useState(false);
  const [publicDesignSystem,setPublicDesignSystem]=useState(false);
  const [helpOpen,setHelpOpen]=useState(false);
  const [sidebarCollapsed,setSidebarCollapsed]=useState(false);
  const dashboardFogRef=useRef(null);
  const [theme,setTheme]=useState(()=>localStorage.getItem('wyrd-theme')||'dark');
  const activeDepartment=departments.find(d=>d.name===page);
  const fogAccent=activeDepartment?.name==='Clients'?'#F7C4D1':activeDepartment?.name==='Hiring'?'#EBCB78':activeDepartment?.color || '#9CBFB2';
  const shadeFogColor=(hex,amount)=>{const value=parseInt(hex.replace('#',''),16);const r=Math.round(((value>>16)&255)*(1-amount));const g=Math.round(((value>>8)&255)*(1-amount));const b=Math.round((value&255)*(1-amount));return (r<<16)|(g<<8)|b;};
  useEffect(()=>{if(!user||!dashboardFogRef.current)return;let effect;const accentValue=parseInt(fogAccent.replace('#',''),16);try{effect=FOG({el:dashboardFogRef.current,THREE,mouseControls:false,touchControls:false,gyroControls:false,highlightColor:accentValue,midtoneColor:shadeFogColor(fogAccent,theme==='dark'?0.28:0.16),lowlightColor:shadeFogColor(fogAccent,theme==='dark'?0.55:0.34),baseColor:theme==='dark'?0x11120F:0xF0EEE6,blurFactor:0.34,speed:0.24,zoom:1.12,scale:1.2,scaleMobile:1.12});}catch(e){console.warn(e);}return()=>effect&&effect.destroy();},[user,theme,fogAccent]);
  function toggleTheme(){setTheme(current=>{const next=current==='dark'?'light':'dark';localStorage.setItem('wyrd-theme',next);return next;});}
  const role=user?.role || 'creative-editor';
  const allowed=dashboard?.role?.departments || (role==='creative-editor'?['Projects','Clients']:departments.map(d=>d.name));
  const accent=activeDepartment?.color || dashboard?.role?.accent || '#C8F169';

  function launchDepartment(name){const app=departments.find(d=>d.name===name);if(!app){setPage(name);return;}setLaunchingApp(app);window.setTimeout(()=>{setPage(name);setSelectedClient(null);setLaunchingApp(null);},1450);}
  async function load(t=token) {
    if(!t){setLoading(false);return;}
    try {
      const data=await request('/dashboard',t);
      setDashboard(data); setUser(data.user); setError('');
    } catch(e) { setError(e.message); setToken(''); setUser(null); setDashboard(null); localStorage.removeItem('wyrd-token'); }
    finally {setLoading(false);}
  }
  // Require an explicit sign-in on every fresh page load. Never restore an old
  // browser token as an automatic login.
  useEffect(()=>{localStorage.removeItem('wyrd-token');setLoading(false);},[]);
  useEffect(()=>{if(searchOpen)searchInputRef.current?.focus();},[searchOpen]);
  useEffect(()=>{
    const closeProfile=e=>{if(profileMenuRef.current&&!profileMenuRef.current.contains(e.target))setProfileOpen(false);};
    document.addEventListener('mousedown',closeProfile);
    return()=>document.removeEventListener('mousedown',closeProfile);
  },[]);
  useEffect(()=>{
    const onShortcut=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearchOpen(true);setUpdatesOpen(false);}if(e.key==='Escape'){setSearchOpen(false);setUpdatesOpen(false);setProfileOpen(false);}};
    window.addEventListener('keydown',onShortcut);
    return()=>window.removeEventListener('keydown',onShortcut);
  },[]);
  useEffect(()=>{
    const query=search.trim();
    if(!token||query.length<2){setGlobalResults([]);setSearchLoading(false);return;}
    let cancelled=false;
    setSearchLoading(true);
    const timer=setTimeout(async()=>{
      try{const rows=await request('/search?q='+encodeURIComponent(query),token);if(!cancelled)setGlobalResults(rows);}
      catch{if(!cancelled)setGlobalResults([]);}
      finally{if(!cancelled)setSearchLoading(false);}
    },220);
    return()=>{cancelled=true;clearTimeout(timer);};
  },[search,token]);
  async function signIn(username,password) {
    setLoading(true); setError('');
    try {
      const data=await request('/auth/login','',{method:'POST',body:JSON.stringify({username,password})});
      // The login response already contains the verified user and role. Enter
      // the workspace immediately instead of keeping the login modal open while
      // every dashboard table is fetched.
      const initialWorkspace={
        user:data.user,
        role:data.permissions,
        stats:{activeProjects:0,dueToday:0,blocked:0,clients:0,overdueInvoices:0,openRoles:0},
        tasks:[],projects:[],clients:[],invoices:[],candidates:[],activities:[],opportunities:[]
      };
      setEntryTransition(true);
      setToken(data.token);
      setUser(data.user);
      setDashboard(initialWorkspace);
      setPage('Home');
      setSelectedClient(null);
      setLoading(false);

      // Load the full workspace in the background; the app shell is already
      // visible while the data request completes.
      request('/dashboard',data.token)
        .then(workspace=>setDashboard(workspace))
        .catch(e=>setToast(e.message||'Workspace data could not be loaded. Refresh to try again.'));
    } catch(e){
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }
  async function updateTask(task,status) {
    try {await request('/tasks/'+task.id,token,{method:'PATCH',body:JSON.stringify({status})});await load();setToast('Task updated');}
    catch(e){setToast(e.message);}
  }
  function openSearchResult(result){
    setSearch('');setSearchOpen(false);
    if(result.type==='client'&&result.clientId){openClient(result.clientId);return;}
    setPage(result.department||'Home');
  }
  function openUpdate(item){
    setUpdatesOpen(false);
    if(item.client_id){openClient(item.client_id);return;}
    setPage(item.department||'Home');
  }
  async function addNote() {
    const clientId=selectedClient?.client?.id;
    if(!note.trim()||!clientId)return;
    setSaving(true);
    try {
      await request('/clients/'+clientId+'/notes',token,{method:'POST',body:JSON.stringify({note})});
      setNote('');
      await openClient(clientId);
      setToast('Note saved to client activity');
    } catch(e){setToast(e.message);}
    finally{setSaving(false);}
  }
  async function saveClientMessage(clientId,payload) {
    setSavingMessage(true);
    try {
      await request('/clients/'+clientId+'/messages',token,{method:'POST',body:JSON.stringify(payload)});
      await openClient(clientId);
      setToast('Client message saved');
      return true;
    } catch(e){setToast(e.message);return false;}
    finally{setSavingMessage(false);}
  }
  async function openClient(id) {
    try {const data=await request('/brief/clients/'+id,token);setSelectedClient(data);setPage('Before the client call');}
    catch(e){setToast(e.message);}
  }
  function signOut(){localStorage.removeItem('wyrd-token');setToken('');setUser(null);setDashboard(null);setPage('Home');setError('');}
  function toggleProfile(){
    if(!profileOpen){
      setProfileForm({name:user?.name||'',username:user?.username||'',currentPassword:'',newPassword:''});
      setProfileError('');
      setProfileSuccess('');
      setSearchOpen(false);
      setUpdatesOpen(false);
    }
    setProfileOpen(value=>!value);
  }
  async function saveProfile(e){
    e.preventDefault();
    setProfileBusy(true);
    setProfileError('');
    setProfileSuccess('');
    try{
      const result=await request('/auth/profile',token,{method:'PATCH',body:JSON.stringify(profileForm)});
      setUser(result.user);
      setDashboard(current=>current?{...current,user:result.user}:current);
      setProfileForm(current=>({...current,currentPassword:'',newPassword:''}));
      setProfileSuccess('Your account details have been updated.');
      setToast('Account settings saved');
    }catch(err){setProfileError(err.message||'Unable to save account settings.');}
    finally{setProfileBusy(false);}
  }
  const nav=[{label:'WYRD',items:[['Home',LayoutDashboard],...(role==='talent-manager'?[]:[['Before the client call',MessageCircle]])]}];
  const visibleNav=nav;
  if(siteIntro) return <SiteIntro/>;
  if(publicDesignSystem) return <PublicDesignSystem onBack={()=>setPublicDesignSystem(false)}/>;
  if(!token||!user) return <Login onLogin={signIn} error={error} onOpenDesignSystem={()=>setPublicDesignSystem(true)}/>;
  return <div className="app-shell" data-theme={theme} data-app={activeDepartment?.name.toLowerCase()||'home'} style={{'--accent':accent,'--app-accent':accent}}>
    <aside className={'sidebar '+(mobileNav?'mobile-open ':'')+(sidebarCollapsed?'sidebar-collapsed':'')}>
      <div className="brand"><div className="brand-symbol">w.</div><div><strong>wyrd<span>®</span></strong></div><button className="icon-btn collapse" onClick={()=>setSidebarCollapsed(v=>!v)} aria-label={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'} title={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'}>{sidebarCollapsed?<Menu size={19}/>:<X size={18}/>}</button></div>
      <div className="workspace-switch"><div className="workspace-avatar">W</div><div><b>Wyrd Studio</b></div><ChevronDown size={15}/></div>
      
      <nav className="nav-groups">{visibleNav.map(group=><div className="nav-group" key={group.label}>{group.items.map(([name,Icon])=><button key={name} className={'nav-item '+(page===name?'active':'')} onClick={()=>{setPage(name);setSelectedClient(null);setMobileNav(false);}}><Icon size={17}/><span>{name}</span>{name==='Clients'&&<em>{dashboard?.clients?.length||0}</em>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="storage"><div className="storage-head"><span>WORKSPACE STATUS</span><span className="connected-label"><i/> Connected</span></div><small>Live studio workspace</small></div><button className="nav-item" onClick={()=>{setHelpOpen(true);setMobileNav(false);}} title="Help & support"><LifeBuoy size={17}/><span>Help & support</span></button><div className="profile"><Avatar name={user.name}/><div><b>{user.name}</b><small>{dashboard?.role?.label}</small></div><button className="icon-btn" onClick={signOut} title="Sign out"><LogOut size={16}/></button></div></div>
    </aside>
    <main className="main-area">
      <div className="dashboard-vanta" ref={dashboardFogRef} aria-hidden="true"/>
      <header className="topbar"><button className="mobile-menu icon-btn" onClick={()=>setMobileNav(!mobileNav)}>{mobileNav?<X size={19}/>:<Menu size={19}/>}</button><div className="breadcrumbs"><span>Wyrd Studio</span><i>/</i><b>{page}</b></div><div className="top-actions"><div className="global-search-wrap"><label className="search-box"><Search size={16}/><input ref={searchInputRef} value={search} onFocus={()=>setSearchOpen(true)} onChange={e=>{setSearch(e.target.value);setSearchOpen(true);}} onKeyDown={e=>{if(e.key==='Escape')setSearchOpen(false);if(e.key==='Enter'&&globalResults[0])openSearchResult(globalResults[0]);}} placeholder="Search anything..."/><kbd>⌘ K</kbd></label>{searchOpen&&search.trim().length>=2&&<div className="global-search-results">{searchLoading?<div className="global-search-empty">Searching your workspace…</div>:globalResults.length?globalResults.map(result=><button key={result.type+'-'+result.id} className="global-search-result" onMouseDown={e=>e.preventDefault()} onClick={()=>openSearchResult(result)}><span className={'global-search-type '+result.type}>{result.type}</span><span><b>{result.title}</b><small>{result.subtitle}</small></span><ArrowUpRight size={14}/></button>):<div className="global-search-empty">No matching records in your workspace.</div>}</div>}</div><div className="updates-wrap"><button className="icon-btn notification" aria-label="Recent updates" aria-expanded={updatesOpen} onClick={()=>{setUpdatesOpen(v=>!v);setSearchOpen(false);}}><Bell size={18}/>{(dashboard?.activities||[]).length>0&&<i/>}</button>{updatesOpen&&<div className="updates-popover"><div className="updates-popover-head"><b>Recent updates</b><span>{(dashboard?.activities||[]).length}</span></div>{(dashboard?.activities||[]).slice(0,6).map(item=><button key={item.id} onClick={()=>openUpdate(item)}><span className="updates-dot"/><span><b>{item.title}</b><small>{item.client?item.client+' · ':''}{item.detail}</small></span></button>)}{!(dashboard?.activities||[]).length&&<p>No updates yet.</p>}</div>}</div><button className="icon-btn theme-toggle" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} title={theme==='dark'?'Light theme':'Dark theme'}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button><div className="profile-menu-wrap" ref={profileMenuRef}>
  <button type="button" className="profile-trigger" onClick={toggleProfile} aria-label="Open account settings" aria-haspopup="dialog" aria-expanded={profileOpen}><Avatar name={user.name} small/></button>
  {profileOpen&&<section className="profile-popover" role="dialog" aria-label="Account settings">
    <div className="profile-popover-head"><div><span className="profile-popover-kicker">YOUR ACCOUNT</span><b>{user.name}</b><small>{user.role?.replaceAll('-',' ')||'Wyrd member'}</small></div><button type="button" className="profile-popover-close" onClick={()=>setProfileOpen(false)} aria-label="Close account settings"><X size={15}/></button></div>
    <form className="profile-settings-form" onSubmit={saveProfile}>
      <label>DISPLAY NAME<input value={profileForm.name} onChange={e=>setProfileForm(v=>({...v,name:e.target.value}))} maxLength={80} required/></label>
      <label>USERNAME<input value={profileForm.username} onChange={e=>setProfileForm(v=>({...v,username:e.target.value}))} minLength={3} maxLength={32} required autoComplete="username"/></label>
      <div className="profile-settings-divider"><span>SECURITY</span><small>Confirm with your current password</small></div>
      <label>CURRENT PASSWORD<input type="password" value={profileForm.currentPassword} onChange={e=>setProfileForm(v=>({...v,currentPassword:e.target.value}))} autoComplete="current-password" required/></label>
      <label>NEW PASSWORD <span className="profile-optional">OPTIONAL</span><input type="password" value={profileForm.newPassword} onChange={e=>setProfileForm(v=>({...v,newPassword:e.target.value}))} minLength={10} autoComplete="new-password" placeholder="Leave blank to keep current"/></label>
      {profileError&&<p className="profile-form-message error">{profileError}</p>}
      {profileSuccess&&<p className="profile-form-message success">{profileSuccess}</p>}
      <button className="profile-save-button" type="submit" disabled={profileBusy}>{profileBusy?'Saving…':'Save account settings'}</button>
    </form>
    <button type="button" className="profile-signout" onClick={signOut}><LogOut size={14}/> Sign out</button>
  </section>}
</div><button className="top-logout" onClick={signOut}><LogOut size={15}/><span>Log out</span></button></div></header>
      <div className="content" onMouseDown={e=>{if(!e.target.closest('.global-search-wrap'))setSearchOpen(false);if(!e.target.closest('.updates-wrap'))setUpdatesOpen(false);}}>
        {activeDepartment&&<AppWorkspaceHeader department={activeDepartment} onHome={()=>{setPage('Home');setSelectedClient(null);setSearch('');}} onCall={()=>{const id=selectedClient?.client?.id||dashboard?.clients?.[0]?.id;if(id)openClient(id);else setToast('No client account is available to brief.');}}/>}
        <div id="app-overview" className={activeDepartment?'app-page-transition':''}>
        {page==='Home'&&<Home data={dashboard} user={user} role={role} onOpenClient={openClient} onUpdateTask={updateTask} onNavigate={launchDepartment} onOpenDesignSystem={()=>setPublicDesignSystem(true)} search={search}/>}
        {page==='Before the client call'&&<ClientCall data={selectedClient} clients={dashboard?.clients||[]} onOpen={openClient} note={note} setNote={setNote} onSave={addNote} saving={saving} role={role} onUpdateTask={updateTask} onSaveMessage={saveClientMessage} savingMessage={savingMessage}/>}
        {page==='Projects'&&<DepartmentPage name="Projects" data={dashboard?.projects||[]} tasks={dashboard?.tasks||[]} clients={dashboard?.clients||[]} search={search} onUpdateTask={updateTask} token={token} onRefresh={load} onToast={setToast}/>}
        {page==='Clients'&&<ClientsPage clients={dashboard?.clients||[]} onOpen={openClient} search={search} token={token} onRefresh={load} onToast={setToast}/>}
        {page==='Finance'&&<FinancePage invoices={dashboard?.invoices||[]} clients={dashboard?.clients||[]} token={token} onRefresh={load} onToast={setToast}/>}
        {page==='Hiring'&&<HiringPage candidates={dashboard?.candidates||[]} token={token} onRefresh={load} onToast={setToast}/>}
        {page==='Sales'&&<SalesPage clients={dashboard?.clients||[]} opportunities={dashboard?.opportunities||[]} token={token} onRefresh={load} onToast={setToast}/>}
        </div>
      </div>
      <footer className="app-footer"><span>WYRD OPERATING SYSTEM <i>•</i> BUILD 01.26</span><span>MADE FOR WORK IN MOTION <Sparkles size={12}/></span></footer>
    </main>
    {launchingApp&&<AppLaunchScreen department={launchingApp}/>}
    {helpOpen&&<HelpSupport user={user} roleLabel={dashboard?.role?.label} onClose={()=>setHelpOpen(false)} onCopy={()=>setToast('Support details copied')}/>}
    {toast&&<button className="toast" onClick={()=>setToast('')}><Check size={15}/>{toast}<X size={14}/></button>}
    {entryTransition&&<EntryTransition onComplete={()=>setEntryTransition(false)}/>}
  </div>;
}
function EntryTransition({onComplete}) {
  useEffect(()=>{
    const timer=window.setTimeout(onComplete,760);
    return()=>window.clearTimeout(timer);
  },[onComplete]);
  return <div className="entry-transition" aria-hidden="true">
    <svg className="entry-cutout" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <defs><mask id="entry-w-cutout"><rect width="1000" height="1000" fill="white"/><text className="entry-cutout-letter" x="500" y="640" textAnchor="middle" fill="black">W</text></mask></defs>
      <rect width="1000" height="1000" fill="#11120f" mask="url(#entry-w-cutout)"/>
    </svg>
    <div className="entry-atmosphere"/>
  </div>;
}
function SiteIntro() {
  return <div className="site-intro" role="status" aria-label="Loading Wyrd">
    <span className="brand-symbol site-intro-mark" aria-hidden="true">w.</span>
  </div>;
}
function Login({onLogin,error,onOpenDesignSystem}) {
  const [modalOpen,setModalOpen]=useState(false);
  const [username,setUsername]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [formError,setFormError]=useState('');
  const fogRef=useRef(null);
  useEffect(()=>{if(!modalOpen||!fogRef.current)return;let effect;try{effect=FOG({el:fogRef.current,THREE,mouseControls:false,touchControls:false,gyroControls:false,highlightColor:0xC8F169,midtoneColor:0x9B85E5,lowlightColor:0x79C99A,baseColor:0x11120F,blurFactor:0.48,speed:0.2,zoom:1.08,scale:1.15,scaleMobile:1.05});}catch(e){console.warn(e);}return()=>effect&&effect.destroy();},[modalOpen]);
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
        
        <h1>Make work<br/>move <em>differently.</em></h1>
        <p>One connected space for the people, projects and decisions that move a creative studio forward.</p>
        <button className="landing-enter" onClick={()=>{setFormError('');setModalOpen(true);}}>Enter the studio <ArrowRight size={17}/></button><button className="landing-doc-link" type="button" onClick={onOpenDesignSystem}><FileText size={15}/> Explore the design system <ArrowUpRight size={14}/></button>
        
      </div>
      <div className="landing-art landing-team-art">
        <img src="/images/wyrd-team.png" alt="The Wyrd Studio team of five creative professionals" />
      </div>
      
    </main>
    <div className="landing-motion-strip" aria-label="Wyrd connects people, projects, clients and creative operations">
      <div className="landing-marquee" aria-hidden="true">
        <div className="landing-marquee-track">
          {[0,1,2].map(copy=><div className="landing-marquee-group" key={copy}><span>PEOPLE</span><i>✳</i><span>PROJECTS</span><i>✳</i><span>CLIENTS</span><i>✳</i><span>FINANCE</span><i>✳</i><span>HIRING</span><i>✳</i><span>SALES</span><i>✳</i><span>CREATIVE OPERATIONS</span><i>✳</i><span>ONE STUDIO</span><i>✳</i></div>)}
        </div>
      </div>
    </div>
    <section className="landing-editorial" aria-label="How Wyrd connects studio operations">
      <div className="editorial-topline"><span>THE OPERATING SYSTEM FOR CREATIVE TEAMS</span><span>01 — 03 / STUDIO OVERVIEW</span></div>
      <div className="editorial-intro">
        <div className="editorial-headline"><span className="eyebrow">A BETTER WAY TO RUN THE STUDIO</span><h2>Make room<br/>for <em>the work.</em></h2></div>
        <div className="editorial-summary"><span className="editorial-summary-mark">WYRD / OS</span><p>Creative teams shouldn't have to piece their business together across disconnected tools. Wyrd gives every department a shared operating layer — from the first client conversation to final delivery.</p><span className="editorial-summary-note">ONE SYSTEM. FIVE CONNECTED DEPARTMENTS.</span></div>
      </div>
      <div className="editorial-system">
        <div className="editorial-system-head"><span>THE STUDIO WORKFLOW</span><span>FROM BRIEF TO DELIVERY</span></div>
        <div className="editorial-workflow" aria-label="Workflow from brief to plan to production to delivery">
          <div className="workflow-track"><span/><i/><i/><i/><i/></div>
          <div className="workflow-steps"><div><b>01</b><strong>Brief</strong><small>Understand the ask</small></div><div><b>02</b><strong>Plan</strong><small>Align people &amp; scope</small></div><div><b>03</b><strong>Produce</strong><small>Move work forward</small></div><div><b>04</b><strong>Deliver</strong><small>Review &amp; close</small></div></div>
        </div>
        <div className="editorial-departments"><span>SUPPORTED BY</span><div><b className="dept-projects">Projects</b><b className="dept-clients">Clients</b><b className="dept-finance">Finance</b><b className="dept-hiring">Hiring</b><b className="dept-sales">Sales</b></div><small>Each team sees the work, context and decisions relevant to their role.</small></div>
      </div>
      <div className="editorial-capabilities">
        <article><span>01 / DELIVERY</span><h3>Work stays in motion.</h3><p>Briefs, milestones, ownership and approvals stay connected from kickoff to handover.</p></article>
        <article><span>02 / RELATIONSHIPS</span><h3>Context stays close.</h3><p>Client details, conversations and active deliverables live alongside the work.</p></article>
        <article><span>03 / OPERATIONS</span><h3>The whole studio stays visible.</h3><p>Finance, hiring and sales activity connect to the projects the team is delivering.</p></article>
      </div>
      <div className="editorial-bottomline"><span>BUILT FOR THE WAY CREATIVE STUDIOS ACTUALLY WORK.</span><span>WYRD STUDIO / 2026</span></div>
    </section>
    <footer className="landing-footer"><span>WYRD STUDIO <i>•</i> © 2026</span><span className="landing-footer-links"><button type="button" onClick={onOpenDesignSystem}>Design system <ArrowUpRight size={13}/></button><span>BUILT FOR WORK IN MOTION <b>↗</b></span></span></footer>
    {modalOpen&&<div className="login-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModalOpen(false);}}>
      <div className="login-atmosphere" aria-hidden="true" ref={fogRef}/>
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
function Home({data,user,role,onUpdateTask,onNavigate,search}) {
  if(!data)return null;
  const allowed=departments.filter(d=>(data.role?.departments||[]).includes(d.name));
  const tasks=(data.tasks||[]).filter(t=>(t.title+' '+t.owner+' '+t.department).toLowerCase().includes(search.toLowerCase()));
  const assigned=tasks.filter(t=>t.owner?.toLowerCase()===user.name?.toLowerCase()).sort((a,b)=>String(a.due_date).localeCompare(String(b.due_date)));
  const attention=tasks.filter(t=>['Blocked','Needs review','Waiting on client'].includes(t.status)||t.priority==='Urgent');
  const recent=(data.activities||[]).slice(0,5);
  const taskCount=name=>tasks.filter(t=>t.department===name&&t.status!=='Done').length;
  const appSummary={
    Projects:{value:data.projects?.filter(p=>p.status!=='Completed').length||0,unit:'active projects',detail:taskCount('Projects')+' open work items'},
    Clients:{value:data.clients?.length||0,unit:'client accounts',detail:(data.clients||[]).filter(c=>['At risk','Needs attention'].includes(c.health)).length+' need attention'},
    Finance:{value:data.invoices?.length||0,unit:'invoices',detail:(data.invoices||[]).filter(i=>['Overdue','Pending'].includes(i.status)).length+' need follow-up'},
    Hiring:{value:data.candidates?.length||0,unit:'candidates',detail:taskCount('Hiring')+' open hiring tasks'},
    Sales:{value:data.opportunities?.filter(o=>!['Won','Lost'].includes(o.stage)).length||0,unit:'open opportunities',detail:'Pipeline and account follow-ups'}
  };
  const totalAttention=attention.length+(role==='operations-manager'?(data.stats?.overdueInvoices||0):0);
  const waitingClient=tasks.filter(t=>t.status==='Waiting on client').length;
  const waitingUs=tasks.filter(t=>['Blocked','Needs review'].includes(t.status)||t.priority==='Urgent').length;
  const intro={
    'creative-editor':'Your projects and client work, together.',
    'developer':'Build work and project decisions in one place.',
    'account-manager':'Your client relationships and opportunities, connected.',
    'operations-manager':'A live view across the whole studio.',
    'talent-manager':'Your people pipeline and delivery context, together.'
  };
  const roleQueue={
    'creative-editor':{title:'Creative queue',description:'Edits, revisions, asset handoffs and client approvals assigned to you.'},
    'developer':{title:'Build queue',description:'Implementation, fixes, technical reviews and deployment work assigned to you.'},
    'account-manager':{title:'Client & growth queue',description:'Client follow-ups, approvals, proposals and account renewals assigned to you.'},
    'operations-manager':{title:'Studio operations queue',description:'Financial controls, capacity, delivery risks and operational follow-through assigned to you.'},
    'talent-manager':{title:'Talent pipeline queue',description:'Candidate screening, interviews, freelancer availability and onboarding assigned to you.'}
  };
  const myQueue=roleQueue[role]||{title:'My work',description:'Tasks assigned to you across your applications.'};
  const hour=new Date().getHours();
  const greeting=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
  return <div className="page-stack os-overview">
    <div className="os-welcome">
      <div><span className="eyebrow">WYRD WORKSPACE</span><h1>{greeting}, {user.name.split(' ')[0]}<span className="heading-period">.</span></h1><p>{intro[role]||'Your work, connected across Wyrd.'}</p></div>
      <div className="os-date"><span>{new Intl.DateTimeFormat('en-US',{weekday:'long'}).format(new Date())}</span><b>{new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric'}).format(new Date())}</b></div>
    </div>

    <section className="os-overview-strip">
      <div className="os-overview-lead"><span className="os-live-dot"/><span>Across your workspace</span></div>
      <div className="os-overview-stats">
        <div><b>{allowed.length}</b><span>Applications</span></div>
        <div><b>{data.projects?.filter(p=>p.status!=='Completed').length||0}</b><span>Active projects</span></div>
        <div><b>{totalAttention}</b><span>Need attention</span></div>
        <div><b>{waitingClient}</b><span>Waiting on client</span></div>
        <div><b>{waitingUs}</b><span>With our team</span></div>
      </div>
    </section>

    <section className="os-app-section">
      <div className="os-section-heading"><div><span className="eyebrow">YOUR APPLICATIONS</span><h2>Open a workspace.</h2></div><span className="os-app-count">{allowed.length} available</span></div>
      <div className="os-app-grid">
        {allowed.map(app=>{
          const kind=app.name.toLowerCase();
          const summary=appSummary[app.name];
          const descriptions={
            Projects:'Plan projects, manage tasks and keep delivery moving.',
            Clients:'Keep client relationships, conversations and approvals connected.',
            Finance:'Track invoices, payments and the studio’s financial health.',
            Hiring:'Manage candidates, interviews and team capacity.',
            Sales:'Follow opportunities, proposals and the studio pipeline.'
          };
          return <button className="os-app-card" key={app.name} style={{'--app-color':app.color}} onClick={()=>onNavigate(app.name)} aria-label={'Open '+app.name}>
            <span className="os-app-card-head">
              <span className={'os-app-logo os-app-logo--'+kind} aria-hidden="true">
                <img className="department-logo-image" src={`/department-marks/${kind}.svg`} alt="" aria-hidden="true"/>
              </span>
              <span className="os-app-arrow"><ArrowUpRight size={16}/></span>
            </span>
            <span className="os-app-name">{app.name}</span>
            <span className="os-app-description">{descriptions[app.name]}</span>
            <span className="os-app-foot">
              <span><b>{summary?.value??0}</b> {summary?.unit||'items'}</span>
              <small>{summary?.detail||'Open workspace'}</small>
            </span>
          </button>;
        })}
      </div>
    </section>

    <section className="os-work-grid">
      <div className="panel os-my-work">
        <div className="os-section-heading"><div><span className="eyebrow">PERSONAL WORKSPACE</span><h2>{myQueue.title}</h2><p>{myQueue.description}</p></div><span className="os-count-pill">{Math.min(assigned.length,6)} of {assigned.length}</span></div>
        {assigned.length?<div className="os-work-list">{assigned.slice(0,6).map(task=><div className="os-work-row" key={task.id}><span className={'task-dept-dot '+task.department.toLowerCase()}/><div className="os-work-main"><b>{task.title}</b><span>{task.department} · Due {dateLabel(task.due_date)}</span></div><Status>{task.status}</Status><select aria-label={'Update '+task.title} value={task.status} onChange={e=>onUpdateTask(task,e.target.value)}><option>{task.status}</option>{['Open','In progress','Waiting on client','Blocked','Done','Needs review'].filter(s=>s!==task.status).map(s=><option key={s}>{s}</option>)}</select></div>)}</div>:<div className="os-empty-work"><span className="os-empty-icon"><CheckCheck size={19}/></span><div><b>You're up to date</b><p>New tasks assigned to you will appear here, whatever application they come from.</p></div></div>}
      </div>
      <div className="panel os-attention">
        <div className="os-section-heading"><div><span className="eyebrow">SHARED SIGNALS</span><h2>Needs attention</h2><p>Items that need a decision across your apps.</p></div><span className="os-count-pill">{attention.length}</span></div>
        {attention.length?<div className="os-attention-list">{attention.slice(0,5).map(task=><button className="os-attention-row" key={task.id} onClick={()=>onNavigate(task.department)}><span className={'task-dept-dot '+task.department.toLowerCase()}/><span><b>{task.title}</b><small>{task.department} · {task.owner}</small></span><Status>{task.status}</Status><ArrowUpRight size={14}/></button>)}</div>:<div className="os-empty-work"><span className="os-empty-icon"><CheckCheck size={19}/></span><div><b>No urgent items</b><p>Work needing a decision will show up here.</p></div></div>}
      </div>
    </section>

    <section className="panel os-activity-panel">
      <div className="os-section-heading"><div><span className="eyebrow">CONNECTED ACTIVITY</span><h2>What's changed</h2><p>Recent updates from the applications you can access.</p></div></div>
      {recent.length?<div className="os-activity-list">{recent.map((item,index)=>{const app=departments.find(d=>d.name===item.department);const Icon=app?.icon||Activity;return <button className="os-activity-row" key={item.id||index} onClick={()=>app&&onNavigate(app.name)}><span className="os-activity-icon" style={{'--app-color':app?.color||'#C8F169'}}><Icon size={16}/></span><span className="os-activity-copy"><b>{item.title}</b><small>{item.client?item.client+' · ':''}{item.detail}</small></span><span className="os-activity-source">{item.department}</span><ArrowUpRight size={14}/></button>;})}</div>:<div className="os-empty-work"><span className="os-empty-icon"><Activity size={19}/></span><div><b>No updates yet</b><p>Changes across your applications will appear here.</p></div></div>}
    </section>
  </div>;
}
function Metric({label,value,detail,icon:Icon,tone}) {return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className={'metric-icon '+tone}><Icon size={16}/></span></div><strong>{value}</strong><small>{detail}</small></div>;}
function ClientCall({data,clients,onOpen,note,setNote,onSave,saving,role,onUpdateTask,onSaveMessage,savingMessage}) {
  const [tab,setTab]=useState('Overview');
  const [messageOpen,setMessageOpen]=useState(false);
  const [messageDirection,setMessageDirection]=useState('inbound');
  const [messageChannel,setMessageChannel]=useState('email');
  const [messageSubject,setMessageSubject]=useState('');
  const [messageBody,setMessageBody]=useState('');
  const [messageSender,setMessageSender]=useState('');
  const [clientId,setClientId]=useState(data?.client?.id||clients[0]?.id||'');
  useEffect(()=>{if(data?.client?.id)setClientId(data.client.id);},[data?.client?.id]);
  useEffect(()=>{if(clientId&&(!data||data.client.id!==clientId))onOpen(clientId);},[clientId]);
  const current=data?.client?.id===clientId?data:null;
  const developer=role==='developer';
  const tabs=developer?['Overview','Product & technical','Questions','Activity']:role==='operations-manager'?['Overview','Projects','Finance','People & sales','Activity']:role==='account-manager'?['Overview','Projects','Sales','Questions','Activity']:role==='talent-manager'?['Overview','Projects','People','Questions','Activity']:['Overview','Projects','Questions','Activity'];
  useEffect(()=>{if(!tabs.includes(tab))setTab('Overview');},[role]);
  if(!clients.length)return <div className="page-stack client-intelligence"><div className="page-heading"><div><div className="eyebrow">CLIENT INTELLIGENCE</div><h1>Before the client call<span className="heading-period">.</span></h1><p>Prepare for a useful conversation about the work.</p></div></div><div className="panel empty-state">No client-linked projects are available to your role yet.</div></div>;
  if(!current)return <div className="page-stack client-intelligence"><div className="page-heading"><div><div className="eyebrow">CLIENT INTELLIGENCE</div><h1>Before the client call<span className="heading-period">.</span></h1><p>{developer?'Product context, delivery status and decisions to clarify.':'The relationship, the work and what needs a decision.'}</p></div></div><div className="panel loading-panel">Gathering client context…</div></div>;
  const c=current.client;
  const projects=current.projects||[], tasks=current.tasks||[], activities=current.activities||[], invoices=current.invoices||[];
  const messages=current.messages||[];
  const latestClientMessage=messages[0]||null;
  const waitingOnClient=tasks.filter(t=>t.status==='Waiting on client');
  const waitingOnUs=tasks.filter(t=>t.status!=='Done'&&t.status!=='Waiting on client');
  const blocked=tasks.filter(t=>['Blocked','Waiting on client','Needs review'].includes(t.status));
  const openTasks=tasks.filter(t=>t.status!=='Done');
  const questions=developer?[
    'Has anything changed in the original brief or expected outcome?',
    'Which new elements or interactions would make the product more useful?',
    'Are there examples or reference products that show the expected behaviour?',
    'Which requested changes are essential for this release, and which can wait?',
    'Who will provide content, assets, access and final approvals?',
    'What should happen on mobile, on slow connections and in error states?'
  ]:[
    'Are the current priorities still the right ones?',
    'Is there anything the team should know before the next milestone?',
    'Are there new needs, opportunities or stakeholders to include?',
    'What does a successful next step look like for the client?'
  ];
  return <div className="page-stack client-intelligence">
    <div className="page-heading"><div><div className="eyebrow">{developer?'PRODUCT DISCUSSION / PRE-CALL BRIEF':'CLIENT INTELLIGENCE / PRE-CALL BRIEF'}</div><h1>{developer?'Build the right thing.':'Know before'}<br/><em>{developer?'Ask the right questions.':'you go in.'}</em></h1><p>{developer?'A practical brief for discussing the live product, requested changes and technical decisions.':'A connected view of the relationship, delivery and decisions.'}</p></div><span className="count-stamp">{projects.length}<small>LINKED PROJECTS</small></span></div>
    <div className="client-selector"><span className="eyebrow">CLIENT / PROJECT</span><select value={clientId} onChange={e=>setClientId(e.target.value)}>{clients.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select><span className="client-selector-meta"><Status>{c.health||'Healthy'}</Status><span>Lead: <b>{c.owner||'Unassigned'}</b></span></span></div>
    <div className="client-hero"><div className="client-monogram">{c.initials||c.name.slice(0,2).toUpperCase()}</div><div className="client-identity"><span className="eyebrow">{(c.industry||'CLIENT').toUpperCase()} / {developer?'PRODUCT PARTNER':'CLIENT ACCOUNT'}</span><h2>{c.name}</h2><div className="client-contact"><span><Mail size={13}/>{c.email||'No email recorded'}</span><span><Clock3 size={13}/>Last contact {c.last_contact||'Not recorded'}</span></div></div><div className="next-call"><span className="eyebrow">{developer?'DISCUSSION FOCUS':'NEXT SCHEDULED CALL'}</span><b>{developer?'Product changes & scope':c.next_meeting||'Not scheduled'}</b><small>{developer?'Confirm priorities before estimating':'Workspace meeting details'}</small></div></div>
    <section className="latest-client-message"><div className="latest-message-head"><span className="eyebrow">LATEST CLIENT MESSAGE</span><span className="mono">{latestClientMessage?messages.length+' RECORDED':'NO MESSAGE LOGGED'}</span></div>{latestClientMessage?<><div className="message-record-meta"><b>{latestClientMessage.direction==='inbound'?latestClientMessage.sender_name:'Sent by '+latestClientMessage.sender_name}</b><span>{latestClientMessage.channel} · {new Date(latestClientMessage.sent_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</span></div>{latestClientMessage.subject&&<h3>{latestClientMessage.subject}</h3>}<p>{latestClientMessage.body}</p><small>{latestClientMessage.sender_email||''} · {latestClientMessage.delivery_status}</small></>:<p>No client message has been recorded yet. Confirm the latest conversation before the call.</p>}</section>
    {['operations-manager','creative-editor','account-manager'].includes(role)&&(
    <section className="message-composer panel">
      <div className="message-composer-head"><div><span className="eyebrow">COMMUNICATION HISTORY</span><h3>Log a client message</h3><p>Keep the actual conversation attached to this account.</p></div><button className="secondary-btn" type="button" onClick={()=>setMessageOpen(v=>!v)}>{messageOpen?'Close':'Add message'} <Plus size={14}/></button></div>
      {messageOpen&&<form className="message-composer-form" onSubmit={async e=>{e.preventDefault();const ok=await onSaveMessage(c.id,{direction:messageDirection,channel:messageChannel,subject:messageSubject,body:messageBody,sender_name:messageSender||undefined});if(ok){setMessageSubject('');setMessageBody('');setMessageSender('');setMessageOpen(false);}}}>
        <div className="message-form-row">
          <label>Direction<select value={messageDirection} onChange={e=>setMessageDirection(e.target.value)}><option value="inbound">Received from client</option><option value="outbound">Sent to client</option></select></label>
          <label>Channel<select value={messageChannel} onChange={e=>setMessageChannel(e.target.value)}>{['email','whatsapp','call','meeting','other'].map(v=><option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}</select></label>
          <label>Sender name<input value={messageSender} onChange={e=>setMessageSender(e.target.value)} placeholder={messageDirection==='inbound'?'Client contact':'Your name'}/></label>
        </div>
        <label>Subject<input value={messageSubject} onChange={e=>setMessageSubject(e.target.value)} placeholder="What was this conversation about?"/></label>
        <label>Message<textarea required maxLength={10000} rows={4} value={messageBody} onChange={e=>setMessageBody(e.target.value)} placeholder="Record the client's actual message or the message sent…"/></label>
        <div className="message-form-foot"><small>This records the conversation in Wyrd; it does not send an email or WhatsApp message.</small><button className="primary-btn" type="submit" disabled={!messageBody.trim()||savingMessage}>{savingMessage?'Saving…':'Save message'} <ArrowRight size={14}/></button></div>
      </form>}
    </section>
    )}
    <div className="waiting-summary"><div className="waiting-client"><span>WAITING ON CLIENT</span><b>{waitingOnClient.length}</b><small>{waitingOnClient.length?waitingOnClient.slice(0,2).map(t=>t.title).join(' · '):'No client actions pending'}</small></div><div className="waiting-us"><span>WAITING ON US</span><b>{waitingOnUs.length}</b><small>{waitingOnUs.length?waitingOnUs.slice(0,2).map(t=>t.title).join(' · '):'No internal actions pending'}</small></div></div>
    <div className="call-alert"><div className="alert-symbol">{developer?<FolderKanban size={18}/>:<Zap size={18}/>}</div><div><b>{developer?'Product context':'What matters right now'}</b><p>{c.notes||'No additional context has been recorded yet.'}</p></div><span className="mono">{blocked.length?blocked.length+' OPEN RISKS':'BRIEF READY'}</span></div>
    <div className="brief-stat-grid"><div><small>LINKED PROJECTS</small><b>{projects.length}</b></div><div><small>OPEN WORK ITEMS</small><b>{openTasks.length}</b></div><div><small>NEEDS A DECISION</small><b>{blocked.length}</b></div><div><small>DELIVERED</small><b>{tasks.filter(t=>t.status==='Done').length}</b></div></div>
    <div className="tabs">{tabs.map(t=><button className={tab===t?'active':''} onClick={()=>setTab(t)} key={t}>{t}{t==='Projects'&&<span>{projects.length}</span>}{t==='Product & technical'&&<span>{openTasks.length}</span>}</button>)}</div>
    {tab==='Overview'&&<div className="client-columns"><section className="panel"><SectionTitle eyebrow="DELIVERY STATUS" title={developer?'What is being built':'Project status'}/>{projects.map(p=><div className="client-project" key={p.id}><div><b>{p.name}</b><Status>{p.status}</Status></div><div className="progress-track"><i style={{width:p.progress+'%'}}/></div><small>{p.progress}% complete · Due {dateLabel(p.due_date)}</small></div>)}{!projects.length&&<div className="empty-state">No linked projects yet.</div>}</section><section className="panel"><SectionTitle eyebrow="RECENT SIGNALS" title="What has changed"/>{activities.slice(0,5).map(a=><div className="signal-row" key={a.id}><span className={'signal-dot '+a.department.toLowerCase()}/><div><b>{a.title}</b><p>{a.detail}</p><small>{a.happened_at} · {a.department}</small></div></div>)}{!activities.length&&<div className="empty-state">No recent activity recorded.</div>}</section></div>}
    {tab==='Product & technical'&&<div className="brief-columns"><section className="panel"><SectionTitle eyebrow="CURRENT PRODUCT" title="Delivery & build status"/>{projects.map(p=><div className="brief-project" key={p.id}><div><b>{p.name}</b><Status>{p.status}</Status></div><div className="progress-track"><i style={{width:p.progress+'%'}}/></div><small>{p.progress}% complete · Owner {p.owner} · Due {dateLabel(p.due_date)}</small></div>)}{!projects.length&&<div className="empty-state">No active product work linked to this client.</div>}</section><section className="panel"><SectionTitle eyebrow="ENGINEERING QUEUE" title="Open work items"/>{openTasks.map(t=><div className="brief-task" key={t.id}><div><b>{t.title}</b><Status>{t.status}</Status></div><small>{t.owner} · Due {dateLabel(t.due_date)} · {t.priority} priority</small>{t.status!=='Done'&&<select aria-label={'Update '+t.title} value={t.status} onChange={e=>onUpdateTask(t,e.target.value)}>{['Open','In progress','Waiting on client','Blocked','Done','Needs review'].map(s=><option key={s}>{s}</option>)}</select>}</div>)}{!openTasks.length&&<div className="empty-state">No open work items. Nice.</div>}</section></div>}
    {tab==='Projects'&&<div className="panel"><SectionTitle eyebrow="DELIVERY" title="All linked projects"/>{projects.map(p=><div className="project-row expanded" key={p.id}><b>{p.name}</b><span>{p.owner}</span><Status>{p.status}</Status><span>{p.progress}% complete</span><span className="mono">{dateLabel(p.due_date)}</span></div>)}</div>}
    {tab==='Questions'&&<div className="brief-columns"><section className="panel"><SectionTitle eyebrow="MEETING AGENDA" title={developer?'Questions to take into the call':'Talking points'}/><ol className="brief-questions">{questions.map((q,i)=><li key={q}><span>{String(i+1).padStart(2,'0')}</span>{q}</li>)}</ol></section><section className="panel"><SectionTitle eyebrow="DECISIONS TO CAPTURE" title="Leave the call with clarity"/><ul className="brief-checklist"><li>Agreed outcome and priority</li><li>Scope included in this milestone</li><li>Items that need a separate estimate</li><li>Client owner for content and approvals</li><li>Next action, owner and target date</li></ul></section></div>}
    {tab==='Sales'&&<div className="panel"><SectionTitle eyebrow="SALES / ACCOUNT CONTEXT" title="Relationship & opportunity"/>{current.salesContext?<><div className="brief-sales-stat"><span>Account health</span><Status>{current.salesContext.accountHealth}</Status></div><div className="brief-sales-stat"><span>Account owner</span><b>{current.salesContext.accountOwner}</b></div><div className="brief-sales-stat"><span>Last contact</span><b>{current.salesContext.lastContact||'Not recorded'}</b></div><div className="brief-sales-stat"><span>Active projects</span><b>{current.salesContext.activeProjectCount}</b></div><p className="brief-note">Ask whether a new phase or additional deliverables should be scoped as a separate opportunity. No standalone sales opportunity is recorded for this client yet.</p></>:<div className="empty-state">Sales information is restricted for this role.</div>}</div>}
    {tab==='People'&&<div className="panel"><SectionTitle eyebrow="HIRING / RESOURCE CHECK" title="People & capacity"/>{(current.candidates||[]).map(person=><div className="brief-task" key={person.id}><div><b>{person.name}</b><Status>{person.stage}</Status></div><small>{person.role} · {person.availability} · {person.score}% match</small></div>)}{!(current.candidates||[]).length&&<p className="brief-note">No candidate records are available. Confirm delivery ownership and team capacity before accepting additional scope.</p>}<p className="brief-note">Candidate records are not assigned to this client; use this as a studio capacity check, not a staffing commitment.</p></div>}
    {tab==='Finance'&&<div className="panel"><SectionTitle eyebrow="ACCOUNTS" title="Invoices & payments"/>{invoices.map(i=><div className="invoice-row" key={i.id}><b>{i.number}</b><span>{money(i.amount)}</span><Status>{i.status}</Status><span className="mono">Due {dateLabel(i.due_date)}</span></div>)}{!invoices.length&&<div className="empty-state">No invoice records for this client.</div>}</div>}
    {tab==='People & sales'&&<div className="brief-columns"><section className="panel"><SectionTitle eyebrow="HIRING / RESOURCE CHECK" title="People & capacity"/>{(current.candidates||[]).map(person=><div className="brief-task" key={person.id}><div><b>{person.name}</b><Status>{person.stage}</Status></div><small>{person.role} · {person.availability} · {person.score}% match</small></div>)}{!(current.candidates||[]).length&&<p className="brief-note">No candidate records are available to this role. Confirm the delivery owner and team capacity before accepting additional scope. Candidate records are not linked directly to this client.</p>}</section><section className="panel"><SectionTitle eyebrow="SALES / ACCOUNT CONTEXT" title="Relationship & opportunity"/>{current.salesContext?<><div className="brief-sales-stat"><span>Account health</span><Status>{current.salesContext.accountHealth}</Status></div><div className="brief-sales-stat"><span>Account owner</span><b>{current.salesContext.accountOwner}</b></div><div className="brief-sales-stat"><span>Last contact</span><b>{current.salesContext.lastContact||'Not recorded'}</b></div><div className="brief-sales-stat"><span>Active projects</span><b>{current.salesContext.activeProjectCount}</b></div><p className="brief-note">Ask whether a new phase or additional deliverables should be scoped as a separate opportunity. No standalone sales opportunity is recorded for this client yet.</p></>:<p className="brief-note">Sales information is restricted for this role.</p>}</section></div>}
    {tab==='Activity'&&<div className="panel"><SectionTitle eyebrow="TIMELINE" title="Account & project history"/>{activities.map(a=><div className="signal-row" key={a.id}><span className="signal-dot clients"/><div><b>{a.title}</b><p>{a.detail}</p><small>{a.happened_at} · {a.department}</small></div></div>)}{!activities.length&&<div className="empty-state">No activity yet.</div>}</div>}
    <section className="panel note-panel"><div><span className="eyebrow">{developer?'PRODUCT CALL NOTES':'PRIVATE WORKSPACE NOTE'}</span><h3>{developer?'Capture product decisions':'Add context for your team'}</h3><p>Saved to this client's project activity, subject to your role permissions.</p></div><div className="note-input"><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder={developer?'Record requested changes, decisions, dependencies or follow-ups…':'Add a call note, risk or follow-up…'}/><button className="primary-btn" disabled={!note.trim()||saving} onClick={onSave}>{saving?'Saving…':'Save note'} <ArrowRight size={15}/></button></div></section>
  </div>;
}
function ClientsPage({clients,onOpen,search,token,onRefresh,onToast}) {
 const [createOpen,setCreateOpen]=useState(false);
 const [name,setName]=useState('');
 const [industry,setIndustry]=useState('');
 const [email,setEmail]=useState('');
 const [owner,setOwner]=useState('');
 const [saving,setSaving]=useState(false);
 const list=clients.filter(c=>(c.name+' '+c.industry+' '+c.owner).toLowerCase().includes(search.toLowerCase()));
 async function createClient(e){e.preventDefault();setSaving(true);try{const response=await fetch('/api/clients',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name,industry,email,owner})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to add client');setName('');setIndustry('');setEmail('');setOwner('');setCreateOpen(false);await onRefresh();onToast('Client added');}catch(error){onToast(error.message);}finally{setSaving(false);}}
 return <div className="page-stack" id="app-directory"><div className="page-heading"><div><h1>Clients<span className="heading-period">.</span></h1><p>Every relationship, with its context in reach.</p></div><button className="outline-btn" onClick={()=>setCreateOpen(v=>!v)}><Plus size={14}/> New client</button></div>
 {createOpen&&<form className="client-create-form" onSubmit={createClient}><input required maxLength="120" placeholder="Company or client name" value={name} onChange={e=>setName(e.target.value)}/><input required maxLength="100" placeholder="Industry" value={industry} onChange={e=>setIndustry(e.target.value)}/><input required type="email" placeholder="Contact email" value={email} onChange={e=>setEmail(e.target.value)}/><input placeholder="Account owner" value={owner} onChange={e=>setOwner(e.target.value)}/><button className="primary-btn" disabled={saving}>{saving?'Saving…':'Create client'}</button></form>}
 <div className="client-grid">{list.map(c=><button className="client-card" key={c.id} onClick={()=>onOpen(c.id)}><div className="client-card-top"><span className="client-monogram small">{c.initials}</span><Status>{c.health}</Status></div><h3>{c.name}</h3><p>{c.industry}</p><div className="client-card-foot"><span>{c.owner}</span><ArrowUpRight size={16}/></div></button>)}</div>{!list.length&&<div className="empty-state">No clients match this search.</div>}</div>;
}
function DepartmentPage({name,data,tasks=[],clients=[],search,onUpdateTask,token,onRefresh,onToast}) {
 const [filter,setFilter]=useState('All');
 const [openProject,setOpenProject]=useState(null);
 const [taskPage,setTaskPage]=useState(0);
 const [projectOpen,setProjectOpen]=useState(false);
 const [projectName,setProjectName]=useState('');
 const [projectClient,setProjectClient]=useState('');
 const [projectOwner,setProjectOwner]=useState('');
 const [projectDue,setProjectDue]=useState('2027-01-15');
 const [projectPriority,setProjectPriority]=useState('Normal');
 const [projectSaving,setProjectSaving]=useState(false);
 const [deliverableOpen,setDeliverableOpen]=useState(false);
 const [deliverableTitle,setDeliverableTitle]=useState('');
 const [deliverableProject,setDeliverableProject]=useState(data[0]?.id||'');
 const [deliverableOwner,setDeliverableOwner]=useState('');
 const [deliverableDue,setDeliverableDue]=useState('2026-12-24');
 const [deliverablePriority,setDeliverablePriority]=useState('Normal');
 const [deliverableSaving,setDeliverableSaving]=useState(false);
 const pageSize=10;
 useEffect(()=>setTaskPage(0),[search]);
 const rows=data.filter(x=>(x.name+' '+(x.title||'')+' '+x.owner).toLowerCase().includes(search.toLowerCase())).filter(x=>filter==='All'||x.status===filter);
 const taskRows=tasks.filter(t=>(t.title+' '+t.owner+' '+t.status).toLowerCase().includes(search.toLowerCase()));
 const visibleTasks=taskRows.slice(taskPage*pageSize,(taskPage+1)*pageSize);
 return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">DEPARTMENT / {departments.find(d=>d.name===name)?.mark}</div><h1>{name}<span className="heading-period">.</span></h1><p>Projects, deliverables and the work moving each account forward.</p></div><button className="outline-btn" type="button" onClick={()=>setProjectOpen(v=>!v)}><Plus size={14}/> New project</button></div>{projectOpen&&<form className="project-create-form" onSubmit={async e=>{e.preventDefault();setProjectSaving(true);try{const response=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name:projectName,client_id:projectClient,owner:projectOwner,due_date:projectDue,priority:projectPriority})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to create project');setProjectName('');setProjectOpen(false);await onRefresh();onToast('Project created');}catch(error){onToast(error.message);}finally{setProjectSaving(false);}}}><input required maxLength="160" placeholder="Project name" value={projectName} onChange={e=>setProjectName(e.target.value)}/><select value={projectClient} onChange={e=>setProjectClient(e.target.value)}><option value="">Internal / no client</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><input placeholder="Owner" value={projectOwner} onChange={e=>setProjectOwner(e.target.value)}/><input type="date" required value={projectDue} onChange={e=>setProjectDue(e.target.value)}/><select value={projectPriority} onChange={e=>setProjectPriority(e.target.value)}><option>Low</option><option>Normal</option><option>High</option><option>Urgent</option></select><button className="primary-btn" disabled={projectSaving}>{projectSaving?'Saving…':'Create project'}</button></form>}
 <div className="metric-grid"><Metric label="ACTIVE PROJECTS" value={data.filter(p=>p.status!=='Completed').length} detail="Across accessible accounts" icon={FolderKanban} tone="pistachio"/><Metric label="TASKS IN MOTION" value={tasks.filter(t=>!['Done','Completed'].includes(t.status)).length} detail="Open project actions" icon={Activity} tone="lilac"/><Metric label="NEEDS ATTENTION" value={tasks.filter(t=>['Blocked','Needs review','Waiting on client'].includes(t.status)).length} detail="Review or unblock" icon={CircleAlert} tone="terracotta"/><Metric label="COMPLETION" value={(data.length?Math.round(data.reduce((s,p)=>s+Number(p.progress||0),0)/data.length):0)+'%'} detail="Average project progress" icon={CheckCheck} tone="saffron"/></div>
 <div className="filter-row"><span className="eyebrow">PROJECT STATUS</span>{['All',...new Set(data.map(x=>x.status))].map(s=><button className={filter===s?'active':''} onClick={()=>setFilter(s)} key={s}>{s}</button>)}</div>
 <section className="project-library"><SectionTitle eyebrow="DELIVERY / 01" title="Project folders"/><div className="project-folder-grid">{rows.map((x,index)=>{const deliverables=tasks.filter(t=>t.project_id===x.id);return <button type="button" className="project-folder" key={x.id} onClick={()=>setOpenProject(x)}><span className="project-folder-art"><span className="folder"><span className="folder__back"><i className="paper"/><i className="paper"/><i className="paper"/><i className="folder__front"/><i className="folder__front right"/></span></span><i className="project-folder-index">{String(index+1).padStart(2,'0')}</i></span><span className="project-folder-name">{x.name||x.title}</span><small>{deliverables.length} deliverable{deliverables.length===1?'':'s'} · {x.owner}</small><span className="project-folder-progress"><i style={{width:Number(x.progress||0)+'%'}}/></span><span className="project-folder-foot"><Status>{x.status}</Status><b>{x.progress||0}%</b></span></button>;})}</div>{!rows.length&&<div className="empty-state">No projects match this filter.</div>}</section>
 {openProject&&createPortal(<div className="project-dialog-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpenProject(null);}}><section className="project-dialog" role="dialog" aria-modal="true" aria-label="Project folder"><button className="icon-btn project-dialog-close" onClick={()=>setOpenProject(null)} aria-label="Close project folder"><X size={18}/></button><div className="project-dialog-top"><span className="project-dialog-folder"><FolderOpen size={27}/></span><div><span className="eyebrow">PROJECT FOLDER</span><h2>{openProject.name||openProject.title}</h2><p>{openProject.owner} · Due {dateLabel(openProject.due_date)}</p></div></div><div className="project-dialog-meta"><Status>{openProject.status}</Status><span>{openProject.progress||0}% complete</span><span>{tasks.filter(t=>t.project_id===openProject.id).length} deliverables</span></div><h3>Deliverables</h3><div className="project-deliverables">{tasks.filter(t=>t.project_id===openProject.id).map(t=><div key={t.id}><span className="deliverable-check">{['Done','Completed'].includes(t.status)?<Check size={13}/>:<span/>}</span><div><b>{t.title}</b><small>{t.owner} · Due {dateLabel(t.due_date)}</small></div><Status>{t.status}</Status></div>)}</div>{!tasks.some(t=>t.project_id===openProject.id)&&<p className="empty-state">No deliverables have been linked to this project yet.</p>}</section></div>,document.body)}
 <div className="panel projects-task-panel" id="app-tasks"><SectionTitle eyebrow="EXECUTION / 02" title="Deliverables" action={<button type="button" className="outline-btn" onClick={()=>setDeliverableOpen(v=>!v)}><Plus size={14}/> Add deliverable</button>}/>
 {deliverableOpen&&<form className="deliverable-form" onSubmit={async e=>{e.preventDefault();setDeliverableSaving(true);try{const response=await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({title:deliverableTitle,project_id:deliverableProject,owner:deliverableOwner,due_date:deliverableDue,priority:deliverablePriority})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to add deliverable');setDeliverableTitle('');setDeliverableOpen(false);await onRefresh();onToast('Deliverable added');}catch(error){onToast(error.message);}finally{setDeliverableSaving(false);}}}><input required maxLength="160" value={deliverableTitle} onChange={e=>setDeliverableTitle(e.target.value)} placeholder="What needs to be delivered?"/><select required value={deliverableProject} onChange={e=>setDeliverableProject(e.target.value)}>{data.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input value={deliverableOwner} onChange={e=>setDeliverableOwner(e.target.value)} placeholder="Owner"/><input required type="date" value={deliverableDue} onChange={e=>setDeliverableDue(e.target.value)}/><select value={deliverablePriority} onChange={e=>setDeliverablePriority(e.target.value)}><option>Low</option><option>Normal</option><option>High</option><option>Urgent</option></select><button className="primary-btn" disabled={deliverableSaving||!data.length}>{deliverableSaving?'Saving…':'Add'}</button></form>}<div className="task-board-list">{visibleTasks.map(t=><div className="project-task-row" key={t.id}><div><b>{t.title}</b><small>{t.owner} · Due {dateLabel(t.due_date)}</small></div><Status>{t.status}</Status><select aria-label={'Update '+t.title} value={t.status} onChange={e=>onUpdateTask(t,e.target.value)}>{['Open','In progress','Waiting on client','Blocked','Needs review','Done'].map(s=><option key={s}>{s}</option>)}</select></div>)}</div>{taskRows.length>pageSize&&<div className="task-pagination"><span>{taskPage*pageSize+1}–{Math.min((taskPage+1)*pageSize,taskRows.length)} of {taskRows.length} tasks</span><div><button type="button" disabled={taskPage===0} onClick={()=>setTaskPage(p=>Math.max(0,p-1))}><ChevronLeft size={14}/> Previous</button><button type="button" disabled={(taskPage+1)*pageSize>=taskRows.length} onClick={()=>setTaskPage(p=>p+1)}>Next <ChevronRight size={14}/></button></div></div>}{!taskRows.length&&<div className="empty-state">No project tasks match this search.</div>}</div>
 </div>;
}
function FinancePage({invoices,clients,token,onRefresh,onToast}) {
 const [printingInvoice,setPrintingInvoice]=useState(null);
 const [invoiceOpen,setInvoiceOpen]=useState(false);
 const [invoiceClient,setInvoiceClient]=useState(clients[0]?.id||'');
 const [invoiceAmount,setInvoiceAmount]=useState('');
 const [invoiceDue,setInvoiceDue]=useState('2026-12-28');
 const [invoiceSaving,setInvoiceSaving]=useState(false);
 const total=invoices.reduce((s,i)=>s+Number(i.amount||0),0);
 const paid=invoices.filter(i=>i.status==='Paid').reduce((s,i)=>s+Number(i.amount||0),0);
 const open=invoices.filter(i=>i.status!=='Paid').reduce((s,i)=>s+Number(i.amount||0),0);
 async function changeStatus(id,status){try{const r=await fetch('/api/invoices/'+id,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({status})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to update invoice');await onRefresh();onToast('Invoice status updated');}catch(e){onToast(e.message);}}
 return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">MONEY / 03</div><h1>Finance<span className="heading-period">.</span></h1><p>Track receivables and keep payment follow-ups connected to client work.</p></div></div><div className="metric-grid"><Metric label="INVOICE VALUE" value={money(total)} detail="Across visible invoices" icon={Wallet} tone="saffron"/><Metric label="OUTSTANDING" value={money(open)} detail="Still to be collected" icon={CircleAlert} tone="terracotta"/><Metric label="COLLECTED" value={money(paid)} detail="Marked as paid" icon={CheckCheck} tone="pistachio"/><Metric label="OPEN INVOICES" value={invoices.filter(i=>i.status!=='Paid').length} detail="Awaiting settlement" icon={Clock3} tone="lilac"/></div><div className="panel finance-register" id="app-invoices"><SectionTitle eyebrow="RECEIVABLES / 01" title="Invoice register" action={<button className="outline-btn" type="button" onClick={()=>setInvoiceOpen(v=>!v)}><Plus size={14}/> Register invoice</button>}/>
 {invoiceOpen&&<form className="invoice-create-form" onSubmit={async e=>{e.preventDefault();setInvoiceSaving(true);try{const response=await fetch('/api/invoices',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({client_id:invoiceClient,amount:Number(invoiceAmount),due_date:invoiceDue})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to register invoice');setInvoiceAmount('');setInvoiceOpen(false);await onRefresh();onToast('Invoice registered');}catch(error){onToast(error.message);}finally{setInvoiceSaving(false);}}}><select required value={invoiceClient} onChange={e=>setInvoiceClient(e.target.value)}>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><input type="number" min="1" step="0.01" required placeholder="Amount" value={invoiceAmount} onChange={e=>setInvoiceAmount(e.target.value)}/><input type="date" required value={invoiceDue} onChange={e=>setInvoiceDue(e.target.value)}/><button className="primary-btn" disabled={invoiceSaving||!clients.length}>{invoiceSaving?'Saving…':'Create invoice'}</button></form>}{invoices.map(i=><div className="invoice-row" key={i.id}><b>{i.number}</b><span>{i.client}</span><strong>{money(i.amount)}</strong><Status>{i.status}</Status><span className="mono">{dateLabel(i.due_date)}</span><select aria-label={'Update '+i.number+' status'} value={i.status} onChange={e=>changeStatus(i.id,e.target.value)}><option>Pending</option><option>Due soon</option><option>Overdue</option><option>Paid</option></select><button type="button" className="invoice-print-trigger" onClick={()=>setPrintingInvoice(i)} aria-label={'Preview and print '+i.number}><Printer size={15}/></button></div>)}</div>
 {printingInvoice&&<div className="invoice-print-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPrintingInvoice(null);}}><section className="invoice-print-dialog" role="dialog" aria-modal="true" aria-label="Invoice print preview"><button className="icon-btn invoice-print-close" onClick={()=>setPrintingInvoice(null)} aria-label="Close print preview"><X size={18}/></button><div className="printer-machine"><div className="printer-slot"/><div className="printer-paper"><span>WYRD</span><b>{printingInvoice.number}</b><small>{printingInvoice.client}</small><strong>{money(printingInvoice.amount)}</strong></div><Printer size={42}/></div><div className="invoice-print-copy"><span className="eyebrow">WYRD STUDIO</span><h2>Invoice</h2><div className="invoice-document-grid"><span>Invoice number</span><b>{printingInvoice.number}</b><span>Bill to</span><b>{printingInvoice.client}</b><span>Due date</span><b>{dateLabel(printingInvoice.due_date)}</b><span>Status</span><b>{printingInvoice.status}</b></div><div className="invoice-print-total"><span>Total due</span><b>{money(printingInvoice.amount)}</b></div><button className="primary-btn" onClick={()=>window.print()}><Printer size={15}/> Print invoice</button></div></section></div>}
 </div>;
}
function HiringPage({candidates,token,onRefresh,onToast}) {
 const stages=['Screening','Shortlisted','Final interview','Offer','Hired','Rejected'];
 const [candidateOpen,setCandidateOpen]=useState(false);
 const [candidateName,setCandidateName]=useState('');
 const [candidateRole,setCandidateRole]=useState('');
 const [candidateAvailability,setCandidateAvailability]=useState('');
 const [candidateSaving,setCandidateSaving]=useState(false);
 async function changeStage(id,stage){try{const r=await fetch('/api/candidates/'+id,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({stage})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to update candidate');await onRefresh();onToast('Candidate pipeline updated');}catch(e){onToast(e.message);}}
 return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">PEOPLE / 04</div><h1>Hiring<span className="heading-period">.</span></h1><p>Build a team worth making things with.</p></div><button className="outline-btn" type="button" onClick={()=>setCandidateOpen(v=>!v)}><Plus size={14}/> Add candidate</button></div>{candidateOpen&&<form className="candidate-create-form" onSubmit={async e=>{e.preventDefault();setCandidateSaving(true);try{const response=await fetch('/api/candidates',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name:candidateName,role:candidateRole,availability:candidateAvailability})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to add candidate');setCandidateName('');setCandidateRole('');setCandidateAvailability('');setCandidateOpen(false);await onRefresh();onToast('Candidate added');}catch(error){onToast(error.message);}finally{setCandidateSaving(false);}}}><input required maxLength="100" placeholder="Candidate name" value={candidateName} onChange={e=>setCandidateName(e.target.value)}/><input required maxLength="120" placeholder="Role" value={candidateRole} onChange={e=>setCandidateRole(e.target.value)}/><input placeholder="Availability" value={candidateAvailability} onChange={e=>setCandidateAvailability(e.target.value)}/><button className="primary-btn" disabled={candidateSaving}>{candidateSaving?'Saving…':'Add to pipeline'}</button></form>}<div className="metric-grid hiring-metrics"><Metric label="IN PIPELINE" value={candidates.length} detail="Candidates in view" icon={Users} tone="lilac"/><Metric label="SHORTLISTED+" value={candidates.filter(c=>['Shortlisted','Final interview','Offer'].includes(c.stage)).length} detail="Past initial screening" icon={CheckCheck} tone="pistachio"/><Metric label="FINAL INTERVIEWS" value={candidates.filter(c=>c.stage==='Final interview').length} detail="Decision stage" icon={CalendarDays} tone="saffron"/><Metric label="AVAILABLE" value={candidates.filter(c=>(c.availability||'').toLowerCase().includes('available')).length} detail="Availability noted" icon={Clock3} tone="terracotta"/></div><div className="candidate-grid" id="app-candidates">{candidates.map(c=><div className="candidate-card" key={c.id}><Avatar name={c.name}/><div><h3>{c.name}</h3><p>{c.role}</p><Status>{c.stage}</Status></div><div className="candidate-score"><b>{c.score}</b><small>MATCH</small></div><label className="candidate-stage-control">Stage<select value={c.stage} onChange={e=>changeStage(c.id,e.target.value)}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><span className="candidate-availability">{c.availability}</span></div>)}</div></div>;
}
function SalesPage({clients,opportunities,token,onRefresh,onToast}) {
  const [title,setTitle]=useState('');
  const [clientId,setClientId]=useState(clients[0]?.id||'');
  const [value,setValue]=useState('');
  const [stage,setStage]=useState('Discovery');
  const [owner,setOwner]=useState('Aarav Malhotra');
  const [showForm,setShowForm]=useState(false);
  const stages=['Discovery','Qualified','Proposal','Negotiation','Won','Lost'];
  const total=opportunities.filter(o=>!['Won','Lost'].includes(o.stage)).reduce((sum,o)=>sum+Number(o.value||0),0);
  const weighted=opportunities.filter(o=>!['Won','Lost'].includes(o.stage)).reduce((sum,o)=>sum+Number(o.value||0)*Number(o.probability||0)/100,0);
  async function saveOpportunity(e){
    e.preventDefault();
    try{
      const response=await fetch('/api/opportunities',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({title,client_id:clientId,value:Number(value),stage,owner})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to create opportunity');
      setTitle('');setValue('');setShowForm(false);await onRefresh();onToast('Opportunity added');
    }catch(error){onToast(error.message);}
  }
  async function moveOpportunity(id,nextStage){
    try{
      const response=await fetch('/api/opportunities/'+id,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({stage:nextStage})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to update opportunity');
      await onRefresh();onToast('Pipeline updated');
    }catch(error){onToast(error.message);}
  }
  return <div className="page-stack sales-workspace">
    <div className="page-heading"><div><div className="eyebrow">MOMENTUM / 05</div><h1>Sales<span className="heading-period">.</span></h1><p>Move the right conversations from first contact to signed work.</p></div><button className="primary-btn" onClick={()=>setShowForm(v=>!v)}><Plus size={15}/> New opportunity</button></div>
    <div className="metric-grid sales-metrics"><Metric label="OPEN PIPELINE" value={money(total)} detail={opportunities.filter(o=>!['Won','Lost'].includes(o.stage)).length+' active opportunities'} icon={BriefcaseBusiness} tone="terracotta"/><Metric label="WEIGHTED VALUE" value={money(weighted)} detail="Value × probability" icon={Activity} tone="saffron"/><Metric label="WON" value={opportunities.filter(o=>o.stage==='Won').length} detail="Closed successfully" icon={CheckCheck} tone="pistachio"/><Metric label="ACCOUNTS" value={new Set(opportunities.map(o=>o.client_id).filter(Boolean)).size} detail="With active conversations" icon={Users} tone="lilac"/></div>
    {showForm&&<form className="panel opportunity-form" onSubmit={saveOpportunity}><SectionTitle eyebrow="NEW BUSINESS" title="Add an opportunity"/><div className="opportunity-fields"><label>Opportunity name<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Brand refresh retainer"/></label><label>Client<select value={clientId} onChange={e=>setClientId(e.target.value)}>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Estimated value (USD)<input type="number" min="0" required value={value} onChange={e=>setValue(e.target.value)} placeholder="12000"/></label><label>Stage<select value={stage} onChange={e=>setStage(e.target.value)}>{stages.slice(0,4).map(s=><option key={s}>{s}</option>)}</select></label><label>Owner<input value={owner} onChange={e=>setOwner(e.target.value)} required/></label></div><div className="component-showcase"><button className="primary-btn" type="submit">Save opportunity <ArrowRight size={15}/></button><button className="outline-btn" type="button" onClick={()=>setShowForm(false)}>Cancel</button></div></form>}
    <div className="pipeline-board" id="app-pipeline">{stages.map(s=>{const rows=opportunities.filter(o=>o.stage===s);return <section className="pipeline-column" key={s}><div className="pipeline-column-head"><b>{s}</b><span>{rows.length}</span></div>{rows.map(o=><article className="opportunity-card" key={o.id}><div className="opportunity-card-top"><span>{o.client||clients.find(c=>c.id===o.client_id)?.name||'Unlinked client'}</span><b>{money(o.value)}</b></div><h3>{o.title}</h3><div className="opportunity-meta"><span>{o.owner}</span><span>{o.probability}% likely</span></div><div className="opportunity-progress"><i style={{width:o.probability+'%'}}/></div><label className="opportunity-stage-control">Move to<select value={s} onChange={e=>moveOpportunity(o.id,e.target.value)}><option value={s}>{s}</option>{stages.filter(x=>x!==s).map(x=><option key={x}>{x}</option>)}</select></label></article>)}{!rows.length&&<p className="pipeline-empty">Nothing here yet</p>}</section>})}</div>
    <div className="panel"><SectionTitle eyebrow="ACCOUNT CONTEXT" title="Client relationships"/>{clients.map(c=><div className="sales-row" key={c.id}><span className="client-monogram small">{c.initials}</span><b>{c.name}</b><span>{c.industry}</span><Status>{c.health}</Status><span className="muted">{c.owner}</span></div>)}</div>
  </div>;
}

function HelpSupport({user,roleLabel,onClose,onCopy}) {
  const [copied,setCopied]=useState(false);
  async function copyDetails(){
    const details='Wyrd Studio support context\\nUser: '+(user?.name||'Unknown')+'\\nRole: '+(roleLabel||'Unknown')+'\\nBrowser: '+navigator.userAgent+'\\nPage: '+window.location.pathname;
    try{await navigator.clipboard.writeText(details);setCopied(true);onCopy?.();}
    catch{setCopied(false);}
  }
  useEffect(()=>{const close=e=>{if(e.key==='Escape')onClose();};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[onClose]);
  return <div className="help-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <button className="icon-btn help-close" onClick={onClose} aria-label="Close help"><X size={18}/></button>
      <span className="help-mark"><LifeBuoy size={21}/></span>
      <span className="eyebrow">WYRD STUDIO</span>
      <h2 id="help-title">How can we help?</h2>
      <p className="help-intro">Quick guidance for the most common workspace questions.</p>
      <div className="help-topics">
        <article><b>Can't see an application?</b><p>Your app access is determined by your assigned role. Ask your workspace administrator to review your permissions.</p></article>
        <article><b>A task won't update?</b><p>Check your connection and try again. If it continues, copy the support details below so the issue can be diagnosed.</p></article>
        <article><b>Client or project information looks wrong?</b><p>Changes are shared across Wyrd. Confirm the record and its latest activity with the person responsible for that workspace.</p></article>
      </div>
      <div className="help-dialog-foot"><span>{user?.name||'Workspace member'} · {roleLabel||'Team member'}</span><button className="primary-btn" onClick={copyDetails}><FileText size={15}/>{copied?'Copied':'Copy support details'}</button></div>
    </section>
  </div>;
}
function PublicDesignSystem({onBack}) { return <div className="public-design-system"><header className="public-ds-header"><a className="landing-brand" href="/" onClick={e=>{e.preventDefault();onBack();}}><span className="brand-symbol">w.</span><span><strong>wyrd<span>®</span></strong><small>AGENCY OPERATING SYSTEM</small></span></a><button className="landing-login" onClick={onBack}>Back to home <ArrowUpRight size={15}/></button></header><DesignSystem/><footer className="landing-footer"><span>WYRD STUDIO <i>•</i> © 2026</span><button className="ds-back-link" onClick={onBack}>Back to homepage</button></footer></div>; }
function DesignSystem() {
  const spacing=[['4','4px'],['8','8px'],['12','12px'],['16','16px'],['24','24px'],['32','32px'],['48','48px'],['64','64px']];
  const roles=[['Creative Editor','#C8F169','Creative review, craft and client feedback.'],['Developer','#B9A5D6','Build progress, technical decisions and blockers.'],['Account Manager','#E9A4A0','Client health, commitments and conversations.'],['Operations Manager','#E6C66A','Studio-wide visibility, finance and dependencies.'],['Talent Manager','#D0B9E8','People pipeline, hiring activity and team needs.']];
  const tokens=[['Dark canvas','#11120F'],['Dark primary surface','#191A16'],['Dark raised surface','#20211C'],['Dark border','#30312B'],['Dark primary text','#F0F0E9'],['Dark secondary text','#B9BAAF'],['Dark muted text','#8E9085'],['Light canvas','#F4F3ED'],['Light primary surface','#FFFFFF'],['Light raised surface','#EEEEE7'],['Light border','#DEDED4'],['Light primary text','#24261F'],['Light secondary text','#5D6057'],['Light muted text','#77796F'],['Success','#9FC98E'],['Warning','#E6C66A'],['Critical','#ED927B']];
  const typeRows=[['Display','Space Grotesk · 700–800','Make work move.','Landing headlines, brand moments and editorial display.'],['Page heading','Space Grotesk · 700','Projects and people.','Responsive page and workspace titles.'],['Section heading','Space Grotesk · 600','Needs attention','Panel and section hierarchy.'],['Body / interface','Inter · 400–800','A connected studio workspace.','Descriptions, forms, controls, tables and interface copy.'],['Utility','DM Mono · 400–500','BUILD / 01','Metadata, labels, dates, indices and compact UI details.'],['Editorial accent','Source Serif 4 · 400–600','A little contrast.','Selective serif emphasis and editorial moments.']];
  return <div className="page-stack design-system-page">
    <div className="ds-document-header"><div className="ds-breadcrumb">WYRD / DOCUMENTATION / DESIGN SYSTEM <span>—</span> VERSION 1.2</div><div className="page-heading"><div><div className="eyebrow">A SHARED LANGUAGE FOR THE PRODUCT</div><h1>Wyrd design<br/><em>system.</em></h1><p>A practical reference for the visual foundations, reusable interface elements and workflows that keep every Wyrd experience coherent.</p></div><span className="count-stamp">01<small>REFERENCE</small></span></div><div className="ds-document-meta"><span>DOCUMENT OWNER <b>PRODUCT & ENGINEERING</b></span><span>STATUS <b>ACTIVE REFERENCE</b></span><span>APPLIES TO <b>ALL DEPARTMENTS & ROLES</b></span></div></div><nav className="ds-toc" aria-label="Design system contents"><span>IN THIS DOCUMENT</span><a href="#ds-why">Why a system</a><a href="#ds-foundations">Foundations</a><a href="#ds-components">Components</a><a href="#ds-patterns">Patterns</a><a href="#ds-guidance">Guidelines</a><a href="#ds-screens">Screen requirements</a><a href="#ds-workshop">Playground</a></nav><section className="ds-reading-section" id="ds-why"><span className="ds-section-number">00 / PURPOSE</span><div><h2>Why Wyrd needs a design system</h2><p>As a product grows, different teams and pages can start solving the same interface problems in slightly different ways. A button changes shape, spacing drifts, status colours become ambiguous and familiar workflows behave differently.</p><p>A design system records the decisions once, gives people a shared vocabulary and makes approved solutions reusable. It reduces repeated work, preserves product knowledge and lets the team focus on the harder problems: the workflow, the information and the experience.</p><div className="ds-principle-list"><span><b>01</b> Consistency across five departments</span><span><b>02</b> Faster, safer product changes</span><span><b>03</b> Shared understanding for design and development</span><span><b>04</b> A documented standard that can evolve</span></div></div></section><section className="ds-reading-section" id="ds-foundations"><span className="ds-section-number">01 / FOUNDATIONS</span><div><h2>Start with the rules beneath the interface</h2><p>Foundations define the basic visual and behavioural decisions every component inherits. They include colour roles, typography, spacing, layout, shape, iconography, motion, accessibility and content conventions. In Wyrd, these decisions should be expressed as named tokens wherever possible, not scattered as unrelated values.</p><p><b>Design tokens</b> are named decisions such as color.surface.canvas, color.text.primary, space.4 or radius.control. A token gives a value a purpose. When a value changes, the components using that token can stay aligned.</p><div className="ds-foundation-grid"><article><small>COLOUR & THEMING</small><p>Shared neutral surfaces, semantic status colours, department identities and role accents.</p></article><article><small>TYPE & CONTENT</small><p>Display, heading, body and utility styles, plus clear language and consistent labels.</p></article><article><small>SPACING & LAYOUT</small><p>A repeatable spacing scale, page grid, responsive breakpoints and density rules.</p></article><article><small>ACCESSIBILITY & MOTION</small><p>Contrast, focus visibility, keyboard operation, reduced motion and meaningful feedback.</p></article></div></div></section>
    <section className="design-section"><SectionTitle eyebrow="01 / PRODUCT PRINCIPLE" title="One workspace, five department identities"/><div className="panel"><p className="brief-note">Wyrd uses a shared dark interface so every department feels part of one studio. Department colours identify the kind of work being viewed. A user's role adds a separate workspace accent and determines which departments and information they can access. The role accent never changes the department's identity.</p><div className="token-colours"><div className="token-colour"><i style={{background:'#11120F'}}/><span>Shared shell</span><code>#11120F</code></div><div className="token-colour"><i style={{background:'#C8F169'}}/><span>Role accent example</span><code>Role-based</code></div><div className="token-colour"><i style={{background:'#30312B'}}/><span>Shared structure</span><code>#30312B</code></div></div></div></section>
    <section className="design-section"><SectionTitle eyebrow="02 / DEPARTMENT COLOURS" title="Colour belongs to the work"/><div className="department-grid">{departments.map(d=><div className="department-swatch" key={d.name} style={{'--swatch':d.color}}><div className="swatch-top"><d.icon size={21}/><code>{d.color}</code></div><h3>{d.name}</h3><div className="swatch-bar"/></div>)}</div><p className="brief-note">Department colours identify navigation, activity, metrics and related context. They are not interchangeable status colours.</p></section>
    <section className="design-section"><SectionTitle eyebrow="03 / ROLE ACCENTS" title="The workspace responds to its user"/><div className="role-theme-grid">{roles.map(([name,color,description])=><div className="role-theme" key={name} style={{backgroundColor:color+'12',borderColor:color+'55'}}><span className="eyebrow" style={{color}}>ROLE ACCENT / {color}</span><h3>{name}</h3><p>{description}</p><div className="theme-preview">{[1,2,3,4].map(n=><i key={n} style={{background:color}}/>)}</div></div>)}</div><p className="brief-note">The accent appears in active navigation, primary actions, selected highlights and workspace atmosphere. It does not grant access; permissions are enforced by the server.</p></section>
    <section className="design-section"><SectionTitle eyebrow="04 / FOUNDATION TOKENS" title="The shared interface palette"/><div className="token-colours">{tokens.map(([name,value])=><div className="token-colour" key={name}><i style={{background:value}}/><span>{name}</span><code>{value}</code></div>)}</div><p className="brief-note">Core palette values are CSS custom properties in :root in src/styles.css. Department and role accents come from the department and role configuration.</p></section>
    <section className="design-section"><SectionTitle eyebrow="05 / TYPOGRAPHY" title="Three typefaces, distinct jobs"/><div className="type-scale">{typeRows.map(([name,font,sample,usage],i)=><div className="type-row" key={name}><span>{name}<small>{font}</small></span><b style={{fontSize:[29,23,19,14,11,20][i],fontFamily:i===4?'DM Mono':i===5?'Source Serif 4':'Space Grotesk'}}>{sample}</b><code>{usage}</code></div>)}</div></section>
    <section className="design-section"><SectionTitle eyebrow="05 / THEME MODES" title="One identity, two working environments"/><div className="role-theme-grid"><div className="role-theme"><span className="eyebrow">DARK MODE</span><h3>Deep studio canvas</h3><p>Canvas #11120F, primary surface #191A16, raised surface #20211C, primary text #F0F0E9.</p></div><div className="role-theme"><span className="eyebrow">LIGHT MODE</span><h3>Warm paper canvas</h3><p>Canvas #F4F3ED, white primary surfaces, raised surface #EEEEE7, primary text #24261F.</p></div></div><p className="brief-note">Department colours remain unchanged between themes. Internal navigation labels switch to dark text in light mode and light text in dark mode; the department accent remains the active/hover cue.</p></section><section className="design-section"><SectionTitle eyebrow="06 / MOTION & INTERACTION" title="Motion with a job to do"/><div className="role-theme-grid"><div className="role-theme"><span className="eyebrow">WELCOME REVEAL</span><h3>Translucent green glass</h3><p>A slow logo zoom and soft lime glow settle into a translucent blurred layer, revealing the landing page beneath without a dark overlay.</p></div><div className="role-theme"><span className="eyebrow">PROJECT FOLDERS</span><h3>Keep the folder alive</h3><p>Paper layers and folder-opening movement remain. Pointer-following tilt is disabled; hover lift and the existing folder personality stay intact.</p></div><div className="role-theme"><span className="eyebrow">PROJECT LIBRARY</span><h3>Viewport-centred dialog</h3><p>The project library opens centred on the browser viewport, rendered at document level rather than positioned within the Projects content container.</p></div><div className="role-theme"><span className="eyebrow">ACCOUNT MENU</span><h3>Editable profile</h3><p>The avatar popover supports display name, username, current-password confirmation, optional password change and sign-out.</p></div></div></section><section className="design-section"><SectionTitle eyebrow="06 / SPACING" title="A consistent spacing rhythm"/><div className="spacing-scale">{spacing.map(([n,v])=><div className="spacing-row" key={n}><code>{n}</code><i style={{width:v}}/><span>{v}</span></div>)}</div><p className="brief-note">This is the spacing reference used when composing layouts and components. Individual component spacing is currently expressed alongside component rules in CSS, rather than through a separate token package.</p></section>
    <section className="design-section"><SectionTitle eyebrow="07 / SHAPE & LAYOUT" title="Quiet structure, clear hierarchy"/><div className="role-theme-grid"><div className="role-theme"><span className="eyebrow">SURFACES</span><h3>Layer, don't decorate</h3><p>Canvas #11120F, primary panels #191A16 and raised surfaces #20211C. Thin borders separate content.</p></div><div className="role-theme"><span className="eyebrow">SHAPE</span><h3>Restrained corners</h3><p>Controls use roughly 4–6px corners; panels and cards use 7–10px. Status indicators use compact rounded tags.</p></div><div className="role-theme"><span className="eyebrow">APP SHELL</span><h3>Persistent navigation</h3><p>A top bar, role-filtered sidebar and scrollable content area keep navigation and context consistent.</p></div><div className="role-theme"><span className="eyebrow">CONTENT</span><h3>Data before decoration</h3><p>Metrics, task queues, tables and activity panels prioritise scannability. Dense data regions can scroll horizontally.</p></div></div></section>
    <section className="design-section"><SectionTitle eyebrow="08 / STATUS LANGUAGE" title="Status colours carry meaning"/><div className="status-showcase">{['In progress','In review','Blocked','Waiting on client','Done','Needs review','Overdue','Healthy'].map(s=><Status key={s}>{s}</Status>)}</div><p className="brief-note">Status colours are semantic and consistent: green for complete/healthy, pistachio for active work, lilac for waiting, saffron for warnings and warm red/orange for blocked or critical states.</p></section>
    <section className="design-section" id="ds-components"><SectionTitle eyebrow="02 / COMPONENTS" title="The reusable interface vocabulary"/><div className="component-library">
      <div className="component-example"><small>01 / BUTTONS</small><div className="component-showcase"><button className="primary-btn">Primary action <ArrowRight size={15}/></button><button className="outline-btn">Secondary action</button><button className="outline-btn" disabled>Disabled</button></div><p className="brief-note">Primary actions use the active role accent. Secondary actions use a quiet surface and border.</p></div>
      <div className="component-example"><small>02 / INPUT</small><label className="ds-input"><span>Project name</span><input placeholder="Enter a project name"/></label><p className="brief-note">Labels stay visible; focus adds an accent border and subtle focus ring.</p></div>
      <div className="component-example"><small>03 / TABLE ROW</small><div className="ds-table-row"><b>Website redesign</b><span>Northstar Studio</span><Status>In progress</Status><span>78%</span></div><p className="brief-note">Rows align work, owner, state and progress in a predictable grid.</p></div>
      <div className="component-example"><small>04 / STATUS TAG</small><div className="component-showcase"><Status>In progress</Status><Status>Blocked</Status><Status>Done</Status><Status>Waiting on client</Status></div><p className="brief-note">Compact labels pair semantic colour with a text label and dot.</p></div>
      <div className="component-example"><small>05 / CARD</small><div className="ds-card"><span className="metric-icon pistachio"><FolderKanban size={17}/></span><b>Active projects</b><strong>08</strong><span>Across the studio</span></div><p className="brief-note">Cards group related metrics or records on a raised surface.</p></div>
      <div className="component-example"><small>06 / TABS</small><div className="tabs ds-tabs"><button className="active">Overview</button><button>Activity</button><button>Files</button></div><p className="brief-note">Tabs switch context within a page rather than navigating away.</p></div>
      <div className="component-example"><small>07 / EMPTY STATE</small><div className="ds-empty"><FolderKanban size={23}/><b>No projects yet</b><span>New work will appear here.</span><button className="text-btn">Create project <Plus size={13}/></button></div><p className="brief-note">An empty state explains what is missing and what action comes next.</p></div>
      <div className="component-example"><small>08 / ALERT</small><div className="ds-alert"><CircleAlert size={17}/><div><b>Approval needed</b><span>Confirm the latest client feedback before delivery.</span></div></div><p className="brief-note">Alerts use an icon, clear heading and concise next-step context.</p></div>
    </div></section>
    <section className="design-section" id="ds-guidance"><SectionTitle eyebrow="04 / GUIDELINES" title="The system adapts, not just shrinks"/><div className="role-theme-grid"><div className="role-theme"><span className="eyebrow">DESKTOP</span><h3>Full workspace shell</h3><p>Sidebar, topbar and multi-column dashboards. Main content is capped at 1500px.</p></div><div className="role-theme"><span className="eyebrow">TABLET</span><h3>Reflowed panels</h3><p>At 800px, multi-column brief and component layouts collapse to simpler stacks.</p></div><div className="role-theme"><span className="eyebrow">MOBILE</span><h3>Navigation becomes a drawer</h3><p>At 760px, the sidebar becomes an off-canvas menu, search compacts and content padding tightens.</p></div><div className="role-theme"><span className="eyebrow">SMALL MOBILE</span><h3>Single-column content</h3><p>At 560px and below, landing and workspace layouts simplify further; narrow tables remain horizontally scrollable.</p></div></div><p className="brief-note">Controls provide hover, focus, selected and disabled feedback where relevant. Role access is enforced by API permissions, not by hiding navigation alone.</p></section>
    <section className="ds-reading-section" id="ds-patterns"><span className="ds-section-number">03 / PATTERNS</span><div><h2>Components become useful in combination</h2><p>A component solves one focused interface need. A pattern combines components into a repeatable solution to a larger user task. Patterns describe the order, behaviour and recovery paths—not just how the screen looks.</p><div className="ds-pattern-list"><article><b>Authentication</b><p>Credential fields, validation, error feedback and a clear recovery path.</p></article><article><b>Search & filtering</b><p>Search input, filter controls, result count, empty state and clear-filters action.</p></article><article><b>Task management</b><p>Task row, owner, due date, status control, confirmation and activity update.</p></article><article><b>Client briefing</b><p>Client selector, context summary, project signals, open questions and notes.</p></article><article><b>Pagination & data tables</b><p>Page size, current range, next/previous controls, loading and empty states.</p></article><article><b>Approval workflow</b><p>Review status, reviewer identity, feedback, decision and audit trail.</p></article></div></div></section>
    <section className="ds-reading-section" id="ds-screens"><span className="ds-section-number">10 / SCREEN REQUIREMENTS</span><div><h2>Build two screens using only this system</h2><p>These screens are the product proof for the design system. They must be assembled from the documented foundations, tokens, components and interaction patterns—not from one-off visual treatments. A new screen may introduce a genuinely missing reusable component, but that component must be documented here before it becomes a local exception.</p><div className="ds-pattern-list"><article><b>Screen 01 / Studio overview</b><p>Give the team an immediate operational picture: active work, attention needed, tasks waiting on the client and tasks waiting on our team. Keep the two queues visibly distinct, use the shared status language, and let the department and role accents provide context without changing semantic status colours.</p></article><article><b>Screen 02 / Client intelligence</b><p>Bring the client relationship and delivery context together. The client identity, account health, next meeting and latest conversation should be easy to scan. Show the latest client message near the top of the page, in full enough context to understand the request without opening another tab or scrolling through the message history.</p></article></div><div className="ds-screen-contract"><span className="eyebrow">NON-NEGOTIABLE PRODUCT REQUIREMENTS</span><ul><li><b>Ownership is unmistakable.</b> Separate “Waiting on client” from “Waiting on us” with distinct headings, counts and task summaries. Never combine them into a generic attention total.</li><li><b>The latest client message is immediately visible.</b> Put it in the first viewport of the client screen, directly after the client identity/context. Show who sent it, channel, timestamp, subject when available and the message body. Do not make the user scroll or open a separate message tab to discover what the client last said.</li><li><b>Use the system, not ad hoc styling.</b> Reuse colour tokens, typography, spacing, surface, status, button, input, tab and alert rules documented above.</li><li><b>Preserve responsive hierarchy.</b> On smaller screens, stack the same information in priority order; do not hide either waiting queue or the latest message behind secondary navigation.</li><li><b>Make status understandable without colour alone.</b> Pair semantic colour with plain-language text and counts.</li></ul></div><p className="brief-note">Acceptance check: a teammate should be able to answer “What are we waiting for?”, “Who owns the next move?” and “What did the client last say?” from the first screenful, without searching or opening another page.</p></div></section>
    <ComponentPlayground/>
  </div>;
}

function ComponentPlayground() {
  const [component,setComponent]=useState('button');
  const [accent,setAccent]=useState('#C8F169');
  const [radius,setRadius]=useState(7);
  const [density,setDensity]=useState('comfortable');
  const [label,setLabel]=useState('Move work forward');
  const [variant,setVariant]=useState('primary');
  const padding=density==='compact'?'9px 13px':'13px 18px';
  const previewStyle={'--play-accent':accent,'--play-radius':radius+'px','--play-padding':padding};
  return <section className="design-section playground-section" id="ds-workshop">
    <div className="playground-heading"><div><span className="eyebrow">11 / COMPONENT WORKSHOP</span><h2>Try a variation. Keep the system safe.</h2><p>Experiment with a few shared component properties. These changes are preview-only and do not alter the live workspace.</p></div><span className="playground-local">LOCAL PREVIEW</span></div>
    <div className="playground-layout">
      <div className="playground-controls">
        <label><span>COMPONENT</span><select value={component} onChange={e=>setComponent(e.target.value)}><option value="button">Button</option><option value="status">Status tag</option><option value="metric">Metric card</option></select></label>
        <label><span>ACCENT COLOUR</span><select value={accent} onChange={e=>setAccent(e.target.value)}><option value="#C8F169">Acid pistachio</option><option value="#E9A4A0">Dusty rose</option><option value="#E6C66A">Saffron</option><option value="#B9A5D6">Muted lilac</option><option value="#E58B62">Terracotta</option><option value="#A7D8D0">Sea glass</option></select></label>
        <label><span>LABEL</span><input value={label} maxLength={34} onChange={e=>setLabel(e.target.value)} /></label>
        <label><span>SHAPE <b>{radius}px</b></span><input type="range" min="0" max="18" value={radius} onChange={e=>setRadius(Number(e.target.value))}/></label>
        <label><span>DENSITY</span><select value={density} onChange={e=>setDensity(e.target.value)}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
        {component==='button'&&<label><span>BUTTON STYLE</span><select value={variant} onChange={e=>setVariant(e.target.value)}><option value="primary">Primary</option><option value="secondary">Secondary</option></select></label>}
        <button className="outline-btn playground-reset" onClick={()=>{setComponent('button');setAccent('#C8F169');setRadius(7);setDensity('comfortable');setLabel('Move work forward');setVariant('primary');}}>Reset experiment ↺</button>
      </div>
      <div className="playground-stage" style={previewStyle}>
        <div className="playground-stage-top"><span>LIVE COMPONENT PREVIEW</span><span>DESKTOP / 100%</span></div>
        <div className="playground-canvas">
          {component==='button'&&<button className={'playground-button '+variant} type="button"><span>{label||'Button label'}</span><ArrowRight size={15}/></button>}
          {component==='status'&&<span className="playground-status"><i/>{label||'Status label'}</span>}
          {component==='metric'&&<div className="playground-metric"><span className="playground-metric-icon"><Activity size={17}/></span><small>STUDIO METRIC / 01</small><strong>08</strong><b>{label||'Metric label'}</b><span>Across the workspace</span></div>}
        </div>
        <div className="playground-stage-foot"><span>ACCENT <b>{accent.toUpperCase()}</b></span><span>RADIUS <b>{radius}px</b></span><span>SPACING <b>{density}</b></span></div>
      </div>
    </div>
    <p className="brief-note">Workflow: experiment here → agree on the variation → update the shared React component and its documented token → verify every page that uses it. This first version is a visual sandbox, not a code editor or one-click publish system.</p>
  </section>;
}
export default App;