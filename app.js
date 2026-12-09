// ============================================================
// app.js — TUGASKU (situs publik, data dari Supabase)
// Tampilan mengikuti situs lama (2026-10-10-c): 6 tampilan,
// warna navy/kuning/hijau/biru/merah, hitung mundur UAS, dan
// status "Tandai selesai" yang disimpan per-perangkat di
// localStorage (BUKAN di database).
//
// PRIVASI (temuan audit K2): query publik di bawah ini TIDAK
// pernah mengambil kolom whatsapp — kolom disebut eksplisit.
// Nomor WhatsApp tidak pernah ditampilkan di situs ini.
// ============================================================
const $=s=>document.querySelector(s);
const D=s=>new Date(s+'T00:00:00'),A=(d,n)=>new Date(d.getTime()+n*864e5),F=d=>d.toLocaleDateString('id-ID',{day:'numeric',month:'short'}),FL=d=>d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'short'});
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const td=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const tc=s=>String(s||'').toLowerCase().split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
const rp=n=>'Rp '+Number(n||0).toLocaleString('id-ID');

// --- Konfigurasi: placeholder berarti Supabase belum diisi ---
const TERKONFIGURASI=typeof SUPABASE_URL==='string'&&SUPABASE_URL&&!SUPABASE_URL.includes('__SUPABASE_URL__')
  &&typeof SUPABASE_ANON_KEY==='string'&&SUPABASE_ANON_KEY&&!SUPABASE_ANON_KEY.includes('__SUPABASE_ANON_KEY__');
let sb=null;
if(TERKONFIGURASI&&window.supabase)sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);

// --- URL foto publik dari bucket 'tugasku-photos' ---
// storage_path sudah berisi path relatif (mis. 'foto-hero.jpg').
// Bila path diawali 'tugasku-photos/' atau berupa URL penuh, dipakai apa adanya.
const fotoUrl=p=>{
  if(!p)return'';
  if(/^https?:\/\//.test(p))return p;
  const bersih=String(p).replace(/^tugasku-photos\//,'').replace(/^\//,'');
  return SUPABASE_URL+'/storage/v1/object/public/tugasku-photos/'+bersih;
};
const heroGagal=()=>{const i=$('#hf');if(i)i.style.display='none';const p=$('#hf-ph');if(p)p.style.display='flex'};
const imgGagal=el=>{const d=document.createElement('div');d.className='ph';d.textContent='Foto tidak bisa dimuat';el.replaceWith(d)};

// --- Nama matkul: samakan dengan config.js lama (perbaikan audit K1) ---
// 'Pengantar Komunikasi Visual' (tanpa &) selalu ditampilkan sebagai
// 'Pengantar Komunikasi & Visual' agar tidak ada lagi tugas yang hilang.
const samakanMatkul=n=>/^pengantar komunikasi visual$/i.test(String(n||'').trim())?'Pengantar Komunikasi & Visual':n;

// --- State data (diisi dari Supabase) ---
let CLS=null,C=[],W=[],T=[],L=[],DS=[],KS=[],I=[],ORG=null,SEED=null,AK=[],MS=[],HM=[],SEM=null,MHS=[],POSTS=[],KOM=[],ABS=[];
let POSTS_ALL=false;
let courseById={};
let tab='home',fk=0,fj='',fc='',er=0,sq='',mg=1,mc=-1,ts='a',tj='',tm='',tp=0,fl='';
let ki=0,ks0='',mb=0,BM=[],CN={},sd=new Set(),mhsQ='';
let done=[],prog=[],DT={},NS=null,EV=[];
const KC=k=>k==1?'var(--k1)':'var(--k2)';
const sk=k=>C.filter(c=>c.k==k).reduce((a,c)=>a+c.s,0);

// --- Status pribadi per-perangkat (localStorage), seperti situs lama ---
const gLS=(k,d)=>{try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)}catch(e){}return d};
const sLS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const sv=()=>sLS('tk_d',done),svp=()=>sLS('tk_p',prog);
const svn=()=>{sLS('tk_ns',NS);sLS('tk_ev',EV);sLS('tk_dt',DT)};
done=gLS('tk_d',[]);prog=gLS('tk_p',[]);DT=gLS('tk_dt',{});BM=gLS('tk_bm',[]);CN=gLS('tk_cn',{});NS=gLS('tk_ns',null);EV=gLS('tk_ev',[]);
// Nama pengirim postingan, diingat per-perangkat (seperti situs lama).
let NAMA=gLS('tk_nama','');

// --- Util jadwal pekan (sama seperti situs lama) ---
// slots: array 6 string "tatap muka|daring", urutan K1 2/3/4 sks lalu K2 2/3/4 sks.
const rng=w=>F(D(w.online))+'–'+F(A(D(w.online),5));
const cell=(c,w)=>{if(!w.slots)return{l:[],d:[]};const s=w.slots[(c.k-1)*3+c.s-2]||'';const[l,d]=String(s).split('|');return{l:l?l.split(','):[],d:d?d.split(','):[]}};
const exam=(c,w)=>w.exam==='UTS'?(c.k==1?'UTS tatap muka':'UTS daring'):(c.k==1?'UAS daring':'UAS tatap muka');
const mts=c=>{let a=[];W.forEach(w=>{if(w.exam)return;const x=cell(c,w);x.l.forEach(n=>a.push({n:+n,j:'T',dt:D(w.face)}));x.d.forEach(n=>a.push({n:+n,j:'M',dt:A(D(w.online),5)}))});return a.sort((p,q)=>p.n-q.n)};
const cw=()=>{const t=td();return W.find(w=>w.online&&t>=D(w.online)&&t<=A(D(w.online),6))};
const dsd=c=>{const s=DS.find(x=>x.c==c.i)||{};return{d:s.d,j:s.j,r:s.r}};

// --- Tugas: deadline + status ---
const stat=id=>done.includes(id)?'d':prog.includes(id)?'p':'b';
function dl(t){const n=Math.round((D(t.dl)-td())/864e5),dn=done.includes(t.id);return{n,dn,txt:n<0?'Lewat '+(-n)+' hari':n==0?'Hari ini':n==1?'Besok':'H-'+n,col:dn?'#9AA3BA':n<=1?'var(--red)':n<=3?'#E39B00':'var(--k2)'}}
function item(t){const c=C[t.c],cn=c?c.n:(t.cn||'Mata kuliah'),ce=c?c.e:'📚',x=dl(t),s=stat(t.id),kl=L.find(y=>y.tp=='K'&&y.c==t.c),bl={b:'🔴 Belum Dikerjakan',p:'🟠 Sedang Dikerjakan',d:'🟢 Selesai'}[s],
dt=s=='d'?(DT[t.id]?`<small>✓ Selesai: ${new Date(DT[t.id]).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small>`:''):`<small style="color:${x.col};font-weight:600">⏰ Deadline ${x.n<0?'terlewat '+(-x.n)+' hari':x.n==0?'hari ini':x.n==1?'besok':x.n+' hari lagi'} · ${F(D(t.dl))}</small>`;
return`<div class="tk ${s=='d'?'dn':''}"><button class="ck" aria-label="${s=='d'?'Batalkan status selesai':'Tandai selesai'}" onclick="askDone('${t.id}')">${s=='d'?'✓':''}</button><div><b>${esc(t.t)}</b><small>${ce} ${esc(cn)} · ${t.j=='M'?'Mentari':'Tatap muka'}${t.p?' · Pert. '+esc(t.p):''}</small>${t.cat?`<small>${esc(t.cat)}</small>`:''}${dt}<div class="act"><span class="bd ${s}">${bl}</span>${s=='b'?`<button class="cta" onclick="setSt('${t.id}','p')">Kerjakan →</button>`:s=='p'?`<button class="cta" onclick="askDone('${t.id}')">Tandai selesai</button>`:''}${s!='d'&&kl?`<a class="cta2" href="${esc(kl.u)}" target="_blank" rel="noopener">📤 Kumpulkan</a>`:''}</div></div></div>`}
function setSt(id,s){const t=T.find(y=>y.id==id);done=done.filter(x=>x!=id);prog=prog.filter(x=>x!=id);delete DT[id];if(s=='d'){done.push(id);DT[id]=Date.now();if(t){const k='ok:'+id+':'+DT[id];EV.unshift({k:k,x:'Tugas '+t.t+' ditandai selesai.'});EV=EV.slice(0,10);if(NS)NS.push(k)}}if(s=='p')prog.push(id);sv();svp();svn();draw(1)}
let DL=[];
function dlg(t,b,btns){DL=btns;const m=$('#md');m.innerHTML=`<div class="mc" role="dialog" aria-modal="true" aria-label="${esc(t)}"><b style="font-size:17px">${esc(t)}</b><div style="margin:8px 0 16px;color:var(--mut);max-height:55vh;overflow:auto">${b}</div><div class="mb">${btns.map((x,i)=>`<button class="${x.c||'cta2'}" onclick="dlgDo(${i})">${esc(x.t)}</button>`).join('')}</div></div>`;m.style.display='flex'}
function dlgDo(i){$('#md').style.display='none';const f=DL[i]&&DL[i].f;if(f)f()}
function askDone(id){const x=T.find(y=>y.id==id);if(!x)return;
if(stat(id)=='d')return dlg('Batalkan status selesai?','Tugas akan kembali ke Belum Dikerjakan.',[{t:'Batal'},{t:'Ya, batalkan',c:'cta',f:()=>setSt(id,'b')}]);
dlg('Apakah kamu sudah mengerjakan?','<b>'+esc(x.t)+'</b><br>'+esc(C[x.c]?C[x.c].n:(x.cn||'')),[{t:'Tidak'},{t:'Ya, sudah',c:'cta',f:()=>setSt(id,'d')}])}

