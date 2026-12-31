/**
 * Atmospheric Canvas Engine
 * Renders 60fps weather-reactive background particles (stars, sun motes, rain, lightning, snow, mist).
 */
window.WeatherCanvas = (() => {
  const canvas = document.getElementById('weather-canvas');
  const ctx = canvas.getContext('2d');

  let width = 0;
  let height = 0;
  let mode = 'clear-day';
  let particles = [];
  let shootingStars = [];
  let lightningAlpha = 0;
  let nextLightningAt = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function initParticles() {
    particles = [];
    shootingStars = [];

    if (mode === 'clear-night') {
      const count = Math.min(140, Math.floor((width * height) / 11000));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: random(0, width),
          y: random(0, height),
          r: random(0.6, 2.1),
          phase: random(0, Math.PI * 2),
          speed: random(0.015, 0.04),
        });
      }
    } else if (mode === 'clear-day' || mode === 'partly-day') {
      const count = 42;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: random(0, width),
          y: random(0, height),
          r: random(1.5, 4.2),
          vx: random(-0.25, 0.25),
          vy: random(-0.45, -0.1),
          alpha: random(0.12, 0.45),
        });
      }
    } else if (mode === 'rain' || mode === 'storm') {
      const count = mode === 'storm' ? 170 : 120;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: random(0, width),
          y: random(0, height),
          len: random(14, 28),
          vy: random(11, 18),
          vx: random(-2.2, -1.2),
          alpha: random(0.2, 0.55),
        });
      }
    } else if (mode === 'snow') {
      const count = 95;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: random(0, width),
          y: random(0, height),
          r: random(1.5, 4.5),
          vy: random(0.7, 2.1),
          sway: random(0, Math.PI * 2),
          swaySpeed: random(0.01, 0.03),
          alpha: random(0.4, 0.9),
        });
      }
    } else {
      // cloudy or fog
      const count = mode === 'fog' ? 18 : 12;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: random(-150, width + 150),
          y: random(0, height),
          r: random(90, 220),
          vx: random(0.15, 0.45),
          alpha: mode === 'fog' ? random(0.05, 0.12) : random(0.03, 0.08),
        });
      }
    }
  }

  function setMode(newMode) {
    if (mode === newMode) return;
    mode = newMode;
    lightningAlpha = 0;
    nextLightningAt = performance.now() + random(1800, 4500);
    initParticles();
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);

    if (mode === 'clear-night') {
      for (const s of particles) {
        s.phase += s.speed;
        const alpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.fillStyle = `rgba(224, 231, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (Math.random() < 0.008 && shootingStars.length < 2) {
        shootingStars.push({
          x: random(width * 0.15, width * 0.85),
          y: random(20, height * 0.35),
          vx: random(7, 11),
          vy: random(3, 5),
          life: 1,
        });
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.x += st.vx;
        st.y += st.vy;
        st.life -= 0.025;
        if (st.life <= 0) {
          shootingStars.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.vx * 6, st.y - st.vy * 6);
        grad.addColorStop(0, `rgba(255, 255, 255, ${st.life})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x - st.vx * 6, st.y - st.vy * 6);
        ctx.stroke();
      }
    } else if (mode === 'clear-day' || mode === 'partly-day') {
      // Subtle top-right sun glow
      const glow = ctx.createRadialGradient(width * 0.85, height * 0.12, 10, width * 0.85, height * 0.12, 340);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = random(0, width);
        }
        ctx.fillStyle = `rgba(254, 240, 138, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 'rain' || mode === 'storm') {
      if (mode === 'storm') {
        if (now > nextLightningAt) {
          lightningAlpha = random(0.28, 0.55);
          nextLightningAt = now + random(2400, 6200);
        }
        if (lightningAlpha > 0) {
          ctx.fillStyle = `rgba(216, 180, 254, ${lightningAlpha})`;
          ctx.fillRect(0, 0, width, height);
          lightningAlpha *= 0.86;
          if (lightningAlpha < 0.01) lightningAlpha = 0;
        }
      }

      ctx.lineWidth = 1.4;
      for (const r of particles) {
        r.x += r.vx;
        r.y += r.vy;
        if (r.y > height) {
          r.y = -30;
          r.x = random(0, width + 80);
        }
        ctx.strokeStyle = `rgba(125, 211, 252, ${r.alpha})`;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x + r.vx * 1.4, r.y + r.len);
        ctx.stroke();
      }
    } else if (mode === 'snow') {
      for (const f of particles) {
        f.sway += f.swaySpeed;
        f.x += Math.sin(f.sway) * 0.6;
        f.y += f.vy;
        if (f.y > height + 10) {
          f.y = -10;
          f.x = random(0, width);
        }
        ctx.fillStyle = `rgba(240, 249, 255, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const c of particles) {
        c.x += c.vx;
        if (c.x - c.r > width) c.x = -c.r;
        const grad = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.r);
        grad.addColorStop(0, `rgba(226, 232, 240, ${c.alpha})`);
        grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);

  return { setMode };
})();
