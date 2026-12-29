(function(){
var app=document.getElementById('app'),state={q:'',f:'',f2:'',edit:null,show:false};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function toast(m){var t=document.getElementById('toast');t.textContent=m;t.className='toast show';setTimeout(function(){t.className='toast';},2600);}
function route(){return (location.hash.replace('#/','')||'').split('?')[0];}
function settings(){return DB.getSettings();}
function applySettings(){var s=settings();document.documentElement.setAttribute('data-theme',s.theme||'light');var c=document.getElementById('companyName');if(c)c.textContent=s.companyName||'CallCenter';}
function authNav(){var u=DB.currentUser(),n=document.getElementById('authNav');n.innerHTML=u?'<span class="user-chip">'+esc(u.name)+'</span> <button class="btn small" onclick="App.logout()">Logout</button>':'<a href="#/login">Login</a> <a class="btn small" href="#/signup">Sign Up</a>';}
function navActive(r){document.querySelectorAll('[data-route]').forEach(function(a){a.classList.toggle('active',a.getAttribute('data-route')===r);});}
function head(t,sub){return '<div class="page-head"><div><h2>'+t+'</h2><p>'+sub+'</p></div></div>';}
function badge(s){return '<span class="badge b-'+esc(s)+'">'+esc(s)+'</span>';}
function nameOf(c,id){var o=DB.get(c,id);return o?o.name:'—';}
function limit(a){return a.slice(0,Number(settings().itemsPerPage)||10);}
function field(label,name,val,type,opts){var h='<label>'+label;if(opts){h+='<select name="'+name+'">'+opts.map(function(o){return '<option value="'+o.v+'"'+(String(val)===String(o.v)?' selected':'')+'>'+o.t+'</option>';}).join('')+'</select>';}else{h+='<input name="'+name+'" type="'+(type||'text')+'" value="'+esc(val||'')+'">';}return h+'</label>';}
function opts(c){return DB.list(c).map(function(x){return{v:x.id,t:x.name};});}
function selOpts(arr){return arr.map(function(x){return{v:x,t:x};});}
var CFG={
 agents:{title:'Agents',sub:'Manage call center agents',cols:['name','email','phone','status','skills'],fields:function(o){return field('Name *','name',o.name)+field('Email *','email',o.email,'email')+field('Phone *','phone',o.phone)+field('Status','status',o.status||'available',null,selOpts(['available','busy','offline']))+field('Skills','skills',o.skills);},filter:{label:'Status',key:'status',vals:['available','busy','offline']}},
 customers:{title:'Customers',sub:'Manage customers',cols:['name','email','phone','company','status'],fields:function(o){return field('Name *','name',o.name)+field('Email *','email',o.email,'email')+field('Phone *','phone',o.phone)+field('Company','company',o.company)+field('Status','status',o.status||'active',null,selOpts(['active','vip','inactive']));},filter:{label:'Status',key:'status',vals:['active','vip','inactive']}},
 tickets:{title:'Tickets',sub:'Track and assign support tickets',cols:['subject','customer','agent','priority','status'],fields:function(o){return field('Subject *','subject',o.subject)+field('Customer','customerId',o.customerId,null,opts('customers'))+field('Agent','agentId',o.agentId,null,opts('agents'))+field('Priority','priority',o.priority||'medium',null,selOpts(['low','medium','high']))+field('Status','status',o.status||'open',null,selOpts(['open','in-progress','resolved','closed']))+field('Description','description',o.description);},filter:{label:'Status',key:'status',vals:['open','in-progress','resolved','closed']},filter2:{label:'Priority',key:'priority',vals:['low','medium','high']}}
};
function cell(coll,row,col){if(col==='customer')return esc(nameOf('customers',row.customerId));if(col==='agent')return esc(nameOf('agents',row.agentId));if(col==='status'||col==='priority')return badge(row[col]);return esc(row[col]);}
function crud(coll){
 var cfg=CFG[coll],rows=DB.list(coll);
 rows=rows.filter(function(r){var s=JSON.stringify(r).toLowerCase();if(coll==='tickets')s+=(nameOf('customers',r.customerId)+nameOf('agents',r.agentId)).toLowerCase();return (!state.q||s.indexOf(state.q.toLowerCase())>-1)&&(!state.f||r[cfg.filter.key]===state.f)&&(!state.f2||!cfg.filter2||r[cfg.filter2.key]===state.f2);});
 var editing=state.edit?DB.get(coll,state.edit):{},h=head(cfg.title,cfg.sub+' · Demo data in this browser');
 h+='<div class="toolbar"><input id="q" placeholder="Search…" value="'+esc(state.q)+'" oninput="App.search(this.value)">';
 h+='<select onchange="App.filter(this.value)"><option value="">All '+cfg.filter.label+'</option>'+cfg.filter.vals.map(function(v){return '<option '+(state.f===v?'selected':'')+' value="'+v+'">'+v+'</option>';}).join('')+'</select>';
 if(cfg.filter2)h+='<select onchange="App.filter2(this.value)"><option value="">All '+cfg.filter2.label+'</option>'+cfg.filter2.vals.map(function(v){return '<option '+(state.f2===v?'selected':'')+' value="'+v+'">'+v+'</option>';}).join('')+'</select>';
 h+='<button class="btn primary" onclick="App.toggleForm()">+ Add '+cfg.title.slice(0,-1)+'</button></div>';
 if(state.show)h+='<form class="card form" onsubmit="return App.save(event,\''+coll+'\')"><h3>'+(state.edit?'Edit':'Add')+' '+cfg.title.slice(0,-1)+'</h3><div class="form-grid">'+cfg.fields(editing||{})+'</div><p class="error" id="formError"></p><div class="actions"><button class="btn primary" type="submit">Save</button><button class="btn" type="button" onclick="App.toggleForm()">Cancel</button></div></form>';
 if(!rows.length)h+='<div class="card empty">No records found. Add one to get started.</div>';
 else{h+='<div class="card table-wrap"><table><thead><tr>'+cfg.cols.map(function(c){return '<th>'+c+'</th>';}).join('')+'<th>Actions</th></tr></thead><tbody>';
 limit(rows).forEach(function(r){h+='<tr>'+cfg.cols.map(function(c){return '<td>'+cell(coll,r,c)+'</td>';}).join('')+'<td class="row-actions">'+(coll==='agents'?'<button class="btn small" onclick="App.cycleStatus(\''+r.id+'\')">Toggle status</button>':'')+'<button class="btn small" onclick="App.edit(\''+r.id+'\')">Edit</button><button class="btn small danger" onclick="App.del(\''+coll+'\',\''+r.id+'\')">Delete</button></td></tr>';});
 h+='</tbody></table><p class="muted">Showing '+Math.min(rows.length,Number(settings().itemsPerPage)||10)+' of '+rows.length+'</p></div>';}
 app.innerHTML=h;var q=document.getElementById('q');if(q&&state.q){q.focus();q.setSelectionRange(q.value.length,q.value.length);}
}
function dashboard(){var t=DB.list('tickets'),a=DB.list('agents'),c=DB.list('customers'),au=DB.list('auditLog');
 var open=t.filter(function(x){return x.status==='open'||x.status==='in-progress';}).length,active=a.filter(function(x){return x.status!=='offline';}).length;
 var h=head('Dashboard','Live overview from your demo data');
 h+='<div class="kpis">'+[['Total tickets',t.length],['Open tickets',open],['Active agents',active],['Customers',c.length]].map(function(k){return '<div class="card kpi"><span>'+k[0]+'</span><strong>'+k[1]+'</strong></div>';}).join('')+'</div>';
 h+='<div class="grid2"><div class="card"><h3>Recent tickets</h3>'+(t.length?t.slice(0,5).map(function(x){return '<p>'+esc(x.subject)+' '+badge(x.status)+' <span class="muted">'+esc(nameOf('agents',x.agentId))+'</span></p>';}).join(''):'<p class="empty">No tickets yet.</p>')+'</div>';
 h+='<div class="card"><h3>Recent activity</h3>'+(au.length?au.slice(0,5).map(function(x){return '<p>'+esc(x.action)+' '+esc(x.entity)+' — '+esc(x.details)+'</p>';}).join(''):'<p class="empty">No activity yet.</p>')+'</div></div>';app.innerHTML=h;}
function audit(){var rows=DB.list('auditLog').filter(function(r){return !state.q||JSON.stringify(r).toLowerCase().indexOf(state.q.toLowerCase())>-1;});
 app.innerHTML=head('Audit Log','Every create, update, delete and login is recorded')+'<div class="toolbar"><input placeholder="Search audit…" value="'+esc(state.q)+'" oninput="App.search(this.value)"></div>'+(rows.length?'<div class="card table-wrap"><table><thead><tr><th>Action</th><th>Entity</th><th>Details</th><th>User</th><th>Time</th></tr></thead><tbody>'+limit(rows).map(function(r){return '<tr><td>'+badge(r.action)+'</td><td>'+esc(r.entity)+'</td><td>'+esc(r.details)+'</td><td>'+esc(r.user)+'</td><td>'+esc(new Date(r.at).toLocaleString())+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="card empty">No audit entries found.</div>');}
function settingsPage(){var s=settings();app.innerHTML=head('Settings','Applied immediately')+'<form class="card form" onsubmit="return App.saveSettings(event)"><div class="form-grid">'+field('Company name','companyName',s.companyName)+field('Items per page','itemsPerPage',s.itemsPerPage,'number')+field('Theme','theme',s.theme,null,selOpts(['light','dark']))+'</div><button class="btn primary">Save settings</button></form>';}
function authPage(mode){var login=mode==='login';app.innerHTML=head(login?'Login':'Sign Up','Demo account — data stays in this browser')+'<form class="card form narrow" onsubmit="return App.auth(event,\''+mode+'\')">'+(login?'':field('Name *','name',''))+field('Email *','email','','email')+field('Password *','password','','password')+'<p class="error" id="formError"></p><button class="btn primary">'+(login?'Login':'Create account')+'</button>'+(login?'<p class="muted">Demo login: admin@demo.com / demo123</p><p>No account? <a href="#/signup">Sign up</a></p>':'<p>Already registered? <a href="#/login">Login</a></p>')+'</form>';}
function publicPage(r){var pages={
 about:['About Us','A simple, dynamic call center demo for managing agents, customers and tickets.','<p>Built for small support teams who need a clear daily workflow.</p>'],
 features:['Features','Everything you need to run support.','<ul><li>Agent status and skills</li><li>Customer records</li><li>Ticket assignment and filters</li><li>Audit log and dashboard KPIs</li></ul>'],
 services:['Services','Inbound, outbound and helpdesk support.','<ul><li>Inbound customer care</li><li>Outbound follow-ups</li><li>Ticket resolution</li></ul>'],
 pricing:['Pricing','Simple plans for growing teams.','<div class="kpis"><div class="card kpi"><span>Starter</span><strong>Free</strong></div><div class="card kpi"><span>Team</span><strong>Rs 4,999/mo</strong></div><div class="card kpi"><span>Business</span><strong>Rs 9,999/mo</strong></div></div>']};
 if(r==='contact'){app.innerHTML=head('Contact Us','Send us a message')+'<form class="card form narrow" onsubmit="return App.contact(event)">'+field('Name *','name','')+field('Email *','email','','email')+field('Message *','message','')+'<p class="error" id="formError"></p><button class="btn primary">Send</button></form>';return;}
 var p=pages[r]||pages.about;app.innerHTML=head(p[0],p[1])+'<div class="card">'+p[2]+'<p><a class="btn primary" href="#/login">Open the app</a></p></div>';}
function render(){applySettings();authNav();var r=route()||(DB.currentUser()?'dashboard':'about');var gated=['dashboard','customers','agents','tickets','audit','settings'];
 if(gated.indexOf(r)>-1&&!DB.currentUser()){location.hash='#/login';return;}
 navActive(r);document.getElementById('sidebar').classList.remove('open');
 if(r==='dashboard')dashboard();else if(CFG[r])crud(r);else if(r==='audit')audit();else if(r==='settings')settingsPage();else if(r==='login'||r==='signup')authPage(r);else publicPage(r);}
window.App={
 search:function(v){state.q=v;render();},filter:function(v){state.f=v;render();},filter2:function(v){state.f2=v;render();},
 toggleForm:function(){state.show=!state.show;if(!state.show)state.edit=null;render();},
 edit:function(id){state.edit=id;state.show=true;render();},
 del:function(coll,id){if(confirm('Delete this record?')){DB.remove(coll,id);toast('Deleted successfully');render();}},
 cycleStatus:function(id){var a=DB.get('agents',id),order=['available','busy','offline'],next=order[(order.indexOf(a.status)+1)%3];DB.update('agents',id,{status:next});toast('Agent is now '+next);render();},
 save:function(ev,coll){ev.preventDefault();var fd=new FormData(ev.target),o={};fd.forEach(function(v,k){o[k]=String(v).trim();});var err='';
  if(coll!=='tickets'&&(!o.name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)||!o.phone))err='Please enter name, a valid email and phone.';
  if(coll==='tickets'&&!o.subject)err='Subject is required.';
  if(err){document.getElementById('formError').textContent=err;return false;}
  if(state.edit)DB.update(coll,state.edit,o);else DB.create(coll,o);
  state.edit=null;state.show=false;toast('Saved successfully');render();return false;},
 saveSettings:function(ev){ev.preventDefault();var fd=new FormData(ev.target);DB.saveSettings({companyName:String(fd.get('companyName')).trim()||'CallCenter',itemsPerPage:Math.max(1,Number(fd.get('itemsPerPage'))||10),theme:fd.get('theme')});toast('Settings saved');render();return false;},
 auth:function(ev,mode){ev.preventDefault();var fd=new FormData(ev.target),email=String(fd.get('email')).trim(),pw=String(fd.get('password')),err=document.getElementById('formError');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pw.length<6){err.textContent='Enter a valid email and password (min 6 characters).';return false;}
  var u=mode==='login'?DB.login(email,pw):DB.signup(String(fd.get('name')).trim(),email,pw);
  if(!u){err.textContent=mode==='login'?'Invalid email or password. Try the demo login below.':'That email is already registered. Please login.';return false;}
  toast('Welcome, '+u.name);location.hash='#/dashboard';render();return false;},
 contact:function(ev){ev.preventDefault();var fd=new FormData(ev.target);if(!String(fd.get('name')).trim()||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fd.get('email'))||!String(fd.get('message')).trim()){document.getElementById('formError').textContent='Please complete all fields with a valid email.';return false;}DB.audit('create','contact',fd.get('email'));toast('Message sent. Thank you!');ev.target.reset();return false;},
 logout:function(){DB.logout();toast('Logged out');location.hash='#/about';render();}
};
document.getElementById('menuBtn').addEventListener('click',function(){var s=document.getElementById('sidebar'),open=s.classList.toggle('open');this.setAttribute('aria-expanded',open);});
window.addEventListener('hashchange',function(){state={q:'',f:'',f2:'',edit:null,show:false};render();});
render();
})();