// --- Quote (sama seperti situs lama, berganti tiap dibuka) ---
const QT=[['Pendidikan adalah senjata paling ampuh untuk mengubah dunia.','Nelson Mandela'],['Segalanya tampak mustahil sampai semuanya selesai.','Nelson Mandela'],['Keberanian bukan berarti tanpa rasa takut, melainkan menaklukkannya.','Nelson Mandela'],['Imajinasi lebih penting daripada pengetahuan.','Albert Einstein'],['Yang terpenting adalah jangan berhenti bertanya.','Albert Einstein'],['Ilmu tanpa agama lumpuh, agama tanpa ilmu buta.','Albert Einstein'],['Perjalanan seribu mil dimulai dari satu langkah.','Lao Tzu'],['Belajar tanpa berpikir itu sia-sia, berpikir tanpa belajar itu berbahaya.','Konfusius'],['Akar pendidikan itu pahit, tetapi buahnya manis.','Aristoteles'],['Investasi terbaik adalah investasi pada ilmu pengetahuan.','Benjamin Franklin'],['Kejeniusan adalah satu persen inspirasi dan sembilan puluh sembilan persen keringat.','Thomas Edison'],['Kegagalan adalah kesempatan untuk memulai lagi dengan lebih cerdas.','Henry Ford'],['Sendiri kita hanya bisa berbuat sedikit, bersama kita bisa berbuat banyak.','Helen Keller'],['Jangan sekali-kali melupakan sejarah.','Soekarno'],['Ing ngarsa sung tuladha, ing madya mangun karsa, tut wuri handayani.','Ki Hajar Dewantara'],['Setiap orang menjadi guru, setiap rumah menjadi sekolah.','Ki Hajar Dewantara'],['Menulis adalah bekerja untuk keabadian.','Pramoedya Ananta Toer'],['Kita tidak bisa tidak berkomunikasi.','Paul Watzlawick'],['Medium adalah pesan.','Marshall McLuhan'],['Hal terpenting dalam komunikasi adalah mendengar apa yang tidak diucapkan.','Peter Drucker']];
let qo=Math.floor(Math.random()*QT.length);try{const l=localStorage.getItem('tk_q');if(l!==null&&+l==qo)qo=(qo+1)%QT.length;localStorage.setItem('tk_q',String(qo))}catch(e){}
const quoteCard=()=>{const q=QT[qo%QT.length];return`<div class="card qt"><small class="lb" style="font-weight:700">Quote</small><div style="font-size:15px;font-weight:600;margin:4px 0 2px">“${q[0]}”</div><small>— ${q[1]}</small><button class="chip2" onclick="qo++;draw(1)">Quote lain</button></div>`};

// --- Hitung mundur UAS/UTS (dari kalender akademik kategori 'u') ---
const rngLbl=(s,e)=>{const a=D(s),b=D(e);return a.getMonth()==b.getMonth()?a.getDate()+'–'+F(b):F(a)+'–'+F(b)};
const cd=()=>{const t=td();if(!HM.length)return'';return`<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">${HM.map(e=>{const d=Math.round((D(e[1])-t)/864e5);return`<div class="card" style="margin:0"><small>${e[0]} · ${e[2]}</small><b style="font-size:19px">${d>0?d+' hari lagi':d>-6?'Sedang berlangsung':'Selesai'}</b></div>`}).join('')}</div>`};

// --- Pengumuman (3 terbaru di Beranda) ---
const ann=()=>{const a=(I||[]).filter(x=>/^pengumuman/i.test(x.k)).slice(0,3);return a.length?`<div class="card an"><small class="lb" style="font-weight:700">📣 Pengumuman</small>${a.map(x=>{const zi=x.img?(IM.push(x.img),IM.length-1):-1;return`<div style="margin-top:6px"><b>${esc(x.t)}</b>${x.x?`<div style="white-space:pre-line">${esc(x.x)}</div>`:''}${zi>=0?`<img class="pimg" loading="lazy" style="margin-top:8px" src="${esc(x.img)}" alt="Gambar pengumuman" onclick="zoom(${zi})" onerror="imgGagal(this)">`:''}</div>`}).join('')}</div>`:''};

// --- Jadwal hari ini & pekan ini (sama seperti situs lama) ---
function hariIni(){const now=new Date(),n=td(),w=cw(),mnt=now.getHours()*60+now.getMinutes(),dn=['minggu','senin','selasa','rabu','kamis','jumat','sabtu'][n.getDay()];
if(w&&w.exam)return`<div class="card ex">Pekan ${w.exam}: kegiatan mengikuti ketentuan ujian dari dosen.</div>`;
const rows=[];if(w)C.forEach(c=>{const x=cell(c,w),i=dsd(c),jm=String(i.j||''),hari=jm.toLowerCase().split(/[ ,]/)[0],hariT=iso(n)===w.face,tmu=x.l.length&&(hariT||hari==dn),dar=x.d.length&&hari==dn;if(!tmu&&!dar)return;
const m=jm.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/);rows.push({c,ty:tmu?'Tatap muka':'Mentari',pt:(tmu?x.l:x.d).join(', '),r:i.r||'',jam:m?m[1].padStart(2,'0')+'.'+m[2]:'',a:m?+m[1]*60+ +m[2]:9999,b:m?+m[3]*60+ +m[4]:0})});
rows.sort((p,q)=>p.a-q.a);
return`<div class="card"><small style="font-weight:700">${FL(n).toUpperCase()}</small>`+(rows.length?rows.map(o=>`<div class="jd"><div class="jt">${o.jam||'—'}</div><div><b>📚 ${esc(o.c.n)}</b><small>${o.r?'Ruang '+esc(o.r)+' · ':''}${o.ty} · Pertemuan ${o.pt}</small>${mnt>=o.a&&mnt<=o.b?'<span class="live">● Sedang berlangsung</span>':''}</div></div>`).join(''):'<div style="margin-top:6px">Tidak ada jadwal kuliah hari ini. Tugas Mentari bisa dikerjakan kapan saja pekan ini.</div>')+'</div>'}
function pekanIni(){const w=cw();if(!w)return'<div class="card">Hari ini di luar jadwal perkuliahan.</div>';if(w.exam)return`<div class="card ex">Pekan ${w.exam}: kegiatan mengikuti ketentuan ujian dari dosen.</div>`;
return`<small style="margin-bottom:8px">Pekan ${w.label} · tatap muka ${FL(D(w.face))} · Mentari ${rng(w)}</small>`+C.map(c=>{const x=cell(c,w);if(!x.l.length&&!x.d.length)return'';return`<div class="row" style="border-left:5px solid ${KC(c.k)}"><b>${c.e} ${esc(c.n)}</b><div>${x.l.length?`<span class="ch tm">Tatap muka · Pert. ${x.l.join(', ')}</span>`:''}${x.d.length?`<span class="ch mt">Mentari · Pert. ${x.d.join(', ')}</span>`:''}</div></div>`}).join('')+`<small style="margin-top:8px">Mentari = kuliah daring (online).</small>`}

