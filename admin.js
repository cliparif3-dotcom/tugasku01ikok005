// ============================================================
// admin.js — Dashboard admin TUGASKU (Supabase Auth + tabel)
// Login: email + kata sandi via supabase.auth.signInWithPassword.
// Setiap perubahan yang sukses menulis satu baris ke
// activity_log (actor = email login, action, detail).
//
// PRIVASI: kolom whatsapp dosen/pengurus BOLEH diisi di sini
// (admin yang login), tapi TIDAK PERNAH ditampilkan di situs
// publik — situs publik bahkan tidak mengambil kolom itu.
// ============================================================
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const rp=n=>'Rp '+Number(n||0).toLocaleString('id-ID');
const hariIni=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const F=d=>d?new Date(d+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}):'—';

// --- Konfigurasi (placeholder = belum diisi) ---
const TERKONFIGURASI=typeof SUPABASE_URL==='string'&&SUPABASE_URL&&!SUPABASE_URL.includes('__SUPABASE_URL__')
  &&typeof SUPABASE_ANON_KEY==='string'&&SUPABASE_ANON_KEY&&!SUPABASE_ANON_KEY.includes('__SUPABASE_ANON_KEY__');
let sb=null;
if(TERKONFIGURASI&&window.supabase)sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);

let CID=null,USER=null,ROLE='',COURSES=[],SECTION='tugas',EDIT={},ABSEN_TGL='',ABSEN_MODE='catat';
const BUCKET='tugasku-photos';
// Nama matkul disamakan dengan config.js lama (perbaikan audit K1).
const samakanMatkul=n=>/^pengantar komunikasi visual$/i.test(String(n||'').trim())?'Pengantar Komunikasi & Visual':n;
const fotoUrl=p=>{if(!p)return'';if(/^https?:\/\//.test(p))return p;return SUPABASE_URL+'/storage/v1/object/public/'+BUCKET+'/'+String(p).replace(/^tugasku-photos\//,'').replace(/^\//,'')};

function status(html,cls){const el=$('#status');el.innerHTML=html?`<div class="card ${cls||''}">${html}</div>`:'';if(html)window.scrollTo(0,0)}
const ok=m=>status('✓ '+esc(m),'ok');
const gagal=(m,detail)=>status('<b>Gagal.</b> '+esc(m)+(detail?`<small>${esc(detail)}</small>`:'')+(ROLE?'':'<small>Bila pesannya soal "row-level security" atau "permission", akun ini belum terdaftar sebagai admin kelas — Ketua perlu mengisi role akun ini di menu Akun (atau lewat SQL Editor untuk akun pertama).</small>'),'err');

// --- Jejak aktivitas: satu baris per perubahan sukses ---
async function catat(action,detail){if(!sb||!CID||!USER)return;await sb.from('activity_log').insert({class_id:CID,actor:USER.email,action:action,detail:detail||''})}

// --- Auth ---
async function masuk(e){e.preventDefault();const email=$('#lg-email').value.trim(),password=$('#lg-pass').value;
const{data,error}=await sb.auth.signInWithPassword({email:email,password:password});
if(error){const el=$('#login-error');el.style.display='block';el.innerHTML='<b>Email atau kata sandi salah.</b><small>'+esc(error.message)+'</small>';return}
USER=data.user;await bukaApp()}
async function keluar(){await sb.auth.signOut();location.reload()}
async function bukaApp(){
  $('#login-view').style.display='none';$('#app-view').style.display='block';$('#btn-keluar').style.display='';
  $('#who').textContent=USER.email;
  // Cari kelas + role akun ini (bila belum ada baris profiles, role kosong).
  const{data:cls}=await sb.from('classes').select('id,code').eq('code','01IKOK005').maybeSingle();
  CID=cls?cls.id:null;
  const{data:prof}=await sb.from('profiles').select('role,display_name').eq('id',USER.id).maybeSingle();
  ROLE=prof?prof.role:'';
  $('#who-role').textContent=prof?('Role: '+prof.role+(prof.display_name?' · '+prof.display_name:'')):'Role belum diisi — minta Ketua mengisi role akun ini di menu Akun.';
  const{data:cr}=await sb.from('courses').select('id,name').eq('class_id',CID).order('sort_order');
  COURSES=(cr||[]).map(c=>({id:c.id,n:samakanMatkul(c.name)}));
  renderMenu();renderSection();
}

// --- Menu ---
const MENU=[['tugas','Tugas'],['jadwal','Jadwal pekan'],['matkul','Matkul'],['dosen','Dosen'],['materi','Modul & Link'],['pengumuman','Pengumuman'],['postingan','Postingan'],['kas','Kas'],['pengurus','Pengurus'],['mahasiswa','Mahasiswa'],['foto','Foto'],['absensi','Absensi'],['akun','Akun'],['aktivitas','Aktivitas']];
function renderMenu(){$('#menu').innerHTML=MENU.map(m=>`<button class="${SECTION==m[0]?'on':''}" onclick="SECTION='${m[0]}';EDIT={};renderMenu();renderSection()">${m[1]}</button>`).join('')}

// --- Util form ---
const optMatkul=(sel)=>'<option value="">— Pilih mata kuliah —</option>'+COURSES.map(c=>`<option value="${c.id}" ${sel==c.id?'selected':''}>${esc(c.n)}</option>`).join('');
const optNamaMatkul=(sel)=>'<option value="">— Pilih mata kuliah —</option>'+COURSES.map(c=>`<option value="${esc(c.n)}" ${sel==c.n?'selected':''}>${esc(c.n)}</option>`).join('');
// Simpan (insert / update) + catat aktivitas + muat ulang tampilan.
async function simpan(tabel,values,id,aksi,detail){
  let r;
  if(id)r=await sb.from(tabel).update(values).eq('id',id);
  else r=await sb.from(tabel).insert(values);
  if(r.error){gagal(aksi,r.error.message);return false}
  await catat(aksi,detail);ok(aksi+' tersimpan.');EDIT={};renderSection();return true;
}
async function hapus(tabel,id,aksi,detail){if(!confirm('Hapus data ini? Tindakan ini tidak dapat dibatalkan.'))return;
  const r=await sb.from(tabel).delete().eq('id',id);
  if(r.error){gagal(aksi,r.error.message);return}
  await catat(aksi,detail);ok(aksi+' dihapus.');renderSection();
}
const tombolEdit=(sec,id)=>`<button class="cta2" onclick="EDIT={sec:'${sec}',id:'${id}'};renderSection();window.scrollTo(0,0)">Ubah</button>`;
const tombolHapus=(tabel,id,aksi,detail)=>`<button class="cta2" onclick="hapus('${tabel}','${id}','${aksi}','${esc(String(detail||'').replace(/'/g,''))}')">Hapus</button>`;

// ============================================================
// Bagian-bagian dashboard
// ============================================================
async function renderSection(){
  const v=$('#view');
  if(!CID){v.innerHTML='<div class="card err"><b>Kelas 01IKOK005 belum ada di Supabase.</b><small>Jalankan seed.sql di proyek Supabase, lalu muat ulang halaman ini.</small></div>';return}
  if(SECTION=='tugas')return secTugas(v);
  if(SECTION=='jadwal')return secJadwal(v);
  if(SECTION=='matkul')return secMatkul(v);
  if(SECTION=='dosen')return secDosen(v);
  if(SECTION=='materi')return secMateri(v);
  if(SECTION=='pengumuman')return secPengumuman(v);
  if(SECTION=='postingan')return secPostingan(v);
  if(SECTION=='kas')return secKas(v);
  if(SECTION=='pengurus')return secPengurus(v);
  if(SECTION=='mahasiswa')return secMahasiswa(v);
  if(SECTION=='foto')return secFoto(v);
  if(SECTION=='absensi')return secAbsensi(v);
  if(SECTION=='akun')return secAkun(v);
  if(SECTION=='aktivitas')return secAktivitas(v);
}

// --- Tugas ---
async function secTugas(v){
  const{data,error}=await sb.from('tasks').select('id,course_id,course_name,kind,meeting,title,deadline,note,sort_order').eq('class_id',CID).order('sort_order');
  if(error){v.innerHTML='<div class="card err">Gagal memuat tugas: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='tugas'?data.find(x=>x.id==EDIT.id):null;
  const nm=n=>{const c=COURSES.find(x=>x.id==n);return c?c.n:samakanMatkul(n)};
  v.innerHTML=`<h2>Tugas &amp; deadline</h2>
  <div class="card"><b>${e?'Ubah tugas':'Tambah tugas'}</b>
  <form id="f-tugas"><div class="grid2">
  <div><label>Mata kuliah</label><select name="course_id" required>${optMatkul(e?e.course_id:'')}</select></div>
  <div><label>Jenis</label><select name="kind" required><option ${e&&e.kind=='Tatap muka'?'selected':''}>Tatap muka</option><option ${e&&e.kind=='Mentari'?'selected':''}>Mentari</option></select></div>
  <div><label>Pertemuan (mis. 5)</label><input name="meeting" value="${esc(e?e.meeting||'':'')}"></div>
  <div><label>Deadline</label><input name="deadline" type="date" required value="${esc(e?e.deadline||'':'')}"></div>
  </div><label>Judul tugas</label><input name="title" required value="${esc(e?e.title:'')}">
  <label>Catatan</label><textarea name="note" rows="2">${esc(e?e.note||'':'')}</textarea>
  <label>Urutan tampil</label><input name="sort_order" type="number" value="${e?e.sort_order:0}">
  <div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah tugas'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map(t=>`<div class="row"><div><b>${esc(t.title)}</b><small>${esc(nm(t.course_id)||samakanMatkul(t.course_name))} · ${esc(t.kind)}${t.meeting?' · Pert. '+esc(t.meeting):''} · Deadline ${F(t.deadline)}</small>${t.note?`<small>${esc(t.note)}</small>`:''}</div>${tombolEdit('tugas',t.id)} ${tombolHapus('tasks',t.id,'hapus tugas',t.title)}</div>`).join('')||'<div class="emp">Belum ada tugas.</div>'}`;
  $('#f-tugas').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const cid2=fd.get('course_id');const cn=(COURSES.find(c=>c.id==cid2)||{}).n||'';
    await simpan('tasks',{class_id:CID,course_id:cid2||null,course_name:cn,kind:fd.get('kind'),meeting:fd.get('meeting')||null,title:fd.get('title').trim(),deadline:fd.get('deadline'),note:fd.get('note')||null,sort_order:+fd.get('sort_order')||0},e?e.id:null,e?'ubah tugas':'tambah tugas',fd.get('title'))});
}

// --- Jadwal pekan ---
async function secJadwal(v){
  const{data,error}=await sb.from('weeks').select('id,week_label,face_date,online_start,slots,exam').eq('class_id',CID).order('face_date');
  if(error){v.innerHTML='<div class="card err">Gagal memuat jadwal: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='jadwal'?data.find(x=>x.id==EDIT.id):null;
  const sel=['K1 · 2 SKS','K1 · 3 SKS','K1 · 4 SKS','K2 · 2 SKS','K2 · 3 SKS','K2 · 4 SKS'];
  const slotVal=i=>e&&Array.isArray(e.slots)?(e.slots[i]||''):''; 
  v.innerHTML=`<h2>Jadwal pekan (I–XVI)</h2><small style="margin-bottom:10px">Tiap sel berisi "tatap muka|daring", mis. <b>1|</b> (tatap muka pert. 1) atau <b>|1,2</b> (daring pert. 1–2). Pekan ujian: kosongkan semua sel lalu pilih UTS/UAS.</small>
  <div class="card"><b>${e?'Ubah pekan '+esc(e.week_label):'Tambah pekan'}</b>
  <form id="f-jadwal"><div class="grid2">
  <div><label>Pekan (mis. XVII)</label><input name="week_label" required value="${esc(e?e.week_label:'')}"></div>
  <div><label>Tanggal tatap muka (Kamis)</label><input name="face_date" type="date" value="${esc(e?e.face_date||'':'')}"></div>
  <div><label>Awal pekan daring (Senin)</label><input name="online_start" type="date" value="${esc(e?e.online_start||'':'')}"></div>
  <div><label>Pekan ujian</label><select name="exam"><option value="">— bukan pekan ujian —</option><option ${e&&e.exam=='UTS'?'selected':''}>UTS</option><option ${e&&e.exam=='UAS'?'selected':''}>UAS</option></select></div>
  </div><label>Pertemuan per sel</label><div class="grid2">${sel.map((s,i)=>`<div><label>${s}</label><input name="slot${i}" value="${esc(slotVal(i))}" placeholder="mis. 1| atau |1,2"></div>`).join('')}</div>
  <div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah pekan'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map(w=>`<div class="row"><div><b>Pekan ${esc(w.week_label)}${w.exam?' · '+esc(w.exam):''}</b><small>Tatap muka ${F(w.face_date)} · Daring mulai ${F(w.online_start)}</small><small>${Array.isArray(w.slots)?esc(w.slots.join(' · ')):'—'}</small></div>${tombolEdit('jadwal',w.id)} ${tombolHapus('weeks',w.id,'hapus pekan','Pekan '+w.week_label)}</div>`).join('')||'<div class="emp">Belum ada jadwal pekan.</div>'}`;
  $('#f-jadwal').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const slots=[0,1,2,3,4,5].map(i=>(fd.get('slot'+i)||'').trim());
    const exam=fd.get('exam')||null;
    await simpan('weeks',{class_id:CID,week_label:fd.get('week_label').trim(),face_date:fd.get('face_date')||null,online_start:fd.get('online_start')||null,slots:exam?null:slots,exam:exam},e?e.id:null,e?'ubah pekan':'tambah pekan','Pekan '+fd.get('week_label'))});
}

