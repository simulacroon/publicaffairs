// Publica Affaires — interacciones de las páginas individuales.
// Esc permite regresar a la galería; la navegación y el scroll son nativos.
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') window.location.href = 'index.html#galeria';
});

// EL ORIGEN — interacción aislada de esta página.
if (document.body.classList.contains('origin-editorial')) {
  const dialog = document.querySelector('.origin-lightbox');
  const expand = document.querySelector('.origin-expand');
  const close = document.querySelector('.origin-lightbox-close');
  expand?.addEventListener('click', () => dialog?.showModal());
  close?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  // Video editorial autónomo. Autoplay requiere mute en navegadores modernos.
  const video = document.getElementById('originVideo');
  const message = document.querySelector('.origin-video-message');
  if (video) {
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    const attemptPlay = () => {
      video.play().then(() => {
        if (message) message.hidden = true;
      }).catch(() => {
        // Las políticas de algunos navegadores pueden impedir autoplay.
        // El video conserva autoplay/muted/playsinline y el poster.
      });
    };
    if (video.readyState >= 2) attemptPlay();
    else video.addEventListener('loadeddata', attemptPlay, { once: true });
    video.addEventListener('error', () => {
      if (message) message.hidden = false;
    });
  }
}

// LIET LAUNCH V4 — lightbox para miniaturas finales.
if (document.body.classList.contains('liet-layout-v4')) {
  const dialog = document.querySelector('.liet-lightbox');
  const expanded = dialog?.querySelector('img');
  document.querySelectorAll('.liet-thumb').forEach((button) => {
    button.addEventListener('click', () => {
      const image = button.querySelector('img');
      if (!dialog || !expanded || !image) return;
      expanded.src = image.src;
      expanded.alt = image.alt;
      dialog.showModal();
    });
  });
  dialog?.querySelector('.liet-close')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
}

// LIET LAUNCH V6 — una capa fija de blur durante las cuatro obras.
// Se apaga enteramente cuando la sección final de créditos entra en pantalla.
if (document.body.classList.contains('liet-redesign') && !document.body.classList.contains('liet-motion-v7')) {
  const veil = document.querySelector('.liet-mist');
  const photos = [...document.querySelectorAll('.liet-scroll-stage .liet-portrait')];
  const credits = document.getElementById('creditos');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let activePhoto = null;
  let revealPoint = null;
  let framePending = false;

  function hideVeil() {
    if (!veil) return;
    veil.classList.remove('is-visible');
    veil.style.width = '0px';
    veil.style.height = '0px';
    activePhoto = null;
  }

  function chooseVisiblePhoto() {
    const viewportMiddle = window.innerHeight * .54;
    let best = null, bestScore = -Infinity;
    photos.forEach((photo) => {
      const rect = photo.getBoundingClientRect();
      const visible = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      if (visible === 0) return;
      const middle = (rect.top + rect.bottom) / 2;
      const score = visible / Math.max(1, rect.height) - Math.abs(middle - viewportMiddle) / (innerHeight * 2);
      if (score > bestScore) { best = photo; bestScore = score; }
    });
    return best;
  }

  function drawVeil() {
    framePending = false;
    if (!veil) return;
    const creditsRect = credits?.getBoundingClientRect();
    // El comienzo de créditos marca el final DEFINITIVO del efecto.
    if (creditsRect && creditsRect.top <= window.innerHeight * .5) {
      hideVeil();
      return;
    }
    const photo = chooseVisiblePhoto();
    if (!photo) { hideVeil(); return; }
    const rect = photo.getBoundingClientRect();
    if (photo !== activePhoto) {
      activePhoto = photo;
      revealPoint = null;
      veil.style.setProperty('--mist-radius', '0px');
    }
    veil.style.left = rect.left + 'px';
    veil.style.top = rect.top + 'px';
    veil.style.width = rect.width + 'px';
    veil.style.height = rect.height + 'px';
    veil.classList.add('is-visible');
    if (revealPoint) {
      veil.style.setProperty('--mist-x', revealPoint.x + '%');
      veil.style.setProperty('--mist-y', revealPoint.y + '%');
    }
  }

  function requestDraw() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(drawVeil);
  }

  function revealAt(photo, event) {
    if (!veil || activePhoto !== photo) return;
    const rect = photo.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100));
    const y = Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100));
    revealPoint = {x, y};
    veil.style.setProperty('--mist-x', x + '%');
    veil.style.setProperty('--mist-y', y + '%');
    veil.style.setProperty('--mist-radius', reducedMotion ? '130px' : (finePointer ? '170px' : '125px'));
    photo.style.setProperty('--pointer-x', x + '%');
    photo.style.setProperty('--pointer-y', y + '%');
    photo.classList.add('is-revealing');
  }

  photos.forEach((photo) => {
    photo.addEventListener('pointerenter', (event) => {
      requestDraw();
      if (event.pointerType === 'mouse') revealAt(photo, event);
    });
    photo.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse' || (event.pointerType === 'pen' && event.buttons)) revealAt(photo, event);
    });
    photo.addEventListener('pointerdown', (event) => {
      drawVeil();
      revealAt(photo, event);
    });
    photo.addEventListener('pointerleave', () => {
      photo.classList.remove('is-revealing');
      revealPoint = null;
      veil?.style.setProperty('--mist-radius', '0px');
    });
    photo.addEventListener('pointercancel', () => photo.classList.remove('is-revealing'));
  });

  document.addEventListener('scroll', requestDraw, {passive:true});
  window.addEventListener('resize', requestDraw, {passive:true});
  window.addEventListener('load', requestDraw);
  requestDraw();
}

/* =============================================================
 * LIET LAUNCH V7 — UNA SOLA ATMÓSFERA GLOBAL, ANIMADA POR SCROLL.
 * No modifica las interacciones de El origen ni el lightbox.
 * ============================================================= */