// --- Beranda ---
const emptyState=()=>'<div class="emp">🎉 <b>Tidak ada tugas!</b><br>Semua tugas sudah selesai.</div>';
function home(){const w=cw(),n=td(),hr=new Date().getHours(),g=hr<11?'Selamat pagi':hr<15?'Selamat siang':hr<18?'Selamat sore':'Selamat malam',top=T.filter(t=>stat(t.id)!='d').sort((a,b)=>a.dl<b.dl?-1:1).slice(0,3);
let tg='';if(w){const a=D(w.online),b=A(a,6),wk=T.filter(t=>{const d=D(t.dl);return d>=a&&d<=b}),dn=wk.filter(t=>stat(t.id)=='d').length;if(wk.length)tg=`<small>Progress tugas pekan ini</small><div class="bar"><i style="width:${dn/wk.length*100}%"></i></div><small>${dn} / ${wk.length} tugas selesai</small>`}
let pg='';if(SEM){const f0=D(SEM.mulai),f1=D(SEM.selesai),pc=Math.max(0,Math.min(100,Math.round((n-f0)/(f1-f0)*100))),wi=w?W.indexOf(w)+1:0;
pg=`<h2>Progress</h2><div class="card">${tg}<small${tg?' style="margin-top:10px"':''}>Progress semester${wi?' · pekan '+wi+' dari '+W.length:''}</small><div class="bar"><i style="width:${pc}%"></i></div><small>${pc}% perjalanan semester</small></div>`}
const left=`<div class="card big"><b>${g}! 👋</b><small>${w?'Pekan '+w.label+' · ':''}${FL(n)}</small><small style="margin-top:6px">${esc(CLS?CLS.name:'TUGASKU')}: jadwal, tugas, modul, dan info kelas ${CLS?CLS.code:''} dalam satu tempat.</small></div>${quoteCard()}${ann()}<h2>Jadwal hari ini</h2>${hariIni()}<details class="card" open><summary style="font-weight:700;cursor:pointer">Jadwal pekan ini${w&&!w.exam?' · Pekan '+w.label:''}</summary><div style="margin-top:8px">${pekanIni()}</div></details>`;
const right=`${cd()}<h2 style="margin-top:0">Tugas prioritas</h2>${top.length?top.map(item).join('')+`<button class="cta2" onclick="tab='tgs';draw()">Lihat semua tugas →</button>`:emptyState()}${pg}`;
return`<div class="g2"><div>${left}</div><div>${right}</div></div>`}

// --- Jadwal (daftar pekan I–XVI) ---
function jdwList(){return`<div class="chips">${['Semua','Kelompok 1','Kelompok 2'].map((n,i)=>`<button class="${fk==i?'on':''}" onclick="fk=${i};draw()">${n}</button>`).join('')}</div>`+W.map(w=>{const ex=!!w.exam,n=cw()===w,cs=C.filter(c=>!fk||c.k==fk);
const b=cs.map(c=>{if(ex)return`<div class="row"><b>${c.e} ${esc(c.n)}</b><span class="ch ex">${exam(c,w)}</span></div>`;const x=cell(c,w);if(!x.l.length&&!x.d.length)return'';return`<div class="row" style="border-left:5px solid ${KC(c.k)}"><b>${c.e} ${esc(c.n)}</b><div>${x.l.length?`<span class="ch tm">Tatap muka · Pert. ${x.l.join(', ')}</span>`:''}${x.d.length?`<span class="ch mt">Mentari · Pert. ${x.d.join(', ')}</span>`:''}</div></div>`}).join('');
return`<details class="card wk ${n?'now':''} ${ex?'exm':''}" ${n?'open':''}><summary>Pekan ${w.label}${n?' · sekarang':''}${ex?' · '+w.exam:''}<small>Tatap muka ${FL(D(w.face))} · Mentari ${rng(w)}</small></summary><div style="margin-top:10px">${b||'<small>Tidak ada pertemuan.</small>'}</div></details>`}).join('')}

// --- Tugas ---
const linkRow=lb=>x=>`<div class="tk"><div><b>${esc(x.t)}</b>${x.cat?`<small>${esc(x.cat)}</small>`:''}<a class="go" href="${esc(x.u)}" target="_blank" rel="noopener">${lb}</a></div></div>`;
function lnk(tp){const K=tp=='K',s=K?'Tugas dosen yang dikumpulkan lewat Google Drive. Ketuk tombol, lalu unggah file di folder yang terbuka.':'Modul dan materi per mata kuliah. Ketuk tombol untuk membaca atau mengunduh.';
const l=L.filter(x=>x.tp==tp&&(fl===''||String(x.c)==String(fl))).sort((a,b)=>K?((a.dl||'9')<(b.dl||'9')?-1:1):a.c-b.c);
return`<small style="margin-bottom:8px">${s}</small><select class="sel" aria-label="Filter mata kuliah" onchange="fl=this.value;draw()"><option value="">Semua mata kuliah</option>${C.map(c=>`<option value="${c.i}" ${fl===String(c.i)?'selected':''}>${c.e} ${esc(c.n)}</option>`).join('')}</select>`+(l.length?l.map(x=>{const c=C[x.c],p=x.dl?dl({dl:x.dl,id:'-'}):null;return`<div class="tk"><div><b>${esc(x.t)}</b><small>${c?c.e+' '+esc(c.n):esc(x.cn||'')}</small>${x.cat?`<small>${esc(x.cat)}</small>`:''}${x.dl?`<small>Batas: ${FL(D(x.dl))}</small>`:''}<a class="go" href="${esc(x.u)}" target="_blank" rel="noopener">${K?'Buka folder kumpul':'Buka modul'}</a></div>${p?`<span class="pill" style="background:${p.col}">${p.txt}</span>`:''}</div>`}).join(''):`<div class="emp">${K?'Belum ada link kumpul tugas.':'Belum ada modul.'}</div>`)}
function tgs(){const sg=`<div class="chips">${[['Tugas',0],['Pengumpulan',1]].map(a=>`<button class="${tp==a[1]?'on':''}" onclick="tp=${a[1]};draw()">${a[0]}</button>`).join('')}</div>`;if(tp==1)return sg+lnk('K');
const base=T.filter(t=>(!tj||t.j==tj)&&(tm===''||String(t.c)==String(tm))),cn=s=>base.filter(t=>stat(t.id)==s).length,l=base.filter(t=>ts=='a'||stat(t.id)==ts).sort((a,b)=>(stat(a.id)=='d')-(stat(b.id)=='d')||(a.dl<b.dl?-1:1)),
f=[['a','Semua',base.length],['b','🔴 Belum',cn('b')],['p','🟠 Sedang',cn('p')],['d','🟢 Selesai',cn('d')]];
return sg+`<div class="chips">${f.map(a=>`<button class="${ts==a[0]?'on':''}" onclick="ts='${a[0]}';draw()">${a[1]} (${a[2]})</button>`).join('')}</div><div class="chips">${[['','Semua jenis'],['M','Mentari'],['T','Tatap muka']].map(a=>`<button class="${tj==a[0]?'on':''}" onclick="tj='${a[0]}';draw()">${a[1]}</button>`).join('')}</div><select class="sel" aria-label="Filter mata kuliah" onchange="tm=this.value;draw()"><option value="">Semua mata kuliah</option>${C.map(c=>`<option value="${c.i}" ${String(tm)===String(c.i)?'selected':''}>${c.e} ${esc(c.n)}</option>`).join('')}</select>`+(l.length?l.map(item).join(''):T.some(t=>stat(t.id)!='d')?'<div class="emp">Tidak ada tugas pada filter ini.</div>':emptyState())}