// --- Matkul ---
async function secMatkul(v){
  const{data,error}=await sb.from('courses').select('id,name,sks,group_no,emoji,sort_order').eq('class_id',CID).order('sort_order');
  if(error){v.innerHTML='<div class="card err">Gagal memuat matkul: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='matkul'?data.find(x=>x.id==EDIT.id):null;
  v.innerHTML=`<h2>Mata kuliah</h2><small style="margin-bottom:10px">Nama matkul memakai bentuk "Pengantar Komunikasi &amp; Visual" (dengan &amp;) secara konsisten — lihat perbaikan audit K1.</small>
  <div class="card"><b>${e?'Ubah mata kuliah':'Tambah mata kuliah'}</b>
  <form id="f-matkul"><div class="grid2">
  <div><label>Nama mata kuliah</label><input name="name" required value="${esc(e?e.name:'')}"></div>
  <div><label>Emoji</label><input name="emoji" value="${esc(e?e.emoji||'':'')}" placeholder="🎨"></div>
  <div><label>SKS</label><input name="sks" type="number" min="1" max="6" required value="${e?e.sks:2}"></div>
  <div><label>Kelompok</label><select name="group_no"><option value="1" ${e&&e.group_no==1?'selected':''}>Kelompok 1</option><option value="2" ${e&&e.group_no==2?'selected':''}>Kelompok 2</option></select></div>
  <div><label>Urutan tampil</label><input name="sort_order" type="number" value="${e?e.sort_order:0}"></div>
  </div><div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah mata kuliah'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map(c=>`<div class="row"><div><b>${esc(c.emoji||'')} ${esc(samakanMatkul(c.name))}</b><small>${c.sks} SKS · Kelompok ${c.group_no}</small></div>${tombolEdit('matkul',c.id)} ${tombolHapus('courses',c.id,'hapus mata kuliah',c.name)}</div>`).join('')||'<div class="emp">Belum ada mata kuliah.</div>'}`;
  $('#f-matkul').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    await simpan('courses',{class_id:CID,name:samakanMatkul(fd.get('name').trim()),sks:+fd.get('sks'),group_no:+fd.get('group_no'),emoji:fd.get('emoji')||null,sort_order:+fd.get('sort_order')||0},e?e.id:null,e?'ubah mata kuliah':'tambah mata kuliah',fd.get('name'))});
}

