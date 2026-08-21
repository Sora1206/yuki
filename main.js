(function () {
  // Splash Screen
  var splash = document.getElementById('splash');
  function dismissSplash() {
    splash.classList.add('hide');
    setTimeout(() => { splash.style.display = 'none'; }, 700);
  }
  setTimeout(dismissSplash, 1700);
  splash.addEventListener('click', dismissSplash);

  // Live UTC+8 Clock
  function updateClock() {
    const now = new Date();
    const options = { timeZone: 'Asia/Shanghai', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' };
    const clockEl = document.getElementById('live-clock');
    if (clockEl) clockEl.innerText = now.toLocaleTimeString('en-US', options) + ' UTC+8';
  }
  setInterval(updateClock, 1000);
  updateClock();

  // 3D Card Hover Tilt
  const cards = document.querySelectorAll('.bento-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -3;
      const rotateY = ((x - centerX) / centerX) * 3;
      // Cards apply their own localized 3D perspective to preserve fixed background integrity
      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    });
  });

  // Toast Functionality
  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.innerText = msg;
    toast.classList.add("show");
    setTimeout(() => { toast.classList.remove("show"); }, 2600);
  }
  window.copyDiscord = function() {
    const discordTag = "sora_haruki";
    navigator.clipboard.writeText(discordTag).then(() => {
      showToast("Copied Discord tag: " + discordTag);
    }).catch(() => {
      prompt("Copy Discord tag:", discordTag);
    });
  };

  // Real-Time Discord Presence via Lanyard
  const DISCORD_USER_ID = "643106469058838590"; 
  let lanyardSocket = null;
  let heartbeatInterval = null;
  let spotifyInterval = null;
  let activityTimerInterval = null; 

  function formatDuration(ms) {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  }

  function formatElapsed(startTimeMs) {
    const diffSec = Math.floor((Date.now() - startTimeMs) / 1000);
    const hrs = Math.floor(diffSec / 3600);
    const min = Math.floor((diffSec % 3600) / 60);
    const sec = diffSec % 60;
    if (hrs > 0) return `${hrs}:${min < 10 ? '0' : ''}${min}:${sec < 10 ? '0' : ''}${sec} elapsed`;
    return `${min}:${sec < 10 ? '0' : ''}${sec} elapsed`;
  }

  function updatePresenceUI(d) {
    if (!d) return;
    const statusBadge = document.getElementById('discord-status-badge');
    const statusText = document.getElementById('discord-status-text');
    const avatarPip = document.getElementById('avatar-pip');
    const deviceBadges = document.getElementById('device-badges');
    const customStatusEl = document.getElementById('discord-custom-status');
    const customStatusVal = document.getElementById('custom-status-val');
    const customEmoji = document.getElementById('custom-emoji');

    const activityType = document.getElementById('activity-type');
    const activityName = document.getElementById('activity-name');
    const activityState = document.getElementById('activity-state');
    const activityTime = document.getElementById('activity-time');
    const activityIcon = document.getElementById('activity-icon');
    const spotifyWrap = document.getElementById('spotify-progress-wrap');
    const spotifyFill = document.getElementById('spotify-fill');
    const spotifyCur = document.getElementById('spotify-cur');
    const spotifyTot = document.getElementById('spotify-tot');

    const rawStatus = d.discord_status || 'offline';
    statusBadge.className = 'status-badge ' + rawStatus;
    avatarPip.className = 'avatar-status-pip ' + rawStatus;

    const statusLabels = { online: 'Ruling Sanguinem', idle: 'Plotting in shadows', dnd: 'Do Not Disturb', offline: 'Slumbering' };
    statusText.innerText = statusLabels[rawStatus] || 'Third Progenitor';

    let devicesHTML = '';
    if (d.active_on_discord_desktop) devicesHTML += '<span title="Desktop App">💻</span>';
    if (d.active_on_discord_mobile) devicesHTML += '<span title="Mobile App">📱</span>';
    if (d.active_on_discord_web) devicesHTML += '<span title="Web Client">🌐</span>';
    if (deviceBadges) deviceBadges.innerHTML = devicesHTML || '<span title="Sanguinem">🦇</span>';

    if (d.activities && d.activities.length > 0) {
      const custom = d.activities.find(a => a.type === 4);
      if (custom && custom.state) {
        customStatusEl.style.display = 'flex';
        customStatusVal.innerText = custom.state;
        customEmoji.innerText = custom.emoji ? (custom.emoji.name || '💬') : '💬';
      } else customStatusEl.style.display = 'none';
    } else customStatusEl.style.display = 'none';

    if (spotifyInterval) { clearInterval(spotifyInterval); spotifyInterval = null; }
    if (activityTimerInterval) { clearInterval(activityTimerInterval); activityTimerInterval = null; }

    // Spotify Priority
    if (d.listening_to_spotify && d.spotify) {
      const s = d.spotify;
      activityType.innerText = 'LISTENING TO SPOTIFY';
      activityName.innerText = s.song;
      activityState.innerText = `by ${s.artist}`;
      activityTime.innerText = s.album;
      activityIcon.src = s.album_art_url || 'krull2.jpg';
      spotifyWrap.style.display = 'flex';

      function updateSpotifyProgress() {
        const now = Date.now();
        const start = s.timestamps.start;
        const end = s.timestamps.end;
        const current = Math.min(Math.max(now - start, 0), end - start);
        const percent = ((current / (end - start)) * 100).toFixed(1);
        spotifyFill.style.width = percent + '%';
        spotifyCur.innerText = formatDuration(current);
        spotifyTot.innerText = formatDuration(end - start);
      }
      updateSpotifyProgress();
      spotifyInterval = setInterval(updateSpotifyProgress, 1000);
      return;
    }

    // Game/Application Priority
    const gameActivity = d.activities && d.activities.find(a => a.type === 0 || a.type === 1 || a.type === 2);
    if (gameActivity) {
      spotifyWrap.style.display = 'none';
      activityType.innerText = gameActivity.type === 1 ? 'STREAMING' : 'PLAYING GAME';
      activityName.innerText = gameActivity.name;
      activityState.innerText = gameActivity.details || gameActivity.state || 'In Session';
      
      if (gameActivity.timestamps && gameActivity.timestamps.start) {
        const startMs = gameActivity.timestamps.start;
        activityTime.innerText = formatElapsed(startMs);
        activityTimerInterval = setInterval(() => {
          const timeEl = document.getElementById('activity-time');
          if (timeEl) timeEl.innerText = formatElapsed(startMs);
        }, 1000);
      } else {
        activityTime.innerText = 'Active in Sanguinem';
      }

      if (gameActivity.assets && gameActivity.assets.large_image) {
        if (gameActivity.assets.large_image.startsWith('mp:external/')) {
          activityIcon.src = `https://media.discordapp.net/external/${gameActivity.assets.large_image.replace('mp:external/', '')}`;
        } else {
          activityIcon.src = `https://cdn.discordapp.com/app-assets/${gameActivity.application_id}/${gameActivity.assets.large_image}.png`;
        }
      } else { activityIcon.src = 'krull2.jpg'; }
      return;
    }

    // Default Fallback
    spotifyWrap.style.display = 'none';
    activityType.innerText = 'SANGUINEM STATUS';
    activityName.innerText = rawStatus === 'offline' ? 'Slumbering in the Coffin' : 'Ruling the Vampire Capital';
    activityState.innerText = 'Third Progenitor';
    activityTime.innerText = 'Live • Sanguinem';
    activityIcon.src = 'krull2.jpg';
  }

  function initLanyardREST() {
    fetch(`https://api.lanyard.rest/v1/users/${DISCORD_USER_ID}`)
      .then(r => r.json())
      .then(res => { if (res.success && res.data) updatePresenceUI(res.data); })
      .catch(err => console.log('Lanyard REST error:', err));
  }

  function initLanyardWS() {
    try {
      lanyardSocket = new WebSocket('wss://api.lanyard.rest/socket');
      lanyardSocket.onmessage = function (event) {
        const msg = JSON.parse(event.data);
        if (msg.op === 1) {
          heartbeatInterval = setInterval(() => {
            if (lanyardSocket && lanyardSocket.readyState === WebSocket.OPEN) lanyardSocket.send(JSON.stringify({ op: 3 }));
          }, msg.d.heartbeat_interval);
          lanyardSocket.send(JSON.stringify({ op: 2, d: { subscribe_to_id: DISCORD_USER_ID } }));
        }
        if (msg.op === 0 && (msg.t === 'INIT_STATE' || msg.t === 'PRESENCE_UPDATE')) updatePresenceUI(msg.d);
      };
      lanyardSocket.onclose = function () {
        if (heartbeatInterval) clearInterval(heartbeatInterval);
        setTimeout(initLanyardWS, 5000);
      };
    } catch (e) { console.log('WebSocket failed', e); }
  }
  initLanyardREST();
  initLanyardWS();

  // Vampire Cursor / Blood Particles Fix (Aligned Perfectly to Screen Now)
  const netCanvas = document.getElementById('net');
  const netCtx = netCanvas.getContext('2d');
  let w, h, particles = [], trailBats = [];
  const PALETTE = ['239, 68, 68', '220, 38, 38', '190, 18, 60', '159, 18, 57', '244, 114, 182'];

  function sizeNetCanvas() {
    w = window.innerWidth; h = window.innerHeight;
    netCanvas.width = w; netCanvas.height = h;
  }

  function drawBat(ctx, x, y, size, color, alpha, angle) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle); ctx.scale(size / 15, size / 15);
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.bezierCurveTo(3, 5, 8, 8, 12, 0); ctx.bezierCurveTo(8, 2, 5, -1, 4, -3); 
    ctx.lineTo(2, -6); ctx.lineTo(1, -3); ctx.lineTo(-1, -3); ctx.lineTo(-2, -6); 
    ctx.lineTo(-4, -3); ctx.bezierCurveTo(-5, -1, -8, 2, -12, 0); ctx.bezierCurveTo(-8, 8, -3, 5, 0, 2); 
    ctx.fillStyle = `rgba(${color}, ${alpha})`;
    ctx.shadowBlur = 8; ctx.shadowColor = `rgba(${color}, ${alpha})`;
    ctx.fill(); ctx.restore();
  }

  function makeParticles() {
    const count = Math.max(35, Math.min(Math.round((w * h) / 13000), 80));
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: -(Math.random() * 0.45 + 0.15),
        r: Math.random() * 2.2 + 1.1, color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        pulse: Math.random() * Math.PI * 2, wobbleSpeed: Math.random() * 0.035 + 0.015
      });
    }
  }

  function spawnBatTrail(x, y, maxRadius = 15, customColor = '239, 68, 68') {
    if (trailBats.length > 30) trailBats.shift();
    trailBats.push({
      x: x, y: y, size: maxRadius / 2, maxSize: maxRadius, alpha: 0.9, color: customColor,
      angle: (Math.random() - 0.5) * 0.5, vx: (Math.random() - 0.5) * 1.5, vy: -Math.random() * 1.5 - 0.5, time: Math.random() * 100 
    });
  }

  function stepNet() {
    netCtx.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.pulse += p.wobbleSpeed; p.x += p.vx + Math.sin(p.pulse) * 0.3; p.y += p.vy;
      if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20;
      const currentRadius = p.r + Math.sin(p.pulse) * 0.4;
      netCtx.beginPath(); netCtx.arc(p.x, p.y, Math.max(0.6, currentRadius), 0, Math.PI * 2);
      netCtx.fillStyle = `rgba(${p.color}, 0.75)`; netCtx.shadowBlur = 10; netCtx.shadowColor = `rgba(${p.color}, 0.8)`;
      netCtx.fill(); netCtx.shadowBlur = 0;
    }
    for (let k = trailBats.length - 1; k >= 0; k--) {
      const bat = trailBats[k];
      bat.x += bat.vx; bat.y += bat.vy; bat.size += 0.3; bat.alpha -= 0.015; bat.time += 1;
      if (bat.alpha <= 0 || bat.size >= bat.maxSize) { trailBats.splice(k, 1); continue; }
      const wobble = Math.sin(bat.time * 0.2) * 0.3;
      drawBat(netCtx, bat.x, bat.y, bat.size, bat.color, bat.alpha, bat.angle + wobble);
    }
    requestAnimationFrame(stepNet);
  }

  let lastTrailTime = 0;
  window.addEventListener('mousemove', function (e) {
    const now = Date.now();
    if (now - lastTrailTime > 60) {
      // clientX and clientY are completely aligned to the fixed canvas now
      spawnBatTrail(e.clientX, e.clientY, 15, PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      lastTrailTime = now;
    }
  });
  window.addEventListener('click', function (e) { spawnBatTrail(e.clientX, e.clientY, 35, '244, 114, 182'); });
  window.addEventListener('resize', () => { sizeNetCanvas(); makeParticles(); });
  sizeNetCanvas(); makeParticles(); stepNet();

  // Audio Visualizer Embedded in PSP Card
  const bgm = document.getElementById('bgm');
  const toggle = document.getElementById('soundToggle');
  const vizCanvas = document.getElementById('viz');
  const vizCtx = vizCanvas.getContext('2d');
  let audioCtx, analyser, freqData;

  function sizeViz() {
    const parent = vizCanvas.parentElement;
    vizCanvas.width = parent.clientWidth;
    vizCanvas.height = 280; // Expands to properly fill the new styling
  }
  window.addEventListener('resize', sizeViz);
  sizeViz();

  function setupVisualizer() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaElementSource(bgm);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.88;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      drawViz();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function drawViz() {
    requestAnimationFrame(drawViz);
    if (!analyser) return;
    analyser.getByteFrequencyData(freqData);
    
    const vw = vizCanvas.width;
    const vh = vizCanvas.height;
    vizCtx.clearRect(0, 0, vw, vh);

    const n = freqData.length;
    const points = [];
    for (let i = 0; i < n; i++) {
      const x = i * vw / (n - 1);
      // Increased scaling multiplier to 0.95 so peaks travel much higher
      const value = (freqData[i] / 255) * 0.95; 
      const y = vh - (value * vh);
      points.push({ x, y });
    }

    vizCtx.beginPath();
    vizCtx.moveTo(0, vh);
    vizCtx.lineTo(points[0].x, points[0].y);
    for (let i = 0; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2;
      const yc = (points[i].y + points[i + 1].y) / 2;
      vizCtx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
    }
    vizCtx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    vizCtx.lineTo(vw, vh);
    vizCtx.closePath();
    
    vizCtx.fillStyle = 'rgba(239, 68, 68, 0.4)'; // Slightly more opacity for impact
    vizCtx.fill();
  }

  bgm.volume = 0.85;
  bgm.muted = true;

  function togglePlayPause() {
    setupVisualizer();
    if (bgm.paused || bgm.muted) {
      bgm.muted = false;
      bgm.play();
      toggle.classList.add('playing');
    } else {
      bgm.pause();
      toggle.classList.remove('playing');
    }
  }

  toggle.addEventListener('click', togglePlayPause);

  // Restore Spacebar capability & Prevent page scrolling
  window.addEventListener('keydown', function(e) {
    if (e.code === 'Space') {
      e.preventDefault(); 
      togglePlayPause();
    }
  });

})();