// --- Matkul ---
const dosen=c=>{const s=DS.find(x=>x.c==c.i)||{};const d=s.d,j=s.j,r=s.r;if(!d&&!j&&!r)return'';
return`${d?`<small>👤 ${esc(d)}</small>`:''}${j||r?`<small>${j?'🕘 '+esc(j):''}${j&&r?' · ':''}${r?'📍 '+esc(r):''}</small>`:''}${d?`<div><button class="cta2" style="margin-top:6px" onclick="hubungiDosen(${c.i})">Hubungi via ketua kelas</button></div>`:''}`};
// Tombol "Hubungi via ketua kelas" pada kartu dosen — nomor WA TIDAK
// ditampilkan (audit K2). Tombol yang sama di kartu pengurus DIHAPUS
// 9 Des 2026 atas perintah Arif ("tetap muncul tombol whatsapp").
function hubungiDosen(ci){const s=DS.find(x=>x.c==ci)||{};const nama=s.d||'';const k=(ORG&&ORG.o||[]).find(p=>/^ketua/i.test(p.r));dlg('Hubungi dosen',`Untuk menghubungi <b>${esc(nama)}</b>, silakan hubungi ketua kelas${k?' (<b>'+esc(k.n)+'</b>)':''} di kelas atau lewat grup kelas.<br><br>Nomor WhatsApp tidak ditampilkan di situs ini demi privasi.`,[{t:'Tutup',c:'cta'}])}
const modRow=(x,sc)=>{const k='m'+x.id,on=BM.includes(k);return`<div class="tk"><div><b>${esc(x.t)}</b>${sc?`<small>${C[x.c]?C[x.c].e+' '+esc(C[x.c].n):esc(x.cn||'')}</small>`:''}${x.cat?`<small>${esc(x.cat)}</small>`:''}<a class="go" href="${esc(x.u)}" target="_blank" rel="noopener">Buka materi</a></div><button class="star" aria-label="${on?'Hapus dari materi tersimpan':'Simpan materi'}" aria-pressed="${on}" onclick="bmT('${k}')">${on?'⭐':'☆'}</button></div>`};
function bmT(k){BM=BM.includes(k)?BM.filter(x=>x!=k):[...BM,k];sLS('tk_bm',BM);draw(1)}
function cnSave(i,v){if(v)CN[i]=v;else delete CN[i];sLS('tk_cn',CN)}
function mk(){if(mc>=0)return mkDet(C[mc]);const w=cw();
const ch=`<div class="chips">${[1,2].map(k=>`<button class="${mg==k&&!mb?'on':''}" onclick="mg=${k};mb=0;draw()">KELOMPOK ${k} · ${sk(k)} SKS</button>`).join('')}<button class="${mb?'on':''}" onclick="mb=1;draw()">⭐ Tersimpan (${BM.length})</button></div>`;
if(mb){const l=L.filter(x=>x.tp=='M'&&BM.includes('m'+x.id));return ch+(l.length?l.map(x=>modRow(x,1)).join(''):'<div class="emp">Belum ada materi tersimpan.<br>Ketuk ☆ pada materi untuk menyimpan.</div>')}
return ch+`<small style="margin-bottom:8px">Total keseluruhan ${sk(1)+sk(2)} SKS</small>`+C.filter(c=>c.k==mg).map(c=>{const nt=T.filter(t=>t.c==c.i&&stat(t.id)!='d').length,x=w&&!w.exam?cell(c,w):{l:[],d:[]};
return`<div class="card" style="border-left:6px solid ${KC(c.k)}"><b>${c.e} ${esc(c.n)}</b><small>${c.s} SKS${CN[c.i]?' · 📝 ada catatan':''}</small><div style="margin:8px 0">📋 ${nt} tugas · 📅 ${x.l.length+x.d.length} pertemuan pekan ini</div><button class="cta" onclick="mc=${c.i};draw()">Lihat Mata Kuliah →</button></div>`}).join('')}
function mkDet(c){const m=mts(c),p=m.filter(x=>x.dt<td()).length,up=m.filter(x=>x.dt>=td()).slice(0,4),all=T.filter(t=>t.c==c.i),run=all.filter(t=>stat(t.id)!='d'),fin=all.filter(t=>stat(t.id)=='d'),md=L.filter(x=>x.tp=='M'&&x.c==c.i),kl=L.filter(x=>x.tp=='K'&&x.c==c.i),sh=sd.has(c.i);
return`<button class="cta2" onclick="mc=-1;draw()">← Kembali</button><div class="card" style="margin-top:10px;border-left:6px solid ${KC(c.k)}"><b style="font-size:18px">${c.e} ${esc(c.n)}</b><small>${c.s} SKS · Kelompok ${c.k}</small>${dosen(c)}<div class="bar"><i style="width:${m.length?p/m.length*100:0}%"></i></div><small>${p} dari ${m.length} pertemuan terlewati</small></div><h2>Jadwal</h2>${up.length?up.map(x=>`<div class="jd"><div class="jt">${x.j=='T'?FL(x.dt):'s.d. '+F(x.dt)}</div><div><b>Pertemuan ${x.n}</b><small>${x.j=='T'?'Tatap muka':'Mentari (daring)'}</small></div></div>`).join(''):'<small>Tidak ada pertemuan mendatang.</small>'}<h2>Tugas</h2>${run.length?run.map(item).join(''):emptyState()}${fin.length?`<button class="chip2" onclick="sd.has(${c.i})?sd.delete(${c.i}):sd.add(${c.i});draw(1)">${sh?'Sembunyikan':'Lihat'} yang selesai (${fin.length})</button>${sh?fin.map(item).join(''):''}`:''}<h2>Materi</h2>${md.length?md.map(x=>modRow(x)).join(''):'<small>Belum ada materi.</small>'}<h2>Pengumpulan</h2>${kl.length?kl.map(linkRow('Buka folder kumpul')).join(''):'<small>Belum ada link pengumpulan.</small>'}<h2>Catatan pribadi</h2><textarea class="cmt" rows="4" maxlength="2000" placeholder="Tulis catatanmu di sini. Tersimpan otomatis." aria-label="Catatan pribadi" oninput="cnSave(${c.i},this.value)">${esc(CN[c.i]||'')}</textarea><small>Catatan hanya tersimpan di perangkat ini dan tidak terlihat orang lain.</small>`}

