// ─── STATE ──────────────────────────────────────
let leads = [];
let currentFilter = 'all';
let currentView   = 'dashboard';
let editingId     = null;
let selectedIds   = new Set();

const COLORS = [
  '#6366f1','#06b6d4','#10b981','#f59e0b',
  '#a855f7','#ef4444','#ec4899','#84cc16'
];
const SOURCE_COLORS = {
  'Contact Form':'#6366f1','Website':'#06b6d4','LinkedIn':'#a855f7',
  'Referral':'#10b981','Cold Email':'#f59e0b','Social Media':'#ec4899',
  'Event':'#ef4444','Other':'#8892a4'
};

// ─── INIT ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setTopbarDate();
  checkLogin();
  loadLeads();
});

function checkLogin() {
  if (sessionStorage.getItem('minicrm_auth') === 'yes') showApp();
}

function setTopbarDate() {
  const el = document.getElementById('topbarDate');
  if (el) el.textContent = new Date().toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric', year:'numeric' });
}

// ─── AUTH ────────────────────────────────────────
function doLogin() {
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value.trim();
  if (u === 'admin' && p === 'admin123') {
    sessionStorage.setItem('minicrm_auth', 'yes');
    document.getElementById('loginError').classList.add('hidden');
    const ls = document.getElementById('loginScreen');
    ls.style.transition = 'opacity 0.4s';
    ls.style.opacity = '0';
    setTimeout(() => { ls.classList.add('hidden'); showApp(); }, 400);
  } else {
    document.getElementById('loginError').classList.remove('hidden');
    document.getElementById('loginPass').value = '';
  }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !document.getElementById('loginScreen').classList.contains('hidden')) doLogin();
});

function doLogout() {
  sessionStorage.removeItem('minicrm_auth');
  document.getElementById('app').classList.add('hidden');
  const ls = document.getElementById('loginScreen');
  ls.classList.remove('hidden');
  ls.style.opacity = '1';
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
}

function showApp() {
  document.getElementById('app').classList.remove('hidden');
  renderAll();
  showView('dashboard');
}

// ─── STORAGE ─────────────────────────────────────
function loadLeads() {
  try {
    leads = JSON.parse(localStorage.getItem('minicrm_leads')) || [];
    if (!leads.length) seedDemoData();
  } catch(e) { leads = []; seedDemoData(); }
}

function saveLeads() {
  localStorage.setItem('minicrm_leads', JSON.stringify(leads));
}

function seedDemoData() {
  const demo = [
    { name:'Alice Johnson', email:'alice@example.com', phone:'+1 (555) 101-2020', company:'TechCorp',   source:'Contact Form', status:'new',       message:'Interested in your SaaS platform.',    notes:[], followup:'', priority:'high',   date:daysAgo(1)  },
    { name:'Bob Martinez',  email:'bob@acme.io',       phone:'+1 (555) 233-4455', company:'Acme Inc.',  source:'LinkedIn',     status:'contacted', message:'Requesting a product demo.',           notes:[{text:'Called and left voicemail.',date:daysAgo(2),followup:''}], followup:'', priority:'normal', date:daysAgo(3) },
    { name:'Claire White',  email:'claire@bright.co',  phone:'+44 20 7946 0958',  company:'Bright Ltd', source:'Referral',     status:'converted', message:'Ready to sign contract.',              notes:[{text:'Signed! Onboarding next week.',date:daysAgo(1),followup:''}], followup:'', priority:'normal', date:daysAgo(7) },
    { name:'David Kim',     email:'david@startx.io',   phone:'',                  company:'StartX',     source:'Website',      status:'new',       message:'Pricing inquiry for enterprise plan.', notes:[], followup:futureDate(2), priority:'high',   date:daysAgo(0) },
    { name:'Emma Davis',    email:'emma@coolco.com',   phone:'+1 (555) 777-8888', company:'CoolCo',     source:'Social Media', status:'contacted', message:'Saw us on Instagram, wants a call.',  notes:[{text:'Scheduled call for Thursday.',date:daysAgo(1),followup:futureDate(1)}], followup:futureDate(1), priority:'normal', date:daysAgo(5) },
    { name:'Frank Lee',     email:'frank@venture.vc',  phone:'+1 (555) 999-0001', company:'Venture VC', source:'Event',        status:'new',       message:'Met at SaaS Summit.',                 notes:[], followup:'', priority:'low', date:daysAgo(10) },
  ];
  demo.forEach(d => leads.push({ id:genId(), ...d }));
  saveLeads();
}

