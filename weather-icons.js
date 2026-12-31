/**
 * Weather Icons & WMO Code Mapper
 * Maps Open-Meteo WMO weather codes to animated SVG icons, labels, themes, and canvas modes.
 */
window.WeatherIcons = (() => {
  const SVG_DEFS = `
    <defs>
      <linearGradient id="sunGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fde047" />
        <stop offset="100%" stop-color="#f97316" />
      </linearGradient>
      <linearGradient id="moonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#e0e7ff" />
        <stop offset="100%" stop-color="#818cf8" />
      </linearGradient>
      <linearGradient id="cloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#f8fafc" />
        <stop offset="100%" stop-color="#cbd5e1" />
      </linearGradient>
      <linearGradient id="darkCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#94a3b8" />
        <stop offset="100%" stop-color="#475569" />
      </linearGradient>
    </defs>
  `;

  function sunIcon() {
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        <g class="anim-spin-slow">
          <line x1="32" y1="6" x2="32" y2="13" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="32" y1="51" x2="32" y2="58" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="6" y1="32" x2="13" y2="32" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="51" y1="32" x2="58" y2="32" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="13.6" y1="13.6" x2="18.5" y2="18.5" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="45.5" y1="45.5" x2="50.4" y2="50.4" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="50.4" y1="13.6" x2="45.5" y2="18.5" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="18.5" y1="45.5" x2="13.6" y2="50.4" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
        </g>
        <circle class="anim-pulse-sun" cx="32" cy="32" r="14" fill="url(#sunGrad)" />
      </svg>
    `;
  }

  function moonIcon() {
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        <path class="anim-pulse-sun" d="M41.5 39.2A16.5 16.5 0 0 1 24.8 22.5a16.4 16.4 0 0 1 2.2-8.2A17 17 0 1 0 49.7 37a16.4 16.4 0 0 1-8.2 2.2Z" fill="url(#moonGrad)" />
        <circle class="anim-star-twinkle" cx="46" cy="18" r="2.2" fill="#e0e7ff" />
        <circle class="anim-star-twinkle" style="animation-delay:0.9s" cx="53" cy="27" r="1.5" fill="#c7d2fe" />
        <circle class="anim-star-twinkle" style="animation-delay:1.5s" cx="20" cy="14" r="1.4" fill="#e0e7ff" />
      </svg>
    `;
  }

  function partlyCloudyIcon(isDay) {
    const celestial = isDay
      ? `<circle class="anim-pulse-sun" cx="23" cy="24" r="10" fill="url(#sunGrad)" />`
      : `<path class="anim-pulse-sun" d="M27 28a10 10 0 0 1-10-10c0-1.7.4-3.3 1.2-4.7A10.5 10.5 0 1 0 31.7 26.8c-1.4.8-3 1.2-4.7 1.2Z" fill="url(#moonGrad)" />`;
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        ${celestial}
        <path class="anim-cloud-drift" d="M45 45H22a9 9 0 0 1-.8-18A11 11 0 0 1 42.5 24a8.5 8.5 0 0 1 2.5 21Z" fill="url(#cloudGrad)" />
      </svg>
    `;
  }

  function cloudyIcon() {
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        <path class="anim-cloud-drift-alt" d="M47 36H27a7 7 0 0 1-.5-14A8.5 8.5 0 0 1 43 20a6.5 6.5 0 0 1 4 16Z" fill="url(#darkCloudGrad)" opacity="0.7" />
        <path class="anim-cloud-drift" d="M44 47H20a9 9 0 0 1-.8-18A11 11 0 0 1 40.5 26a8.5 8.5 0 0 1 3.5 21Z" fill="url(#cloudGrad)" />
      </svg>
    `;
  }

  function fogIcon() {
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        <path class="anim-cloud-drift" d="M44 37H20a8.5 8.5 0 0 1-.8-17A10.5 10.5 0 0 1 39.8 17.5a8 8 0 0 1 4.2 19.5Z" fill="url(#cloudGrad)" />
        <line class="anim-cloud-drift-alt" x1="15" y1="44" x2="49" y2="44" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round" />
        <line class="anim-cloud-drift" x1="19" y1="51" x2="45" y2="51" stroke="#94a3b8" stroke-width="3" stroke-linecap="round" />
      </svg>
    `;
  }

  function rainIcon() {
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        <path class="anim-cloud-drift" d="M45 39H20a9 9 0 0 1-.8-18A11 11 0 0 1 40.5 18a8.5 8.5 0 0 1 4.5 21Z" fill="url(#darkCloudGrad)" />
        <line class="anim-rain-1" x1="23" y1="43" x2="20" y2="51" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" />
        <line class="anim-rain-2" x1="33" y1="43" x2="30" y2="51" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" />
        <line class="anim-rain-3" x1="43" y1="43" x2="40" y2="51" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" />
      </svg>
    `;
  }

  function snowIcon() {
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        <path class="anim-cloud-drift" d="M45 39H20a9 9 0 0 1-.8-18A11 11 0 0 1 40.5 18a8.5 8.5 0 0 1 4.5 21Z" fill="url(#cloudGrad)" />
        <circle class="anim-snow-1" cx="23" cy="46" r="2.4" fill="#e0f2fe" />
        <circle class="anim-snow-2" cx="33" cy="47" r="2.4" fill="#e0f2fe" />
        <circle class="anim-snow-3" cx="42" cy="46" r="2.4" fill="#e0f2fe" />
      </svg>
    `;
  }

  function stormIcon() {
    return `
      <svg class="w-svg" viewBox="0 0 64 64" fill="none">
        ${SVG_DEFS}
        <path class="anim-cloud-drift" d="M46 38H20a9 9 0 0 1-.8-18A11 11 0 0 1 40.5 17a8.5 8.5 0 0 1 5.5 21Z" fill="url(#darkCloudGrad)" />
        <polygon class="anim-lightning" points="34,36 26,48 32,48 29,58 40,44 33,44" fill="#fde047" />
        <line class="anim-rain-1" x1="21" y1="42" x2="18" y2="49" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" />
        <line class="anim-rain-3" x1="44" y1="42" x2="41" y2="49" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" />
      </svg>
    `;
  }

  function describe(code, isDay = 1) {
    const day = Boolean(isDay);
    if (code === 0) {
      return {
        label: day ? 'Clear Sky' : 'Clear Night',
        theme: day ? 'theme-clear-day' : 'theme-clear-night',
        effect: day ? 'clear-day' : 'clear-night',
        svg: day ? sunIcon() : moonIcon(),
      };
    }
    if (code === 1 || code === 2) {
      return {
        label: code === 1 ? 'Mainly Clear' : 'Partly Cloudy',
        theme: day ? 'theme-clear-day' : 'theme-clear-night',
        effect: day ? 'partly-day' : 'clear-night',
        svg: partlyCloudyIcon(day),
      };
    }
    if (code === 3) {
      return {
        label: 'Overcast',
        theme: 'theme-cloudy',
        effect: 'cloudy',
        svg: cloudyIcon(),
      };
    }
    if (code === 45 || code === 48) {
      return {
        label: 'Foggy',
        theme: 'theme-cloudy',
        effect: 'fog',
        svg: fogIcon(),
      };
    }
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
      const heavy = [65, 82].includes(code);
      return {
        label: heavy ? 'Heavy Rain' : 'Rain Showers',
        theme: 'theme-rain',
        effect: 'rain',
        svg: rainIcon(),
      };
    }
    if ([71, 73, 75, 77, 85, 86].includes(code)) {
      return {
        label: code === 75 || code === 86 ? 'Heavy Snow' : 'Snowfall',
        theme: 'theme-snow',
        effect: 'snow',
        svg: snowIcon(),
      };
    }
    if ([95, 96, 99].includes(code)) {
      return {
        label: 'Thunderstorm',
        theme: 'theme-storm',
        effect: 'storm',
        svg: stormIcon(),
      };
    }
    return {
      label: 'Cloudy',
      theme: 'theme-cloudy',
      effect: 'cloudy',
      svg: cloudyIcon(),
    };
  }

  return { describe };
})();
