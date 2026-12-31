/**
 * AetherWeather — Live Weather Dashboard with Fetch API
 * Uses Open-Meteo Geocoding & Forecast APIs (no API key required).
 */
(() => {
  const GEO_API = 'https://geocoding-api.open-meteo.com/v1/search';
  const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

  const WORLD_CITIES = [
    { name: 'New Delhi', country: 'India', lat: 28.6139, lon: 77.209 },
    { name: 'Mumbai', country: 'India', lat: 19.076, lon: 72.8777 },
    { name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503 },
    { name: 'New York', country: 'United States', lat: 40.7128, lon: -74.006 },
    { name: 'London', country: 'United Kingdom', lat: 51.5072, lon: -0.1276 },
    { name: 'Paris', country: 'France', lat: 48.8566, lon: 2.3522 },
    { name: 'Dubai', country: 'UAE', lat: 25.2048, lon: 55.2708 },
    { name: 'Sydney', country: 'Australia', lat: -33.8688, lon: 151.2093 },
    { name: 'Reykjavik', country: 'Iceland', lat: 64.1466, lon: -21.9426 },
    { name: 'Rio de Janeiro', country: 'Brazil', lat: -22.9068, lon: -43.1729 },
  ];

  // State
  const state = {
    unit: localStorage.getItem('aw_unit') || 'C',
    recentCities: JSON.parse(localStorage.getItem('aw_recent') || '["New Delhi","Tokyo","London","New York","Paris","Dubai"]'),
    currentLocation: null,
    currentData: null,
    worldData: [],
    lastQuery: 'Tokyo',
  };

  // DOM Elements
  const el = {
    searchForm: document.getElementById('search-form'),
    searchBox: document.getElementById('search-box'),
    cityInput: document.getElementById('city-input'),
    clearBtn: document.getElementById('clear-input-btn'),
    validationMsg: document.getElementById('validation-msg'),
    locateBtn: document.getElementById('locate-btn'),
    unitBtns: document.querySelectorAll('.unit-btn'),
    recentChips: document.getElementById('recent-chips'),
    errorState: document.getElementById('error-state'),
    errorTitle: document.getElementById('error-title'),
    errorDesc: document.getElementById('error-description'),
    retryBtn: document.getElementById('retry-btn'),
    dashboardContent: document.getElementById('dashboard-content'),
    heroCard: document.getElementById('current-weather-card'),
    metricsGrid: document.getElementById('metrics-grid'),
    forecastGrid: document.getElementById('forecast-grid'),
    worldGrid: document.getElementById('world-grid'),
    refreshWorldBtn: document.getElementById('refresh-world-btn'),
  };

  // Unit Conversion Helpers
  function formatTemp(celsius, withUnit = true) {
    const val = state.unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
    const rounded = Math.round(val);
    return withUnit ? `${rounded}°${state.unit}` : `${rounded}°`;
  }

  function convertTempNumber(celsius) {
    return Math.round(state.unit === 'F' ? (celsius * 9) / 5 + 32 : celsius);
  }

  function formatWind(kmh) {
    if (state.unit === 'F') {
      return `${Math.round(kmh * 0.621371)} mph`;
    }
    return `${Math.round(kmh)} km/h`;
  }

  function windCompass(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(deg / 45) % 8];
  }

  function formatLocalTime(timezone) {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toLocaleString();
    }
  }

  function formatDayName(dateStr, index) {
    if (index === 0) return 'Today';
    if (index === 1) return 'Tomorrow';
    const d = new Date(`${dateStr}T12:00:00`);
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  }

  function formatShortDate(dateStr) {
    const d = new Date(`${dateStr}T12:00:00`);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  // Input Validation
  function validateCityInput(rawValue) {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return 'Please enter a city name before searching.';
    }
    if (trimmed.length < 2) {
      return 'City name must be at least 2 characters long.';
    }
    if (!/^[a-zA-Z\u00C0-\u024F\s\-'.]+$/.test(trimmed)) {
      return 'Please use valid letters only (no numbers or special symbols).';
    }
    return null;
  }

  function showValidationError(message) {
    el.validationMsg.textContent = message;
    el.searchBox.classList.remove('invalid');
    // Force reflow so shake animation replays
    void el.searchBox.offsetWidth;
    el.searchBox.classList.add('invalid');
  }

  function clearValidationError() {
    el.validationMsg.textContent = '';
    el.searchBox.classList.remove('invalid');
  }

  // Error Banner
  function showErrorState(title, description) {
    el.errorTitle.textContent = title;
    el.errorDesc.textContent = description;
    el.errorState.classList.remove('hidden');
  }

  function hideErrorState() {
    el.errorState.classList.add('hidden');
  }

  // Skeleton Loaders
  function renderMainSkeleton() {
    el.heroCard.innerHTML = `<div class="skeleton skel-hero"></div>`;
    el.metricsGrid.innerHTML = Array.from({ length: 4 })
      .map(() => `<div class="skeleton skel-metric"></div>`)
      .join('');
    el.forecastGrid.innerHTML = Array.from({ length: 5 })
      .map(() => `<div class="skeleton skel-forecast"></div>`)
      .join('');
  }

  function renderWorldSkeleton() {
    el.worldGrid.innerHTML = WORLD_CITIES.map(() => `<div class="skeleton skel-world"></div>`).join('');
  }

  // Animated Temperature Counter
  function animateValue(element, target, suffix = '°') {
    const start = 0;
    const duration = 550;
    const startTime = performance.now();

    function tick(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (target - start) * eased);
      element.textContent = `${current}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  }

  // Fetch Functions (Async/Await)
  async function geocodeCity(cityName) {
    const url = `${GEO_API}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Geocoding service error (HTTP ${response.status})`);
    }
    const data = await response.json();
    if (!data.results || data.results.length === 0) {
      const notFound = new Error(`No matching city found for "${cityName}".`);
      notFound.code = 'CITY_NOT_FOUND';
      throw notFound;
    }
    const place = data.results[0];
    return {
      name: place.name,
      country: place.country || place.admin1 || '',
      lat: place.latitude,
      lon: place.longitude,
    };
  }

  async function fetchForecast(lat, lon) {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max',
      timezone: 'auto',
      forecast_days: '5',
    });

    const response = await fetch(`${WEATHER_API}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Weather API error (HTTP ${response.status})`);
    }
    return response.json();
  }

  async function loadCityWeather(cityName) {
    state.lastQuery = cityName;
    hideErrorState();
    renderMainSkeleton();

    try {
      const location = await geocodeCity(cityName);
      const data = await fetchForecast(location.lat, location.lon);
      state.currentLocation = location;
      state.currentData = data;

      addRecentCity(location.name);
      renderAllCurrent();
      highlightSelectedWorldCity(location.name);
    } catch (err) {
      if (err.code === 'CITY_NOT_FOUND') {
        showErrorState(
          'City Not Found',
          `We couldn't locate "${cityName}". Check the spelling or pick one of the suggested cities below.`
        );
      } else {
        showErrorState(
          'Unable to Fetch Weather',
          err.message || 'A network error occurred while contacting the weather API.'
        );
      }
      // Restore previous valid UI if available
      if (state.currentData && state.currentLocation) {
        renderAllCurrent();
      }
    }
  }

  async function loadCoordinatesWeather(lat, lon, label = 'Your Location', country = 'GPS') {
    hideErrorState();
    renderMainSkeleton();

    try {
      const data = await fetchForecast(lat, lon);
      state.currentLocation = { name: label, country, lat, lon };
      state.currentData = data;
      renderAllCurrent();
      highlightSelectedWorldCity('');
    } catch (err) {
      showErrorState('Location Weather Unavailable', err.message || 'Could not retrieve weather for your coordinates.');
    }
  }

  // Parallel Fetch for World Cities
  async function loadWorldWeather() {
    renderWorldSkeleton();
    el.refreshWorldBtn.classList.add('spinning');

    try {
      const results = await Promise.all(
        WORLD_CITIES.map(async (city) => {
          const data = await fetchForecast(city.lat, city.lon);
          return { city, data };
        })
      );
      state.worldData = results;
      renderWorldGrid();
    } catch (err) {
      el.worldGrid.innerHTML = `
        <p style="color: var(--danger); grid-column: 1 / -1;">
          Failed to load global cities: ${err.message}
        </p>
      `;
    } finally {
      el.refreshWorldBtn.classList.remove('spinning');
    }
  }

  // Theme & Canvas Sync
  function applyWeatherTheme(weatherCode, isDay) {
    const info = window.WeatherIcons.describe(weatherCode, isDay);
    document.body.className = info.theme;
    window.WeatherCanvas.setMode(info.effect);
    return info;
  }

  // Dynamic DOM Rendering
  function renderAllCurrent() {
    if (!state.currentData || !state.currentLocation) return;
    const { current, daily, timezone } = state.currentData;
    const loc = state.currentLocation;
    const info = applyWeatherTheme(current.weather_code, current.is_day);

    // 1. Hero Card
    el.heroCard.innerHTML = `
      <div class="hero-top">
        <div>
          <span class="location-badge">
            <span>●</span> ${loc.country || 'Live Station'}
          </span>
          <h2 class="hero-city">${loc.name}</h2>
          <p class="hero-meta">${formatLocalTime(timezone)}</p>
        </div>
        <div class="hero-icon-stage" aria-label="${info.label}">
          ${info.svg}
        </div>
      </div>

      <div class="hero-bottom">
        <div>
          <div class="hero-temp-wrap">
            <span class="hero-temp" id="animated-hero-temp">0°</span>
            <div>
              <div class="hero-condition">${info.label}</div>
              <div class="hero-feels">Feels like ${formatTemp(current.apparent_temperature)}</div>
            </div>
          </div>
        </div>
        <div class="hero-hi-lo">
          <span>H: ${formatTemp(daily.temperature_2m_max[0])}</span>
          <span>L: ${formatTemp(daily.temperature_2m_min[0])}</span>
        </div>
      </div>
    `;

    const tempEl = document.getElementById('animated-hero-temp');
    animateValue(tempEl, convertTempNumber(current.temperature_2m), `°${state.unit}`);

    // 2. Metrics Grid
    const metrics = [
      {
        label: 'Humidity',
        value: `${current.relative_humidity_2m}%`,
        sub: current.relative_humidity_2m > 70 ? 'Humid air' : 'Comfortable moisture',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
      },
      {
        label: 'Wind',
        value: formatWind(current.wind_speed_10m),
        sub: `Direction: ${windCompass(current.wind_direction_10m)} (${current.wind_direction_10m}°)`,
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>`,
      },
      {
        label: 'UV Index',
        value: `${Math.round(daily.uv_index_max[0])}`,
        sub: daily.uv_index_max[0] >= 6 ? 'High — sun protection advised' : 'Moderate to low exposure',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/></svg>`,
      },
      {
        label: 'Pressure',
        value: `${Math.round(current.surface_pressure)} hPa`,
        sub: current.surface_pressure >= 1013 ? 'High pressure system' : 'Low pressure system',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
      },
    ];

    el.metricsGrid.innerHTML = metrics
      .map(
        (m, idx) => `
        <article class="metric-card" style="animation-delay: ${idx * 70}ms">
          <div class="metric-head">
            <span>${m.label}</span>
            ${m.icon}
          </div>
          <div class="metric-value">${m.value}</div>
          <div class="metric-sub">${m.sub}</div>
        </article>
      `
      )
      .join('');

    // 3. 5-Day Forecast Grid
    el.forecastGrid.innerHTML = daily.time
      .map((dateStr, idx) => {
        const wInfo = window.WeatherIcons.describe(daily.weather_code[idx], 1);
        const precip = daily.precipitation_probability_max[idx] ?? 0;
        return `
          <article class="forecast-card" style="animation-delay: ${idx * 80}ms">
            <div>
              <div class="forecast-day">${formatDayName(dateStr, idx)}</div>
              <div class="forecast-date">${formatShortDate(dateStr)}</div>
            </div>
            <div class="forecast-icon">${wInfo.svg}</div>
            <div class="forecast-desc">${wInfo.label}</div>
            <div class="forecast-temps">
              <span class="temp-max">${formatTemp(daily.temperature_2m_max[idx], false)}</span>
              <span class="temp-min">${formatTemp(daily.temperature_2m_min[idx], false)}</span>
            </div>
            <span class="precip-pill">💧 ${precip}%</span>
          </article>
        `;
      })
      .join('');
  }

  function renderWorldGrid() {
    if (!state.worldData.length) return;
    el.worldGrid.innerHTML = state.worldData
      .map(({ city, data }, idx) => {
        const cur = data.current;
        const wInfo = window.WeatherIcons.describe(cur.weather_code, cur.is_day);
        const isSelected =
          state.currentLocation &&
          state.currentLocation.name.toLowerCase() === city.name.toLowerCase();

        return `
          <button
            type="button"
            class="world-card ${isSelected ? 'selected' : ''}"
            data-city="${city.name}"
            style="animation-delay: ${idx * 55}ms"
          >
            <div class="world-card-top">
              <div>
                <div class="world-city">${city.name}</div>
                <div class="world-country">${city.country}</div>
              </div>
              <div class="world-icon">${wInfo.svg}</div>
            </div>
            <div class="world-card-bottom">
              <span class="world-temp">${formatTemp(cur.temperature_2m)}</span>
              <span class="world-cond">${wInfo.label}</span>
            </div>
          </button>
        `;
      })
      .join('');
  }

  function highlightSelectedWorldCity(cityName) {
    document.querySelectorAll('.world-card').forEach((card) => {
      const match = card.dataset.city.toLowerCase() === cityName.toLowerCase();
      card.classList.toggle('selected', match);
    });
  }

  // Recent Cities Management
  function addRecentCity(name) {
    const filtered = state.recentCities.filter((c) => c.toLowerCase() !== name.toLowerCase());
    state.recentCities = [name, ...filtered].slice(0, 6);
    localStorage.setItem('aw_recent', JSON.stringify(state.recentCities));
    renderRecentChips();
  }

  function renderRecentChips() {
    el.recentChips.innerHTML = state.recentCities
      .map((city) => {
        const active =
          state.currentLocation &&
          state.currentLocation.name.toLowerCase() === city.toLowerCase();
        return `<button type="button" class="city-chip ${active ? 'active' : ''}" data-city="${city}">${city}</button>`;
      })
      .join('');
  }

  // Event Listeners
  el.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = el.cityInput.value;
    const error = validateCityInput(raw);
    if (error) {
      showValidationError(error);
      return;
    }
    clearValidationError();
    loadCityWeather(raw.trim());
  });

  el.cityInput.addEventListener('input', () => {
    clearValidationError();
    el.clearBtn.classList.toggle('hidden', el.cityInput.value.length === 0);
  });

  el.clearBtn.addEventListener('click', () => {
    el.cityInput.value = '';
    el.clearBtn.classList.add('hidden');
    clearValidationError();
    el.cityInput.focus();
  });

  el.recentChips.addEventListener('click', (e) => {
    const btn = e.target.closest('.city-chip');
    if (!btn) return;
    el.cityInput.value = btn.dataset.city;
    el.clearBtn.classList.remove('hidden');
    clearValidationError();
    loadCityWeather(btn.dataset.city);
  });

  el.worldGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.world-card');
    if (!card) return;
    const cityName = card.dataset.city;
    el.cityInput.value = cityName;
    el.clearBtn.classList.remove('hidden');
    clearValidationError();
    loadCityWeather(cityName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  el.unitBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.unit === state.unit);
    btn.addEventListener('click', () => {
      const newUnit = btn.dataset.unit;
      if (state.unit === newUnit) return;
      state.unit = newUnit;
      localStorage.setItem('aw_unit', newUnit);
      el.unitBtns.forEach((b) => b.classList.toggle('active', b.dataset.unit === newUnit));
      renderAllCurrent();
      renderWorldGrid();
    });
  });

  el.locateBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showErrorState('Geolocation Unsupported', 'Your browser does not support GPS location.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        loadCoordinatesWeather(pos.coords.latitude, pos.coords.longitude, 'Current Location', 'GPS');
      },
      () => {
        showErrorState(
          'Location Access Denied',
          'Permission to access your location was denied. You can search for any city manually above.'
        );
      }
    );
  });

  el.retryBtn.addEventListener('click', () => {
    loadCityWeather(state.lastQuery);
  });

  document.querySelectorAll('.suggestion-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      el.cityInput.value = chip.dataset.city;
      el.clearBtn.classList.remove('hidden');
      loadCityWeather(chip.dataset.city);
    });
  });

  el.refreshWorldBtn.addEventListener('click', loadWorldWeather);

  // Initialize Dashboard
  renderRecentChips();
  loadCityWeather(state.recentCities[0] || 'Tokyo');
  loadWorldWeather();
})();