if (document.body.classList.contains('liet-motion-v7')) {
  const opening = document.querySelector('.liet-opening');
  const credits = document.getElementById('creditos');
  const veil = document.querySelector('.liet-mist');
  const overlay = document.querySelector('.liet-global-copy');
  const floatingHero = overlay?.querySelector('.liet-global-hero');
  const floatingPhoto = overlay?.querySelector('.liet-global-photo-copy');
  const titleInOpening = opening?.querySelector('.liet-opening-title');
  const stages = [...document.querySelectorAll('.liet-scroll-stage')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer:fine)').matches;
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
  let currentStage = null;
  let pointer = null;
  let pending = false;

  // Repetimos solo las anotaciones en la capa nítida, no la fotografía.
  const originalHeroWords = opening?.querySelector('.liet-opening-words');
  if (floatingHero && originalHeroWords) floatingHero.innerHTML = originalHeroWords.innerHTML;

  const letters = [...document.querySelectorAll('.liet-opening-title span:not(.liet-space)')];

  function bestStage(vh) {
    let chosen = null;
    let score = -Infinity;
    for (const section of stages) {
      const r = section.getBoundingClientRect();
      // La sección empieza a ser candidata solo al entrar efectivamente al viewport.
      if (r.top >= vh || r.bottom <= 0) continue;
      const overlap = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      const midpoint = r.top + r.height * .5;
      const test = overlap / vh - Math.abs(midpoint - vh * .50) / (vh * 3);
      if (test > score) { score = test; chosen = section; }
    }
    return chosen;
  }

  function applyPointer() {
    if (!veil) return;
    if (!pointer) {
      veil.style.setProperty('--mist-radius', '0px');
      return;
    }
    const vw = window.innerWidth, vh = window.innerHeight;
    veil.style.setProperty('--mist-x', `${clamp(pointer.x/vw)*100}%`);
    veil.style.setProperty('--mist-y', `${clamp(pointer.y/vh)*100}%`);
    veil.style.setProperty('--mist-radius', `${Math.min(vw * (finePointer ? .15 : .20), finePointer ? 230 : 130)}px`);
  }

  function update() {
    pending = false;
    if (!veil || !opening || !credits) return;
    const vh = window.innerHeight;
    const viewportW = window.innerWidth;
    const openingRect = opening.getBoundingClientRect();
    const creditsRect = credits.getBoundingClientRect();
    const onOpening = openingRect.bottom > vh * .50;
    const stage = onOpening ? null : bestStage(vh);

    // El blur existe en TODO el recorrido; únicamente se desvanece al llegar a créditos.
    const creditFade = clamp((creditsRect.top - vh * .86) / (vh * .28));
    veil.style.setProperty('--mist-opacity', creditFade.toFixed(3));
    if (overlay) overlay.style.opacity = creditFade.toFixed(3);
    const overall = clamp(window.scrollY / Math.max(1, credits.offsetTop - vh));
    const breath = reducedMotion ? 0 : Math.sin(overall * Math.PI * 6);
    veil.style.setProperty('--mist-blur', `${(21 + 3 * breath).toFixed(1)}px`);
    if (document.body.classList.contains('liet-motion-v8')) {
      // Una neblina global superior: desde la portada hasta ANTES de créditos.
      // Los valores no dependen de la posición de cada foto: el velo sigue al scroll.
      const shift = reducedMotion ? 0 : 3 * Math.sin(overall * Math.PI * 2);
      veil.style.setProperty('--mist-falloff', `linear-gradient(to bottom,
        black 0%,black 12%,rgba(0,0,0,.96) 23%,
        rgba(0,0,0,.76) ${(38+shift).toFixed(1)}%,
        rgba(0,0,0,.36) ${(52+shift).toFixed(1)}%,
        rgba(0,0,0,.1) ${(66+shift).toFixed(1)}%,
        transparent 82%,transparent 100%)`);
    } else {
      const fadeStart = 20 + (reducedMotion ? 0 : 5 * Math.sin(overall * Math.PI * 3));
      veil.style.setProperty('--mist-falloff', `linear-gradient(to bottom,
        transparent 0%,transparent ${fadeStart.toFixed(1)}%,
        rgba(0,0,0,.08) 36%,rgba(0,0,0,.30) 48%,
        rgba(0,0,0,.70) 67%,rgba(0,0,0,.97) 84%,black 100%)`);
    }
    applyPointer();

    // Portada: fotografía se aproxima al scroll y las letras aparecen con desfase.
    const introP = clamp(-openingRect.top / Math.max(1, openingRect.height));
    opening.style.setProperty('--intro-scale', (reducedMotion ? 1.04 : 1.12 - introP * .11).toFixed(3));
    // Como el título está fijo sobre la atmósfera, ocultarlo al salir
    // de la portada para que no invada las fotografías ni los créditos.
    if (document.body.classList.contains('liet-motion-v9') && titleInOpening) {
      const titleVisibility = clamp((openingRect.bottom - vh * .17) / (vh * .42));
      titleInOpening.style.setProperty('--opening-title-opacity', titleVisibility.toFixed(3));
    }

    letters.forEach((letter, index) => {
      const stagger = smooth(clamp((.25 + introP * 1.6) - index * .065));
      letter.style.setProperty('--letter-offset', reducedMotion ? '0px' : `${((1 - stagger) * 22).toFixed(1)}px`);
      letter.style.setProperty('--letter-alpha', `${(.5 + stagger * .5).toFixed(3)}`);
    });

    if (floatingHero) {
      if (onOpening && originalHeroWords) {
        const r = originalHeroWords.getBoundingClientRect();
        floatingHero.style.left = `${r.left}px`;
        floatingHero.style.top = `${r.top}px`;
        floatingHero.style.width = `${r.width}px`;
        floatingHero.style.height = `${r.height}px`;
        floatingHero.style.opacity = `${clamp((openingRect.bottom - vh*.2)/(vh*.35)).toFixed(3)}`;
        floatingHero.style.transform = `translateY(${reducedMotion ? 0 : (1-introP)*16}px)`;
      } else floatingHero.style.opacity = '0';
    }

    // Nueva escena: la fotografía amplía su escala mientras la página baja.
    for (const section of stages) {
      const r = section.getBoundingClientRect();
      const travel = Math.max(1, r.height - vh);
      const p = clamp(-r.top / travel);
      const figure = section.querySelector('.liet-photo-figure');
      if (!figure) continue;
      // V9: MISMO tamaño de entrada V8 (.88), pero el acercamiento
      // acelera suavemente hacia el final del scroll de cada retrato.
      const mobile = viewportW <= 800;
      const initialScale = .88;
      const finalScale = mobile ? 1.36 : 1.53;
      const zoomProgress = smooth(p);
      const scale = reducedMotion ? 1 : initialScale + (finalScale-initialScale) * zoomProgress;
      figure.style.setProperty('--photo-scale', scale.toFixed(4));
      figure.style.setProperty('--photo-alpha', '1');
    }

    if (stage && floatingPhoto) {
      const photo = stage.querySelector('.liet-portrait');
      const source = photo?.querySelector('.liet-type-layer');
      if (photo && source) {
        if (stage !== currentStage) {
          currentStage = stage;
          const destination = floatingPhoto.querySelector('.liet-type-layer');
          if (destination) destination.innerHTML = source.innerHTML;
        }
        const r = photo.getBoundingClientRect();
        floatingPhoto.style.left = `${r.left}px`;
        floatingPhoto.style.top = `${r.top}px`;
        floatingPhoto.style.width = `${r.width}px`;
        floatingPhoto.style.height = `${r.height}px`;
        const sr = stage.getBoundingClientRect();
        const travel = Math.max(1, sr.height - vh);
        const p = clamp(-sr.top / travel);
        floatingPhoto.style.opacity = `${smooth(clamp((vh - r.top) / Math.max(vh*.4,1)))}`;
        const parts = floatingPhoto.querySelectorAll('.liet-type-layer>div');
        if (document.body.classList.contains('liet-motion-v8')) {
          // Primero entra la fotografía, después los textos centrales por scroll.
          // V10: los textos entran pronto y permanecen visibles durante
          // la parte principal de la escena (más tiempo de lectura).
          const extendedHold = document.body.classList.contains('liet-motion-v10');
          const first = extendedHold ? smooth((p - .09) / .16) : smooth((p - .17) / .34);
          const second = extendedHold ? smooth((p - .14) / .20) : smooth((p - .29) / .34);
          const leave = extendedHold ? smooth(clamp((1-p) / .07)) : smooth(clamp((1-p) / .13));
          const spans = floatingPhoto.querySelectorAll('.liet-type-middle>span');
          spans.forEach((span, i) => {
            const t = (i===0?first:second)*leave;
            span.style.setProperty('--type-opacity', t.toFixed(3));
            span.style.setProperty('--type-offset', reducedMotion ? '0px' : `${((1-t)*13).toFixed(1)}px`);
          });
          parts.forEach((part) => part.style.setProperty('--type-shift', '0px'));
        } else {
          parts.forEach((part, i) => {
            const t = smooth(clamp((p + .34)*2.1 - i*.12));
            part.style.opacity = `${(.12 + .88*t).toFixed(3)}`;
            part.style.setProperty('--type-shift', reducedMotion ? '0px' : `${(1-t)*25}px`);
          });
        }
      }
    } else {
      currentStage = null;
      if (floatingPhoto) floatingPhoto.style.opacity = '0';
    }

    // Nada del blur global continúa en los créditos (ni al hacer scroll de regreso).
    if (creditsRect.top <= vh*.86) {
      if (floatingHero) floatingHero.style.opacity = '0';
      if (floatingPhoto) floatingPhoto.style.opacity = '0';
    }
  }

  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  window.addEventListener('load', schedule);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || (e.pointerType === 'pen' && e.buttons) || (e.pointerType === 'touch' && e.buttons)) {
      pointer = {x:e.clientX, y:e.clientY}; schedule();
    }
  }, {passive:true});
  window.addEventListener('pointerdown', (e) => {
    pointer = {x:e.clientX, y:e.clientY}; schedule();
  }, {passive:true});
  window.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget && e.pointerType === 'mouse') { pointer = null; schedule(); }
  }, {passive:true});
  schedule();
}