// --- Dosen ---
async function secDosen(v){
  const{data,error}=await sb.from('lecturers').select('id,course_id,course_name,name,day_time,room,whatsapp').eq('class_id',CID);
  if(error){v.innerHTML='<div class="card err">Gagal memuat dosen: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='dosen'?data.find(x=>x.id==EDIT.id):null;
  v.innerHTML=`<h2>Dosen</h2><small style="margin-bottom:10px">Nomor WhatsApp di sini hanya tersimpan di database dan <b>tidak pernah ditampilkan</b> di situs publik.</small>
  <div class="card"><b>${e?'Ubah dosen':'Tambah dosen'}</b>
  <form id="f-dosen"><div class="grid2">
  <div><label>Mata kuliah</label><select name="course_id" required>${optMatkul(e?e.course_id:'')}</select></div>
  <div><label>Nama dosen</label><input name="name" required value="${esc(e?e.name:'')}"></div>
  <div><label>Hari &amp; jam (mis. Kamis, 07.40 - 09.20)</label><input name="day_time" value="${esc(e?e.day_time||'':'')}"></div>
  <div><label>Ruang (mis. V.640)</label><input name="room" value="${esc(e?e.room||'':'')}"></div>
  <div><label>WhatsApp (format 62..., tidak tampil publik)</label><input name="whatsapp" inputmode="tel" value="${esc(e?e.whatsapp||'':'')}"></div>
  </div><div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah dosen'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map(d=>{const c=COURSES.find(x=>x.id==d.course_id);return`<div class="row"><div><b>${esc(d.name)}</b><small>${esc(c?c.n:samakanMatkul(d.course_name))}${d.day_time?' · '+esc(d.day_time):''}${d.room?' · '+esc(d.room):''}</small></div>${tombolEdit('dosen',d.id)} ${tombolHapus('lecturers',d.id,'hapus dosen',d.name)}</div>`}).join('')||'<div class="emp">Belum ada dosen.</div>'}`;
  $('#f-dosen').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const cid2=fd.get('course_id');const cn=(COURSES.find(c=>c.id==cid2)||{}).n||'';
    await simpan('lecturers',{class_id:CID,course_id:cid2||null,course_name:cn,name:fd.get('name').trim(),day_time:fd.get('day_time')||null,room:fd.get('room')||null,whatsapp:(fd.get('whatsapp')||'').replace(/\D/g,'')||null},e?e.id:null,e?'ubah dosen':'tambah dosen',fd.get('name'))});
}