// --- Kalender akademik (bulan diturunkan dari data, bukan hardcode) ---
const BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const AKC={k:['#F28C28','Awal perkuliahan'],u:['#E6B800','UTS/UAS'],b:['#2F6FED','Pembayaran & registrasi'],l:['#E5383B','Libur'],i:['#7B88A8','Info akademik']};
const akOn=k=>AK.filter(e=>k>=e[0]&&k<=(e[1]||e[0]));
const kn=d=>{const m=ki+d;if(m<0||m>=MS.length)return;ki=m;ks0='';draw(1)};
function kdet(k){const d=D(k),w=W.find(x=>x.online&&d>=D(x.online)&&d<=A(D(x.online),6)),dls=T.filter(x=>x.dl==k),ev=akOn(k);let h=`<div class="card"><b>${FL(d)}</b>`;
h+=ev.map(e=>`<div class="jd"><div class="jt"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${AKC[e[2]][0]}"></i></div><div><b>${e[3]}</b><small>${AKC[e[2]][1]}${e[1]?' · '+F(D(e[0]))+' – '+F(D(e[1])):''}</small></div></div>`).join('');
if(w){if(w.exam)h+=`<small>Pekan ${w.exam} · ${rng(w)}<br>Kelompok 1: ${w.exam=='UTS'?'tatap muka':'daring'} · Kelompok 2: ${w.exam=='UTS'?'daring':'tatap muka'}</small>`;
else if(k==w.face){const x=C.map(c=>({c:c,l:cell(c,w).l})).filter(o=>o.l.length);h+='<small style="margin-top:6px">Tatap muka kelas:</small>'+(x.length?x.map(o=>`<div class="jd"><div class="jt">📚</div><div><b>${esc(o.c.n)}</b><small>Pertemuan ${o.l.join(', ')}</small></div></div>`).join(''):'<small>Tidak ada pertemuan tatap muka.</small>')}
else h+=`<small style="margin-top:6px">Pekan ${w.label} · Mentari ${rng(w)}</small>`}else if(!ev.length)h+='<small>Di luar jadwal perkuliahan.</small>';
if(dls.length)h+='<h2 style="margin:10px 0 6px">Deadline tugas</h2>'+dls.map(item).join('');return h+'</div>'}
function kal(){if(!MS.length)return'<div class="emp">Belum ada kalender akademik.</div>';
const y=MS[ki][0],m=MS[ki][1],off=(new Date(y,m,1).getDay()+6)%7,nd=new Date(y,m+1,0).getDate(),t=iso(td()),lur={},dl={};W.forEach(w=>{if(w.face)lur[w.face]=1});T.forEach(x=>{dl[x.dl]=1});
let c='';for(let i=0;i<off;i++)c+='<div></div>';
for(let d=1;d<=nd;d++){const k=iso(new Date(y,m,d)),ev=akOn(k),cats=[...new Set(ev.map(e=>e[2]))].filter(x=>x!='l'),hol=ev.some(e=>e[2]=='l'),pk=ev.some(e=>e[2]=='u'&&e[1]),
dots=cats.map(x=>`<i style="background:${AKC[x][0]}"></i>`).join('')+(lur[k]?'<i style="background:var(--k2)"></i>':'')+(dl[k]?'<i style="background:var(--red)"></i>':'');
c+=`<button class="kd${k==t?' tdy':''}${pk?' ex':''}${hol?' hol':''}${k==ks0?' sel':''}" aria-label="${d} ${BL[m]}" onclick="ks0='${k}';draw(1)">${d}<span class="dts">${dots}</span></button>`}
const ms=iso(new Date(y,m,1)),me=iso(new Date(y,m,nd)),ag=AK.filter(e=>e[0]<=me&&(e[1]||e[0])>=ms).sort((a,b)=>a[0]<b[0]?-1:1);
return`<small style="margin-bottom:8px;font-weight:600">Kalender Akademik ${esc(CLS?CLS.program+' '+CLS.campus:'')} · ${esc(CLS?CLS.semester:'')}</small><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><button class="cta2" aria-label="Bulan sebelumnya" onclick="kn(-1)">‹</button><b>${BL[m]} ${y}</b><button class="cta2" aria-label="Bulan berikutnya" onclick="kn(1)">›</button></div><div class="kg">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<div class="kh">${x}</div>`).join('')}${c}</div><small style="margin-bottom:10px">🟠 awal perkuliahan · 🟡 UTS/UAS · 🔵 pembayaran dan registrasi · 🟢 tatap muka kelas · 🔴 deadline tugas · angka merah = libur</small>${ks0?kdet(ks0):'<small>Ketuk tanggal untuk melihat detailnya.</small>'}<h2>Agenda ${BL[m]}</h2>${ag.length?ag.map(e=>`<div class="jd"><div class="jt">${e[1]?F(D(e[0]))+' – '+F(D(e[1])):F(D(e[0]))}</div><div><b>${e[3]}</b><small>${AKC[e[2]][1]}</small></div></div>`).join(''):'<small>Tidak ada agenda akademik.</small>'}<small style="margin-top:10px">Sumber: Kalender Akademik ${esc(CLS?CLS.campus:'')} ${esc(CLS?CLS.semester:'')} (SK Rektor). Tanggal dapat disesuaikan sewaktu-waktu oleh kampus.</small>`}
const akCard=()=>{const t=iso(td()),up=AK.filter(e=>(e[1]||e[0])>=t).sort((a,b)=>a[0]<b[0]?-1:1).slice(0,3);return`<h2>Kalender Akademik</h2><div class="card">${up.length?up.map(e=>`<div class="jd"><div class="jt">${e[1]?F(D(e[0]))+' – '+F(D(e[1])):F(D(e[0]))}</div><div><b>${e[3]}</b><small>${AKC[e[2]][1]}</small></div></div>`).join(''):'<small>Tidak ada agenda akademik mendatang.</small>'}<button class="cta2" onclick="tab='kal';draw()">Buka kalender akademik →</button></div>`};

// --- Kas kelas ---
// Kas: yang tampil hanya saldo; daftar pembayaran disembunyikan di balik
// tombol (perintah Arif 9 Des 16:45: "Saldo kas dirapihkan hanya muncul saldo").
function kas(){let a=0,b=0;KS.forEach(x=>{a+=x.i;b+=x.o});
return`<div class="card big"><small>Saldo kas kelas</small><b>${rp(a-b)}</b><small>Masuk ${rp(a)} · Keluar ${rp(b)}</small></div>`+(KS.length?`<button class="cta2" type="button" id="kas-toggle" onclick="kasToggle()">Lihat daftar pembayaran (${KS.length}) ↓</button><div id="kas-list" style="display:none">${[...KS].reverse().slice(0,30).map(x=>`<div class="tk"><div><b>${esc(x.k)}</b><small>${x.dt?FL(D(x.dt)):''}</small></div><span class="pill" style="background:${x.i?'var(--k2)':'var(--red)'}">${x.i?'+ '+rp(x.i):'- '+rp(x.o)}</span></div>`).join('')}</div>`:'<div class="emp">Belum ada catatan kas.</div>')}
function kasToggle(){const l=$('#kas-list'),b=$('#kas-toggle');if(!l)return;const buka=l.style.display=='none';l.style.display=buka?'':'none';if(b)b.textContent=buka?'Sembunyikan daftar pembayaran ↑':`Lihat daftar pembayaran (${KS.length}) ↓`}

// --- Absensi KHUSUS ADMIN (9 Des 2026): mahasiswa tidak lagi mengisi
// sendiri di situs. Absensi dicatat pengurus lewat halaman admin
// (nama + hadir/sakit/izin + bukti). Di sini hanya pengumuman singkat.
// --- Absensi: laporan publik (Arif, 9 Des 16:53) — semua bisa melihat
// rekapnya. Bukti sakit/izin TIDAK pernah ditampilkan di sini; bukti
// hanya bisa dibuka pengurus lewat halaman admin.
function absen(){
  const perTgl={};ABS.forEach(a=>{const g=perTgl[a.d]||(perTgl[a.d]={h:0,s:0,iz:0});if(a.s=='hadir')g.h++;else if(a.s=='sakit')g.s++;else g.iz++});
  const tgls=Object.keys(perTgl).sort().reverse();
  const ket='<small style="margin-bottom:10px">Absensi dicatat oleh pengurus (Ketua / Wakil / Sekretaris) lewat halaman admin. Kalau kamu sakit atau izin, kirim buktinya ke pengurus kelas.</small>';
  if(!tgls.length)return ket+'<div class="card">Belum ada absensi tercatat.</div>';
  const perMhs={};MHS.forEach(n=>perMhs[n]={h:0,s:0,iz:0});
  ABS.forEach(a=>{const p=perMhs[a.n];if(p){if(a.s=='hadir')p.h++;else if(a.s=='sakit')p.s++;else p.iz++}});
  return ket
  +'<div class="card"><b>Rekap per tanggal</b><div style="margin-top:8px">'
  +tgls.map(t=>{const g=perTgl[t],tot=g.h+g.s+g.iz;return`<div class="row"><div><b>${F(D(t))}</b><small>${g.h} hadir · ${g.s} sakit · ${g.iz} izin — tercatat ${tot} dari ${MHS.length}</small></div></div>`}).join('')
  +'</div></div>'
  +'<div class="card"><b>Rekap per mahasiswa</b><div style="margin-top:8px">'
  +MHS.map(n=>{const p=perMhs[n],tt=p.h+p.s+p.iz;return`<div class="row"><div><b>${esc(tc(n))}</b><small>Hadir ${p.h} · Sakit ${p.s} · Izin ${p.iz} · Tidak tercatat ${tgls.length-tt}</small></div></div>`}).join('')
  +'</div></div>';
}

// --- Kelas: pengurus, pengumuman, galeri, absensi, mahasiswa, kas ---
// (Dulu "Info kelas" di situs lama; kini jadi tampilan sendiri.)
let IM=[];
const zoom=i=>{$('#lbi').src=IM[i];$('#lb').style.display='flex'};
const ini=n=>n.split(',')[0].trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
function orgCard(){const o=ORG.o;return`<div class="card"><small style="font-weight:600;color:var(--blue)">Pengurus</small><b>${esc(ORG.t)}</b><div style="margin-top:6px">${o.map((p,i)=>`<div class="org"><span class="av" style="background:${p.c||'#2F6FED'};color:${p.d||'#fff'}">${ini(p.n)}</span><div><small>${esc(p.r)}</small><b>${esc(p.n)}</b></div></div>`).join('')}</div></div>`}
function galCard(){const f=SEED.f;return`<div class="card"><small style="font-weight:600;color:var(--blue)">Galeri</small><b>${esc(SEED.t)}</b><div style="white-space:pre-line;margin-top:4px">${esc(SEED.x)}</div>${f.length?`<div class="gal">${f.map(p=>{IM.push(p.b);return`<img loading="lazy" src="${esc(p.s)}" alt="Foto kelas" onclick="zoom(${IM.length-1})" onerror="imgGagal(this)">`}).join('')}</div>`:'<div class="emp">Belum ada foto galeri.</div>'}</div>`}
function mhsList(){return`<div class="card"><small style="font-weight:600;color:var(--blue)">Mahasiswa</small><b>Daftar mahasiswa (${MHS.length})</b><input class="sel" style="margin-top:10px" type="search" placeholder="🔎 Cari nama mahasiswa..." aria-label="Cari mahasiswa" value="${esc(mhsQ)}" oninput="filterMhs(this.value)"><div id="mhs-list">${mhsRows()}</div></div>`}
// Filter daftar mahasiswa tanpa me-render ulang seluruh halaman (agar fokus ketik tidak hilang).
function mhsRows(){const q=mhsQ.trim().toLowerCase(),l=MHS.filter(n=>!q||n.toLowerCase().includes(q));
return l.length?l.map((n,i)=>`<div class="ab"><span>${i+1}. ${esc(tc(n))}</span></div>`).join(''):'<div class="emp">Tidak ada mahasiswa yang cocok.</div>'}
function filterMhs(v){mhsQ=v;const el=document.getElementById('mhs-list');if(el)el.innerHTML=mhsRows()}
// --- Postingan kelas (feed seperti sosmed, kembali 9 Des 2026) ---
// Fitur situs lama yang hilang saat migrasi ke Supabase: teman sekelas
// bisa posting status (teks + foto opsional). Nama pengirim dipilih dari
// daftar mahasiswa dan diingat per-perangkat. Hapus postingan hanya
// lewat panel admin (menu Postingan) — anon tidak boleh menghapus.
// --- Postingan kelas (feed seperti sosmed, kembali 9 Des 2026) ---
// Fitur situs lama yang hilang saat migrasi ke Supabase: teman sekelas
// bisa posting status (teks + foto opsional) dan berkomentar. Nama TIDAK
// ditanya di formulir (Arif, 9 Des 16:53): nama diambil otomatis dari
// yang sudah dipilih sekali di perangkat ini. Hapus postingan hanya
// lewat panel admin (menu Postingan) — anon tidak boleh menghapus.
// --- Postingan kelas (feed seperti sosmed, kembali 9 Des 2026) ---
// Fitur situs lama yang hilang saat migrasi ke Supabase: teman sekelas
// bisa posting status (teks + foto opsional) dan berkomentar. Identitas
// mengikuti AKUN (Arif, 9 Des 17:09): mahasiswa "masuk" sekali dengan
// namanya (diingat per perangkat, seperti situs lama) — setelah itu
// formulir postingan TIDAK lagi menanyakan nama; semua posting dan
// komentar otomatis atas nama akun itu. Hapus postingan hanya lewat
// panel admin (menu Postingan) — anon tidak boleh menghapus.
function postSec(){const feed=POSTS_ALL?POSTS:POSTS.slice(0,5);
const composer=NAMA
?`<div class="card"><b>📝 Buat postingan</b>
<div style="margin-top:8px">Akun: <b>${esc(tc(NAMA))}</b> <button class="cta2" type="button" onclick="gantiNamaPost()">Ganti akun</button></div>
<label style="margin-top:8px">Status</label><textarea id="post-teks" class="cmt" rows="3" maxlength="500" placeholder="Apa yang ingin kamu bagikan?"></textarea>
<label style="margin-top:8px">Foto (opsional, maks. 10 MB)</label><input id="post-foto" type="file" accept="image/*">
<div style="margin-top:10px"><button class="cta" type="button" id="post-kirim" onclick="kirimPostingan()">Posting</button></div>
<small id="post-status"></small></div>`
:`<div class="card"><b>👤 Masuk ke akunmu</b>
<small style="margin-top:6px">Pilih namamu sekali saja — setelah itu semua postingan dan komentar otomatis atas namamu, tanpa perlu pilih nama lagi.</small>
<label style="margin-top:8px">Nama</label><select id="post-nama"><option value="">— Pilih nama —</option>${MHS.map(n=>`<option value="${esc(n)}">${esc(tc(n))}</option>`).join('')}</select>
<div style="margin-top:10px"><button class="cta" type="button" onclick="masukAkun()">Masuk</button></div>
<small id="post-status"></small></div>`;
return`<div id="postingan"><h2>Postingan kelas</h2>${composer}
${feed.length?feed.map(p=>{const zi=p.img?(IM.push(p.img),IM.length-1):-1;const cs=KOM.filter(c=>c.p==p.id);return`<div class="card"><b>${esc(tc(p.n))}</b> <small style="display:inline">${new Date(p.t).toLocaleDateString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small>${p.x?`<div style="white-space:pre-line;margin-top:6px">${esc(p.x)}</div>`:''}${zi>=0?`<img class="pimg" loading="lazy" style="margin-top:8px" src="${esc(p.img)}" alt="Gambar postingan" onclick="zoom(${zi})" onerror="imgGagal(this)">`:''}<div class="cm" style="margin-top:8px">${cs.map(c=>`<div style="margin-bottom:6px"><b>${esc(tc(c.n))}</b> <small style="display:inline">${new Date(c.t).toLocaleDateString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small><div>${esc(c.x)}</div></div>`).join('')}</div><div style="display:flex;gap:6px;margin-top:8px"><input class="cmt" id="cm-${p.id}" style="margin-top:0;flex:1" placeholder="Tulis komentar…" maxlength="300"><button class="cta2" type="button" onclick="kirimKomentar('${p.id}')">Kirim</button></div></div>`}).join(''):'<div class="emp">Belum ada postingan. Jadilah yang pertama!</div>'}
${POSTS.length>5?`<button class="cta2" onclick="POSTS_ALL=${!POSTS_ALL};draw()">${POSTS_ALL?'Tampilkan lebih sedikit ↑':'Lihat semua postingan ('+POSTS.length+') →'}</button>`:''}</div>`}
function masukAkun(){const nm=$('#post-nama')?.value||'';const st=$('#post-status');if(!nm){if(st)st.textContent='Pilih dulu namamu.';return}NAMA=nm;sLS('tk_nama',nm);draw()}
function gantiNamaPost(){NAMA='';sLS('tk_nama','');draw()}
async function kirimKomentar(pid){
  const inp=$('#cm-'+pid),tx=inp?.value.trim()||'';
  if(!NAMA){const st=$('#post-status');if(st)st.textContent='Masuk dulu ke akunmu di atas (sekali saja).';document.getElementById('postingan')?.scrollIntoView();return}
  if(!tx)return;
  const r=await sb.from('comments').insert({class_id:CLS.id,post_id:pid,author_name:NAMA,body:tx}).select('id,post_id,author_name,body,created_at').single();
  if(r.error){alert('Gagal mengirim komentar: '+r.error.message);return}
  const c=r.data;KOM.push({id:c.id,p:c.post_id,n:c.author_name,x:c.body||'',t:c.created_at});draw();
}
async function kirimPostingan(){
  const nm=NAMA||$('#post-nama')?.value||'',tx=$('#post-teks')?.value.trim()||'',fi=$('#post-foto')?.files?.[0];
  const st=$('#post-status'),btn=$('#post-kirim');
  const pesan=m=>{if(st)st.textContent=m};
  if(!nm){pesan('Pilih dulu namamu.');return}
  if(!tx){pesan('Tulis dulu statusnya.');return}
  if(fi&&fi.size>10*1024*1024){pesan('Foto maksimal 10 MB.');return}
  if(btn)btn.disabled=true;pesan('Mengirim…');
  let imgPath=null;
  try{
    if(fi){const ext=(fi.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
      imgPath='post-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)+'.'+ext;
      const up=await sb.storage.from('tugasku-photos').upload(imgPath,fi,{contentType:fi.type||undefined});
      if(up.error)throw new Error('Unggah foto gagal: '+up.error.message)}
    const r=await sb.from('posts').insert({class_id:CLS.id,author_name:nm,body:tx,image_path:imgPath}).select('id,author_name,body,image_path,created_at').single();
    if(r.error)throw new Error(r.error.message);
    const p=r.data;POSTS.unshift({id:p.id,n:p.author_name,x:p.body||'',img:p.image_path?fotoUrl(p.image_path):'',t:p.created_at});
    NAMA=nm;sLS('tk_nama',nm);pesan('Terkirim ✓');draw();
  }catch(e){pesan('Gagal mengirim: '+(e.message||e));if(btn)btn.disabled=false}
}

function kelas(){IM=[];
const png=I.filter(x=>/^pengumuman/i.test(x.k));
const lain=I.filter(x=>!/^pengumuman/i.test(x.k));
const infoCard=x=>{const zi=x.img?(IM.push(x.img),IM.length-1):-1;return`<div class="card"><small style="font-weight:600;color:var(--blue)">${esc(x.k)}</small><b>${esc(x.t)}</b>${x.x?`<div style="white-space:pre-line;margin-top:4px">${esc(x.x)}</div>`:''}${zi>=0?`<img class="pimg" loading="lazy" style="margin-top:8px" src="${esc(x.img)}" alt="Gambar info" onclick="zoom(${zi})" onerror="imgGagal(this)">`:''}</div>`};
// Susunan menu Kelas (dari atas): Pengumuman + Info lain, Pengurus, Absensi,
// Mahasiswa, Kas, Galeri, Kalender Akademik. Tombol pintas di atas mengikuti
// urutan yang sama, supaya tidak melompat ke bagian yang tidak diduga.
return`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px">${[['📣','Pengumuman','pengumuman'],['📝','Postingan','postingan'],['👥','Pengurus','pengurus'],['🙋','Absensi','absen'],['👤','Mahasiswa','mahasiswa'],['💰','Kas','kas'],['🖼️','Galeri','galeri'],['📅','Kalender','kalender']].map(a=>`<button class="card" style="margin:0;padding:10px 4px;text-align:center" onclick="document.getElementById('${a[2]}').scrollIntoView({behavior:'smooth',block:'start'})"><span style="display:block;font-size:22px">${a[0]}</span><small style="display:block;color:var(--ink);font-weight:600">${a[1]}</small></button>`).join('')}</div>`
+(png.length?`<div id="pengumuman"><h2>Pengumuman</h2>`+png.map(infoCard).join('')+`</div>`:'')
+(lain.length?`<h2>Info lain</h2>`+lain.map(infoCard).join(''):'')
+postSec()
+`<div id="pengurus">${orgCard()}</div>`
+`<div id="absen"><h2>Absensi</h2>${absen()}</div>`
+`<div id="mahasiswa">${mhsList()}</div>`
+`<div id="kas"><h2>Kas kelas</h2>${kas()}</div>`
+`<div id="galeri">${galCard()}</div>`
+`<div id="kalender">${akCard()}</div>`}