/* =====================================================================
   SAND AND SOLACE V3 — únicamente se ejecuta en sand-and-solace.html.
   Intro por scroll, letras cinéticas individuales, hover reversible,
   dos planos horizontales → imagen vertical completa y centrada.
   ===================================================================== */
if (document.body.classList.contains('sand-page')) {
  (() => {
    const clamp = (value, a=0, b=1) => Math.max(a, Math.min(b, value));
    const smooth = (a, b, value) => {
      const t = clamp((value-a) / Math.max(.0001,b-a));
      return t*t*(3-2*t);
    };
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const intro = document.querySelector('.sand-intro');
    const title = document.querySelector('.sand-title-story');
    const zoom = document.querySelector('.sand-zoom-story');
    const zoomStage = document.querySelector('.sand-zoom-sticky');
    const gallery = document.querySelector('.sand-triptych');
    const cards = [...document.querySelectorAll('.sand-reveal-card')];
    const slices = [...document.querySelectorAll('.sand-film-slice')];
    const videos = [...document.querySelectorAll('.sand-intro video')];

    // El mismo archivo de video aparece en seis ventanas, cada una
    // con un punto de reproducción diferente; no son videos distintos.
    videos.forEach(video => {
      const offset = Number(video.dataset.offset || 0);
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      const cueAndPlay = () => {
        if (Number.isFinite(video.duration) && video.duration > 1) {
          try { video.currentTime = Math.min(offset, video.duration - .15); } catch (_) {}
        }
        video.play().catch(() => {});
      };
      if (video.readyState >= 1) cueAndPlay();
      else video.addEventListener('loadedmetadata', cueAndPlay, {once:true});
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) videos.forEach(video => video.play().catch(() => {}));
    });

    // Tríptico: la segunda fotografía se ve al entrar; se revela
    // otra únicamente mientras el cursor está encima y se restaura.
    const defaultCard = 1;
    const reveal = (index) => cards.forEach((card, i) => {
      const selected = index === i;
      card.classList.toggle('is-active', selected);
      card.setAttribute('aria-pressed', String(selected));
    });
    reveal(defaultCard);
    cards.forEach((card, index) => {
      card.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse' || e.pointerType === 'pen') reveal(index);
      });
      card.addEventListener('click', () => reveal(index)); // tap + clic
      card.addEventListener('focus', () => reveal(index)); // teclado
      card.addEventListener('blur', () => {
        if (!gallery?.contains(document.activeElement)) reveal(defaultCard);
      });
    });
    gallery?.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') reveal(defaultCard);
    });

    // V3: secuencia tipográfica por letra: no existe una cinta de palabras
    // superpuestas. Una letra entra gigantesca y sale más pequeña al hacer scroll.
    // El avance y el orden dependen del desplazamiento de la página.
    const track = document.querySelector('.sand-marquee-track');
    const composed = document.querySelector('.sand-title-assembled');
    const message = 'SAND AND SOLACE';
    const glyphs = [];
    let titleProgress = 0;
    let isTitleVisible = false;
    let tickerStartTime = null;
    if (track) {
      [...message].forEach((character, index) => {
        if (character === ' ') return;
        const span = document.createElement('span');
        span.className = 'sand-kinetic-letter';
        span.textContent = character;
        span.setAttribute('data-character-index', String(index));
        span.setAttribute('aria-hidden', 'true');
        track.appendChild(span);
        glyphs.push({element: span, charIndex: index});
      });
      if (window.IntersectionObserver) {
        const observer = new IntersectionObserver(entries => {
          isTitleVisible = entries[0]?.isIntersecting ?? false;
        }, {threshold:0});
        if (title) observer.observe(title);
      } else isTitleVisible = true;
    }

    // Progreso de una sección pegada mediante position:sticky.
    const progress = (element) => {
      if (!element) return 0;
      const bounds = element.getBoundingClientRect();
      return clamp(-bounds.top / Math.max(1, bounds.height - window.innerHeight));
    };

    function updateScroll() {
      if (intro) {
        const p = progress(intro);
        intro.style.setProperty('--intro-light', smooth(.04,.88,p).toFixed(4));
        intro.style.setProperty('--intro-strip-p', smooth(.11,.51,p).toFixed(4));
        intro.style.setProperty('--intro-window-p', smooth(.58,.94,p).toFixed(4));
        intro.style.setProperty('--intro-copy-p', smooth(.68,.95,p).toFixed(4));
        slices.forEach((slice, i) => {
          slice.style.setProperty('--fragment-reveal', smooth(.11+i*.075, .36+i*.075, p).toFixed(4));
        });
      }
      if (title) {
        const p = progress(title);
        titleProgress = prefersReducedMotion ? .95 : p;
        title.style.setProperty('--title-photo-p', smooth(.02,.78,titleProgress).toFixed(4));
        title.style.setProperty('--title-text-opacity', (smooth(.015,.08,p)*(1-smooth(.9,.99,p))).toFixed(4));
        title.style.setProperty('--sand-title-light', smooth(.14,.9,p).toFixed(4));
      }
      if (zoom && zoomStage) {
        const p = progress(zoom);
        const isV4 = document.body.classList.contains('sand-v4');
        // V4: la foto vertical permanece pequeña DENTRO de las dos horizontales;
        // la segunda horizontal conserva visibilidad al final, detrás de ella.
        const firstOpacity = isV4 ? 1 - .84 * smooth(.22,.62,p) : 1 - smooth(.22,.46,p);
        const secondOpacity = isV4
          ? smooth(.23,.43,p) * (1 - .48 * smooth(.67,.93,p))
          : smooth(.23,.43,p) * (1-smooth(.59,.79,p));
        const thirdOpacity = smooth(.67,.86,p);
        const firstScale = 1 + .65 * smooth(.03,.52,p);
        const secondScale = .88 + .72 * smooth(.23,.73,p);
        // Al final la fotografía vertical llena la altura disponible,
        // sin perder sus bordes (object-fit: contain).
        const thirdScale = .92 + .08 * smooth(.68,.86,p);
        zoomStage.style.setProperty('--sand-first-opacity',firstOpacity.toFixed(4));
        zoomStage.style.setProperty('--sand-second-opacity',secondOpacity.toFixed(4));
        zoomStage.style.setProperty('--sand-third-opacity',thirdOpacity.toFixed(4));
        zoomStage.style.setProperty('--sand-first-scale', (prefersReducedMotion?1:firstScale).toFixed(4));
        zoomStage.style.setProperty('--sand-second-scale',(prefersReducedMotion?1:secondScale).toFixed(4));
        zoomStage.style.setProperty('--sand-third-scale',(prefersReducedMotion?1:thirdScale).toFixed(4));
      }
    }
    let scheduled = false;
    const scheduleScroll = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {scheduled=false;updateScroll();});
    };
    window.addEventListener('scroll', scheduleScroll, {passive:true});
    window.addEventListener('resize', scheduleScroll, {passive:true});
    window.addEventListener('pageshow', scheduleScroll);
    window.addEventListener('load', scheduleScroll);
    updateScroll();

    // Letra por letra y ligada al scroll: S -> A -> N -> D ...
    // Solo una letra es protagonista; las vecinas entran o salen lejos
    // del centro. Nunca hay dos frases completas escaladas encima.
    function animateTicker(timestamp) {
      if (tickerStartTime === null) tickerStartTime = timestamp;
      if (track && isTitleVisible) {
        const p = titleProgress;
        const width = window.innerWidth;
        const step = width * (width <= 600 ? .94 : .78);
        const lastPosition = message.length - 1;
        const sequence = smooth(.055, .925, p) * lastPosition;
        // Movimiento respirado de pocos píxeles, no reinicia el título.
        const breath = prefersReducedMotion ? 0 : Math.sin(timestamp / 1900) * 5;
        const headlineScale = prefersReducedMotion ? .85 : 1.22 - .65 * smooth(.04,.93,p);
        glyphs.forEach(({element, charIndex}) => {
          const relative = charIndex - sequence;
          if (Math.abs(relative) > 1.48) {
            element.style.opacity = '0';
            element.style.visibility = 'hidden';
            return;
          }
          element.style.visibility = 'visible';
          // Cada letra se encoge al cruzar el centro, no se amontonan.
          const scale = clamp(headlineScale * (1.15 - relative * .20), .36, 1.55);
          const x = relative * step + breath;
          const alpha = clamp(1 - Math.pow(Math.abs(relative) / 1.45, 1.5));
          element.style.transform = `translate(-50%, -50%) translateX(${x.toFixed(1)}px) scale(${scale.toFixed(3)})`;
          element.style.opacity = alpha.toFixed(3);
        });
        // Lectura accesoria, muy pequeña: revela el nombre de forma secuencial
        // y se desvanece junto con las letras.
        if (composed) {
          const count = clamp(Math.floor(sequence + 1.01), 0, message.length);
          composed.textContent = message.slice(0, count).trimEnd();
          composed.style.opacity = String(smooth(.14,.4,p) * (1-smooth(.91,.99,p)) * .85);
        }
      }
      requestAnimationFrame(animateTicker);
    }
    if (track) requestAnimationFrame(animateTicker);
  })();
}