// --- Modul & link (materials) ---
async function secMateri(v){
  const{data,error}=await sb.from('materials').select('id,course_id,course_name,kind,title,url,deadline,note').eq('class_id',CID).order('title');
  if(error){v.innerHTML='<div class="card err">Gagal memuat materi: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='materi'?data.find(x=>x.id==EDIT.id):null;
  v.innerHTML=`<h2>Modul &amp; link</h2><small style="margin-bottom:10px">Jenis: <b>Modul</b> (materi kuliah), <b>Kumpul</b> (folder pengumpulan tugas), <b>Absen</b> (Google Form absen).</small>
  <div class="card"><b>${e?'Ubah link':'Tambah link'}</b>
  <form id="f-materi"><div class="grid2">
  <div><label>Mata kuliah</label><select name="course_id" required>${optMatkul(e?e.course_id:'')}</select></div>
  <div><label>Jenis</label><select name="kind" required>${['Modul','Kumpul','Absen'].map(k=>`<option ${e&&e.kind==k?'selected':''}>${k}</option>`).join('')}</select></div>
  <div><label>Judul</label><input name="title" required value="${esc(e?e.title:'')}"></div>
  <div><label>Deadline (bila ada)</label><input name="deadline" type="date" value="${esc(e?e.deadline||'':'')}"></div>
  </div><label>URL (Drive / Form / lainnya)</label><input name="url" type="url" required value="${esc(e?e.url:'')}">
  <label>Catatan</label><textarea name="note" rows="2">${esc(e?e.note||'':'')}</textarea>
  <div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah link'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map(m=>{const c=COURSES.find(x=>x.id==m.course_id);return`<div class="row"><div><b>${esc(m.title)}</b><small>${esc(m.kind)} · ${esc(c?c.n:samakanMatkul(m.course_name))}${m.deadline?' · Batas '+F(m.deadline):''}</small><small><a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.url)}</a></small></div>${tombolEdit('materi',m.id)} ${tombolHapus('materials',m.id,'hapus materi',m.title)}</div>`}).join('')||'<div class="emp">Belum ada materi/link.</div>'}`;
  $('#f-materi').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const cid2=fd.get('course_id');const cn=(COURSES.find(c=>c.id==cid2)||{}).n||'';
    await simpan('materials',{class_id:CID,course_id:cid2||null,course_name:cn,kind:fd.get('kind'),title:fd.get('title').trim(),url:fd.get('url').trim(),deadline:fd.get('deadline')||null,note:fd.get('note')||null},e?e.id:null,e?'ubah materi':'tambah materi',fd.get('title'))});
}

// --- Pengumuman ---
// --- Postingan (moderasi feed kelas, kembali 9 Des 2026) ---
// Teman sekelas posting dari situs publik; di sini admin hanya
// melihat + menghapus postingan yang tidak pantas. Hapus baris
// postingan saja — file fotonya tertinggal di bucket (keterbatasan
// Storage yang sama seperti foto: remove() ditolak untuk admin).
async function secPostingan(v){
  const{data,error}=await sb.from('posts').select('id,author_name,body,image_path,created_at').eq('class_id',CID).order('created_at',{ascending:false});
  if(error){v.innerHTML='<div class="card err">Gagal memuat postingan: '+esc(error.message)+'</div>';return}
  v.innerHTML=`<h2>Postingan kelas</h2><small style="margin-bottom:10px">Feed status teman sekelas (seperti sosmed). Posting baru dibuat dari situs publik; di sini admin hanya menghapus yang tidak pantas.</small>
  ${(data||[]).map(p=>`<div class="row"><div><b>${esc(p.author_name)}</b><small>${new Date(p.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}${p.body?' · '+esc(p.body.slice(0,80))+(p.body.length>80?'…':''):''}</small>${p.image_path?`<img class="thumb" style="margin-top:8px" src="${esc(fotoUrl(p.image_path))}" alt="Foto postingan" onerror="this.style.display='none'">`:''}</div>${tombolHapus('posts',p.id,'hapus postingan',p.author_name)}</div>`).join('')||'<div class="emp">Belum ada postingan.</div>'}`;
}

async function secPengumuman(v){
  const{data,error}=await sb.from('announcements').select('id,category,title,body,image_url,published_at').eq('class_id',CID).order('published_at',{ascending:false});
  if(error){v.innerHTML='<div class="card err">Gagal memuat pengumuman: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='pengumuman'?data.find(x=>x.id==EDIT.id):null;
  v.innerHTML=`<h2>Pengumuman</h2>
  <div class="card"><b>${e?'Ubah pengumuman':'Tambah pengumuman'}</b>
  <form id="f-pengumuman"><div class="grid2">
  <div><label>Kategori</label><select name="category">${['Pengumuman','Info','Galeri','Ulang Tahun'].map(k=>`<option ${e&&e.category==k?'selected':''}>${k}</option>`).join('')}</select></div>
  <div><label>Tanggal publikasi</label><input name="published_at" type="date" value="${esc(e&&e.published_at?e.published_at.slice(0,10):'')}"></div>
  </div><label>Judul</label><input name="title" required value="${esc(e?e.title:'')}">
  <label>Isi</label><textarea name="body" rows="4">${esc(e?e.body||'':'')}</textarea>
  <label>URL gambar (bila ada)</label><input name="image_url" type="url" value="${esc(e?e.image_url||'':'')}">
  <div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah pengumuman'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map(a=>`<div class="row"><div><b>${esc(a.title)}</b><small>${esc(a.category)} · ${a.published_at?F(a.published_at.slice(0,10)):'tanpa tanggal'}</small>${a.body?`<small>${esc(a.body.slice(0,120))}</small>`:''}</div>${tombolEdit('pengumuman',a.id)} ${tombolHapus('announcements',a.id,'hapus pengumuman',a.title)}</div>`).join('')||'<div class="emp">Belum ada pengumuman.</div>'}`;
  $('#f-pengumuman').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    await simpan('announcements',{class_id:CID,category:fd.get('category'),title:fd.get('title').trim(),body:fd.get('body')||null,image_url:fd.get('image_url')||null,published_at:fd.get('published_at')?fd.get('published_at')+'T00:00:00+07:00':null},e?e.id:null,e?'ubah pengumuman':'tambah pengumuman',fd.get('title'))});
}

