(function(){
var P='ccDemo_';
function read(k,d){try{var v=localStorage.getItem(P+k);return v?JSON.parse(v):d;}catch(e){return d;}}
function write(k,v){localStorage.setItem(P+k,JSON.stringify(v));}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function seed(){
 if(!localStorage.getItem(P+'users'))write('users',[{id:'u1',name:'Admin',email:'admin@demo.com',password:'demo123',role:'admin'}]);
 if(!localStorage.getItem(P+'agents'))write('agents',[{id:'a1',name:'Ayesha Khan',email:'ayesha@demo.com',phone:'0300-1111111',status:'available',skills:'Billing, Urdu, English'},{id:'a2',name:'Bilal Ahmed',email:'bilal@demo.com',phone:'0300-2222222',status:'busy',skills:'Technical support'},{id:'a3',name:'Fatima Noor',email:'fatima@demo.com',phone:'0300-3333333',status:'available',skills:'Sales, Retention'},{id:'a4',name:'Usman Ali',email:'usman@demo.com',phone:'0300-4444444',status:'offline',skills:'Complaints'}]);
 if(!localStorage.getItem(P+'customers'))write('customers',[{id:'c1',name:'Hassan Raza',email:'hassan@example.com',phone:'0321-5555555',company:'Raza Traders',status:'active'},{id:'c2',name:'Maryam Shah',email:'maryam@example.com',phone:'0321-6666666',company:'Shah Textiles',status:'active'},{id:'c3',name:'Omar Farooq',email:'omar@example.com',phone:'0321-7777777',company:'Farooq Logistics',status:'vip'},{id:'c4',name:'Sana Iqbal',email:'sana@example.com',phone:'0321-8888888',company:'Iqbal Foods',status:'active'}]);
 if(!localStorage.getItem(P+'tickets'))write('tickets',[{id:'t1',subject:'Billing query',customerId:'c1',agentId:'a1',priority:'medium',status:'open',description:'Customer asks about invoice.',createdAt:new Date().toISOString()},{id:'t2',subject:'Login problem',customerId:'c2',agentId:'a2',priority:'high',status:'in-progress',description:'Cannot sign in.',createdAt:new Date().toISOString()},{id:'t3',subject:'Upgrade request',customerId:'c3',agentId:'a3',priority:'low',status:'open',description:'Wants premium plan.',createdAt:new Date().toISOString()},{id:'t4',subject:'Service complaint',customerId:'c4',agentId:'a4',priority:'high',status:'resolved',description:'Resolved on call.',createdAt:new Date().toISOString()},{id:'t5',subject:'Address change',customerId:'c1',agentId:'a1',priority:'low',status:'closed',description:'Updated address.',createdAt:new Date().toISOString()}]);
 if(!localStorage.getItem(P+'auditLog'))write('auditLog',[]);
 if(!localStorage.getItem(P+'settings'))write('settings',{companyName:'CallCenter',itemsPerPage:10,theme:'light'});
}
seed();
var DB={
 list:function(c){return read(c,[]);},
 get:function(c,id){return DB.list(c).filter(function(x){return String(x.id)===String(id);})[0]||null;},
 create:function(c,o){o.id=o.id||uid();o.createdAt=o.createdAt||new Date().toISOString();var a=DB.list(c);a.unshift(o);write(c,a);DB.audit('create',c,(o.name||o.subject||o.email||o.id));return o;},
 update:function(c,id,p){var a=DB.list(c),f=null;a=a.map(function(x){if(String(x.id)===String(id)){f=Object.assign({},x,p);return f;}return x;});write(c,a);if(f)DB.audit('update',c,(f.name||f.subject||f.email||id));return f;},
 remove:function(c,id){var o=DB.get(c,id);write(c,DB.list(c).filter(function(x){return String(x.id)!==String(id);}));DB.audit('delete',c,o?(o.name||o.subject||o.email||id):id);},
 getSettings:function(){return read('settings',{companyName:'CallCenter',itemsPerPage:10,theme:'light'});},
 saveSettings:function(p){var s=Object.assign({},DB.getSettings(),p);write('settings',s);DB.audit('update','settings',JSON.stringify(p));return s;},
 audit:function(action,entity,details){var a=read('auditLog',[]);var u=DB.currentUser();a.unshift({id:uid(),action:action,entity:entity,details:String(details||''),user:u?u.email:'guest',at:new Date().toISOString()});write('auditLog',a.slice(0,500));},
 currentUser:function(){return read('session',null);},
 login:function(email,password){var u=DB.list('users').filter(function(x){return x.email.toLowerCase()===String(email).toLowerCase()&&x.password===password;})[0];if(!u)return null;write('session',{id:u.id,name:u.name,email:u.email,role:u.role});DB.audit('login','auth',u.email);return u;},
 signup:function(name,email,password){if(DB.list('users').some(function(x){return x.email.toLowerCase()===String(email).toLowerCase();}))return null;var u=DB.create('users',{name:name,email:email,password:password,role:'agent'});write('session',{id:u.id,name:u.name,email:u.email,role:u.role});DB.audit('signup','auth',email);return u;},
 logout:function(){var u=DB.currentUser();localStorage.removeItem(P+'session');if(u)DB.audit('logout','auth',u.email);}
};
window.DB=DB;
})();