function daysAgo(n) { const d=new Date(); d.setDate(d.getDate()-n); return d.toISOString(); }
function futureDate(n) { const d=new Date(); d.setDate(d.getDate()+n); return d.toISOString().split('T')[0]; }
function genId() { return 'lead_'+Date.now()+'_'+Math.random().toString(36).slice(2,8); }

// ─── VIEW ROUTING ────────────────────────────────
const TITLES = { dashboard:'Dashboard', leads:'All Leads', add:'Add Lead', followups:'Follow-ups' };

function showView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`view-${view}`)?.classList.remove('hidden');
  document.getElementById(`nav-${view}`)?.classList.add('active');
  document.getElementById('topbarTitle').textContent = TITLES[view] || view;
  currentView = view;
  if (view === 'dashboard')  renderDashboard();
  if (view === 'leads')      renderLeads();
  if (view === 'followups')  renderFollowups();
  if (view === 'add' && !editingId) resetForm();
  if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

// ─── RENDER ALL ──────────────────────────────────
function renderAll() {
  updateBadges();
  if (currentView === 'dashboard')  renderDashboard();
  if (currentView === 'leads')      renderLeads();
  if (currentView === 'followups')  renderFollowups();
}

function updateBadges() {
  document.getElementById('navBadge').textContent = leads.length;
  const today = new Date().toISOString().split('T')[0];
  const urgent = leads.filter(l => l.followup && l.followup <= today).length;
  const fb = document.getElementById('followupBadge');
  fb.textContent = urgent;
  urgent ? fb.classList.remove('hidden') : fb.classList.add('hidden');
  fb.classList.toggle('urgent', urgent > 0);
}