// --- Kas ---
async function secKas(v){
  const{data,error}=await sb.from('cash_entries').select('id,entry_date,name,amount,direction,note').eq('class_id',CID).order('entry_date',{ascending:false});
  if(error){v.innerHTML='<div class="card err">Gagal memuat kas: '+esc(error.message)+'</div>';return}
  let masuk=0,keluar=0;(data||[]).forEach(x=>{if(x.direction=='masuk')masuk+=x.amount;else keluar+=x.amount});
  v.innerHTML=`<h2>Kas kelas</h2>
  <div class="card big"><small>Saldo kas kelas</small><b>${rp(masuk-keluar)}</b><small>Masuk ${rp(masuk)} · Keluar ${rp(keluar)}</small></div>
  <div class="card"><b>Tambah pemasukan / pengeluaran</b>
  <form id="f-kas"><div class="grid2">
  <div><label>Tanggal</label><input name="entry_date" type="date" required value="${new Date().toISOString().slice(0,10)}"></div>
  <div><label>Jumlah (Rp)</label><input name="amount" type="number" min="0" required></div>
  <div><label>Arah</label><select name="direction"><option value="masuk">Pemasukan</option><option value="keluar">Pengeluaran</option></select></div>
  <div><label>Keterangan (nama / keperluan)</label><input name="name" required placeholder="mis. Iuran Arif Hidayat"></div>
  </div><label>Catatan</label><input name="note">
  <div style="margin-top:12px"><button class="cta" type="submit">Tambah ke kas</button></div></form></div>
  ${(data||[]).slice(0,50).map(x=>`<div class="row"><div><b>${esc(x.name)}</b><small>${F(x.entry_date)}${x.note?' · '+esc(x.note):''}</small></div><span class="pill" style="background:${x.direction=='masuk'?'var(--k2)':'var(--red)'}">${x.direction=='masuk'?'+ ':'- '}${rp(x.amount)}</span>${tombolHapus('cash_entries',x.id,'hapus kas',x.name+' '+x.amount)}</div>`).join('')||'<div class="emp">Belum ada catatan kas.</div>'}`;
  $('#f-kas').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    await simpan('cash_entries',{class_id:CID,entry_date:fd.get('entry_date'),name:fd.get('name').trim(),amount:+fd.get('amount'),direction:fd.get('direction'),note:fd.get('note')||null},null,'tambah kas',fd.get('direction')+' '+fd.get('amount')+' — '+fd.get('name'))});
}

// --- Pengurus ---
async function secPengurus(v){
  const{data,error}=await sb.from('officers').select('id,role,name,color,whatsapp,sort_order').eq('class_id',CID).order('sort_order');
  if(error){v.innerHTML='<div class="card err">Gagal memuat pengurus: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='pengurus'?data.find(x=>x.id==EDIT.id):null;
  v.innerHTML=`<h2>Pengurus kelas</h2><small style="margin-bottom:10px">Nomor WhatsApp di sini hanya tersimpan di database dan <b>tidak pernah ditampilkan</b> di situs publik.</small>
  <div class="card"><b>${e?'Ubah pengurus':'Tambah pengurus'}</b>
  <form id="f-pengurus"><div class="grid2">
  <div><label>Jabatan</label><input name="role" required value="${esc(e?e.role:'')}" placeholder="Ketua kelas"></div>
  <div><label>Nama</label><input name="name" required value="${esc(e?e.name:'')}"></div>
  <div><label>Warna kartu</label><input name="color" type="color" value="${esc(e&&e.color?e.color:'#2F6FED')}"></div>
  <div><label>WhatsApp (format 62..., tidak tampil publik)</label><input name="whatsapp" inputmode="tel" value="${esc(e?e.whatsapp||'':'')}"></div>
  <div><label>Urutan tampil</label><input name="sort_order" type="number" value="${e?e.sort_order:0}"></div>
  </div><div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah pengurus'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map(o=>`<div class="row"><div><b>${esc(o.name)}</b><small>${esc(o.role)}</small></div>${tombolEdit('pengurus',o.id)} ${tombolHapus('officers',o.id,'hapus pengurus',o.name)}</div>`).join('')||'<div class="emp">Belum ada pengurus.</div>'}`;
  $('#f-pengurus').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    await simpan('officers',{class_id:CID,role:fd.get('role').trim(),name:fd.get('name').trim(),color:fd.get('color')||null,whatsapp:(fd.get('whatsapp')||'').replace(/\D/g,'')||null,sort_order:+fd.get('sort_order')||0},e?e.id:null,e?'ubah pengurus':'tambah pengurus',fd.get('name'))});
}

// --- Mahasiswa ---
async function secMahasiswa(v){
  const{data,error}=await sb.from('students').select('id,name,sort_order').eq('class_id',CID).order('sort_order');
  if(error){v.innerHTML='<div class="card err">Gagal memuat mahasiswa: '+esc(error.message)+'</div>';return}
  const e=EDIT.sec=='mahasiswa'?data.find(x=>x.id==EDIT.id):null;
  v.innerHTML=`<h2>Daftar mahasiswa (${(data||[]).length})</h2>
  <div class="card"><b>${e?'Ubah nama mahasiswa':'Tambah mahasiswa'}</b>
  <form id="f-mahasiswa"><div class="grid2">
  <div><label>Nama (huruf besar, seperti daftar hadir)</label><input name="name" required value="${esc(e?e.name:'')}" placeholder="ARIF HIDAYAT"></div>
  <div><label>Urutan tampil</label><input name="sort_order" type="number" value="${e?e.sort_order:(data||[]).length}"></div>
  </div><div style="margin-top:12px"><button class="cta" type="submit">${e?'Simpan perubahan':'Tambah mahasiswa'}</button> ${e?'<button class="cta2" type="button" onclick="EDIT={};renderSection()">Batal</button>':''}</div></form></div>
  ${(data||[]).map((s,i)=>`<div class="row"><div><b>${i+1}. ${esc(s.name)}</b></div>${tombolEdit('mahasiswa',s.id)} ${tombolHapus('students',s.id,'hapus mahasiswa',s.name)}</div>`).join('')||'<div class="emp">Belum ada mahasiswa.</div>'}`;
  $('#f-mahasiswa').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    await simpan('students',{class_id:CID,name:fd.get('name').trim().toUpperCase(),sort_order:+fd.get('sort_order')||0},e?e.id:null,e?'ubah mahasiswa':'tambah mahasiswa',fd.get('name'))});
}