/* ======================================================================
   SAND AND SOLACE V4 — escenas nuevas. Aislado a la clase sand-v4.
   ====================================================================== */
if (document.body.classList.contains('sand-v4')) {
  (() => {
    const clamp = (n, a=0, b=1) => Math.max(a, Math.min(b,n));
    const smooth = (a,b,n) => {
      const t = clamp((n-a) / Math.max(.0001,b-a));
      return t*t*(3-2*t);
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const newScenes = [...document.querySelectorAll('.sand-expand-story')];
    const progress = element => {
      if (!element) return 0;
      const rect = element.getBoundingClientRect();
      return clamp(-rect.top / Math.max(1,rect.height - window.innerHeight));
    };

    const endingVideo = document.querySelector('.sand-credits-video');
    const endingSection = document.querySelector('.sand-credits');
    if (endingVideo && endingSection) {
      endingVideo.muted = true;
      endingVideo.loop = true;
      endingVideo.playsInline = true;
      const playWhenVisible = visible => {
        if (visible) endingVideo.play().catch(() => {});
        else endingVideo.pause();
      };
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
          entries.forEach(entry => playWhenVisible(entry.isIntersecting));
        }, {threshold:0.05});
        observer.observe(endingSection);
      } else endingVideo.play().catch(() => {});
    }

    const creditPieces = [...document.querySelectorAll('.sand-credit-reveal')];
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }, {rootMargin:'0px 0px -9% 0px',threshold:.1});
      creditPieces.forEach((element,index) => {
        element.style.transitionDelay = reduced ? '0s' : `${Math.min((index%6)*95,430)}ms`;
        observer.observe(element);
      });
    } else creditPieces.forEach(el => el.classList.add('is-visible'));

    let queued = false;
    function update() {
      queued=false;
      newScenes.forEach(section => {
        const p=progress(section);
        const isLast=section.classList.contains('sand-expand-nine');
        const grow=smooth(isLast ? .09 : .08,isLast ? .78 : .72,p);
        const overlayOpacity=reduced ? 1 : smooth(.045,.22,p);
        const labelOpacity=smooth(isLast ? .53 : .41,isLast ? .7 : .6,p)
          * (1-smooth(.9,.99,p));
        section.style.setProperty('--sand-grow',(reduced ? 1 : grow).toFixed(4));
        section.style.setProperty('--sand-expansion-scale',
          (reduced ? 1 : (.24 + .76*grow)).toFixed(4));
        section.style.setProperty('--sand-overlay-opacity',overlayOpacity.toFixed(4));
        section.style.setProperty('--sand-base-opacity',
          (1-.23*smooth(.45,.84,p)).toFixed(4));
        section.style.setProperty('--sand-base-scale',
          (reduced ? 1 : 1.04 + .10*smooth(.03,.95,p)).toFixed(4));
        section.style.setProperty('--sand-label-opacity',labelOpacity.toFixed(4));
      });
    }
    const schedule = () => {
      if (queued) return;
      queued=true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    window.addEventListener('pageshow',schedule);
    window.addEventListener('load',schedule);
    update();
  })();
}


