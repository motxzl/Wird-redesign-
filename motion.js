(() => {
  'use strict';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const compact = window.matchMedia?.('(max-width: 760px)').matches ?? false;
  const phases = [[5,'first-light'],[7,'morning'],[11,'midday'],[15,'golden-hour'],[18,'dusk'],[24,'night']];
  const sceneMarkup = () => {
    const stars = Array.from({length: 14}, (_, i) => {
      const x = (i * 73 + 19) % 960;
      const y = (i * 47 + 13) % 390;
      const r = i % 5 === 0 ? 1.8 : .9;
      return '<circle class="pt-star" cx="' + x + '" cy="' + y + '" r="' + r + '" style="--star-delay:' + (i % 9) * .37 + 's"/>';
    }).join('');
    return '<div class="pt-cinematic-scene" aria-hidden="true">' +
      '<svg class="pt-scene-svg" viewBox="0 0 960 420" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<linearGradient id="pt-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#07101f"/><stop offset=".55" stop-color="#263b55"/><stop offset="1" stop-color="#71879a"/></linearGradient>' +
      '<linearGradient id="pt-horizon" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b6c7d6" stop-opacity=".42"/><stop offset="1" stop-color="#101d2d" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="pt-sun-glow"><stop stop-color="#e8edf2" stop-opacity=".75"/><stop offset=".25" stop-color="#b9cbdc" stop-opacity=".22"/><stop offset="1" stop-color="#9fb9d2" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="pt-arch" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d9e5ee" stop-opacity=".34"/><stop offset="1" stop-color="#748da5" stop-opacity=".04"/></linearGradient>' +
      '</defs>' +
      '<rect width="960" height="420" fill="url(#pt-sky)"/>' +
      '<g class="pt-stars">' + stars + '</g>' +
      '<circle class="pt-celestial-body" cx="760" cy="115" r="110" fill="url(#pt-sun-glow)"/>' +
      '<circle class="pt-celestial-disc" cx="760" cy="115" r="26" fill="#dce7ef" fill-opacity=".88"/>' +
      '<path class="pt-cloud pt-cloud-a" d="M-40 190 C90 135 140 205 245 167 S420 153 500 195 S670 220 760 175 S920 185 1020 145" fill="none" stroke="#d4e0e9" stroke-opacity=".17" stroke-width="34"/>' +
      '<path class="pt-cloud pt-cloud-b" d="M-20 235 C100 185 180 252 300 213 S480 200 600 244 S790 250 980 205" fill="none" stroke="#a9bdce" stroke-opacity=".14" stroke-width="23"/>' +
      '<path d="M0 292 Q170 242 340 290 T680 278 T960 270 V420 H0Z" fill="#0b1726" fill-opacity=".62"/>' +
      '<path d="M0 332 Q180 290 360 330 T720 318 T960 322 V420 H0Z" fill="#07111e" fill-opacity=".82"/>' +
      '<g class="pt-architecture" fill="url(#pt-arch)" stroke="#d6e1ea" stroke-opacity=".36" stroke-width="2">' +
      '<path d="M620 420 V252 Q620 165 704 165 Q788 165 788 252 V420Z"/>' +
      '<path d="M646 420 V260 Q646 190 704 190 Q762 190 762 260 V420Z" fill="#0c1928" fill-opacity=".7"/>' +
      '<path d="M694 165 V142 Q704 125 714 142 V165" fill="none"/>' +
      '<path d="M680 420 V284 Q680 245 704 245 Q728 245 728 284 V420" fill="none" stroke-opacity=".2"/>' +
      '<path d="M590 420 V305 H818 V420" fill="none" stroke-opacity=".2"/>' +
      '</g>' +
      '<path d="M0 370 Q220 342 420 372 T960 360 V420 H0Z" fill="url(#pt-horizon)"/>' +
      '</svg><div class="pt-scene-vignette"></div><div class="pt-scene-light"></div></div>';
  };


  function getPhase(){const hour=new Date().getHours();return phases.find(([limit])=>hour<limit)?.[1]||'night';}
  function installScene(hero){
    if(!hero||hero.querySelector('.pt-cinematic-scene'))return;
    hero.insertAdjacentHTML('afterbegin',sceneMarkup());
    hero.classList.add('pt-cinematic-hero');
    const label=document.createElement('span');label.className='pt-scene-label';label.setAttribute('aria-hidden','true');hero.appendChild(label);
    const update=()=>{const phase=getPhase();if(hero.dataset.dayPhase!==phase)hero.dataset.dayPhase=phase;label.textContent=phase.replace('-',' ').toUpperCase()+'  /  PRAYER & TIME';};
    update();window.setInterval(update,60000);
  }
  function revealMajorSections(){
    const targets=[document.querySelector('.home-brand-bar'),document.querySelector('#countdown-section'),document.querySelector('#prayer-times-grid'),document.querySelector('#app-page-events #events-section'),document.querySelector('#app-page-notifications'),document.querySelector('#app-page-settings')].filter(Boolean);
    if(reduced||compact||!('IntersectionObserver' in window)){targets.forEach(el=>el.classList.add('pt-in-view'));return;}
    const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('pt-in-view');observer.unobserve(entry.target);}});},{threshold:.08});
    targets.forEach(el=>{el.classList.add('pt-reveal');observer.observe(el);});
  }

  function installMagneticButtons(){
    if(reduced||!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
    document.querySelectorAll('#side-menu-open,#install-button').forEach(button=>{
      if(button.dataset.magneticReady)return;
      button.dataset.magneticReady='1';
      const strength=button.id==='install-button'?10:7;
      button.addEventListener('pointermove',event=>{
        const rect=button.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width-.5;
        const y=(event.clientY-rect.top)/rect.height-.5;
        button.style.setProperty('--mag-x',(x*strength*2).toFixed(1)+'px');
        button.style.setProperty('--mag-y',(y*strength*2).toFixed(1)+'px');
      },{passive:true});
      button.addEventListener('pointerleave',()=>{
        button.style.setProperty('--mag-x','0px');
        button.style.setProperty('--mag-y','0px');
      },{passive:true});
    });
  }
  function installTiltCard(){
    const card=document.getElementById('countdown-section');
    if(!card||reduced||compact||!window.matchMedia('(hover: hover) and (pointer: fine)').matches||card.dataset.tiltReady)return;
    card.dataset.tiltReady='1';
    card.addEventListener('pointermove',event=>{
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      card.style.setProperty('--tilt-x',(-y*3.2).toFixed(2)+'deg');
      card.style.setProperty('--tilt-y',(x*4.2).toFixed(2)+'deg');
    },{passive:true});
    card.addEventListener('pointerleave',()=>{
      card.style.setProperty('--tilt-x','0deg');
      card.style.setProperty('--tilt-y','0deg');
    },{passive:true});
  }
  function start(){installScene(document.getElementById('countdown-section'));revealMajorSections();installMagneticButtons();installTiltCard();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();