// --- Foto: upload ke bucket + simpan baris photos ---
async function secFoto(v){
  const{data,error}=await sb.from('photos').select('id,slot,storage_path,caption,sort_order').eq('class_id',CID).order('sort_order');
  if(error){v.innerHTML='<div class="card err">Gagal memuat foto: '+esc(error.message)+'</div>';return}
  const slots=[['hero','Foto hero'],['galeri-1','Galeri 1'],['galeri-2','Galeri 2'],['galeri-3','Galeri 3']];
  v.innerHTML=`<h2>Foto hero &amp; galeri</h2><small style="margin-bottom:10px">Foto diunggah ke bucket <b>tugasku-photos</b> dan langsung tampil di situs publik. Mengunggah ke slot yang sama akan mengganti foto lama.</small>
  <div class="card"><b>Unggah foto</b>
  <form id="f-foto"><div class="grid2">
  <div><label>Slot</label><select name="slot">${slots.map(s=>`<option value="${s[0]}">${s[1]}</option>`).join('')}</select></div>
  <div><label>File foto (JPG/PNG/WebP, maks. 10 MB)</label><input name="file" type="file" accept="image/*" required></div>
  </div><label>Keterangan (galeri)</label><input name="caption">
  <div style="margin-top:12px"><button class="cta" type="submit">Unggah</button></div></form></div>
  ${(data||[]).map(p=>`<div class="row"><div><b>${esc(p.slot)}</b><small>${esc(p.storage_path)}${p.caption?' · '+esc(p.caption):''}</small><img class="thumb" style="margin-top:8px" src="${esc(fotoUrl(p.storage_path))}" alt="Foto ${esc(p.slot)}" onerror="this.style.display='none'"></div><button class="cta2" onclick="hapusFoto('${p.id}','${esc(p.storage_path)}','${esc(p.slot)}')">Hapus</button></div>`).join('')||'<div class="emp">Belum ada foto di database.</div>'}`;
  $('#f-foto').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const slot=fd.get('slot'),file=fd.get('file');
    if(!file||!file.size){gagal('unggah foto','Pilih file foto dulu.');return}
    if(file.size>10*1024*1024){gagal('unggah foto','Ukuran foto maksimal 10 MB.');return}
    const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
    // JANGAN pakai upsert:true — Storage API menolaknya untuk pengguna login
    // (UPDATE/ON CONFLICT di storage.objects gagal RLS; hanya INSERT file baru
    // yang lolos). Jadi unggah ke nama file unik, lalu arahkan baris photos
    // ke file baru. File lama dibiarkan di bucket (tidak tampil lagi di situs).
    const stamp=Date.now().toString(36);
    const path=slot=='hero'?'foto-hero-'+stamp+'.'+ext:slot+'-'+stamp+'.'+ext;
    const up=await sb.storage.from(BUCKET).upload(path,file,{contentType:file.type||undefined});
    if(up.error){gagal('unggah foto',up.error.message);return}
    const sort=slot=='hero'?0:+slot.split('-')[1];
    const row=await sb.from('photos').upsert({class_id:CID,slot:slot,storage_path:path,caption:fd.get('caption')||null,sort_order:sort},{onConflict:'class_id,slot'});
    if(row.error){gagal('simpan data foto',row.error.message);return}
    await catat('unggah foto',slot+' ('+path+')');ok('Foto '+slot+' berhasil diunggah.');renderSection();
  });
}
async function hapusFoto(id,path,slot){if(!confirm('Hapus foto '+slot+'?'))return;
  const r=await sb.from('photos').delete().eq('id',id);
  if(r.error){gagal('hapus foto',r.error.message);return}
  await sb.storage.from(BUCKET).remove([path]);
  await catat('hapus foto',slot);ok('Foto '+slot+' dihapus.');renderSection();
}

// --- Absensi KHUSUS ADMIN, PER HARI (9 Des 2026): tanpa mata kuliah —
// absensi berlaku 1 hari penuh (Kamis), satu nama 1x per hari.
// Pengurus mencatat hadir/sakit/izin per mahasiswa + bukti
// (file/gambar, tanpa batas MB) untuk sakit/izin. Bukti disimpan
// di bucket privat tugasku-absensi; dibaca lewat signed URL.
// File bukti lama yang terganti/dihapus barisnya dibiarkan di bucket
// (remove() Storage ditolak untuk admin — sama seperti foto).
async function lihatBukti(path){const{data,error}=await sb.storage.from('tugasku-absensi').createSignedUrl(path,3600);
  if(error){gagal('buka bukti',error.message);return}
  window.open(data.signedUrl,'_blank')}
async function tandaiSemuaHadir(){if(!confirm('Tandai semua mahasiswa yang belum tercatat sebagai HADIR untuk hari ini?'))return;
  const tgl=ABSEN_TGL||hariIni();
  const{data:sts}=await sb.from('students').select('name').eq('class_id',CID);
  const{data:ada}=await sb.from('attendance').select('student_name').eq('class_id',CID).eq('att_date',tgl);
  const sudah=new Set((ada||[]).map(x=>x.student_name));
  const rows=(sts||[]).filter(s=>!sudah.has(s.name)).map(s=>({class_id:CID,att_date:tgl,student_name:s.name,status:'hadir',proof_path:null}));
  if(!rows.length){ok('Semua mahasiswa sudah tercatat untuk hari ini.');return}
  const r=await sb.from('attendance').insert(rows);
  if(r.error){gagal('tandai semua hadir',r.error.message);return}
  await catat('tandai semua hadir',rows.length+' mahasiswa — '+tgl);ok(rows.length+' mahasiswa ditandai hadir.');renderSection()}