/* =======================================================================
   SAND AND SOLACE V7 — entrada cinética en todas las fotografías.
   Corrección Sand7/Sand9: encuadre vertical completo al INICIO y expansión
   hasta cubrir la ventana durante el scroll. Exclusivo a .sand-v7.
   ======================================================================= */
if (document.body.classList.contains('sand-v7')) {
  (() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = v => Math.max(0, Math.min(1, v));
    const smooth = (a,b,v) => {
      const x = clamp((v-a)/Math.max(.00001,b-a));
      return x*x*(3-2*x);
    };
    const sectionProgress = el => {
      const r=el.getBoundingClientRect();
      return clamp(-r.top/Math.max(1,r.height-window.innerHeight));
    };
    const triptych = document.querySelector('.sand-triptych-section');
    const cards = [...document.querySelectorAll('.sand-reveal-card')];
    const zoom = document.querySelector('.sand-zoom-story');
    const expansions = [...document.querySelectorAll('.sand-expand-story')];
    let pending=false;
    function updateV7() {
      pending=false;
      const vw=window.innerWidth, vh=window.innerHeight;
      // Las tres fotos entran en cascada y al terminar siguen ocupando
      // toda la pantalla, con la central nítida por defecto.
      if (triptych) {
        const r=triptych.getBoundingClientRect();
        const entered=clamp((vh-r.top)/(vh*.87));
        cards.forEach((card,index) => {
          const stagger = [1,0,2][index]; // central primero
          const v=reduce ? 1 : smooth(.02+stagger*.13,.62+stagger*.13,entered);
          card.style.setProperty('--sand-card-reveal',v.toFixed(4));
          card.style.setProperty('--sand-card-caption',smooth(.38,.89,v).toFixed(4));
        });
      }
      // Al entrar en la secuencia, el primer plano se revela desde abajo.
      // Después se mantienen las ampliaciones y disolvencias existentes.
      if (zoom) {
        const p=sectionProgress(zoom);
        zoom.style.setProperty('--sand-first-enter',(reduce?1:smooth(.0,.13,p)).toFixed(4));
        zoom.style.setProperty('--sand-second-enter',(reduce?1:smooth(.23,.46,p)).toFixed(4));
        zoom.style.setProperty('--sand-third-enter',(reduce?1:smooth(.68,.87,p)).toFixed(4));
      }
      // Calculamos el marco inicial con proporción ORIGINAL de la imagen.
      // Interpolamos sus dimensiones, no una imagen ya recortada.
      expansions.forEach(section => {
        const p=sectionProgress(section);
        const isLast=section.classList.contains('sand-expand-nine');
        const img=section.querySelector('.sand-expand-overlay img');
        const aspect=img?.naturalWidth && img?.naturalHeight
          ? img.naturalWidth/img.naturalHeight : 1366/2048;
        const startH=Math.min(vh*(vw<=680?.52:.60),vw*.74/aspect);
        const startW=startH*aspect;
        const grow=reduce?1:smooth(isLast?.08:.07,isLast?.83:.78,p);
        const width=startW+(vw-startW)*grow;
        const height=startH+(vh-startH)*grow;
        section.style.setProperty('--sand-frame-w',width.toFixed(2)+'px');
        section.style.setProperty('--sand-frame-h',height.toFixed(2)+'px');
        section.style.setProperty('--sand-photo-shift',((1-grow)*25).toFixed(2)+'px');
        section.style.setProperty('--sand-base-enter',(reduce?1:smooth(.01,.13,p)).toFixed(4));
      });
    }
    const schedule=()=>{
      if (pending) return;pending=true;requestAnimationFrame(updateV7);
    };
    for(const evt of ['scroll','resize','pageshow','load'])
      window.addEventListener(evt,schedule,{passive:true});
    expansions.forEach(section => {
      const img=section.querySelector('.sand-expand-overlay img');
      if(img && !img.complete)img.addEventListener('load',schedule,{once:true});
    });
    updateV7();
  })();
}


