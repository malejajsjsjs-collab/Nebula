/* =====================================================
   NEBULA — script.js
   1) Menú móvil, aparición al hacer scroll y estrellas de fondo (tu código)
   2) Degradado de las palabras de color que cambia con el scroll (nuevo)
   3) Visor de fotos en grande y aviso si falta una imagen (nuevo)
   4) Estrellitas que siguen al cursor (tu código, con límite de frecuencia)
   ===================================================== */

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1) MENÚ, REVEAL Y ESTRELLAS ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('menuToggle'), nav = document.getElementById('mainNav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.textContent = open ? '✕' : '☰';
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.textContent = '☰';
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    }), { threshold: .12 });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('visible'));

  const canvas = document.getElementById('stars'), ctx = canvas?.getContext('2d');
  if (!ctx || reducedMotion) return;
  let stars = [], w = 0, h = 0, dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.min(150, Math.max(45, Math.floor(w * h / 9500))) }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.5 + .35,
      a: Math.random() * .7 + .15, p: Math.random() * 6, s: Math.random() * .018 + .004
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    stars.forEach(st => {
      st.p += st.s;
      const alpha = st.a * (.65 + Math.sin(st.p) * .35);
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(218,197,255,${alpha})`; ctx.fill();
      if (st.r > 1.45 && alpha > .55) {
        ctx.strokeStyle = `rgba(184,143,255,${alpha * .45})`; ctx.lineWidth = .5;
        ctx.beginPath();
        ctx.moveTo(st.x - 3, st.y); ctx.lineTo(st.x + 3, st.y);
        ctx.moveTo(st.x, st.y - 3); ctx.lineTo(st.x, st.y + 3);
        ctx.stroke();
      }
    });
    requestAnimationFrame(draw);
  }
  resize(); draw(); addEventListener('resize', resize);
});

/* ---------- 2) DEGRADADO QUE CAMBIA CON EL SCROLL ---------- */
if (!reducedMotion) {
  const root = document.documentElement;
  let ticking = false;
  const updateGradient = () => {
    const y = window.scrollY;
    root.style.setProperty('--shift', (-y * 0.35).toFixed(1));            // desplaza el degradado
    root.style.setProperty('--hue', (270 + Math.sin(y / 400) * 40).toFixed(0)); // cambia el resplandor
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateGradient); }
  }, { passive: true });
  updateGradient();
}

/* ---------- 3) FOTOS: AVISO SI FALTAN + VISOR EN GRANDE ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const shots = document.querySelectorAll('.shot');

  // Busca cada foto probando varios nombres y extensiones dentro de assets/
  // (así funciona aunque sea .png o .webp, o aunque conserve el nombre original)
  const EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'JPG', 'JPEG', 'PNG'];

  function findImage(img) {
    const names = (img.dataset.names || '').split('|').filter(Boolean);
    const urls = [];
    names.forEach(n => EXTS.forEach(x => urls.push(encodeURI('assets/' + n + '.' + x))));
    return new Promise(resolve => {
      let i = 0;
      const next = () => {
        if (i >= urls.length) return resolve(null);
        const url = urls[i++];
        const probe = new Image();
        probe.onload = () => resolve(url);
        probe.onerror = next;
        probe.src = url;
      };
      next();
    });
  }

  document.querySelectorAll('img[data-names]').forEach(img => {
    const shot = img.closest('.shot');
    findImage(img).then(url => {
      if (url) {
        img.src = url;
        if (shot) shot.classList.remove('missing');
      } else if (shot) {
        shot.classList.add('missing'); // no se encontró con ningún nombre
      }
    });
  });

  // Visor: al tocar una foto se abre en grande
  const box = document.getElementById('lightbox');
  const boxImg = document.getElementById('lightboxImg');
  const boxCap = document.getElementById('lightboxCaption');
  const boxClose = document.getElementById('lightboxClose');
  if (!box || typeof box.showModal !== 'function') return;

  shots.forEach(shot => {
    const img = shot.querySelector('img');
    if (!img) return;
    shot.addEventListener('click', () => {
      if (shot.classList.contains('missing')) return;
      boxImg.src = img.currentSrc || img.src;
      boxImg.alt = img.alt;
      boxCap.textContent = shot.querySelector('figcaption')?.textContent || img.alt;
      box.showModal();
    });
  });

  boxClose.addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
});

/* ---------- 4) ESTRELLAS QUE SIGUEN AL CURSOR ---------- */
if (!reducedMotion) {
  let lastStar = 0;
  document.addEventListener('mousemove', function (e) {
    const now = performance.now();
    if (now - lastStar < 40) return; // máximo ~25 estrellitas por segundo
    lastStar = now;

    const estrella = document.createElement('span');
    const simbolos = ['✦', '✧', '⋆', '✨'];
    estrella.textContent = simbolos[Math.floor(Math.random() * simbolos.length)];

    estrella.style.position = 'fixed';
    estrella.style.left = e.clientX + 'px';
    estrella.style.top = e.clientY + 'px';
    estrella.style.color = '#b88aff';
    estrella.style.fontSize = (Math.random() * 12 + 8) + 'px';
    estrella.style.pointerEvents = 'none';
    estrella.style.zIndex = '9999';
    estrella.style.textShadow = '0 0 10px #a66cff';
    estrella.style.transform = 'translate(-50%, -50%)';
    estrella.style.transition = 'all 0.8s ease';

    document.body.appendChild(estrella);

    setTimeout(() => {
      estrella.style.opacity = '0';
      estrella.style.transform = 'translate(-50%, -35px) scale(0.2) rotate(90deg)';
    }, 20);
    setTimeout(() => estrella.remove(), 850);
  });
}
/* ---------- 5) CARRUSEL INFINITO DE SERVICIOS ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const track = document.getElementById('servicesTrack');
  if (!track || track.dataset.loopReady === 'true') return;

  const originalCards = Array.from(track.children);
  const firstGroup = document.createElement('div');
  firstGroup.className = 'services-group services-group-original';
  originalCards.forEach(card => firstGroup.appendChild(card));

  const secondGroup = firstGroup.cloneNode(true);
  secondGroup.className = 'services-group services-group-copy';
  secondGroup.setAttribute('aria-hidden', 'true');
  secondGroup.querySelectorAll('.service').forEach(card => {
    card.classList.remove('reveal', 'visible');
    card.removeAttribute('id');
  });

  track.replaceChildren(firstGroup, secondGroup);
  track.dataset.loopReady = 'true';
});