async function secAbsensi(v){
  if(ABSEN_MODE=='laporan')return secAbsensiLaporan(v);
  const tgl=ABSEN_TGL||hariIni();
  const{data:sts,error:e0}=await sb.from('students').select('id,name').eq('class_id',CID).order('sort_order');
  if(e0){v.innerHTML='<div class="card err">Gagal memuat mahasiswa: '+esc(e0.message)+'</div>';return}
  const{data,error}=await sb.from('attendance').select('id,att_date,student_name,status,proof_path,created_at').eq('class_id',CID).eq('att_date',tgl).order('student_name');
  if(error){v.innerHTML='<div class="card err">Gagal memuat absensi: '+esc(error.message)+'</div>';return}
  const h=(data||[]).filter(x=>x.status=='hadir').length,s=(data||[]).filter(x=>x.status=='sakit').length,iz=(data||[]).filter(x=>x.status=='izin').length;
  const badge=st=>st=='hadir'?'<span class="pill" style="background:#4CB878">Hadir</span>':st=='sakit'?'<span class="pill" style="background:#E5383B">Sakit</span>':'<span class="pill" style="background:#2F6FED">Izin</span>';
  v.innerHTML=`<h2>Absensi (khusus admin)</h2><div style="display:flex;gap:8px;margin-bottom:10px"><button class="cta" type="button" onclick="ABSEN_MODE='catat';renderSection()">Catat absen</button><button class="cta2" type="button" onclick="ABSEN_MODE='laporan';renderSection()">Laporan</button></div><small style="margin-bottom:10px">Absensi berlaku 1 hari penuh (Kamis). Satu nama tercatat 1x per hari. Bukti (foto/surat) wajib untuk Sakit/Izin — tanpa batas ukuran file.</small>
  <div class="card"><label>Tanggal</label><input type="date" value="${esc(tgl)}" onchange="ABSEN_TGL=this.value;renderSection()">
  <div style="margin-top:12px"><b>${F(tgl)}</b> — <b>${h} hadir · ${s} sakit · ${iz} izin</b> <button class="cta2" type="button" onclick="tandaiSemuaHadir()">Tandai semua hadir</button></div></div>
  <div class="card"><b>Catat absen</b><form id="f-absen"><div class="grid2"><div><label>Nama</label><select name="nama" required><option value="">— Pilih mahasiswa —</option>${(sts||[]).map(x=>`<option value="${esc(x.name)}">${esc(x.name)}</option>`).join('')}</select></div><div><label>Status</label><select name="status"><option value="hadir">Hadir</option><option value="sakit">Sakit</option><option value="izin">Izin</option></select></div></div>
  <label>Bukti (wajib bila Sakit/Izin — foto/surat, tanpa batas MB)</label><input name="file" type="file" accept="image/*,.pdf,.doc,.docx">
  <div style="margin-top:12px"><button class="cta" type="submit">Simpan absen</button></div></form></div>
  ${(data||[]).map(a=>`<div class="row"><div><b>${esc(a.student_name)}</b> ${badge(a.status)}<small>${new Date(a.created_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</small></div>${a.proof_path?`<button class="cta2" type="button" onclick="lihatBukti('${esc(a.proof_path)}')">Lihat bukti</button>`:''} ${tombolHapus('attendance',a.id,'hapus absen',a.student_name)}</div>`).join('')||'<div class="emp">Belum ada absen pada tanggal ini.</div>'}`;
  $('#f-absen').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const nm=fd.get('nama'),st=fd.get('status'),file=fd.get('file');
    const lama=(data||[]).find(x=>x.student_name==nm);
    let proof=lama?lama.proof_path:null;
    if(st!='hadir'&&!(file&&file.size)&&!proof){gagal('simpan absen','Bukti wajib diunggah untuk Sakit/Izin.');return}
    if(file&&file.size){
      const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
      const stamp=Date.now().toString(36);
      const path='bukti/'+tgl+'/'+String(nm).replace(/[^A-Z0-9]+/gi,'-')+'-'+stamp+'.'+ext;
      const up=await sb.storage.from('tugasku-absensi').upload(path,file,{contentType:file.type||undefined});
      if(up.error){gagal('unggah bukti',up.error.message);return}
      proof=path;
    }
    if(st=='hadir')proof=null;
    const r=await sb.from('attendance').upsert({class_id:CID,att_date:tgl,student_name:nm,status:st,proof_path:proof},{onConflict:'class_id,att_date,student_name'});
    if(r.error){gagal('simpan absen',r.error.message);return}
    await catat('simpan absen',nm+' — '+st+' ('+tgl+')');ok('Absen '+nm+' tersimpan ('+st+').');renderSection();
  });
}

// --- Laporan absensi (khusus admin): rekap per tanggal + per mahasiswa ---
async function secAbsensiLaporan(v){
  const{data:sts,error:e0}=await sb.from('students').select('name').eq('class_id',CID).order('sort_order');
  if(e0){v.innerHTML='<div class="card err">Gagal memuat mahasiswa: '+esc(e0.message)+'</div>';return}
  const{data,error}=await sb.from('attendance').select('id,att_date,student_name,status,proof_path').eq('class_id',CID).order('att_date',{ascending:false}).order('student_name');
  if(error){v.innerHTML='<div class="card err">Gagal memuat absensi: '+esc(error.message)+'</div>';return}
  const rows=data||[];
  const badge=st=>st=='hadir'?'<span class="pill" style="background:#4CB878">Hadir</span>':st=='sakit'?'<span class="pill" style="background:#E5383B">Sakit</span>':'<span class="pill" style="background:#2F6FED">Izin</span>';
  const perTgl={};
  rows.forEach(a=>{const t=perTgl[a.att_date]||(perTgl[a.att_date]={h:0,s:0,iz:0,si:[]});if(a.status=='hadir')t.h++;else if(a.status=='sakit'){t.s++;t.si.push(a)}else{t.iz++;t.si.push(a)}});
  const tgls=Object.keys(perTgl).sort().reverse();
  const totalHari=tgls.length,totalMhs=(sts||[]).length;
  const perMhs={};
  (sts||[]).forEach(s=>perMhs[s.name]={h:0,s:0,iz:0});
  rows.forEach(a=>{const p=perMhs[a.student_name];if(p){if(a.status=='hadir')p.h++;else if(a.status=='sakit')p.s++;else p.iz++}});
  v.innerHTML=`<h2>Absensi (khusus admin)</h2><div style="display:flex;gap:8px;margin-bottom:10px"><button class="cta2" type="button" onclick="ABSEN_MODE='catat';renderSection()">Catat absen</button><button class="cta" type="button" onclick="ABSEN_MODE='laporan';renderSection()">Laporan</button></div>
  <small style="margin-bottom:10px">Rekap absensi kelas — ${totalHari} hari tercatat · ${totalMhs} mahasiswa.</small>
  <div class="card"><b>Rekap per tanggal</b>${tgls.length?`<div style="margin-top:8px">${tgls.map(t=>{const g=perTgl[t],tot=g.h+g.s+g.iz;return`<div class="row"><div><b>${F(t)}</b><small>${g.h} hadir · ${g.s} sakit · ${g.iz} izin — tercatat ${tot} dari ${totalMhs}</small>${g.si.length?`<div style="margin-top:4px">${g.si.map(a=>`<div>${esc(a.student_name)} ${badge(a.status)} ${a.proof_path?`<button class="cta2" type="button" onclick="lihatBukti('${esc(a.proof_path)}')">Lihat bukti</button>`:''}</div>`).join('')}</div>`:''}</div></div>`}).join('')}</div>`:'<div class="emp">Belum ada absensi tercatat.</div>'}</div>
  <div class="card"><b>Rekap per mahasiswa</b><div style="margin-top:8px">${(sts||[]).map(s=>{const p=perMhs[s.name],tt=p.h+p.s+p.iz;return`<div class="row"><div><b>${esc(s.name)}</b><small>Hadir ${p.h} · Sakit ${p.s} · Izin ${p.iz}${totalHari?` · Tidak tercatat ${totalHari-tt}`:''}</small></div></div>`}).join('')}</div></div>`;
}