// ─── DASHBOARD ───────────────────────────────────
function renderDashboard() {
  const total     = leads.length;
  const newLeads  = leads.filter(l => l.status==='new').length;
  const contacted = leads.filter(l => l.status==='contacted').length;
  const converted = leads.filter(l => l.status==='converted').length;

  animateCount('statTotal', total);
  animateCount('statNew', newLeads);
  animateCount('statContacted', contacted);
  animateCount('statConverted', converted);

  const bars = document.getElementById('pipelineBars');
  const pipeData = [
    { label:'New',       count:newLeads,  color:'#06b6d4' },
    { label:'Contacted', count:contacted, color:'#f59e0b' },
    { label:'Converted', count:converted, color:'#10b981' },
  ];
  bars.innerHTML = pipeData.map(p => {
    const pct = total ? Math.round((p.count/total)*100) : 0;
    return `<div class="pipe-item">
      <div class="pipe-label"><span>${p.label}</span><span>${p.count} (${pct}%)</span></div>
      <div class="pipe-track"><div class="pipe-fill" style="width:0%;background:${p.color}" data-w="${pct}"></div></div>
    </div>`;
  }).join('');
  setTimeout(() => bars.querySelectorAll('.pipe-fill').forEach(b => b.style.width = b.dataset.w+'%'), 50);

  const sourceCounts = {};
  leads.forEach(l => { sourceCounts[l.source] = (sourceCounts[l.source]||0)+1; });
  const sortedSrc = Object.entries(sourceCounts).sort((a,b) => b[1]-a[1]);
  document.getElementById('sourceList').innerHTML = sortedSrc.length
    ? sortedSrc.map(([src,cnt]) => `
        <div class="source-item">
          <div class="source-dot" style="background:${SOURCE_COLORS[src]||'#8892a4'}"></div>
          <span class="source-name">${src}</span>
          <span class="source-count">${cnt}</span>
        </div>`).join('')
    : '<p style="color:var(--text3);font-size:0.85rem">No data yet</p>';

  const recent = [...leads].sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,5);
  document.querySelector('#recentTable tbody').innerHTML = recent.length
    ? recent.map(l => `
        <tr style="cursor:pointer" onclick="openLead('${l.id}')">
          <td><strong>${l.name}</strong></td>
          <td style="color:var(--text2);font-size:0.82rem">${l.email}</td>
          <td style="font-size:0.8rem;color:var(--text3)">${l.source}</td>
          <td>${statusBadge(l.status)}</td>
          <td style="font-size:0.8rem;color:var(--text3);font-family:var(--font-mono)">${formatDate(l.date)}</td>
        </tr>`).join('')
    : `<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:30px">No leads yet</td></tr>`;
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  let current = 0;
  const step = Math.max(1, Math.ceil(target/20));
  const timer = setInterval(() => {
    current = Math.min(current+step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 30);
}

// ─── LEADS LIST ──────────────────────────────────
function renderLeads(searchTerm) {
  let list = [...leads];
  if (currentFilter !== 'all') list = list.filter(l => l.status === currentFilter);
  const q = (searchTerm || document.getElementById('globalSearch')?.value || '').toLowerCase();
  if (q) list = list.filter(l =>
    l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) ||
    (l.company||'').toLowerCase().includes(q) || l.source.toLowerCase().includes(q)
  );
  const sort = document.getElementById('sortSelect')?.value || 'date-desc';
  list.sort((a,b) => {
    if (sort==='date-desc') return new Date(b.date)-new Date(a.date);
    if (sort==='date-asc')  return new Date(a.date)-new Date(b.date);
    if (sort==='name-asc')  return a.name.localeCompare(b.name);
    if (sort==='name-desc') return b.name.localeCompare(a.name);
    return 0;
  });

  const tbody = document.getElementById('leadsBody');
  const empty  = document.getElementById('emptyState');
  if (!list.length) { tbody.innerHTML=''; empty.classList.remove('hidden'); }
  else {
    empty.classList.add('hidden');
    tbody.innerHTML = list.map(l => `
      <tr>
        <td><input type="checkbox" class="row-check" value="${l.id}" onchange="toggleSelect('${l.id}',this)"/></td>
        <td>
          <div class="lead-name" style="cursor:pointer" onclick="openLead('${l.id}')">${l.name}</div>
          <div class="lead-email">${l.company||''}</div>
        </td>
        <td style="color:var(--text2);font-size:0.84rem">${l.email}</td>
        <td style="color:var(--text3);font-size:0.82rem;font-family:var(--font-mono)">${l.phone||'—'}</td>
        <td><span style="font-size:0.8rem;padding:3px 8px;background:var(--bg3);border-radius:6px;color:var(--text2)">${l.source}</span></td>
        <td>${statusBadge(l.status)}</td>
        <td style="font-size:0.8rem;color:var(--text3);font-family:var(--font-mono)">${formatDate(l.date)}</td>
        <td>
          <div class="action-btns">
            <button class="action-btn" onclick="openLead('${l.id}')" title="View"><i class="fa fa-eye"></i></button>
            <button class="action-btn" onclick="editLead('${l.id}')" title="Edit"><i class="fa fa-pen"></i></button>
            <button class="action-btn del" onclick="deleteLead('${l.id}')" title="Delete"><i class="fa fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
  }
  updateBadges();
}

function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderLeads();
}

function filterAndGo(f) {
  currentFilter = f;
  showView('leads');
  setTimeout(() => {
    document.querySelectorAll('.filter-btn').forEach(b => {
      b.classList.toggle('active', b.textContent.trim().toLowerCase()===f || (f==='all' && b.textContent.trim()==='All'));
    });
  }, 10);
}

function globalSearchFn() {
  if (currentView !== 'leads') { currentFilter='all'; showView('leads'); }
  else renderLeads();
}

// ─── SELECTION & BULK ────────────────────────────
function toggleSelect(id, cb) {
  cb.checked ? selectedIds.add(id) : selectedIds.delete(id);
  updateBulkBar();
}
function toggleSelectAll(cb) {
  document.querySelectorAll('.row-check').forEach(c => {
    c.checked = cb.checked;
    cb.checked ? selectedIds.add(c.value) : selectedIds.delete(c.value);
  });
  updateBulkBar();
}
function updateBulkBar() {
  const bar = document.getElementById('bulkActions');
  if (selectedIds.size > 0) { bar.classList.remove('hidden'); document.getElementById('bulkCount').textContent = `${selectedIds.size} selected`; }
  else bar.classList.add('hidden');
}
function bulkDelete() {
  if (!confirm(`Delete ${selectedIds.size} lead(s)?`)) return;
  leads = leads.filter(l => !selectedIds.has(l.id));
  selectedIds.clear(); saveLeads(); renderLeads(); showToast('Leads deleted','success');
}
function bulkStatus(status) {
  leads.forEach(l => { if (selectedIds.has(l.id)) l.status=status; });
  selectedIds.clear(); document.getElementById('selectAll').checked=false;
  saveLeads(); renderLeads(); showToast(`Marked as ${status}`,'success');
}

// ─── LEAD MODAL ──────────────────────────────────
let currentLeadId = null;

function openLead(id) {
  const lead = leads.find(l => l.id===id);
  if (!lead) return;
  currentLeadId = id;

  const av = document.getElementById('modalAvatar');
  av.textContent = initials(lead.name);
  av.style.background = avatarColor(lead.name)+'22';
  av.style.color = avatarColor(lead.name);

  document.getElementById('modalName').textContent  = lead.name;
  document.getElementById('modalEmail').textContent = lead.email;
  document.getElementById('modalBadges').innerHTML  = statusBadge(lead.status)+' '+priorityBadge(lead.priority);
  document.getElementById('modalInfoGrid').innerHTML = [
    ['Phone',    lead.phone   ||'—'],
    ['Company',  lead.company ||'—'],
    ['Source',   lead.source],
    ['Added',    formatDate(lead.date)],
    ['Follow-up',lead.followup ? formatDateStr(lead.followup) : '—'],
    ['Message',  lead.message ||'—'],
  ].map(([k,v]) => `<div class="info-item"><label>${k}</label><span>${v}</span></div>`).join('');

  renderNotes(lead);
  renderStatusBtns(lead);
  document.getElementById('modalOverlay').classList.remove('hidden');
  document.getElementById('newNoteText').value = '';
  document.getElementById('newNoteDate').value = '';
}

function renderNotes(lead) {
  const list = document.getElementById('notesList');
  if (!lead.notes?.length) { list.innerHTML='<p style="color:var(--text3);font-size:0.83rem;margin-bottom:8px">No notes yet.</p>'; return; }
  list.innerHTML = [...lead.notes].reverse().map(n => `
    <div class="note-item">
      <div class="note-meta">
        <span class="note-time">${n.date ? formatDate(n.date) : ''}</span>
        ${n.followup ? `<span class="note-fu"><i class="fa fa-calendar"></i> Follow-up: ${formatDateStr(n.followup)}</span>` : ''}
      </div>
      <div class="note-text">${escHtml(n.text)}</div>
    </div>`).join('');
}

function addNote() {
  const text = document.getElementById('newNoteText').value.trim();
  if (!text) { showToast('Note cannot be empty','error'); return; }
  const lead = leads.find(l => l.id===currentLeadId);
  if (!lead) return;
  const fu = document.getElementById('newNoteDate').value;
  lead.notes = lead.notes||[];
  lead.notes.push({ text, date:new Date().toISOString(), followup:fu });
  if (fu) lead.followup = fu;
  saveLeads(); renderNotes(lead); updateBadges();
  document.getElementById('newNoteText').value='';
  document.getElementById('newNoteDate').value='';
  showToast('Note added','success');
}

function renderStatusBtns(lead) {
  document.getElementById('statusBtns').innerHTML = ['new','contacted','converted'].map(s => `
    <button class="status-btn ${s}-btn ${lead.status===s?'active':''}" onclick="updateLeadStatus('${lead.id}','${s}')">
      ${statusIcon(s)} ${capitalize(s)}
    </button>`).join('');
}

function updateLeadStatus(id, status) {
  const lead = leads.find(l => l.id===id);
  if (!lead) return;
  lead.status = status;
  saveLeads(); renderStatusBtns(lead);
  document.getElementById('modalBadges').innerHTML = statusBadge(status)+' '+priorityBadge(lead.priority);
  renderAll(); showToast(`Status updated to ${status}`,'success');
}

function closeLeadModal() { document.getElementById('modalOverlay').classList.add('hidden'); currentLeadId=null; }
function closeModal(e) { if (e.target.id==='modalOverlay') closeLeadModal(); }

// ─── ADD / EDIT LEAD ─────────────────────────────
function saveLead() {
  const name   = document.getElementById('fName').value.trim();
  const email  = document.getElementById('fEmail').value.trim();
  const source = document.getElementById('fSource').value;
  if (!name)   { showToast('Name is required','error');         return; }
  if (!email)  { showToast('Email is required','error');        return; }
  if (!source) { showToast('Source is required','error');       return; }
  if (!isValidEmail(email)) { showToast('Invalid email','error'); return; }

  const noteText = document.getElementById('fNote').value.trim();
  const notes = noteText ? [{ text:noteText, date:new Date().toISOString(), followup:'' }] : [];

  if (editingId) {
    const lead = leads.find(l => l.id===editingId);
    if (lead) {
      Object.assign(lead, {
        name, email,
        phone:    document.getElementById('fPhone').value.trim(),
        company:  document.getElementById('fCompany').value.trim(),
        source, status: document.getElementById('fStatus').value,
        message:  document.getElementById('fMessage').value.trim(),
        followup: document.getElementById('fFollowup').value,
        priority: document.getElementById('fPriority').value,
      });
      if (noteText) lead.notes = [...(lead.notes||[]), ...notes];
    }
    showToast('Lead updated!','success');
    editingId = null;
  } else {
    leads.unshift({ id:genId(), name, email,
      phone:    document.getElementById('fPhone').value.trim(),
      company:  document.getElementById('fCompany').value.trim(),
      source, status: document.getElementById('fStatus').value,
      message:  document.getElementById('fMessage').value.trim(),
      followup: document.getElementById('fFollowup').value,
      priority: document.getElementById('fPriority').value,
      notes, date: new Date().toISOString(),
    });
    showToast('Lead added successfully!','success');
  }
  saveLeads(); renderAll(); resetForm(); showView('leads');
}

function editLead(id) {
  const lead = leads.find(l => l.id===id);
  if (!lead) return;
  editingId = id;
  document.getElementById('formTitle').textContent    = 'Edit Lead';
  document.getElementById('formSubtitle').textContent = 'Update lead information';
  document.getElementById('fName').value    = lead.name;
  document.getElementById('fEmail').value   = lead.email;
  document.getElementById('fPhone').value   = lead.phone||'';
  document.getElementById('fCompany').value = lead.company||'';
  document.getElementById('fSource').value  = lead.source;
  document.getElementById('fStatus').value  = lead.status;
  document.getElementById('fMessage').value = lead.message||'';
  document.getElementById('fNote').value    = '';
  document.getElementById('fFollowup').value= lead.followup||'';
  document.getElementById('fPriority').value= lead.priority||'normal';
  showView('add');
}

function deleteLead(id) {
  if (!confirm('Delete this lead? This cannot be undone.')) return;
  leads = leads.filter(l => l.id!==id);
  saveLeads(); renderAll(); showToast('Lead deleted','success');
}

function resetForm() {
  editingId = null;
  document.getElementById('formTitle').textContent    = 'Add New Lead';
  document.getElementById('formSubtitle').textContent = 'Fill in the lead information from the contact form';
  ['fName','fEmail','fPhone','fCompany','fMessage','fNote'].forEach(id => document.getElementById(id).value='');
  document.getElementById('fSource').value   = '';
  document.getElementById('fStatus').value   = 'new';
  document.getElementById('fPriority').value = 'normal';
  document.getElementById('fFollowup').value = '';
}

function cancelForm() { resetForm(); showView(leads.length ? 'leads' : 'dashboard'); }

// ─── FOLLOW-UPS ──────────────────────────────────
function renderFollowups() {
  const today = new Date().toISOString().split('T')[0];
  const withFU = leads.filter(l => l.followup).sort((a,b) => a.followup.localeCompare(b.followup));
  const container = document.getElementById('followupsList');
  if (!withFU.length) {
    container.innerHTML = `<div style="text-align:center;padding:60px;color:var(--text3)">
      <i class="fa fa-calendar-check" style="font-size:2.5rem;display:block;margin-bottom:14px"></i>
      <p>No follow-ups scheduled</p></div>`;
    return;
  }
  const overdue  = withFU.filter(l => l.followup < today);
  const todayFU  = withFU.filter(l => l.followup === today);
  const upcoming = withFU.filter(l => l.followup > today);
  let html = '';
  if (overdue.length)  html += `<h4 style="color:var(--red);margin-bottom:10px"><i class="fa fa-triangle-exclamation"></i> Overdue (${overdue.length})</h4>`+overdue.map(fuCard).join('');
  if (todayFU.length)  html += `<h4 style="color:var(--amber);margin:18px 0 10px"><i class="fa fa-clock"></i> Today (${todayFU.length})</h4>`+todayFU.map(fuCard).join('');
  if (upcoming.length) html += `<h4 style="color:var(--cyan);margin:18px 0 10px"><i class="fa fa-calendar"></i> Upcoming (${upcoming.length})</h4>`+upcoming.map(fuCard).join('');
  container.innerHTML = html;
}

function fuCard(lead) {
  const today = new Date().toISOString().split('T')[0];
  const cls   = lead.followup < today ? 'overdue' : lead.followup===today ? 'today' : 'upcoming';
  const color = cls==='overdue' ? '#ef4444' : cls==='today' ? '#f59e0b' : '#06b6d4';
  const lastNote = lead.notes?.length ? lead.notes[lead.notes.length-1].text : '';
  return `<div class="followup-card ${cls}" onclick="openLead('${lead.id}')">
    <div class="fu-avatar" style="background:${avatarColor(lead.name)}22;color:${avatarColor(lead.name)}">${initials(lead.name)}</div>
    <div class="fu-info">
      <div class="fu-name">${lead.name} <span style="color:var(--text3);font-weight:400;font-size:0.8rem">· ${lead.company||lead.source}</span></div>
      <div class="fu-date"><i class="fa fa-calendar" style="color:${color}"></i> ${formatDateStr(lead.followup)}</div>
      ${lastNote ? `<div class="fu-note">${escHtml(lastNote.slice(0,80))}${lastNote.length>80?'…':''}</div>` : ''}
    </div>
    <div>${statusBadge(lead.status)}</div>
  </div>`;
}

// ─── EXPORT ──────────────────────────────────────
function exportCSV() {
  const headers = ['Name','Email','Phone','Company','Source','Status','Priority','Follow-up','Date Added','Message'];
  const rows = leads.map(l => [l.name,l.email,l.phone||'',l.company||'',l.source,l.status,l.priority||'',l.followup||'',formatDate(l.date),(l.message||'').replace(/,/g,'')]);
  const csv  = [headers,...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
  const a    = Object.assign(document.createElement('a'), { href:URL.createObjectURL(new Blob([csv],{type:'text/csv'})), download:`minicrm-leads-${new Date().toISOString().split('T')[0]}.csv` });
  a.click();
  showToast('CSV exported!','success');
}

// ─── HELPERS ─────────────────────────────────────
function statusBadge(s) {
  const icons = { new:'<i class="fa fa-star"></i>', contacted:'<i class="fa fa-phone"></i>', converted:'<i class="fa fa-circle-check"></i>' };
  return `<span class="badge badge-${s}">${icons[s]||''} ${capitalize(s)}</span>`;
}
function priorityBadge(p) {
  if (!p||p==='normal') return `<span class="badge badge-normal">Normal</span>`;
  if (p==='high')       return `<span class="badge badge-high"><i class="fa fa-fire"></i> High</span>`;
  if (p==='low')        return `<span class="badge badge-low">Low</span>`;
  return '';
}
function statusIcon(s) { return s==='new'?'<i class="fa fa-star"></i>':s==='contacted'?'<i class="fa fa-phone"></i>':'<i class="fa fa-circle-check"></i>'; }
function capitalize(s) { return s ? s[0].toUpperCase()+s.slice(1) : ''; }
function initials(name) { return name.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase(); }
function avatarColor(name) { let h=0; for(let c of name) h=c.charCodeAt(0)+((h<<5)-h); return COLORS[Math.abs(h)%COLORS.length]; }
function formatDate(iso)   { if(!iso) return '—'; return new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); }
function formatDateStr(str){ if(!str) return '—'; return new Date(str+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); }
function isValidEmail(e)   { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function escHtml(str)      { return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// ─── TOAST ───────────────────────────────────────
let toastTimer;
function showToast(msg, type='info') {
  const toast = document.getElementById('toast');
  const icons = { success:'<i class="fa fa-check-circle"></i>', error:'<i class="fa fa-xmark-circle"></i>', info:'<i class="fa fa-info-circle"></i>' };
  toast.className = `toast ${type}`;
  toast.innerHTML = (icons[type]||'')+' '+msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
}