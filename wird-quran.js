/* WIRD Quran reader — Quran text and recitation via AlQuran Cloud API. */
(()=>{'use strict';
const API='https://api.alquran.cloud/v1';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const saved=()=>{try{return JSON.parse(localStorage.getItem('wird_quran_state')||'{}')}catch{return{}}};
const persist=x=>localStorage.setItem('wird_quran_state',JSON.stringify(x));
let surahs=[],current=1,currentAyahs=[],mushafPages=[],mushafPageIndex=0,currentAyahIndex=0,audioMode='surah',mushafZoom=1,mushafWide=false,surahAudioBitrates={},ayahAudioBitrates={},reciterCatalog=[],quranHistoryActive=false,currentAyahTimings=[],timedAudioCache={},ayahAudioCache={},audioLoadSequence=0,ayahAdvancePending=false;
const RECITER_CATALOG_DATA=[
 {code:'muhammad-refaat',name:'محمد رفعت'},
 {code:'mahmoud-husary',name:'محمود خليل الحصري'},
 {code:'abdulbasit-abdulsamad',name:'عبد الباسط عبد الصمد'},
 {code:'muhammad-minshawi',name:'محمد صديق المنشاوي'},
 {code:'mustafa-ismail',name:'مصطفى إسماعيل'},
 {code:'mahmoud-banna',name:'محمود علي البنا'},
 {code:'muhammad-tablawi',name:'محمد محمود الطبلاوي'},
 {code:null,name:'عبد الفتاح الشعشاعي',unavailable:true},
 {code:'abdulrahman-sudais',name:'عبد الرحمن السديس'},
 {code:'maher-muaiqly',name:'ماهر المعيقلي'},
 {code:'saud-shuraim',name:'سعود الشريم'},
 {code:'saad-ghamdi',name:'سعد الغامدي'},
 {code:'mishary-alafasy',name:'مشاري راشد العفاسي'},
 {code:'ali-jaber',name:'علي عبد الله جابر'},
 {code:'yasser-dosari',name:'ياسر الدوسري'},
 {code:'nasser-qatami',name:'ناصر القطامي'}
];
function mount(){
 if(!window.__wirdQuranPopstate){window.__wirdQuranPopstate=true;window.addEventListener('popstate',()=>{const page=$('wird-quran-page');if(page&&!page.hidden){showHome(true);}});}
 // Remove an accidental escaped newline text node that was visible above the reader.
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const stray=[];while(walker.nextNode()){const value=walker.currentNode.nodeValue.trim();if(value==='\\n'||value==='\\\\n')stray.push(walker.currentNode)}stray.forEach(n=>n.remove());
 if($('wird-quran-page'))return;
 const main=$('main-content');if(!main)return;
 const page=document.createElement('section');page.id='wird-quran-page';page.className='app-page wird-quran-page';page.hidden=true;page.innerHTML=`
 <header class="wird-quran-head"><div><span class="wird-kicker">THE HOLY QURAN</span><h1>القرآن الكريم</h1><p>Read, listen, and continue your daily wird.</p></div><button type="button" id="wird-quran-back" class="wird-back">Back to Home</button></header>

 <div class="wird-quran-tools">
  <div class="wird-search-wrap"><input id="wird-surah-search" type="search" placeholder="Search surah name or number…" aria-label="Search surahs" autocomplete="off"><div id="wird-surah-suggestions" class="wird-surah-suggestions" hidden></div></div>
  <select id="wird-surah-select" aria-label="Choose Surah"><option value="">Choose Surah</option></select>
  <div class="wird-reciter-picker"><input id="wird-reciter-search" type="search" placeholder="ابحث عن قارئ…" aria-label="ابحث عن قارئ" autocomplete="off"><select id="wird-reciter" aria-label="اختيار القارئ"><option value="ar.alafasy">مشاري العفاسي</option></select><small id="wird-reciter-capability" class="wird-reciter-capability" aria-live="polite">تحميل قائمة القراء…</small></div>
 </div>
 <div class="wird-reader-toolbar"><span>مظهر المصحف</span><button type="button" id="wird-theme-toggle" aria-label="Change Mushaf background">تغيير الخلفية <b id="wird-theme-name">أسود</b></button></div>
 <section class="wird-mushaf" aria-label="Mushaf reading page"><div class="wird-mushaf-frame">
  <div class="wird-mushaf-top"><span>۞</span><span id="wird-mushaf-juz">القرآن الكريم</span><span>۞</span></div>
  <div class="wird-mushaf-zoom" aria-label="تكبير المصحف"><button type="button" id="wird-zoom-out" aria-label="تصغير">−</button><span id="wird-zoom-label">100%</span><button type="button" id="wird-zoom-in" aria-label="تكبير">+</button><button type="button" id="wird-mushaf-wide" aria-pressed="false" title="ملء الشاشة">⛶ تكبير</button><button type="button" id="wird-mushaf-exit" hidden aria-label="الخروج من ملء الشاشة">✕ خروج</button></div>
  <div class="wird-mushaf-surah" id="wird-current-title">اختر سورة</div>
  <p class="wird-mushaf-meta" id="wird-current-meta">المصحف الشريف</p>
  <div id="wird-verses" class="wird-verses"><p class="wird-empty">Choose a Surah to begin reading.</p></div>
  <div class="wird-mushaf-footer" dir="ltr"><button type="button" id="wird-page-next" aria-label="الصفحة التالية" title="الصفحة التالية" disabled>‹</button><span id="wird-page-number" dir="rtl">—</span><button type="button" id="wird-page-prev" aria-label="الصفحة السابقة" title="الصفحة السابقة" disabled>›</button></div>
 </div></section>
 <div class="wird-audio-bar" id="wird-audio-panel">
  <div class="wird-audio-head"><span class="wird-audio-icon">♫</span><div class="wird-audio-info"><span class="wird-kicker">NOW PLAYING</span><strong id="wird-audio-title">Choose a Surah to listen</strong><small id="wird-audio-status">اختر السورة والقارئ ثم ابدأ الاستماع</small></div></div>
  <div class="wird-player">
   <div class="wird-audio-modes" role="group" aria-label="Playback mode"><button type="button" id="wird-mode-ayah" aria-pressed="false">آية بآية</button><button type="button" id="wird-mode-surah" class="is-active" aria-pressed="true">السورة كاملة</button></div>
   <div class="wird-player-top"><button type="button" id="wird-audio-prev" aria-label="Previous Ayah" title="الآية السابقة">⏮</button><button type="button" id="wird-play-audio" class="wird-play-audio" aria-label="تشغيل"><span>▶</span></button><button type="button" id="wird-audio-next" aria-label="Next Ayah" title="الآية التالية">⏭</button><span class="wird-player-current" id="wird-audio-current">—</span></div>
   <div class="wird-player-seek"><span id="wird-audio-elapsed">0:00</span><input id="wird-audio-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Audio position"><span id="wird-audio-duration">0:00</span></div>
   <audio id="wird-audio" preload="none"></audio>
  </div>
 </div>
 <p class="wird-source-note">Quran text and recitation are loaded from AlQuran Cloud. Internet is required for first load; offline availability is not claimed in this web preview.</p>`;
 main.appendChild(page);
 const audioPanel=$('wird-audio-panel'),frame=page.querySelector('.wird-mushaf-frame');if(audioPanel&&frame)frame.parentNode.insertBefore(audioPanel,frame);
 const themeButton=$('wird-theme-toggle');if(themeButton){applyMushafTheme(saved().mushafTheme||'black');themeButton.addEventListener('click',cycleMushafTheme);}
 const home=document.querySelector('.app-page[data-app-page="home"]');
 if(home&&!$('wird-home-quran-link')){const entry=document.createElement('button');entry.id='wird-home-quran-link';entry.type='button';entry.className='wird-home-quran-link';entry.innerHTML='<span>۞</span><span><b>القرآن الكريم</b><small>Read and listen · افتح المصحف</small></span><span aria-hidden="true">→</span>';entry.addEventListener('click',()=>showQuran());($('prayer-times-grid')||home.lastElementChild).before(entry);}
 const menuLinks=document.querySelector('#side-menu .side-menu-links');
 if(menuLinks&&!$('wird-quran-menu-link')){const b=document.createElement('button');b.id='wird-quran-menu-link';b.type='button';b.className='side-menu-link';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5c3-1.5 6-1 8 1 2-2 5-2.5 8-1v14c-3-1.5-6-1-8 1-2-2-5-2.5-8-1z"/><path d="M12 5.5v14"/></svg><span>القرآن الكريم</span>';b.addEventListener('click',()=>{showQuran();const menu=document.getElementById('side-menu');menu?.classList.remove('is-open');if(menu){menu.inert=true;menu.setAttribute('aria-hidden','true');}const backdrop=document.getElementById('side-menu-backdrop');backdrop?.classList.remove('is-visible');backdrop?.setAttribute('hidden','');document.getElementById('side-menu-open')?.setAttribute('aria-expanded','false');});menuLinks.appendChild(b);}
 $('wird-quran-back').addEventListener('click',()=>showHome());
 $('wird-surah-search').addEventListener('input',renderSuggestions);$('wird-surah-search').addEventListener('keydown',handleSearchKeys);document.addEventListener('click',e=>{if(!e.target.closest('.wird-search-wrap'))$('wird-surah-suggestions').hidden=true;});
 $('wird-surah-select').addEventListener('change',e=>{if(e.target.value)loadSurah(Number(e.target.value));});
 $('wird-page-prev').addEventListener('click',()=>{if(mushafPageIndex>0){mushafPageIndex--;renderMushafPage('prev');}});
 $('wird-page-next').addEventListener('click',()=>{if(mushafPageIndex<mushafPages.length-1){mushafPageIndex++;renderMushafPage('next');}});
 $('wird-play-audio').addEventListener('click',()=>{const a=$('wird-audio');if(!a.paused){a.pause();return;}if(a.src){a.play().catch(()=>audioError());}else if(audioMode==='surah')playWholeSurah();else playAyah(currentAyahIndex);});
 $('wird-audio-prev').addEventListener('click',()=>{if(audioMode==='surah'){switchSurah(-1);return;}playAyah(Math.max(0,currentAyahIndex-1));});
 $('wird-audio-next').addEventListener('click',()=>{if(audioMode==='surah'){switchSurah(1);return;}playAyah(Math.min(currentAyahs.length-1,currentAyahIndex+1));});
 $('wird-mode-ayah').addEventListener('click',()=>setAudioMode('ayah'));
 $('wird-mode-surah').addEventListener('click',()=>setAudioMode('surah'));
 $('wird-zoom-in').addEventListener('click',()=>setMushafZoom(Math.min(1.45,mushafZoom+.1)));
 $('wird-zoom-out').addEventListener('click',()=>setMushafZoom(Math.max(.8,mushafZoom-.1)));
 $('wird-mushaf-wide').addEventListener('click',toggleMushafFullscreen);$('wird-mushaf-exit').addEventListener('click',exitMushafFullscreen);document.addEventListener('fullscreenchange',syncMushafFullscreen);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mushafWide)exitMushafFullscreen();});
 $('wird-audio-seek').addEventListener('input',e=>{const a=$('wird-audio');if(Number.isFinite(a.duration)&&a.duration>0)a.currentTime=(Number(e.target.value)/1000)*a.duration;});
 $('wird-audio').addEventListener('timeupdate',updateAudioProgress);
 $('wird-audio').addEventListener('loadedmetadata',updateAudioProgress);
 $('wird-audio').addEventListener('ended',()=>{if(audioMode==='ayah'&&currentAyahIndex<currentAyahs.length-1){playAyah(currentAyahIndex+1,true);return;}setPlayButton(false);$('wird-audio-status').textContent=audioMode==='surah'?'اكتملت السورة':'اكتملت الآيات';if('mediaSession'in navigator)navigator.mediaSession.playbackState='none';});
 $('wird-reciter').addEventListener('change',()=>{audioLoadSequence++;const a=$('wird-audio');a.pause();a.removeAttribute('src');a.load();$('wird-audio-title').textContent='تم تغيير القارئ';$('wird-audio-status').textContent='اضغط تشغيل لاستكمال التلاوة بالقارئ الجديد';setPlayButton(false);});$('wird-reciter-search').addEventListener('input',filterReciters);loadReciterEditions();
 $('wird-audio').addEventListener('play',()=>{setPlayButton(true);$('wird-audio-status').textContent='التلاوة تعمل الآن';if(audioMode==='ayah'){markPlayingAyah(currentAyahIndex);}else if(currentAyahTimings.length)syncTimedAyah();updateMediaSession();});
 $('wird-audio').addEventListener('pause',()=>{setPlayButton(false);if($('wird-audio').currentTime>0)$('wird-audio-status').textContent='متوقف مؤقتًا';if('mediaSession'in navigator)navigator.mediaSession.playbackState='paused';});
 $('wird-audio').addEventListener('error',audioError);

 const s=saved();if(s.surah)current=s.surah;
 fetchSurahs();
}
const mushafThemes=[{id:'black',label:'أسود'},{id:'midnight',label:'كحلي'},{id:'paper',label:'ورقي'}];
function applyMushafTheme(id){const theme=mushafThemes.find(t=>t.id===id)||mushafThemes[0];const page=$('wird-quran-page');if(page)page.dataset.mushafTheme=theme.id;const label=$('wird-theme-name');if(label)label.textContent=theme.label;const state=saved();state.mushafTheme=theme.id;persist(state);}
function cycleMushafTheme(){const currentId=$('wird-quran-page')?.dataset.mushafTheme||'black';const index=mushafThemes.findIndex(t=>t.id===currentId);applyMushafTheme(mushafThemes[(index+1)%mushafThemes.length].id);}
function showQuran(fromPop=false){document.title='Quran | WIRD';if(!fromPop&&!quranHistoryActive){history.pushState({wirdQuran:true},'','#quran');quranHistoryActive=true;}document.querySelectorAll('.app-page').forEach(p=>{p.hidden=p.id!=='wird-quran-page';p.setAttribute('aria-hidden',p.hidden?'true':'false')});document.querySelectorAll('.side-menu-link').forEach(b=>b.classList.toggle('is-active',b.id==='wird-quran-menu-link'));window.scrollTo({top:0,behavior:'auto'});}
function showHome(fromPop=false){document.title='WIRD — Your Daily Islamic Companion';const home=document.querySelector('.app-page[data-app-page="home"]');if(!home)return;if(mushafWide)exitMushafFullscreen();document.querySelectorAll('.app-page').forEach(p=>{p.hidden=p!==home;p.setAttribute('aria-hidden',p===home?'false':'true')});document.querySelectorAll('.side-menu-link').forEach(b=>b.classList.toggle('is-active',b.dataset.menuPage==='home'));quranHistoryActive=false;if(!fromPop&&location.hash==='#quran')history.back();window.scrollTo({top:0,behavior:'auto'});}
async function fetchSurahs(){
 const select=$('wird-surah-select');select.innerHTML='<option value="">Loading surahs…</option>';
 try{
  const r=await fetch(API+'/surah',{cache:'force-cache'});if(!r.ok)throw Error('HTTP '+r.status);
  const j=await r.json();if(j.code!==200||!Array.isArray(j.data))throw Error('Invalid API response');
  surahs=j.data;renderList();const s=saved();await loadSurah(s.surah||current,false);
 }catch(e){
  select.innerHTML='<option value="">Could not load surahs — retry</option>';
  $('wird-current-meta').textContent='Check your internet connection, then reopen the Quran.';
  console.error('WIRD Quran index:',e);
 }
}
function renderList(){
 const select=$('wird-surah-select'),previous=select.value;
 select.innerHTML='<option value="">Choose Surah</option>'+surahs.map(s=>'<option value="'+s.number+'">'+s.number+' · '+esc(s.englishName)+' — '+esc(s.name.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,''))+'</option>').join('');
 select.value=surahs.some(s=>String(s.number)===previous)?previous:(surahs.some(s=>s.number===current)?String(current):'');
}
function normalizeSurahSearch(value){return String(value||'').toLocaleLowerCase('ar').normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/[أإآٱ]/g,'ا').replace(/[ىي]/g,'ي').replace(/[^\p{L}\p{N}]+/gu,'');}
const surahSearchAliases={2:['baqarah','baqara','albaqarah','albaqara'],3:['imran','aalimran','alimran'],4:['nisa','annisa','an nisa'],5:['maidah','maida','almaidah'],6:['anam','alanam'],7:['araf','alaraf'],10:['yunus','younus'],11:['hud'],12:['yusuf','yousef'],18:['kahf','alkahf'],19:['maryam','mariam'],20:['taha','ta ha'],36:['yasin','yaseen'],55:['rahman','arrahman'],56:['waqiah','waqia'],67:['mulk','almulk'],78:['naba','annaba'],112:['ikhlas','ikhlas'],113:['falaq','alfalaq'],114:['nas','annas']};
function renderSuggestions(){
 const raw=$('wird-surah-search').value.trim(),q=normalizeSurahSearch(raw),box=$('wird-surah-suggestions');
 if(!q){box.hidden=true;box.innerHTML='';return;}
 const matches=surahs.filter(s=>{const fields=[s.englishName,s.englishNameTranslation,s.name,...(surahSearchAliases[s.number]||[])].map(normalizeSurahSearch);return String(s.number)===q||fields.some(value=>value.includes(q));}).slice(0,8);
 box.innerHTML=matches.length?matches.map(s=>'<button type="button" class="wird-suggestion" data-surah="'+s.number+'"><span class="wird-suggestion-num">'+s.number+'</span><span><b>'+esc(s.englishName)+'</b><small>'+esc(s.englishNameTranslation)+'</small></span><strong lang="ar" dir="rtl">'+esc(s.name.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,''))+'</strong></button>').join(''):'<p class="wird-no-suggestions">No matching surah</p>';
 box.hidden=false;
 box.querySelectorAll('[data-surah]').forEach(b=>b.addEventListener('click',()=>{const n=Number(b.dataset.surah);$('wird-surah-search').value='';box.hidden=true;box.innerHTML='';loadSurah(n);}));
}
function handleSearchKeys(e){
 if(e.key==='Escape'){$('wird-surah-suggestions').hidden=true;return;}
 if(e.key==='Enter'){const first=$('wird-surah-suggestions').querySelector('[data-surah]');if(first){e.preventDefault();first.click();}}
}
async function loadSurah(n){
 audioLoadSequence++;current=n;$('wird-surah-select').value=String(n);$('wird-surah-search').value='';$('wird-surah-suggestions').hidden=true;
 $('wird-current-title').textContent='جارٍ التحميل…';$('wird-verses').innerHTML='<p class="wird-loading">Loading Mushaf page…</p>';
 try{
  const r=await fetch(API+'/surah/'+n+'/quran-uthmani');if(!r.ok)throw Error('network');
  const j=await r.json();if(j.code!==200)throw Error('api');const s=j.data;
  $('wird-current-title').textContent=s.name.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'');
  $('wird-current-meta').textContent=s.englishName+' · '+s.numberOfAyahs+' آية';
  currentAyahs=s.ayahs||[];populateReciterOptions($('wird-reciter')?.value);const groups=new Map();
  currentAyahs.forEach(a=>{const p=a.page||1;if(!groups.has(p))groups.set(p,[]);groups.get(p).push(a);});
  mushafPages=[...groups.entries()].map(([page,ayahs])=>({page,ayahs}));mushafPageIndex=0;renderMushafPage();
  const state=saved();state.surah=n;persist(state);
  $('wird-audio-title').textContent=s.englishName+' · '+$('wird-reciter').selectedOptions[0].textContent;$('wird-audio-status').textContent='جاهز للتشغيل';
  currentAyahIndex=0;currentAyahTimings=[];setAudioMode('surah');const audio=$('wird-audio');audio.pause();audio.removeAttribute('src');audio.load();$('wird-play-audio').innerHTML='<span>▶</span>';$('wird-audio-current').textContent='اضغط على آية أو تشغيل';$('wird-audio-seek').value='0';$('wird-audio-elapsed').textContent='0:00';$('wird-audio-duration').textContent='0:00';
 }catch{$('wird-verses').innerHTML='<p class="wird-empty">Unable to load this Surah. Please retry when online.</p>'}
}
function getAyahBookmarks(){const state=saved();return new Set(Array.isArray(state.ayahBookmarks)?state.ayahBookmarks:[]);}
function toggleAyahBookmark(index){const ayah=currentAyahs[index];if(!ayah)return;const key=current+':'+ayah.numberInSurah,marks=getAyahBookmarks();if(marks.has(key))marks.delete(key);else marks.add(key);const state=saved();state.ayahBookmarks=[...marks];persist(state);renderMushafPage();}
function renderMushafPage(direction='none'){
 const frame=document.querySelector('#wird-quran-page .wird-mushaf-frame');if(frame&&direction!=='none'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){frame.classList.remove('wird-page-turn-next','wird-page-turn-prev');void frame.offsetWidth;frame.classList.add(direction==='next'?'wird-page-turn-next':'wird-page-turn-prev');window.setTimeout(()=>frame.classList.remove('wird-page-turn-next','wird-page-turn-prev'),190);}
 const page=mushafPages[mushafPageIndex];if(!page)return;const marks=getAyahBookmarks();
 $('wird-verses').innerHTML=page.ayahs.map(a=>{const i=currentAyahs.indexOf(a),marked=marks.has(current+':'+a.numberInSurah),audio=$('wird-audio'),active=i===currentAyahIndex&&audio&&!audio.paused&&(audioMode==='ayah'||currentAyahTimings.length>0);return '<span class="wird-ayah-wrap'+(marked?' is-bookmarked':'')+'"><span class="wird-ayah-text'+(active?' is-playing':'')+'" data-ayah-index="'+i+'" role="button" tabindex="0" lang="ar" dir="rtl" aria-label="تشغيل الآية '+a.numberInSurah+'">'+esc(a.text)+' <span class="wird-ayah-num">'+a.numberInSurah+'</span></span><button type="button" class="wird-ayah-bookmark" data-bookmark-index="'+i+'" aria-label="'+(marked?'إزالة علامة الآية ':'حفظ علامة الآية ')+a.numberInSurah+'" aria-pressed="'+marked+'" title="'+(marked?'إزالة العلامة':'حفظ الآية')+'">'+(marked?'★':'☆')+'</button></span>';}).join('');
 $('wird-verses').querySelectorAll('[data-ayah-index]').forEach(b=>{b.addEventListener('click',()=>playAyah(Number(b.dataset.ayahIndex)));b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();playAyah(Number(b.dataset.ayahIndex));}});});
 $('wird-verses').querySelectorAll('[data-bookmark-index]').forEach(b=>b.addEventListener('click',()=>toggleAyahBookmark(Number(b.dataset.bookmarkIndex))));
 $('wird-page-number').textContent='صفحة '+page.page+' · '+(mushafPageIndex+1)+' / '+mushafPages.length;$('wird-mushaf-juz').textContent='الجزء '+(page.ayahs[0]?.juz||'—');$('wird-page-prev').disabled=mushafPageIndex===0;$('wird-page-next').disabled=mushafPageIndex===mushafPages.length-1;if(mushafWide)requestAnimationFrame(fitMushafPage);
}
function setPlayButton(playing){const b=$('wird-play-audio');if(!b)return;b.innerHTML=playing?'<span class="pause-mark" aria-hidden="true"></span>':'<span class="play-mark" aria-hidden="true"></span>';b.classList.toggle('is-playing',playing);b.setAttribute('aria-label',playing?'إيقاف مؤقت':'تشغيل');b.title=playing?'إيقاف مؤقت':'تشغيل';}
function setAudioMode(mode){if(mode===audioMode)return;audioMode=mode;currentAyahTimings=[];audioLoadSequence++;const a=$('wird-audio');a.pause();a.removeAttribute('src');a.load();$('wird-mode-ayah').classList.toggle('is-active',mode==='ayah');$('wird-mode-surah').classList.toggle('is-active',mode==='surah');$('wird-mode-ayah').setAttribute('aria-pressed',String(mode==='ayah'));$('wird-mode-surah').setAttribute('aria-pressed',String(mode==='surah'));$('wird-audio-prev').title=mode==='surah'?'السورة السابقة':'الآية السابقة';$('wird-audio-next').title=mode==='surah'?'السورة التالية':'الآية التالية';$('wird-audio-current').textContent=mode==='surah'?'السورة كاملة':'الآية '+(currentAyahIndex+1)+' من '+currentAyahs.length;populateReciterOptions($('wird-reciter').value);setPlayButton(false);$('wird-audio-status').textContent=mode==='surah'?'اختار قارئًا لتشغيل السورة كاملة':'اختار قارئًا يدعم التلاوة آية بآية';}
function syncMushafFullscreen(){const page=$('wird-quran-page');if(!page)return;mushafWide=!!(document.fullscreenElement===page||page.classList.contains('wird-mushaf-wide')&&!document.fullscreenElement);page.classList.toggle('wird-mushaf-wide',mushafWide);const b=$('wird-mushaf-wide'),x=$('wird-mushaf-exit');if(b){b.setAttribute('aria-pressed',String(mushafWide));b.textContent=mushafWide?'⛶ عرض عادي':'⛶ تكبير';b.title=mushafWide?'عرض عادي':'ملء الشاشة';}if(x)x.hidden=!mushafWide;if(mushafWide)requestAnimationFrame(fitMushafPage);}
async function toggleMushafFullscreen(){const page=$('wird-quran-page');if(!page)return;if(mushafWide){exitMushafFullscreen();return;}mushafWide=true;page.classList.add('wird-mushaf-wide');syncMushafFullscreen();try{if(page.requestFullscreen)await page.requestFullscreen();}catch(e){/* fixed viewport fallback */}requestAnimationFrame(fitMushafPage);}
async function exitMushafFullscreen(){const page=$('wird-quran-page');if(document.fullscreenElement===page){try{await document.exitFullscreen();}catch(e){}}mushafWide=false;page?.classList.remove('wird-mushaf-wide');syncMushafFullscreen();}
function setMushafZoom(value){mushafZoom=value;const frame=document.querySelector('#wird-quran-page .wird-mushaf-frame');if(frame)frame.style.setProperty('--mushaf-zoom',String(value));$('wird-zoom-label').textContent=Math.round(value*100)+'%';if(mushafWide)fitMushafPage();}
function fitMushafPage(){const verses=$('wird-verses');if(!verses||!mushafWide)return;const baseSize=25*mushafZoom;verses.style.setProperty('--mushaf-font-size',baseSize+'px');verses.style.setProperty('--mushaf-line-height','1.8');let size=baseSize;for(let n=0;n<8&&verses.scrollHeight>verses.clientHeight+2;n++){size*=.94;verses.style.setProperty('--mushaf-font-size',size+'px');verses.style.setProperty('--mushaf-line-height','1.72');}}
function normalizeReciterLabel(value){
 return String(value||'').toLocaleLowerCase('ar').normalize('NFD')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/[ىي]/g,'ي')
  .replace(/[^\p{L}\p{N}]+/gu,'');
}
async function resolveTimedChapter(){
 const selectedId=$('wird-reciter').value,key=selectedId+'|'+current;
 if(timedAudioCache[key])return timedAudioCache[key];
 const selected=reciterCatalog.find(row=>row.id===selectedId);
 if(!selected||selected.unavailable||!selected.surahs?.includes(current))throw Error('هذه التلاوة لا تحتوي على توقيت لهذه السورة');
 const code=selected.id;
 const audioRes=await fetch('https://api.mp3quran.net/v4/recitations/'+encodeURIComponent(code)+'/surahs/'+current,{cache:'force-cache'});
 if(!audioRes.ok)throw Error('ملف السورة غير متاح لهذه التلاوة');
 const audioPayload=await audioRes.json(),audioData=audioPayload.data||audioPayload;
 const audioUrl=audioData.files?.original?.url||audioData.audio?.files?.original?.url;
 if(!audioUrl)throw Error('رابط الصوت غير متاح');
 const timingRes=await fetch('https://api.mp3quran.net/v4/recitations/'+encodeURIComponent(code)+'/surahs/'+current+'/ayah-timings',{cache:'force-cache'});
 if(!timingRes.ok)throw Error('توقيت الآيات غير متاح');
 const timingPayload=await timingRes.json(),timingData=timingPayload.data||timingPayload;
 const rawRows=timingData?.ayahs||timingData?.timings||timingData?.rows||[];
 let rows=rawRows.map(row=>Array.isArray(row)?row:(row&&typeof row==='object'?[row.ayah??row.number,row.start_ms??row.start,row.end_ms??row.end]:[]))
  .filter(row=>row.length>=3&&Number.isFinite(Number(row[0]))&&Number.isFinite(Number(row[1]))&&Number.isFinite(Number(row[2]))&&Number(row[0])>=0&&Number(row[2])>Number(row[1]))
  .map(row=>row.map(Number)).sort((a,b)=>a[1]-b[1]);
 if(!rows.length)throw Error('لا توجد بيانات توقيت صالحة');
 const zeroBased=rows.some(row=>row[0]===0);
 if(!zeroBased)rows=rows.map(row=>[row[0]-1,row[1],row[2]]);
 rows=rows.filter(row=>row[0]>=0&&row[0]<currentAyahs.length);
 if(rows.length!==currentAyahs.length)throw Error('بيانات توقيت الآيات غير مكتملة لهذه السورة');
 const result={audioUrl,rows,recitationCode:code};timedAudioCache[key]=result;return result;
}
async function playWholeSurah(){
 if(!currentAyahs.length)return;
 const a=$('wird-audio'),surah=surahs.find(s=>s.number===current);
 currentAyahTimings=[];currentAyahIndex=0;ayahAdvancePending=false;
 $('wird-audio-title').textContent=(surah?.englishName||'Surah')+' · '+$('wird-reciter').selectedOptions[0].textContent;
 $('wird-audio-current').textContent='السورة كاملة';$('wird-audio-status').textContent='جارٍ تجهيز التلاوة المتزامنة…';setPlayButton(false);
 try{
  const timed=await resolveTimedChapter();currentAyahTimings=timed.rows;
  if(a.src!==timed.audioUrl){a.pause();a.src=timed.audioUrl;a.load();}
  await a.play();setPlayButton(true);$('wird-audio-status').textContent='تلاوة كاملة مع تتبّع الآيات';updateMediaSession();syncTimedAyah();
 }catch(error){
  currentAyahTimings=[];setPlayButton(false);
  $('wird-audio-status').textContent='لم يتم تشغيل الصوت لأن تتبّع الآيات غير متاح لهذه التلاوة أو السورة.';
  console.warn('WIRD timed recitation:',error);
 }
}
async function switchSurah(delta){const wasPlaying=!$('wird-audio').paused;const target=Math.max(1,Math.min(114,current+delta));if(target===current)return;await loadSurah(target);if(current===target&&wasPlaying)playWholeSurah();}
function formatTime(value){if(!Number.isFinite(value)||value<0)return '0:00';const m=Math.floor(value/60),s=Math.floor(value%60);return m+':'+String(s).padStart(2,'0');}
function updateAudioProgress(){
 const a=$('wird-audio'),seek=$('wird-audio-seek');if(!a||!seek)return;
 const duration=Number.isFinite(a.duration)?a.duration:0;
 $('wird-audio-elapsed').textContent=formatTime(a.currentTime);
 $('wird-audio-duration').textContent=formatTime(duration);
 seek.value=duration?String(Math.round(a.currentTime/duration*1000)):'0';
 if(currentAyahTimings.length){
  syncTimedAyah();
  if(audioMode==='ayah'){
   const activeRow=currentAyahTimings.find(row=>row[0]===currentAyahIndex);
   if(activeRow&&a.currentTime*1000>=activeRow[2]-25&&!ayahAdvancePending){
    if(currentAyahIndex<currentAyahs.length-1){ayahAdvancePending=true;playAyah(currentAyahIndex+1,true);}
    else{a.pause();setPlayButton(false);$('wird-audio-status').textContent='اكتملت السورة';}
   }
  }
 }
}
function syncTimedAyah(){
 const a=$('wird-audio'),time=a.currentTime*1000,rows=currentAyahTimings;
 if(!rows.length||!Number.isFinite(time))return;
 let lo=0,hi=rows.length-1,found=-1;
 while(lo<=hi){
  const mid=(lo+hi)>>1,row=rows[mid];
  if(time<row[1])hi=mid-1;
  else if(time>=row[2])lo=mid+1;
  else{found=mid;break;}
 }
 if(found<0){
  document.querySelectorAll('.wird-ayah-text.is-playing').forEach(el=>el.classList.remove('is-playing'));
  return;
 }
 const nextIndex=Number(rows[found][0]);
 if(!Number.isInteger(nextIndex)||nextIndex<0||nextIndex>=currentAyahs.length)return;
 const pageIndex=mushafPages.findIndex(p=>p.ayahs.includes(currentAyahs[nextIndex]));
 currentAyahIndex=nextIndex;
 if(pageIndex>=0&&pageIndex!==mushafPageIndex){
  mushafPageIndex=pageIndex;
  renderMushafPage();
 }else{
  // Re-apply the mark even when the index is unchanged; the first ayah
  // otherwise stays unmarked because it is already the initial index (0).
  markPlayingAyah(nextIndex);
 }
}
function audioError(){
 $('wird-audio-title').textContent=audioMode==='surah'?'تعذر تحميل ملف السورة كاملة':'تعذر تحميل الآية الصوتية';
 $('wird-audio-status').textContent='جرّب قارئًا آخر أو تحقق من اتصال الإنترنت';
 setPlayButton(false);
}
async function getAyahAudioUrl(surahNumber,reciter,ayahNumber){
 const timed=await resolveTimedChapter();
 const row=timed.rows.find(item=>item[0]===ayahNumber-1);
 if(!row)throw Error('توقيت الآية غير متاح');
 return {url:timed.audioUrl,start:row[1]/1000,end:row[2]/1000,rows:timed.rows};
}
function markPlayingAyah(index){
 const target=Number(index);if(!Number.isInteger(target)||target<0||target>=currentAyahs.length)return;
 currentAyahIndex=target;
 document.querySelectorAll('.wird-ayah-text.is-playing').forEach(el=>el.classList.remove('is-playing'));
 const active=document.querySelector('.wird-ayah-text[data-ayah-index="'+target+'"]');
 if(active){active.classList.add('is-playing');active.setAttribute('aria-current','true');}
 $('wird-audio-current').textContent='الآية '+currentAyahs[target].numberInSurah+' من '+currentAyahs.length;
}
async function playAyah(index,keepMode=false){
 if(!currentAyahs.length)return;
 if(!keepMode)ayahAdvancePending=false;
 if(!keepMode&&audioMode!=='ayah')setAudioMode('ayah');
 const requestId=++audioLoadSequence;
 currentAyahIndex=Math.max(0,Math.min(index,currentAyahs.length-1));
 const ayah=currentAyahs[currentAyahIndex],reciter=$('wird-reciter').value,a=$('wird-audio'),surahNumber=current;
 const pageIndex=mushafPages.findIndex(p=>p.ayahs.includes(ayah));if(pageIndex>=0&&pageIndex!==mushafPageIndex){mushafPageIndex=pageIndex;renderMushafPage();}
 const surah=surahs.find(s=>s.number===current);
 $('wird-audio-title').textContent=(surah?.englishName||'Surah')+' · '+$('wird-reciter').selectedOptions[0].textContent;
 $('wird-audio-current').textContent='الآية '+ayah.numberInSurah+' من '+currentAyahs.length;
 $('wird-audio-status').textContent='جارٍ تحميل التلاوة المتزامنة…';
 document.querySelectorAll('.wird-ayah-text.is-playing').forEach(el=>el.classList.remove('is-playing'));
 try{
  const timed=await getAyahAudioUrl(surahNumber,reciter,ayah.numberInSurah);
  if(requestId!==audioLoadSequence||current!==surahNumber||$('wird-reciter').value!==reciter)return;
  currentAyahTimings=timed.rows;
  if(a.src!==timed.url){
   a.pause();a.src=timed.url;a.load();
   await new Promise((resolve,reject)=>{
    const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(Error('audio load failed'));};
    const cleanup=()=>{a.removeEventListener('loadedmetadata',done);a.removeEventListener('error',fail);};
    a.addEventListener('loadedmetadata',done,{once:true});a.addEventListener('error',fail,{once:true});
   });
  }
  if(requestId!==audioLoadSequence)return;
  a.currentTime=Math.max(0,timed.start);
  await a.play();
  if(requestId===audioLoadSequence){ayahAdvancePending=false;setPlayButton(true);markPlayingAyah(currentAyahIndex);$('wird-audio-status').textContent='التلاوة تعمل مع تتبّع الآيات';updateMediaSession();}
 }catch(error){if(requestId===audioLoadSequence){ayahAdvancePending=false;console.warn('WIRD ayah audio:',error);audioError();}}
}
function filterReciters(){
 const select=$('wird-reciter'),search=$('wird-reciter-search');
 if(!select)return;
 const query=String(search?.value||'').trim().toLocaleLowerCase('ar');
 const previous=select.value;
 const rows=reciterCatalog.filter(row=>!query||row.name.toLocaleLowerCase('ar').includes(query));
 select.innerHTML=rows.map(row=>{
  const unavailable=!!row.unavailable||!row.surahs?.includes(current);
  return '<option value="'+esc(row.id)+'" '+(unavailable?'disabled':'')+'>'+esc(row.name)+'</option>';
 }).join('')||'<option value="">لا توجد نتائج مطابقة</option>';
 if(rows.some(row=>row.id===previous))select.value=previous;
 else{
  const first=rows.find(row=>!row.unavailable&&row.surahs?.includes(current));
  if(first)select.value=first.id;
 }
}
function populateReciterOptions(preferred){
 const select=$('wird-reciter');if(!select)return;
 const rows=reciterCatalog;
 select.innerHTML=rows.map(row=>{
  const unavailable=!!row.unavailable||!row.surahs?.includes(current);
  return '<option value="'+esc(row.id)+'" '+(unavailable?'disabled':'')+'>'+esc(row.name)+'</option>';
 }).join('');
 const target=rows.some(row=>row.id===preferred&&!row.unavailable&&row.surahs?.includes(current))?preferred:
  (rows.some(row=>row.id==='mishary-alafasy/r1'&&!row.unavailable&&row.surahs?.includes(current))?'mishary-alafasy/r1':
  rows.find(row=>!row.unavailable&&row.surahs?.includes(current))?.id);
 if(target)select.value=target;
 const available=rows.filter(row=>!row.unavailable&&row.surahs?.includes(current)).length;
 const note=$('wird-reciter-capability');
 if(note)note.textContent=available+' تلاوة متاحة بتتبّع الآيات لهذه السورة';
 filterReciters();
}
async function loadReciterEditions(){
 const select=$('wird-reciter');
 if(select){select.disabled=true;select.innerHTML='<option value="">جارٍ تحميل القراء…</option>';}
 const previous=select?.value;
 try{
  // One catalogue request only. The API already returns the exact timed-surah coverage.
  const response=await fetch('https://api.mp3quran.net/v4/recitations?has=ayah_timings&all=true',{cache:'no-store'});
  if(!response.ok)throw Error('recitation catalogue '+response.status);
  const payload=await response.json();
  const all=Array.isArray(payload.data)?payload.data:[];
  const byReciter=new Map();
  for(const item of all){
   const reciterCode=item.reciter?.code;
   if(!reciterCode||!item.code||item.has_ayah_timings!==true)continue;
   if(!(item.riwayahs||[]).some(riwayah=>riwayah.code==='hafs_an_asim'))continue;
   const wanted=RECITER_CATALOG_DATA.find(entry=>entry.code===reciterCode);
   if(!wanted)continue;
   const coverage=Array.isArray(item.coverage?.surahs)?item.coverage.surahs.map(Number):[];
   const style={murattal:'مرتل',mujawwad:'مجود',muallim:'معلّم',archival:'أرشيفي',featured:'مختار'}[item.style]||'تلاوة';
   const rows=byReciter.get(reciterCode)||[];
   rows.push({id:item.code,name:wanted.name+' — '+style+' ('+coverage.length+'/114)',surahs:coverage,reciterCode,style});
   byReciter.set(reciterCode,rows);
  }
  reciterCatalog=[];
  for(const wanted of RECITER_CATALOG_DATA){
   const editions=wanted.code?(byReciter.get(wanted.code)||[]):[];
   if(editions.length)reciterCatalog.push(...editions);
   else reciterCatalog.push({id:'unavailable:'+wanted.name,name:wanted.name+' — لا توجد تلاوة حفص بتوقيت الآيات',unavailable:true,surahs:[]});
  }
  if(!reciterCatalog.length)throw Error('لم يتم العثور على تسجيلات بتوقيت الآيات');
  populateReciterOptions(previous||'mishary-alafasy/r1');
  if(select)select.disabled=false;
 }catch(error){
  console.error('WIRD reciter catalogue:',error);
  reciterCatalog=RECITER_CATALOG_DATA.map(wanted=>({id:'unavailable:'+wanted.name,name:wanted.name+' — تعذّر تحميل بيانات التوقيت',unavailable:true,surahs:[]}));
  if(select){select.innerHTML='<option value="">تعذّر تحميل القراء — أعد تحميل الصفحة</option>';select.disabled=true;}
  const note=$('wird-reciter-capability');
  if(note)note.textContent='تعذّر تحميل قائمة القراء. تحقق من الاتصال وأعد تحميل الصفحة.';
 }
}
function updateMediaSession(){
 if(!('mediaSession'in navigator))return;
 const title=$('wird-current-title')?.textContent||'القرآن الكريم',reciter=$('wird-reciter')?.selectedOptions[0]?.textContent||'';
 try{navigator.mediaSession.metadata=new MediaMetadata({title,artist:reciter,album:'القرآن الكريم'});}catch(e){}
 navigator.mediaSession.playbackState='playing';
 try{
  navigator.mediaSession.setActionHandler('play',()=> $('wird-audio').play());
  navigator.mediaSession.setActionHandler('pause',()=> $('wird-audio').pause());
  navigator.mediaSession.setActionHandler('previoustrack',()=>{if(audioMode==='surah')switchSurah(-1);else playAyah(Math.max(0,currentAyahIndex-1));});
  navigator.mediaSession.setActionHandler('nexttrack',()=>{if(audioMode==='surah')switchSurah(1);else if(currentAyahIndex<currentAyahs.length-1)playAyah(currentAyahIndex+1);});
 }catch(e){}
}
document.addEventListener('prayer-times-pages-built',mount,{once:true});if(document.getElementById('main-content')?.dataset.pagesBuilt==='true')mount();
})();