/* SAND AND SOLACE V8 — plano continuo con fotografías navegables.
   Conservar todo el bloque para que El origen y Liet Launch no cambien. */
if (document.body.classList.contains('sand-v8')) {
  (() => {
    const story=document.querySelector('.sand-flow-story');
    if (!story) return;
    const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
    const smooth=(a,b,n)=>{
      const x=clamp((n-a)/Math.max(.00001,b-a));
      return x*x*(3-2*x);
    };
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wide=story.querySelector('.sand-flow-six');
    const small=story.querySelector('.sand-flow-five-one');
    const portraits=[...story.querySelectorAll('.sand-flow-portrait')];
    const shortNote=story.querySelector('.sand-flow-caption');
    const frame=story.querySelector('.sand-flow-sticky');
    let queued=false;

    function paint() {
      queued=false;
      const vh=window.innerHeight,vw=window.innerWidth;
      const rect=story.getBoundingClientRect();
      const length=Math.max(1,rect.height-vh);
      const progress=clamp(-rect.top/length);
      // 14 unidades de scroll. Todas las capas están en el MISMO sticky.
      const time=progress*14;
      story.style.setProperty('--flow-five-scale',(1.02+.11*smooth(0,1.1,time)).toFixed(3));
      story.style.setProperty('--flow-six-opacity',smooth(.65,1.1,time).toFixed(4));
      story.style.setProperty('--flow-six-scale',(.86+.20*smooth(.65,2.15,time)).toFixed(4));
      // Fotografía vertical pequeña que permanece sobre las horizontales.
      const portraitAspect=1366/2048;
      const smallH=Math.min(vh*(vw<=700?.42:.51),vw*.39/portraitAspect);
      story.style.setProperty('--flow-small-height',smallH.toFixed(1)+'px');
      story.style.setProperty('--flow-small-width',(smallH*portraitAspect).toFixed(1)+'px');
      story.style.setProperty('--flow-small-opacity',(
        smooth(2.12,2.6,time)*(1-smooth(3.76,4.25,time))
      ).toFixed(4));
      story.style.setProperty('--flow-small-shift',((1-smooth(2.1,2.8,time))*60).toFixed(1)+'px');

      for (const layer of portraits) {
        const start=parseFloat(layer.dataset.start);
        const full=parseFloat(layer.dataset.full);
        const end=parseFloat(layer.dataset.end);
        const img=layer.querySelector('img');
        const aspect=(img.naturalWidth && img.naturalHeight)
          ? img.naturalWidth/img.naturalHeight : 1366/2048;
        // El MARCO inicial reproduce exactamente la proporción original:
        // en el primer instante se ve toda la fotografía sin un solo corte.
        const initialHeight=Math.min(vh*(vw<=700?.62:.61),vw*(vw<=700?.62:.39)/aspect);
        const initialWidth=initialHeight*aspect;
        const grow=reduce ? 1 : smooth(start,full,time);
        const width=initialWidth+(vw-initialWidth)*grow;
        const height=initialHeight+(vh-initialHeight)*grow;
        // Sin fade-out al final: queda en el fondo cuando aparece la siguiente.
        const alpha=reduce?1:smooth(start-.04,start+.3,time);
        const explore=reduce?.5:smooth(full+.04,end,time);
        layer.style.setProperty('--flow-frame-w',width.toFixed(2)+'px');
        layer.style.setProperty('--flow-frame-h',height.toFixed(2)+'px');
        layer.style.setProperty('--flow-photo-offset',((1-grow)*vh*.12).toFixed(1)+'px');
        layer.style.setProperty('--flow-opacity',alpha.toFixed(4));
        layer.style.setProperty('--flow-pan',(explore*100).toFixed(2)+'%');
      }
      if (shortNote) {
        const a=smooth(.4,.8,time)*(1-smooth(13.45,13.98,time));
        frame.style.setProperty('--flow-caption-opacity',a.toFixed(3));
      }
    }
    const request=()=>{if(queued)return;queued=true;requestAnimationFrame(paint);};
    ['scroll','resize','pageshow','load'].forEach(evt=>
      window.addEventListener(evt,request,{passive:true})
    );
    portraits.forEach(layer=>{
      const img=layer.querySelector('img');
      if(img && !img.complete) img.addEventListener('load',request,{once:true});
    });
    paint();
  })();
}


