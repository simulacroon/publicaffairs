/* ============================================================
   PUBLICA AFFAIRES / COMMUNITY V7 / CIRCULAR SCROLL
   ONE pinned scroll scene: full screen -> circle -> portrait right.
   All four MP4 files are next to community.html (not inside assets).
   ============================================================ */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const seq = document.querySelector('#community-cinema');
  const stage = document.querySelector('#cinemaWindow');
  const copy = document.querySelector('.cinema-copy');
  const film = document.querySelector('#filmVideo');
  const portrait = document.querySelector('#portraitVideo');
  const filmError = document.querySelector('#filmError');
  const portraitError = document.querySelector('#portraitError');
  const activeNumber = document.querySelector('#activeNumber');
  const tabs = [...document.querySelectorAll('.film-tab')];
  let lastMode = '';
  let progress = 0;
  let requestFrame = false;
  let switchId = 0;
  const clamp = v => Math.min(1, Math.max(0, v));
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = t => { const x = clamp(t); return x*x*(3-2*x); };
  const between = (p,a,b) => smooth((p-a)/(b-a));

  for (const video of [film,portrait]) {
    video.muted = true;
    video.addEventListener('error', () => {
      if (video === film) filmError.hidden = false;
      else portraitError.hidden = false;
    });
    video.addEventListener('loadeddata', () => {
      if (video === film) filmError.hidden = true;
      else portraitError.hidden = true;
    });
  }

  function getRect(p, vw, vh) {
    const mobile = vw <= 700;
    const vars = getComputedStyle(document.documentElement);
    const rightFrac = (parseFloat(vars.getPropertyValue('--editorial-video-width')) || (mobile ? 49 : 43)) / 100;
    const circleScale = parseFloat(vars.getPropertyValue('--circle-scale')) || (mobile ? .66 : .40);
    const circle = mobile ? Math.min(vw*circleScale,vh*.52) : Math.min(vw*circleScale,vh*.64,650);
    const full = {x:0,y:0,w:vw,h:vh,r:0};
    const round = {x:(vw-circle)/2,y:(vh-circle)/2,w:circle,h:circle,r:circle/2};
    const rect = {x:vw*(1-rightFrac),y:0,w:vw*rightFrac,h:vh,r:0};
    if (p <= .48) return interpolate(full,round,between(p,.08,.48));
    return interpolate(round,rect,between(p,.48,.82));
  }
  function interpolate(a,b,t) {
    return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),w:mix(a.w,b.w,t),h:mix(a.h,b.h,t),r:mix(a.r,b.r,t)};
  }

  function updateScroll() {
    requestFrame = false;
    if (!seq) return;
    const bounds = seq.getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight;
    const distance = Math.max(1,bounds.height-vh);
    progress = clamp(-bounds.top/distance);
    const p = progress;
    const rect = getRect(reduced ? (p < .45 ? 0 : 1) : p, vw, vh);

    stage.style.left = `${rect.x.toFixed(2)}px`;
    stage.style.top = `${rect.y.toFixed(2)}px`;
    stage.style.width = `${rect.w.toFixed(2)}px`;
    stage.style.height = `${rect.h.toFixed(2)}px`;
    stage.style.borderRadius = `${rect.r.toFixed(2)}px`;

    // The whole transition happens in the same pinned viewport.
    const reveal = between(p,.02,.16);
    const swap = between(p,.68,.85);
    const text = between(p,.63,.89);
    film.style.filter = `blur(${((1-reveal)*9).toFixed(2)}px)`;
    film.style.opacity = String(1-swap);
    portrait.style.opacity = String(swap);
    copy.style.opacity = String(text);
    copy.style.transform = `translateY(${((1-text)*18).toFixed(1)}px)`;

    const isEditorial = p > .79;
    seq.classList.toggle('is-editorial',isEditorial);
    seq.classList.toggle('is-transforming',p > .13);
    // Avoid audio/video overlap as the image fades into the vertical player.
    const intersects = bounds.bottom > 0 && bounds.top < vh;
    const mode = !intersects || document.hidden ? 'off' : p >= .76 ? 'portrait' : 'film';
    if (mode !== lastMode) {lastMode = mode; syncPlayback(mode);}
  }

  function syncPlayback(mode) {
    if (mode === 'film') {
      portrait.pause();
      if (film.paused) film.play().catch(()=>{});
    } else if (mode === 'portrait') {
      film.pause();
      if (portrait.paused) portrait.play().catch(()=>{});
    } else {
      film.pause();portrait.pause();
    }
  }

  function schedule() {
    if (requestFrame) return;
    requestFrame = true;
    requestAnimationFrame(updateScroll);
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',()=>{lastMode = ''; schedule();});

  async function switchPortrait(tab) {
    if (tab.classList.contains('is-selected')) return;
    const id = ++switchId;
    tabs.forEach(button => {
      const selected = button === tab;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    activeNumber.textContent = tab.dataset.number;
    portraitError.hidden = true;
    portrait.pause();
    portrait.muted = true;
    updateSoundLabels();
    portrait.poster = tab.dataset.poster;
    portrait.src = tab.dataset.src;
    portrait.load();
    if (lastMode === 'portrait' && !document.hidden) {
      try {await portrait.play(); if(id !== switchId) portrait.pause();}
      catch (error) { /* browser may keep displaying the poster */ }
    }
  }
  tabs.forEach(tab=>tab.addEventListener('click',()=>switchPortrait(tab)));

  function updateSoundLabels() {
    document.querySelectorAll('.sound-toggle').forEach(button=>{
      const video = document.getElementById(button.dataset.videoTarget);
      const on = !video.muted;
      button.textContent=on?'SOUND ON':'SOUND OFF';
      button.setAttribute('aria-pressed',String(on));
      button.setAttribute('aria-label',on?'Desactivar sonido':'Activar sonido');
    });
  }
  document.querySelectorAll('.sound-toggle').forEach(button=>{
    button.addEventListener('click',async()=>{
      const video=document.getElementById(button.dataset.videoTarget);
      video.muted=!video.muted;
      updateSoundLabels();
      if (video.paused && !document.hidden && ((video === film && lastMode === 'film') || (video === portrait && lastMode === 'portrait'))) {
        try {await video.play();} catch (error) { /* keep poster */ }
      }
    });
  });
  updateSoundLabels();
  updateScroll();
})();