// --- Pencarian (sama seperti situs lama) ---
function searchView(){const s=sq.trim().toLowerCase(),has=(...a)=>a.join(' ').toLowerCase().includes(s),ty={K:'Kumpul',M:'Modul',A:'Absen'},
t=T.filter(x=>has(x.t,x.cat,C[x.c]?C[x.c].n:(x.cn||''))),l=L.filter(x=>x.tp!='P'&&has(x.t,x.cat,C[x.c]?C[x.c].n:(x.cn||''))),i=[ORG,SEED,...(I||[])].filter(x=>x&&has(x.k,x.t,x.x||'')),
sec=(n,a)=>a.length?`<h2>${n} (${a.length})</h2>`+a.join(''):'';
const r=sec('Mata kuliah',C.filter(c=>has(c.n)).map(c=>`<button class="card" style="width:100%;text-align:left" onclick="sq='';$('#qs').value='';tab='mk';mc=${c.i};draw()"><b>${c.e} ${esc(c.n)}</b><small>${c.s} SKS</small></button>`))+sec('Tugas',t.map(item))+sec('Link',l.map(x=>`<div class="tk"><div><b>${esc(x.t)}</b><small>${ty[x.tp]||'Link'} · ${C[x.c]?C[x.c].e+' '+esc(C[x.c].n):esc(x.cn||'')}</small><a class="go" href="${esc(x.u)}" target="_blank" rel="noopener">Buka</a></div></div>`))+sec('Info',i.map(x=>`<div class="card"><small style="font-weight:600;color:var(--blue)">${esc(x.k)}</small><b>${esc(x.t)}</b>${x.x?`<div style="white-space:pre-line">${esc(x.x)}</div>`:''}</div>`));
return`<button class="chip2" onclick="sq='';$('#qs').value='';draw()">Hapus pencarian</button>`+(r||'<div class="emp">Tidak ada hasil untuk “'+esc(sq)+'”.</div>')}