// --- Akun ---
// Browser TIDAK BISA membuat akun Auth untuk orang lain (tidak ada
// API admin di browser). Alurnya: Ketua membuat akun Auth lewat
// Dashboard Supabase, lalu mengisi role-nya di sini (pakai UID user).
async function secAkun(v){
  const{data,error}=await sb.from('profiles').select('id,role,display_name,created_at').eq('class_id',CID);
  if(error){v.innerHTML='<div class="card err">Gagal memuat akun: '+esc(error.message)+'</div>';return}
  v.innerHTML=`<h2>Akun admin</h2>
  <div class="card warn"><b>Cara membuat akun Wakil / Sekretaris</b>
  <small>1. Ketua membuka Dashboard Supabase &gt; Authentication &gt; Users &gt; <b>Add user</b>, isi email + kata sandi pengurus, lalu <b>Create user</b>.</small>
  <small>2. Klik user itu di daftar, salin <b>User UID</b>-nya.</small>
  <small>3. Tempel UID di form bawah, pilih role, isi nama tampilan, lalu simpan. Barulah akun itu bisa mengubah data kelas di halaman ini.</small>
  <small>Akun pertama (Ketua) tidak bisa dibuat dari halaman ini — dibuat lewat SQL Editor setelah user Auth dibuat (lihat komentar penutup seed.sql).</small></div>
  <div class="card"><b>Ganti kata sandi saya</b>
  <small>Untuk akun yang sedang login: ${esc(USER?USER.email:'')}. Minimal 8 karakter. Setelah diganti, pakai kata sandi baru untuk masuk berikutnya.</small>
  <form id="f-ganti-sandi"><div class="grid2">
  <div><label>Kata sandi baru</label><input name="baru" type="password" required autocomplete="new-password" placeholder="Minimal 8 karakter"></div>
  <div><label>Ulangi kata sandi baru</label><input name="ulang" type="password" required autocomplete="new-password" placeholder="Ketik ulang kata sandi baru"></div>
  </div>
  <div style="margin-top:12px"><button class="cta" type="submit">Simpan kata sandi baru</button></div></form></div>
  <div class="card"><b>Isi role untuk akun yang sudah dibuat</b>
  <form id="f-akun"><label>User UID (dari Dashboard Supabase &gt; Authentication)</label><input name="id" required placeholder="mis. 3f2a1b4c-...">
  <div class="grid2"><div><label>Role</label><select name="role"><option value="ketua">ketua</option><option value="wakil">wakil</option><option value="sekretaris">sekretaris</option></select></div>
  <div><label>Nama tampilan</label><input name="display_name" placeholder="Arif Hidayat"></div></div>
  <div style="margin-top:12px"><button class="cta" type="submit">Simpan role</button></div></form></div>
  <h2>Akun yang terdaftar (${(data||[]).length})</h2>
  ${(data||[]).map(p=>`<div class="row"><div><b>${esc(p.display_name||'(tanpa nama)')}</b><small>Role: ${esc(p.role)} · UID: ${esc(p.id)}</small></div><button class="cta2" onclick="hapusProfil('${p.id}','${esc(p.display_name||p.role)}')">Hapus</button></div>`).join('')||'<div class="emp">Belum ada akun admin yang terdaftar.</div>'}`;
  $('#f-akun').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const r=await sb.from('profiles').upsert({id:fd.get('id').trim(),class_id:CID,role:fd.get('role'),display_name:fd.get('display_name')||null},{onConflict:'id'});
    if(r.error){gagal('simpan akun',r.error.message);return}
    await catat('isi role akun',fd.get('role')+' — '+fd.get('display_name'));ok('Role akun tersimpan.');renderSection();
  });
  // Ganti kata sandi akun yang sedang login (memakai sesi saat ini).
  $('#f-ganti-sandi').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
    const baru=fd.get('baru'),ulang=fd.get('ulang');
    const errSandi=m=>status('<b>Gagal mengganti kata sandi.</b><small>'+esc(m)+'</small>','err');
    if(!baru||baru.length<8){errSandi('Kata sandi baru minimal 8 karakter.');return}
    if(baru!==ulang){errSandi('Kata sandi baru dan ulangannya tidak sama. Coba lagi.');return}
    const r=await sb.auth.updateUser({password:baru});
    if(r.error){errSandi(r.error.message);return}
    await catat('ganti kata sandi','');ok('Kata sandi berhasil diganti. Pakai kata sandi baru untuk masuk berikutnya.');ev.target.reset();
  });
}
async function hapusProfil(id,nama){if(!confirm('Hapus akun '+nama+' dari admin kelas? Akun Auth-nya tetap ada di Supabase.'))return;
  const r=await sb.from('profiles').delete().eq('id',id);
  if(r.error){gagal('hapus akun',r.error.message);return}
  await catat('hapus akun',nama);ok('Akun dihapus dari admin kelas.');renderSection();
}

// --- Aktivitas ---
async function secAktivitas(v){
  const{data,error}=await sb.from('activity_log').select('id,actor,action,detail,created_at').eq('class_id',CID).order('created_at',{ascending:false}).limit(30);
  if(error){v.innerHTML='<div class="card err">Gagal memuat aktivitas: '+esc(error.message)+'</div>';return}
  v.innerHTML=`<h2>Aktivitas admin (30 terakhir)</h2>`+((data||[]).map(a=>`<div class="row"><div><b>${esc(a.action)}</b><small>${esc(a.actor)} · ${new Date(a.created_at).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small>${a.detail?`<small>${esc(a.detail)}</small>`:''}</div></div>`).join('')||'<div class="emp">Belum ada aktivitas tercatat.</div>');
}

// --- Mulai ---
$('#form-login').addEventListener('submit',masuk);
if(!TERKONFIGURASI){$('#login-view').innerHTML='<b>Situs belum tersambung ke Supabase</b><small>Isi URL dan kunci anon di <b>supabase-config.js</b> (SUPABASE_URL dan SUPABASE_ANON_KEY), lalu muat ulang halaman ini.</small>'}
else if(!window.supabase){$('#login-view').innerHTML='<b>Pustaka Supabase gagal dimuat</b><small>Periksa koneksi internet, lalu muat ulang halaman ini.</small>'}
else sb.auth.getSession().then(({data})=>{if(data.session){USER=data.session.user;bukaApp()}});
