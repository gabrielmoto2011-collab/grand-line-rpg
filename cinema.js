const Cinema = (() => {
  const stage = document.getElementById('voyage');
  const canvas = document.getElementById('cinema-canvas');
  const ctx = canvas.getContext('2d');
  const caption = document.getElementById('cinema-cue');
  const floating = document.getElementById('cinema-float');
  const motion = document.getElementById('cinema-motion');
  const expand = document.getElementById('cinema-expand');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const climates = ['Mar aberto', 'Tempestade', 'Neblina', 'Noite', 'Porto'];
  const cues = {
    chapter:  { tag: 'Nova cena', title: 'A aventura continua', sound: 'playWind' },
    weather:  { tag: 'Clima da mesa', title: 'Mudança no horizonte', sound: 'playThunder' },
    round:    { tag: 'Ordem da mesa', title: 'Nova rodada', sound: 'playBell' },
    turn:     { tag: 'Próximo turno', title: 'Vez de um tripulante', sound: 'playClick' },
    pause:    { tag: 'Dados', title: 'Rolagens pausadas', sound: 'playImpact' },
    resume:   { tag: 'Dados', title: 'Rolagens liberadas', sound: 'playBell' },
    thunder:  { tag: 'O céu se fecha', title: 'Trovão', sound: 'playThunder' },
    surge:    { tag: 'Segurem-se!', title: 'Onda gigante', sound: 'playThunder' },
    battle:   { tag: 'Prepare a tripulação', title: 'Confronto!', sound: 'playBattleRoar' },
    alert:    { tag: 'Sino de bordo', title: 'Atenção, tripulação!', sound: 'playBell' },
    slash:    { tag: 'Efeito de combate', title: 'Golpe de espada', sound: 'playSword' },
    horn:     { tag: 'Chamado do mestre', title: 'Trombeta de batalha', sound: 'playBattleRoar' },
    victory:  { tag: 'Celebração', title: 'Vitória!', sound: 'playFanfare' },
    end:      { tag: 'Fim da sessão', title: 'Continua na próxima aventura', sound: 'playFanfare' },
    critical: { tag: 'Rolagem máxima', title: 'Acerto crítico!', sound: 'playImpact' }
  };

  const random = (min, max) => min + Math.random() * (max - min);
  const drops = Array.from({ length: 196 }, () => ({
    x: Math.random(), y: Math.random(), depth: random(.25, 1)
  }));
  const stars = Array.from({ length: 55 }, () => ({
    x: Math.random(), y: Math.random() * .52, phase: random(0, 6.3), size: random(.4, 1.6)
  }));
  let width = 0, height = 0;
  let weather = 'Mar aberto', intensity = 2;
  let nearViewport = false;
  let manualReduction = false;
  let requestedFrame = 0;
  let captionTimer;
  let lightningAt = -Infinity, surgeAt = -Infinity;
  let nextLightning = 0;
  let bolt = [];

  function reduced() {
    return manualReduction || motionPreference.matches;
  }

  function updateMotion() {
    stage.classList.toggle('cinema-quiet', reduced());
    floating.classList.toggle('cinema-quiet', reduced());
    motion.setAttribute('aria-pressed', String(reduced()));
    motion.disabled = motionPreference.matches;
    updateLoop();
  }

  function resize() {
    if (!ctx) return;
    const ratio = Math.min(devicePixelRatio, 1.5);
    width = stage.clientWidth;
    height = stage.clientHeight;
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function updateLoop() {
    const visible = ctx && nearViewport && !stage.hidden && !document.hidden && !reduced();
    if (visible && !requestedFrame) requestedFrame = requestAnimationFrame(draw);
    if (!visible && requestedFrame) {
      cancelAnimationFrame(requestedFrame);
      requestedFrame = 0;
      ctx.clearRect(0, 0, width, height);
    }
  }

  function drawWave(time, baseline, amplitude, frequency, speed, fill, crest) {
    ctx.beginPath();
    for (let x = -8; x <= width + 8; x += 8) {
      const phase = x * frequency + time * speed;
      const y = baseline + Math.sin(phase) * amplitude + Math.sin(phase * 1.82 - time) * amplitude * .35;
      if (x < 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = crest;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.lineTo(width + 8, height);
    ctx.lineTo(-8, height);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawRain(time) {
    const diagonal = 23 + intensity * 7;
    ctx.lineCap = 'round';
    for (const drop of drops.slice(0, 80 + intensity * 36)) {
      const depth = drop.depth;
      const y = ((drop.y + time * (.36 + depth * .65)) % 1) * (height + 80) - 40;
      const x = ((drop.x + time * (.10 + depth * .14)) % 1) * (width + 120) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - diagonal * depth, y - 47 * depth);
      ctx.strokeStyle = 'rgba(167, 225, 247, ' + (.06 + depth * .37) + ')';
      ctx.lineWidth = depth * 1.6;
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  function strike(now) {
    if (reduced() || now - lightningAt < 1500) return;
    const origin = random(.60, .86);
    bolt = Array.from({ length: 9 }, (_, index) => ({
      x: origin - index * .013 + random(-.035, .035), y: index * .075 - .02
    }));
    lightningAt = now;
    nextLightning = now + random(10500, 19000);
  }

  function drawLightning(age) {
    ctx.save();
    ctx.globalAlpha = Math.pow(1 - age / 720, 2);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    bolt.forEach(({ x, y }, i) => {
      if (i === 0) ctx.moveTo(x * width, y * height);
      else ctx.lineTo(x * width, y * height);
    });
    ctx.lineWidth = 13;
    ctx.strokeStyle = 'rgba(130, 192, 247, .36)';
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#86c7ff';
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#d6f3ff';
    ctx.stroke();
    ctx.restore();
  }

  function draw(now) {
    const time = now / 1000;
    const storm = weather === 'Tempestade';
    ctx.clearRect(0, 0, width, height);
    if (storm && now > nextLightning) strike(now);
    if (now - lightningAt < 720) drawLightning(now - lightningAt);

    if (weather === 'Noite') {
      for (const star of stars) {
        ctx.fillStyle = 'rgba(222, 235, 255, ' + (.45 + .25 * Math.sin(time * .9 + star.phase)) + ')';
        ctx.fillRect(star.x * width, star.y * height, star.size, star.size);
      }
    }

    const surgeProgress = (now - surgeAt) / 2400;
    const swell = surgeProgress < 1 ? Math.sin(surgeProgress * Math.PI) * height * .42 : 0;
    const strength = storm ? 2 + intensity : weather === 'Porto' ? .7 : 1.2;
    drawWave(time, height * .86 - swell * .7, 5 * strength, .011, .7, '#0a3c4d55', '#78c7d753');
    drawWave(time, height * .93 - swell, 7 * strength, .009, -1.15, '#071827a0', '#7daaba5c');
    if (storm) drawRain(time);
    requestedFrame = requestAnimationFrame(draw);
  }

  function setWeather(name, strength = 2) {
    const next = climates.includes(name) ? name : 'Mar aberto';
    if (next !== weather) nextLightning = performance.now() + 8000;
    weather = next;
    intensity = [1, 2, 3].includes(strength) ? strength : 2;
    stage.dataset.weather = weather;
    stage.dataset.intensity = intensity;
    document.body.dataset.voyageWeather = weather;
    updateLoop();
  }

  function play(kind, title) {
    if (!Object.prototype.hasOwnProperty.call(cues, kind) || stage.hidden) return null;
    const effect = cues[kind];
    const label = typeof title === 'string' && title ? title : effect.title;
    clearTimeout(captionTimer);
    caption.hidden = true;
    caption.dataset.kind = kind;
    document.getElementById('cinema-cue-tag').textContent = effect.tag;
    document.getElementById('cinema-cue-title').textContent = label;
    void caption.offsetWidth;
    caption.hidden = false;
    captionTimer = setTimeout(() => { caption.hidden = true; }, 3900);
    const now = performance.now();
    if (kind === 'thunder') strike(now);
    if (kind === 'surge' && !reduced()) surgeAt = now;

    const bounds = stage.getBoundingClientRect();
    const available = Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 72);
    if (available < Math.min(bounds.height * .55, 205)) {
      floating.append(caption);
    } else {
      stage.append(caption);
    }
    return effect.sound;
  }

  motion.addEventListener('click', () => {
    manualReduction = !manualReduction;
    updateMotion();
  });
  motionPreference.addEventListener('change', updateMotion);
  if (stage.requestFullscreen && document.fullscreenEnabled) {
    expand.hidden = false;
    expand.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement === stage) await document.exitFullscreen();
        else await stage.requestFullscreen();
      } catch {
        showToast('O navegador bloqueou a tela cheia.', 'warning');
      }
    });
    document.addEventListener('fullscreenchange', () => {
      expand.textContent = document.fullscreenElement === stage ? 'Sair da tela cheia' : 'Tela cheia';
    });
  }
  document.addEventListener('visibilitychange', updateLoop);
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    nearViewport = entry.isIntersecting;
    updateLoop();
  }).observe(stage);
  updateMotion();

  return { setWeather, play };
})();