// --- Notifikasi: pengingat deadline + pengumuman + materi baru ---
const ck=x=>'i'+x.k+'|'+x.t;
function notifs(){const a=[],n=td();
T.filter(t=>stat(t.id)!='d').forEach(t=>{const d=Math.round((D(t.dl)-n)/864e5);if(d<0||d>7)return;const lv=d<=1?1:d<=3?3:7;a.push({k:'dl:'+t.id+':'+lv,i:d<=1?'🔴':d<=3?'🟠':'🟡',x:'Tugas '+t.t+(d==0?' berakhir hari ini.':d==1?' akan berakhir besok.':' berakhir '+d+' hari lagi.'),o:d,to:{tab:'tgs',ts:'a'}})});
(I||[]).filter(x=>/^pengumuman/i.test(x.k)).forEach(x=>a.push({k:'an:'+ck(x),i:'📢',x:'Pengumuman baru: '+x.t,o:50,to:{tab:'kelas'}}));
L.filter(x=>x.tp=='M').forEach(x=>a.push({k:'md:'+x.id,i:'📚',x:'Materi baru ditambahkan: '+x.t+' ('+(C[x.c]?C[x.c].n:(x.cn||''))+')',o:60,to:{tab:'mk',mc:x.c}}));
EV.forEach(e=>a.push({k:e.k,i:'✅',x:e.x,o:80,to:{tab:'tgs',ts:'d'}}));
return a.sort((p,q)=>p.o-q.o)}
const unread=()=>notifs().filter(x=>!(NS||[]).includes(x.k)&&(NS||/^dl:/.test(x.k)));
function nBase(){if(NS!==null||(!T.length&&!(I||[]).length&&!L.length))return;NS=notifs().filter(x=>!/^dl:/.test(x.k)).map(x=>x.k);svn()}
function bell(){const n=unread().length,e=$('#bc');if(!e)return;e.textContent=n>9?'9+':String(n);e.style.display=n?'flex':'none';$('#bl').setAttribute('aria-label',n?'Notifikasi, '+n+' belum dibaca':'Notifikasi')}
let NL=[];
function openNotif(){const a=notifs(),un=unread().map(x=>x.k);NL=a;dlg('🔔 Notifikasi',a.length?a.map((x,i)=>`<button class="nt" style="display:block;width:100%;text-align:left" onclick="goN(${i})">${un.includes(x.k)?'<span class="dot" aria-label="Belum dibaca"></span>':''}${x.i} ${esc(x.x)}</button>`).join(''):'Belum ada notifikasi.',[{t:'Tutup',c:'cta'}]);NS=[...new Set([...(NS||[]),...a.map(x=>x.k)])];svn();bell()}
function goN(i){const t=NL[i]&&NL[i].to;$('#md').style.display='none';if(!t)return;tab=t.tab;sq='';$('#qs').value='';
if(t.tab=='mk'){mc=t.mc;mb=0}if(t.tab=='tgs'){tp=0;ts=t.ts||'a'}
draw()}

// --- Gambar & footer ---
function applyCfg(){document.title='TUGASKU - '+(CLS?CLS.code:'');$('#hk1').textContent=(CLS?CLS.program+' · '+CLS.campus:'');$('#hk2').textContent='TUGASKU';$('#hk3').textContent='Kelas '+(CLS?CLS.code:'')+' · '+(CLS?CLS.semester:'');
const heroFoto=SEED&&SEED.hero?SEED.hero:(CLS&&CLS.hero_photo_url?fotoUrl(CLS.hero_photo_url):'');
if(heroFoto){const im=$('#hf');im.style.display='';im.src=heroFoto}else heroGagal();
$('#fc1').textContent='© '+(CLS?CLS.owner:'')+'.';$('#fc2').textContent='TUGASKU · Kelas '+(CLS?CLS.code:'')+' · '+(CLS?CLS.program+' '+CLS.campus:'');$('#fv').textContent='Versi 2026.12.09-sb1 · Data: Supabase'}
function dm(on){document.documentElement.toggleAttribute('data-dark',on);$('#dm').textContent=on?'☀️':'🌙';$('#dm').setAttribute('aria-label',on?'Mode terang':'Mode gelap');try{localStorage.setItem('tk_dm',on?'1':'0')}catch(e){}}

// --- Render utama ---
const VIEWS={home,jdw:jdwList,tgs,mk,kal,kelas};
function draw(k){IM=[];$('#v').className=(tab=='home'&&!sq.trim())?'wide':'';document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t==tab));$('#v').innerHTML=sq.trim()?searchView():(er?'<div class="card ex">Gagal memuat data terbaru dari Supabase. Menampilkan data terakhir yang tersimpan di perangkat ini.</div>':'')+(VIEWS[tab]||home)();if(!k)window.scrollTo(0,tab=='home'?0:200);bell()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;fl='';mc=-1;mhsQ='';sq='';$('#qs').value='';draw()});