/* ===============================================================
   DUNE V4 / aislado de las demás páginas.
   =============================================================== */
if (document.body.classList.contains('dune-page')) {
  (() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
    const clamp = (n,min=0,max=1)=>Math.max(min,Math.min(max,n));
    const mix=(a,b,t)=>a+(b-a)*clamp(t);
    const ease=t=>{t=clamp(t);return t*t*(3-2*t)};

    // Entrada progresiva, sin cambiar otras páginas.
    const nodes=[...document.querySelectorAll('[data-dune-appear]')];
    if ('IntersectionObserver' in window && !reduced) {
      const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add('dune-visible');observer.unobserve(entry.target)}
      }),{threshold:.08,rootMargin:'0px 0px -6% 0px'});
      nodes.forEach(n=>observer.observe(n));
    } else nodes.forEach(n=>n.classList.add('dune-visible'));

    // Negativo espacial y barrido vinculado al puntero.
    if(finePointer){
      document.querySelectorAll('.dune-negative-stage').forEach(stage=>{
        stage.addEventListener('pointermove',e=>{
          const r=stage.getBoundingClientRect();
          if(!r.width||!r.height)return;
          stage.style.setProperty('--dune-x',`${(100*clamp((e.clientX-r.left)/r.width)).toFixed(2)}%`);
          stage.style.setProperty('--dune-y',`${(100*clamp((e.clientY-r.top)/r.height)).toFixed(2)}%`);
          if(stage.classList.contains('dune-center-wing')){
            stage.style.setProperty('--dune-sweep',`${(100*clamp((e.clientX-r.left)/r.width)).toFixed(2)}%`);
          }
        },{passive:true});
      });
    }

    // DUO: una imagen comienza a pantalla completa en negativo;
    // la segunda entra a la derecha y el negativo + barrido se transfieren.
    const duo=document.querySelector('#dune-color-duo');
    const duoFirst=duo?.querySelector('.dune-duo-first');
    const duoSecond=duo?.querySelector('.dune-duo-second');
    function updateDuo(){
      if(!duo||!duoFirst||!duoSecond)return;
      const r=duo.getBoundingClientRect();
      const p=clamp(-r.top/Math.max(1,r.height-innerHeight));
      if(reduced){duo.style.setProperty('--dune-duo-left','50');duo.style.setProperty('--dune-duo-right','50');return}
      const entrance=ease((p-.10)/.46);
      duo.style.setProperty('--dune-duo-left',(100-50*entrance).toFixed(3));
      duo.style.setProperty('--dune-duo-right',(50*entrance).toFixed(3));
      const firstNeg=.47*(1-ease((p-.18)/.51));
      const secondNeg=.46*ease((p-.23)/.37)*(1-.48*ease((p-.75)/.23));
      duoFirst.style.setProperty('--dune-duo-neg',firstNeg.toFixed(3));
      duoSecond.style.setProperty('--dune-duo-neg',secondNeg.toFixed(3));
      const sweep=8+83*ease((p-.06)/.78);
      duoFirst.style.setProperty('--dune-sweep',`${sweep.toFixed(2)}%`);
      duoSecond.style.setProperty('--dune-sweep',`${(100-sweep).toFixed(2)}%`);
      duoFirst.style.setProperty('--dune-duo-zoom',mix(1.05,1.005,p).toFixed(4));
      duoSecond.style.setProperty('--dune-duo-zoom',mix(1.06,1.0,p).toFixed(4));
      duoFirst.style.setProperty('--dune-sweep-alpha',(.5+.4*Math.sin(p*Math.PI)).toFixed(3));
      duoSecond.style.setProperty('--dune-sweep-alpha',(.5+.4*Math.sin(p*Math.PI)).toFixed(3));
    }

    // Si no se copiaron las texturas laterales, no dejar superficies planas:
    // reutilizar dune4.jpg como respaldo. Se evalúa también tras carga fallida.
    document.querySelectorAll('.dune-center-wing').forEach((wing,index)=>{
      wing.querySelectorAll('.dune-center-wing-photo').forEach(photo=>{
        function fallback(){
          if(photo.dataset.duneFallbackApplied)return;
          photo.dataset.duneFallbackApplied='true';
          photo.src='assets/dune4.jpg';
          photo.style.objectPosition=index===0?'12% center':'88% center';
          photo.classList.add('dune-texture-fallback');
        }
        photo.addEventListener('error',fallback,{once:true});
        if(photo.complete&&photo.naturalWidth===0)fallback();
      });
    });

    // INSPECCIÓN FOTOGRÁFICA. El centro permanece completamente quieto.
    // Las texturas laterales funcionan como dos lentes con escalas diferentes.
    const center=document.querySelector('#dune-color-center');
    const centerCore=center?.querySelector('.dune-center-core > img');
    let centerInspecting=false;
    function inspectCenter(x=.5,y=.5){
      if(!center)return;
      // Pan suave: el signo invertido hace que las texturas sigan al puntero.
      center.style.setProperty('--dune-lens-left-x',`${((.5-x)*19).toFixed(2)}%`);
      center.style.setProperty('--dune-lens-left-y',`${((.5-y)*22).toFixed(2)}%`);
      center.style.setProperty('--dune-lens-right-x',`${((.5-x)*25).toFixed(2)}%`);
      center.style.setProperty('--dune-lens-right-y',`${((.5-y)*20).toFixed(2)}%`);
      center.querySelectorAll('.dune-center-wing').forEach((wing,index)=>{
        wing.style.setProperty('--dune-sweep',`${(index===0?11+x*78:89-x*78).toFixed(2)}%`);
      });
    }
    function updateCenter(){
      if(!center || centerInspecting)return;
      const r=center.getBoundingClientRect();
      const p=clamp((innerHeight-r.top)/Math.max(innerHeight,r.height));
      center.querySelectorAll('.dune-center-wing').forEach((wing,index)=>{
        wing.style.setProperty('--dune-sweep',`${(index ? 100-85*p : 15+85*p).toFixed(2)}%`);
      });
    }
    if(centerCore && finePointer && !reduced){
      centerCore.addEventListener('pointerenter',()=>{
        centerInspecting=true;
        center.classList.add('dune-inspecting');
      });
      centerCore.addEventListener('pointermove',event=>{
        const rect=centerCore.getBoundingClientRect();
        if(!rect.width || !rect.height)return;
        inspectCenter(
          clamp((event.clientX-rect.left)/rect.width),
          clamp((event.clientY-rect.top)/rect.height)
        );
      },{passive:true});
      centerCore.addEventListener('pointerleave',()=>{
        centerInspecting=false;
        center.classList.remove('dune-inspecting');
        inspectCenter();
      });
    }

    // PAPEL: permanece visible durante la primera mitad del trayecto,
    // sale como una sola hoja en la segunda mitad, mostrando toda la foto.
    // No lo retiramos instantáneamente con hover: el ritmo depende del scroll.
    const paperStories=[...document.querySelectorAll('.dune-paper-story')].map(section=>({
      section,toggle:section.querySelector('.dune-paper-toggle'),forced:false
    }));
    function paperProgress(section){
      const r=section.getBoundingClientRect();
      return clamp(-r.top/Math.max(1,r.height-innerHeight));
    }
    function updatePaper(item){
      const p=paperProgress(item.section);
      // 0–.42: papel puesto; .42–.94: revelado lento completo.
      const reveal=item.forced?1:ease((p-.42)/.52);
      item.section.style.setProperty('--dune-paper-shift',`${(-100*reveal).toFixed(3)}%`);
      item.toggle?.setAttribute('aria-pressed',reveal>.98?'true':'false');
      if(item.toggle)item.toggle.textContent=reveal>.98?'CUBRIR −':'DESTAPAR +';
    }
    paperStories.forEach(item=>item.toggle?.addEventListener('click',()=>{
      item.forced=!item.forced;
      updatePaper(item);
    }));

    const hero=document.querySelector('#dune-color-hero');
    let scheduled=false;
    function update(){
      scheduled=false;
      updateDuo();updateCenter();paperStories.forEach(updatePaper);
      if(hero){const r=hero.getBoundingClientRect();hero.style.setProperty('--dune-hero-y',`${clamp(-r.top*.02,-18,18).toFixed(2)}px`)}
    }
    function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(update)}
    ['scroll','resize','pageshow'].forEach(ev=>addEventListener(ev,schedule,{passive:true}));
    update();

    // dune7.jpg no llegó en el paquete: sólo una vista previa temporal.
    const missing=document.querySelector('[data-dune-missing="dune7"]');
    function missingDuneFallback(){
      if(!missing || missing.dataset.fallbackUsed || !missing.dataset.fallback) return;
      missing.dataset.fallbackUsed='true';
      missing.src=missing.dataset.fallback;
      missing.closest('.dune-paper-story')?.querySelector('.dune-paper-image')?.style
        .setProperty('--dune-photo',`url('${missing.dataset.fallback}')`);
    }
    missing?.addEventListener('error',missingDuneFallback);
    // La falla puede ocurrir antes de que se instale el listener con script defer.
    if(missing?.complete && missing.naturalWidth===0) missingDuneFallback();
  })();
}
