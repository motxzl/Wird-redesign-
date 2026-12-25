/* PrayerTimes companion tools — polished, private, local-first. */
(() => {
  'use strict';
  const LOG_KEY='pt_salah_log_v2', TASBIH_KEY='pt_tasbih_v2';
  const $=id=>document.getElementById(id);
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
  const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const prayers=[['Fajr','الفجر','sunrise'],['Dhuhr','الظهر','sun'],['Asr','العصر','cloud-sun'],['Maghrib','المغرب','sunset'],['Isha','العشاء','moon']];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dayLabel=d=>d.toLocaleDateString(undefined,{weekday:'short'});
  function celebrate(kind){
    if(localStorage.getItem('pt_completion-celebration')==='false')return;
    const el=document.createElement('div');
    el.className='pt-celebration pt-celebration-'+kind;
    el.setAttribute('aria-hidden','true');
    el.innerHTML='<span>✦</span><i>✧</i><b>✦</b>';
    document.body.appendChild(el);
    window.setTimeout(()=>el.remove(),760);
  }
  function tracker(){
    const root=$('tracker-tools');if(!root||root.dataset.ready)return;root.dataset.ready='1';
    let log=read(LOG_KEY,read('pt_salah_log_v1',{}));const today=dateKey();log[today] ||= {};
    const count=k=>prayers.filter(([p])=>!!log[k]?.[p]).length;
    const streak=()=>{let n=0,d=new Date();if(count(dateKey(d))!==5)d.setDate(d.getDate()-1);for(let i=0;i<370;i++){if(count(dateKey(d))!==5)break;n++;d.setDate(d.getDate()-1)}return n};
    const week=()=>Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {key:dateKey(d),label:dayLabel(d),value:count(dateKey(d)),today:dateKey(d)===today}});
    const render=()=>{
      const done=count(today),pct=Math.round(done/5*100),days=week();
      root.innerHTML=`<div class="tracker-overview">
        <div class="tracker-score"><span class="tracker-eyebrow">TODAY'S PROGRESS</span><strong>${done}<small>/5</small></strong><div class="tracker-meter"><i style="width:${pct}%"></i></div><span class="tracker-caption">${pct===100?'All five prayers recorded. Well done.':done===0?'A fresh day is ready for you.':`${5-done} prayers left to record today`}</span></div>
        <div class="tracker-streak"><span class="tracker-eyebrow">FULL-DAY STREAK</span><strong>${streak()} <small>days</small></strong><span class="tracker-caption">Consecutive complete days</span><div class="tracker-streak-mark">✦</div></div>
      </div>
      <section class="tracker-week"><div class="feature-section-head"><div><span class="tracker-eyebrow">YOUR WEEK</span><h3>Consistency, at a glance</h3></div><span class="tracker-week-total">${days.reduce((n,d)=>n+d.value,0)}<small>/35</small></span></div><div class="tracker-week-grid">${days.map(d=>`<div class="tracker-day ${d.today?'is-today':''}"><span>${d.label}</span><i class="tracker-day-ring" style="--day-fill:${d.value/5*100}%"><b>${d.value}</b></i></div>`).join('')}</div></section>
      <section class="tracker-prayers"><div class="feature-section-head"><div><span class="tracker-eyebrow">DAILY CHECK-IN</span><h3>Prayer checklist</h3></div><span class="tracker-today-label">${new Date().toLocaleDateString(undefined,{day:'numeric',month:'short'})}</span></div>
      <div class="feature-prayer-list">${prayers.map(([k,a,ic])=>`<button type="button" class="feature-prayer-row ${log[today][k]?'is-done':''}" data-prayer="${k}" aria-pressed="${!!log[today][k]}"><span class="feature-prayer-mark">${log[today][k]?'✓':'○'}</span><span class="feature-prayer-name"><b>${k}</b><small>${a}</small></span><em>${log[today][k]?'Completed':'Mark as completed'}</em></button>`).join('')}</div></section>
      <p class="feature-note tracker-privacy"><span>◈</span> Your prayer log stays on this device. You can update any entry at any time.</p>`;
    };
    root.addEventListener('click',e=>{const b=e.target.closest('[data-prayer]');if(!b)return;const k=b.dataset.prayer;const wasDone=!!log[today][k];log[today][k]=!wasDone;write(LOG_KEY,log);if(!wasDone){celebrate('salah');if(localStorage.getItem('pt_completion-vibration')==='true'&&navigator.vibrate)navigator.vibrate(35)};render()});
    render();
  }
  function tasbih(){
    const root=$('tasbih-tools');if(!root||root.dataset.ready)return;root.dataset.ready='1';
    let state=read(TASBIH_KEY,read('pt_tasbih_v1',{count:0,goal:33,label:'سبحان الله',total:0,completed:0}));
    const presets=['سبحان الله','الحمد لله','الله أكبر','أستغفر الله','لا إله إلا الله','اللهم صل وسلم على نبينا محمد'];
    const render=()=>{
      const progress=Math.min(100,Math.round(state.count/state.goal*100));
      root.innerHTML=`<div class="tasbih-topline"><span class="tracker-eyebrow">DIGITAL TASBIH</span><span class="tasbih-session-pill">SESSION ${state.completed+1}</span></div>
      <div class="tasbih-counter"><p class="tasbih-label">${esc(state.label)}</p><strong id="tasbih-count">${state.count}</strong><div class="tasbih-target-line"><span>Progress to target</span><b>${state.count} / ${state.goal}</b></div><div class="tasbih-progress"><span style="width:${progress}%"></span></div>
      <button class="tasbih-main-button" id="tasbih-add" type="button"><span class="tasbih-tap-orbit"></span><b>TAP TO COUNT</b><small>Tap anywhere in the circle</small></button>
      <div class="tasbih-actions"><button type="button" data-goal="33" class="${state.goal===33?'is-selected':''}">33</button><button type="button" data-goal="100" class="${state.goal===100?'is-selected':''}">100</button><button type="button" data-goal="custom">Custom</button><button type="button" id="tasbih-reset">Reset</button></div>
      <div class="tasbih-completion">${progress===100?'Target reached — may it be accepted.':`${state.goal-state.count} counts remaining to your target`}</div></div>
      <section class="tasbih-choose"><div class="feature-section-head"><div><span class="tracker-eyebrow">CHOOSE YOUR DHIKR</span><h3>Remembrance</h3></div></div><div class="tasbih-presets">${presets.map((p,i)=>`<button type="button" data-label="${esc(p)}" class="${state.label===p?'is-active':''}"><span>0${i+1}</span>${esc(p)}</button>`).join('')}</div></section>
      <div class="tasbih-lifetime"><div><span>Total counted</span><b>${state.total}</b></div><div><span>Targets completed</span><b>${state.completed}</b></div></div><p class="feature-note">Your count and preferences are saved privately on this device.</p>`;
    };
    root.addEventListener('click',e=>{
      if(e.target.closest('#tasbih-add')){state.count++;state.total++;if(state.count===state.goal){state.completed++;celebrate('tasbih');if(localStorage.getItem('pt_completion-vibration')==='true'&&navigator.vibrate)navigator.vibrate(35);}else if(localStorage.getItem('pt_completion-vibration')==='true'&&navigator.vibrate)navigator.vibrate(8);}
      else if(e.target.closest('#tasbih-reset'))state.count=0;
      else if(e.target.closest('[data-goal]')){const v=e.target.closest('[data-goal]').dataset.goal;const n=v==='custom'?Number(prompt('Choose a target between 1 and 1000:',String(state.goal))):Number(v);if(!Number.isInteger(n)||n<1||n>1000)return;state.goal=n;}
      else if(e.target.closest('[data-label]')){state.label=e.target.closest('[data-label]').dataset.label;state.count=0;}
      else return;
      write(TASBIH_KEY,state);render();
    });
    render();
  }
  function qibla(){
    const root=$('qibla-tools');if(!root||root.dataset.ready)return;root.dataset.ready='1';
    let bearing=NaN,heading=null,listening=false,timeout=null,statusMessage='True-north bearing calculated from your location';
    const app=()=>window.prayerTimesApp;
    const button=$('qibla-enable'),status=$('qibla-sensor-status');
    const direction=b=>['N','NE','E','SE','S','SW','W','NW'][Math.round(((b%360)+360)%360/45)%8];
    const setStatus=message=>{statusMessage=message;if(status)status.textContent=message;};
    const render=()=>{const loc=app()?.loc;const lat=Number(loc?.lat),lng=Number(loc?.lng);if(Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180){const rad=v=>v*Math.PI/180,phi=rad(lat),phiK=rad(21.4225),delta=rad(39.8262-lng),y=Math.sin(delta)*Math.cos(phiK),x=Math.cos(phi)*Math.sin(phiK)-Math.sin(phi)*Math.cos(phiK)*Math.cos(delta);bearing=((Math.atan2(y,x)*180/Math.PI)%360+360)%360;}const d=$('qibla-degree'),di=$('qibla-direction'),city=$('qibla-location'),needle=$('qibla-needle'),marker=$('qibla-kaaba-marker'),readout=$('qibla-heading-readout');if(d)d.textContent=Number.isFinite(bearing)?Math.round(bearing)+'°':'—°';if(di)di.textContent=Number.isFinite(bearing)?direction(bearing)+' · Qibla from true north':'Location needed';if(city)city.textContent=loc?[loc.city,loc.country].filter(Boolean).join(', '):'Set your location on Home';if(needle)needle.style.transform='rotate('+(heading??0)+'deg)';if(marker&&Number.isFinite(bearing)){const a=bearing*Math.PI/180,r=43;marker.style.left=(50+Math.sin(a)*r)+'%';marker.style.top=(50-Math.cos(a)*r)+'%';}if(readout)readout.textContent=heading===null?'North-up dial · arrow shows phone direction when enabled':'Phone top is facing '+Math.round(heading)+'° · align the arrow with the fixed KAABA marker';if(status)status.textContent=statusMessage;};
    let hasAbsoluteHeading=false;
    const onOrientation=e=>{
      let h=null,absolute=false;
      if(typeof e.webkitCompassHeading==='number'&&Number.isFinite(e.webkitCompassHeading)){
        h=(e.webkitCompassHeading+360)%360;absolute=true;
      }else if(typeof e.alpha==='number'&&Number.isFinite(e.alpha)){
        absolute=e.absolute===true||e.type==='deviceorientationabsolute';
        // Prefer the absolute event. Some Android browsers only emit the
        // regular event; use its alpha as a fallback instead of failing silently.
        if(absolute||!hasAbsoluteHeading)h=(360-e.alpha+360)%360;
      }
      if(h===null)return;
      if(absolute)hasAbsoluteHeading=true;
      heading=h;listening=true;
      if(timeout){clearTimeout(timeout);timeout=null;}
      if(button){button.disabled=false;button.textContent='Live compass active';}
      setStatus(absolute?'Live heading connected · pointer follows your phone':'Sensor connected · heading accuracy may vary');
      render();
    };
    button?.addEventListener('click',async()=>{
      if(listening)return;
      if(!window.isSecureContext){setStatus('Compass requires a secure HTTPS connection.');return;}
      if(typeof DeviceOrientationEvent==='undefined'){setStatus('This browser does not support device orientation.');return;}
      button.disabled=true;button.textContent='Enabling…';
      setStatus('Waiting for compass permission and sensor data…');
      try{
        if(typeof DeviceOrientationEvent.requestPermission==='function'){
          const permission=await DeviceOrientationEvent.requestPermission();
          if(permission!=='granted')throw new Error('permission-denied');
        }
        window.removeEventListener('deviceorientation',onOrientation);
        window.removeEventListener('deviceorientationabsolute',onOrientation);
        window.addEventListener('deviceorientationabsolute',onOrientation,{passive:true});
        window.addEventListener('deviceorientation',onOrientation,{passive:true});
        timeout=setTimeout(()=>{
          if(listening)return;
          window.removeEventListener('deviceorientation',onOrientation);
          window.removeEventListener('deviceorientationabsolute',onOrientation);
          button.disabled=false;button.textContent='Retry compass';
          setStatus('No compass readings received. Check sensor availability and browser permissions.');
        },6000);
      }catch(error){
        button.disabled=false;button.textContent='Retry compass';
        setStatus(error?.message==='permission-denied'?'Compass permission was not granted. Allow motion and orientation access, then retry.':'Compass access could not be started. Check browser permissions and retry.');
      }
    });
    window.addEventListener('prayer-times-location-updated',render);render();
  }

  const FOCUS_KEY='pt_focus_sessions_v1';
  function focus(){
    const root=$('focus-tools');if(!root||root.dataset.ready)return;root.dataset.ready='1';
    const today=dateKey();let history=read(FOCUS_KEY,{days:{},active:null});
    history.days ||= {};
    let duration=25*60,remaining=duration,deadline=0,timer=null,running=false;
    const todayCount=()=>history.days[today]?.count||0;
    const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
    const save=()=>write(FOCUS_KEY,history);
    const render=()=>{
      const pct=duration?Math.max(0,Math.min(100,(duration-remaining)/duration*100)):0;
      root.innerHTML=`<section class="focus-card">
        <div class="focus-top"><span class="tracker-eyebrow">DEEP WORK · YOUR PACE</span><span class="focus-session-pill">${todayCount()} completed today</span></div>
        <div class="focus-clock" id="focus-clock">${fmt(remaining)}</div>
        <p class="focus-status" id="focus-status">${running?'Stay with one task.': 'Choose a session and begin when ready.'}</p>
        <div class="focus-progress"><span style="width:${pct}%"></span></div>
        <div class="focus-presets">${[[5,'5 min'],[15,'15 min'],[25,'25 min'],[45,'45 min'],[60,'60 min']].map(([n,l])=>`<button type="button" data-focus-min="${n}" class="${duration===n*60?'is-selected':''}" ${running?'disabled':''}>${l}</button>`).join('')}</div>
        <div class="focus-actions"><button type="button" id="focus-start" class="feature-primary-button">${running?'Pause':'Start focus'}</button><button type="button" id="focus-reset" class="focus-secondary-button">Reset</button></div>
        <div class="focus-bottom"><span>Sessions today</span><b>${todayCount()}</b><span>Total focus minutes</span><b>${history.days[today]?.minutes||0}</b></div>
        <p class="feature-note">Keep this page open for the most reliable completion sound. The timer recalculates from the end time when you return from another tab.</p>
      </section>`;
    };
    const tick=()=>{
      if(!running)return;
      remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      const clock=$('focus-clock'),bar=root.querySelector('.focus-progress span');
      if(clock)clock.textContent=fmt(remaining);
      if(bar)bar.style.width=Math.max(0,Math.min(100,(duration-remaining)/duration*100))+'%';
      if(remaining<=0)complete();
    };
    const complete=()=>{
      clearInterval(timer);timer=null;running=false;remaining=0;
      history.days[today] ||= {count:0,minutes:0};history.days[today].count++;history.days[today].minutes+=Math.round(duration/60);save();
      if(window.prayerTimesApp?._audioCtx?.state==='suspended')window.prayerTimesApp._audioCtx.resume().catch(()=>{});
      if(window.prayerTimesApp?._playNotifSound)window.prayerTimesApp._playNotifSound();
      else if(navigator.vibrate)navigator.vibrate([80,50,80]);
      render();
      const status=$('focus-status');if(status)status.textContent='Session complete. Take a short, intentional break.';
      if('Notification'in window&&Notification.permission==='granted')try{new Notification('Focus session complete',{body:'Your focus block is finished. Take a short break.'})}catch(_){}
    };
    root.addEventListener('click',e=>{
      const preset=e.target.closest('[data-focus-min]');
      if(preset&&!running){duration=Number(preset.dataset.focusMin)*60;remaining=duration;render();return;}
      if(e.target.closest('#focus-start')){
        if(running){running=false;clearInterval(timer);timer=null;remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));render();}
        else{running=true;deadline=Date.now()+remaining*1000;const app=window.prayerTimesApp;try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(app&&AudioCtx&&!app._audioCtx)app._audioCtx=new AudioCtx();if(app?._audioCtx?.state==='suspended')app._audioCtx.resume().catch(()=>{});}catch(_){}render();timer=setInterval(tick,250);}
        return;
      }
      if(e.target.closest('#focus-reset')){running=false;clearInterval(timer);timer=null;remaining=duration;render();}
    });
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
    render();
  }
  function init(){tracker();tasbih();qibla();focus()}
  // Pages are created dynamically by the inline app bootstrap. Initialize again
  // after that build completes so the feature roots always exist before rendering.
  document.addEventListener('prayer-times-pages-built',init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