// --- Muat data dari Supabase ---
async function load(){
  // Supabase belum dikonfigurasi: pesan ramah, bukan halaman kosong.
  if(!TERKONFIGURASI){$('#v').innerHTML=`<div class="card"><b>Situs belum tersambung ke Supabase</b><small>Isi URL dan kunci anon di <b>supabase-config.js</b> (SUPABASE_URL dan SUPABASE_ANON_KEY), lalu muat ulang halaman ini.</small></div>`;return}
  if(!sb){$('#v').innerHTML=`<div class="card ex"><b>Pustaka Supabase gagal dimuat</b><small>Periksa koneksi internet, lalu muat ulang halaman.</small><button class="cta" style="margin-top:10px" onclick="location.reload()">Muat ulang</button></div>`;return}
  try{
    // Satu kelas: classes WHERE code = '01IKOK005'.
    const{data:cls,error:e0}=await sb.from('classes').select('id,code,name,program,campus,semester,owner,hero_photo_url,is_public').eq('code','01IKOK005').maybeSingle();
    if(e0)throw e0;
    if(!cls){$('#v').innerHTML=`<div class="card ex"><b>Kelas 01IKOK005 belum ada di Supabase</b><small>Jalankan seed.sql di proyek Supabase, lalu muat ulang halaman ini.</small><button class="cta" style="margin-top:10px" onclick="location.reload()">Muat ulang</button></div>`;return}
    CLS=cls;const cid=cls.id;
    // Semua tabel lain WHERE class_id = id kelas itu.
    // academic_calendar dibaca tanpa filter class (class_id NULL = semua kelas).
    // Kolom disebut eksplisit — TIDAK ada SELECT * dan TIDAK ada kolom whatsapp.
    const[cr,st,of,le,ta,ma,wk,ac,an,ka,ph,po,ko,at]=await Promise.all([
      sb.from('courses').select('id,name,sks,group_no,emoji,sort_order').eq('class_id',cid).order('sort_order'),
      sb.from('students').select('id,name,sort_order').eq('class_id',cid).order('sort_order'),
      sb.from('officers').select('id,role,name,color,sort_order').eq('class_id',cid).order('sort_order'),
      sb.from('lecturers').select('id,course_id,course_name,name,day_time,room').eq('class_id',cid),
      sb.from('tasks').select('id,course_id,course_name,kind,meeting,title,deadline,note,sort_order').eq('class_id',cid).order('sort_order'),
      sb.from('materials').select('id,course_id,course_name,kind,title,url,deadline,note').eq('class_id',cid),
      sb.from('weeks').select('id,week_label,face_date,online_start,slots,exam').eq('class_id',cid).order('face_date'),
      sb.from('academic_calendar').select('id,start_date,end_date,category,title').order('start_date'),
      sb.from('announcements').select('id,category,title,body,image_url,published_at').eq('class_id',cid).order('published_at',{ascending:false}),
      sb.from('cash_entries').select('id,entry_date,name,amount,direction,note').eq('class_id',cid).order('entry_date'),
      sb.from('photos').select('id,slot,storage_path,caption,sort_order').eq('class_id',cid).order('sort_order'),
      sb.from('posts').select('id,author_name,body,image_path,created_at').eq('class_id',cid).order('created_at',{ascending:false}).limit(50),
      sb.from('comments').select('id,post_id,author_name,body,created_at').eq('class_id',cid).order('created_at'),
      sb.from('attendance').select('id,att_date,student_name,status').eq('class_id',cid).order('att_date',{ascending:false})
    ]);
    const buruk=[cr,st,of,le,ta,ma,wk,ac,an,ka,ph,po,ko,at].find(r=>r.error);
    if(buruk)throw buruk.error;

    C=(cr.data||[]).map((a,i)=>({i:i,id:a.id,n:samakanMatkul(a.name),s:a.sks,k:a.group_no,e:a.emoji||'📚'}));
    courseById={};C.forEach(c=>courseById[c.id]=c.i);
    // Cocokkan matkul: utamakan course_id, jatuh ke course_name.
    // Tugas yang matkulnya tidak dikenal TETAP ditampilkan (perbaikan audit K1) —
    // tidak lagi dibuang diam-diam seperti situs lama.
    const idxCourse=(cid2,cn)=>{if(cid2&&courseById[cid2]!==undefined)return courseById[cid2];const n=samakanMatkul(cn||'');const j=C.findIndex(c=>c.n.toLowerCase()===(n||'').toLowerCase());return j};
    MHS=(st.data||[]).map(r=>r.name);
    ORG={k:'Pengurus',t:'Pengurus kelas '+CLS.code,o:(of.data||[]).map(r=>({r:r.role,n:r.name,c:r.color||'#2F6FED'}))};
    DS=(le.data||[]).map(r=>({c:idxCourse(r.course_id,r.course_name),d:r.name,j:r.day_time,r:r.room})).filter(x=>x.c>=0);
    T=(ta.data||[]).filter(r=>r.title&&r.deadline).map(r=>({id:r.id,c:idxCourse(r.course_id,r.course_name),cn:samakanMatkul(r.course_name),j:/^t/i.test(r.kind||'')?'T':'M',p:r.meeting||'',t:r.title,dl:r.deadline,cat:r.note||''}));
    const tpMap=k=>/^k/i.test(k||'')?'K':/^m/i.test(k||'')?'M':/^a/i.test(k||'')?'A':null;
    L=(ma.data||[]).filter(r=>r.title&&r.url&&tpMap(r.kind)).map(r=>({id:r.id,tp:tpMap(r.kind),c:idxCourse(r.course_id,r.course_name),cn:samakanMatkul(r.course_name),t:r.title,u:r.url,dl:r.deadline||'',cat:r.note||''}));
    W=(wk.data||[]).map(r=>({label:r.week_label,face:r.face_date,online:r.online_start,slots:Array.isArray(r.slots)?r.slots:null,exam:r.exam||null}));
    AK=(ac.data||[]).map(r=>[r.start_date,r.end_date||'',r.category,r.title]);
    I=(an.data||[]).filter(r=>r.title).map(r=>({k:r.category||'Info',t:r.title,x:r.body||'',img:r.image_url||'',pub:r.published_at}));
    KS=(ka.data||[]).map(r=>({dt:r.entry_date,k:r.name,i:r.direction=='masuk'?r.amount:0,o:r.direction=='keluar'?r.amount:0}));
    // Foto: slot 'hero' untuk hero, slot 'galeri-*' untuk galeri.
    const phRows=ph.data||[];
    const heroRow=phRows.find(r=>r.slot=='hero');
    const galRows=phRows.filter(r=>/^galeri/.test(r.slot));
    SEED={k:'Galeri',t:'Foto kelas '+CLS.code,x:'Kenangan bersama teman-teman kelas.',hero:heroRow?fotoUrl(heroRow.storage_path):'',f:galRows.map(r=>{const u=fotoUrl(r.storage_path);return{s:u,b:u,cap:r.caption||''}})};
    // Postingan kelas (feed seperti sosmed), terbaru dulu.
    POSTS=(po.data||[]).map(r=>({id:r.id,n:r.author_name,x:r.body||'',img:r.image_path?fotoUrl(r.image_path):'',t:r.created_at}));
    // Komentar postingan + absensi (rekap publik, tanpa bukti).
    KOM=(ko.data||[]).map(r=>({id:r.id,p:r.post_id,n:r.author_name,x:r.body||'',t:r.created_at}));
    ABS=(at.data||[]).map(r=>({d:r.att_date,n:r.student_name,s:r.status}));

    // Hitung mundur UAS/UTS dari kalender akademik kategori 'u'.
    HM=AK.filter(e=>e[2]=='u'&&e[1]).map(e=>{const lbl=/uas/i.test(e[3])?'UAS':/uts/i.test(e[3])?'UTS':e[3];return[lbl,e[0],rngLbl(e[0],e[1])]});
    // Semester: mulai = tanggal kalender paling awal; selesai = akhir pekan UAS.
    if(AK.length){const mulai=AK.reduce((a,e)=>a<e[0]?a:e[0],AK[0][0]);const uas=AK.filter(e=>e[2]=='u').map(e=>e[1]||e[0]);const selesai=uas.length?uas.reduce((a,b)=>a>b?a:b):AK.reduce((a,e)=>a>(e[1]||e[0])?a:(e[1]||e[0]),AK[0][0]);SEM={mulai:mulai,selesai:selesai}}
    // Bulan kalender: dari bulan paling awal sampai paling akhir di data.
    if(AK.length){const bl=new Set();AK.forEach(e=>{const a=D(e[0]),b=D(e[1]||e[0]);let y=a.getFullYear(),m=a.getMonth();while(y<b.getFullYear()||(y==b.getFullYear()&&m<=b.getMonth())){bl.add(y+'-'+m);if(++m>11){m=0;y++}}});MS=[...bl].sort().map(s=>{const[a,b]=s.split('-');return[+a,+b]});const n=td(),ix=MS.findIndex(a=>a[0]==n.getFullYear()&&a[1]==n.getMonth());ki=ix<0?0:ix}

    er=0;applyCfg();draw();nBase();
  }catch(e){console.error(e);er=1;
    // Bila ada data tersimpan dari kunjungan sebelumnya, tampilkan itu + peringatan.
    // Di sini belum ada cache lokal, jadi tampilkan pesan error yang terbaca.
    $('#v').innerHTML=`<div class="card ex"><b>Gagal memuat data dari Supabase</b><small>${esc(e&&e.message?e.message:'Tidak bisa terhubung ke Supabase.')}</small><small>Periksa koneksi internet dan isi supabase-config.js, lalu coba lagi.</small><button class="cta" style="margin-top:10px" onclick="location.reload()">Muat ulang</button></div>`}
}

// --- Mode gelap: ikuti preferensi sistem saat pertama dibuka ---
{let s=null;try{s=localStorage.getItem('tk_dm')}catch(e){}dm(s===null?!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches):s==='1')}
load();
