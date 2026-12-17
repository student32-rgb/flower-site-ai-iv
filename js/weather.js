/* Прогноз погоди в стилі погодного застосунку (блок «Погода в саду»).
   Дані: Open-Meteo.com (безкоштовно, без ключа, ліцензія CC BY 4.0 — посилання на джерело є під блоком).
   Мова береться з <html lang>, тож той самий файл працює для UA та EN сторінок.
   Фон розділу й анімація (сніг, дощ, хмари, сонце) залежать від погоди зараз: section[data-sky].
   Якщо прогноз не завантажився (немає інтернету або сайт відкрито там, де зовнішні запити заборонені),
   блок показує повідомлення замість карток. */
(function () {
  'use strict';

  var section = document.getElementById('weather');
  var grid = document.getElementById('weather-grid');
  var tip = document.getElementById('weather-tip');
  if (!section || !grid) return;

  /* Координати саду: Київ (адреса на сайті вигадана, тож беремо центр міста) */
  var LAT = 50.45;
  var LON = 30.52;
  var TIMEOUT = 8000;
  var URL = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&wind_speed_unit=ms&timezone=Europe%2FKyiv&forecast_days=5';

  var lang = document.documentElement.lang === 'en' ? 'en' : 'uk';
  var T = {
    uk: {
      now: 'Зараз в саду', today: 'Сьогодні',
      feels: 'Відчувається як', wind: 'Вітер', windUnit: 'м/с', humidity: 'Вологість', rain: 'Опади',
      max: 'Макс.', min: 'Мін.',
      error: 'Не вдалося завантажити прогноз. Спробуйте оновити сторінку пізніше.',
      codes: { clear: 'Ясно', partly: 'Мінлива хмарність', cloudy: 'Хмарно', fog: 'Туман', drizzle: 'Мряка', rain: 'Дощ', snow: 'Сніг', storm: 'Гроза' },
      tipIndoor: 'Сьогодні сиро або холодно — саме час для екскурсії «Тропіки під склом»: в оранжереї завжди тепло.',
      tipOutdoor: 'Сьогодні гарна погода для прогулянки — радимо екскурсію «Сад у чотирьох сезонах».',
      tipNeutral: 'Одягніться за погодою — і до зустрічі в саду! А в оранжереї тепло за будь-якої погоди.',
      tipLink: 'Обрати екскурсію'
    },
    en: {
      now: 'Now in the garden', today: 'Today',
      feels: 'Feels like', wind: 'Wind', windUnit: 'm/s', humidity: 'Humidity', rain: 'Precipitation',
      max: 'High', min: 'Low',
      error: 'We couldn’t load the forecast. Please try reloading the page later.',
      codes: { clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorm' },
      tipIndoor: 'It’s wet or cold today — a perfect time for the “Tropics Under Glass” tour: the greenhouse is always warm.',
      tipOutdoor: 'Lovely weather for a walk today — try “The Garden in Four Seasons” tour.',
      tipNeutral: 'Dress for the weather and see you in the garden! The greenhouse is warm whatever the weather.',
      tipLink: 'Choose a tour'
    }
  }[lang];

  /* Коди погоди WMO → тип і значок */
  function kind(code) {
    if (code === 0) return 'clear';
    if (code <= 2) return 'partly';
    if (code === 3) return 'cloudy';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return 'cloudy';
  }
  var ICON = { clear: 'i-sun', partly: 'i-cloud-sun', cloudy: 'i-cloud', fog: 'i-fog', drizzle: 'i-rain', rain: 'i-rain', snow: 'i-snow', storm: 'i-storm' };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icon(id, cls) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }
  function deg(n) {
    var r = Math.round(n);
    return (r < 0 ? '−' + Math.abs(r) : String(r)) + '°';
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  var locale = lang === 'en' ? 'en-GB' : 'uk-UA';
  var fmtDay = new Intl.DateTimeFormat(locale, { weekday: 'long' });
  var fmtShort = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  var fmtDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' });

  /* Анімація на фоні розділу: краплі, сніжинки, хмари або сонячне сяйво */
  function effects(k) {
    var old = section.querySelector('.weather__fx');
    if (old) old.remove();
    var fx = el('div', 'weather__fx');
    fx.setAttribute('aria-hidden', 'true');
    var i, s;
    if (k === 'rain' || k === 'drizzle' || k === 'storm') {
      var n = k === 'drizzle' ? 24 : 48;
      for (i = 0; i < n; i++) {
        s = el('span', 'fx-drop');
        s.style.left = (Math.random() * 100).toFixed(1) + '%';
        s.style.animationDuration = (0.6 + Math.random() * 0.5).toFixed(2) + 's';
        s.style.animationDelay = (-Math.random() * 2).toFixed(2) + 's';
        fx.appendChild(s);
      }
      if (k === 'storm') fx.appendChild(el('span', 'fx-flash'));
    } else if (k === 'snow') {
      for (i = 0; i < 46; i++) {
        s = el('span', 'fx-flake');
        var size = 3 + Math.random() * 5;
        s.style.width = s.style.height = size.toFixed(1) + 'px';
        s.style.left = (Math.random() * 100).toFixed(1) + '%';
        s.style.animationDuration = (7 + Math.random() * 7).toFixed(1) + 's';
        s.style.animationDelay = (-Math.random() * 14).toFixed(1) + 's';
        s.style.opacity = (0.5 + Math.random() * 0.5).toFixed(2);
        fx.appendChild(s);
      }
    } else if (k === 'clear' || k === 'partly') {
      fx.appendChild(el('span', 'fx-sun'));
      if (k === 'partly') { fx.appendChild(el('span', 'fx-cloud fx-cloud--1')); }
    } else {
      fx.appendChild(el('span', 'fx-cloud fx-cloud--1'));
      fx.appendChild(el('span', 'fx-cloud fx-cloud--2'));
      fx.appendChild(el('span', 'fx-cloud fx-cloud--3'));
    }
    section.insertBefore(fx, section.firstChild);
  }

  function stat(label, value) {
    var li = el('li');
    li.appendChild(el('span', 'weather__stat-label', label));
    li.appendChild(el('span', 'weather__stat-value', value));
    return li;
  }

  function render(json) {
    var d = json.daily;
    var c = json.current || null;
    var codeNow = c && c.weather_code != null ? c.weather_code : d.weather_code[0];
    var kNow = kind(codeNow);
    section.setAttribute('data-sky', kNow);
    /* Кольори неба задано на <main>: їх використовує й рядок годин роботи над погодою */
    var main = section.closest('main');
    if (main) main.setAttribute('data-sky', kNow);
    effects(kNow);

    grid.textContent = '';

    /* Велика картка «Зараз» */
    var now = el('article', 'weather__now');
    var head = el('div', 'weather__now-head');
    head.appendChild(el('h3', 'weather__now-title', c ? T.now : T.today));
    head.appendChild(el('p', 'weather__now-date', cap(fmtDay.format(new Date(d.time[0] + 'T12:00:00'))) + ', ' + fmtDate.format(new Date(d.time[0] + 'T12:00:00'))));
    now.appendChild(head);

    var main = el('div', 'weather__now-main');
    main.appendChild(icon(ICON[kNow], 'weather__now-icon weather__now-icon--' + kNow));
    main.appendChild(el('p', 'weather__now-temp', deg(c ? c.temperature_2m : d.temperature_2m_max[0])));
    now.appendChild(main);

    now.appendChild(el('p', 'weather__now-desc', T.codes[kNow]));
    now.appendChild(el('p', 'weather__now-range', T.max + ' ' + deg(d.temperature_2m_max[0]) + '  ·  ' + T.min + ' ' + deg(d.temperature_2m_min[0])));

    var stats = el('ul', 'weather__stats');
    if (c && c.apparent_temperature != null) stats.appendChild(stat(T.feels, deg(c.apparent_temperature)));
    if (c && c.wind_speed_10m != null) stats.appendChild(stat(T.wind, Math.round(c.wind_speed_10m) + ' ' + T.windUnit));
    if (c && c.relative_humidity_2m != null) stats.appendChild(stat(T.humidity, Math.round(c.relative_humidity_2m) + '%'));
    if (d.precipitation_probability_max[0] != null) stats.appendChild(stat(T.rain, d.precipitation_probability_max[0] + '%'));
    now.appendChild(stats);
    grid.appendChild(now);

    /* Наступні дні */
    var days = el('div', 'weather__days');
    for (var i = 1; i < d.time.length; i++) {
      var date = new Date(d.time[i] + 'T12:00:00');
      var k = kind(d.weather_code[i]);
      var card = el('article', 'weather__day');
      card.appendChild(el('h3', 'weather__name', cap(fmtShort.format(date)).replace('.', '')));
      card.appendChild(el('p', 'weather__date', fmtDate.format(date)));
      card.appendChild(icon(ICON[k], 'weather__icon weather__icon--' + k));
      card.appendChild(el('p', 'weather__desc', T.codes[k]));
      var temp = el('p', 'weather__temp');
      temp.appendChild(el('span', 'weather__max', deg(d.temperature_2m_max[i])));
      temp.appendChild(el('span', 'weather__min', deg(d.temperature_2m_min[i])));
      card.appendChild(temp);
      var p = d.precipitation_probability_max[i];
      if (p != null) {
        var rain = el('p', 'weather__rain');
        rain.appendChild(icon('i-drop', 'ico'));
        rain.appendChild(el('span', null, p + '%'));
        rain.setAttribute('aria-label', T.rain + ': ' + p + '%');
        card.appendChild(rain);
      }
      days.appendChild(card);
    }
    grid.appendChild(days);

    /* Порада на сьогодні */
    if (tip) {
      var max0 = d.temperature_2m_max[0];
      var p0 = d.precipitation_probability_max[0] || 0;
      var k0 = kind(d.weather_code[0]);
      var text = T.tipNeutral;
      if (p0 >= 60 || max0 < 3 || k0 === 'rain' || k0 === 'snow' || k0 === 'storm' || kNow === 'rain' || kNow === 'snow' || kNow === 'storm') text = T.tipIndoor;
      else if (max0 >= 15 && p0 < 40) text = T.tipOutdoor;
      tip.textContent = '';
      tip.appendChild(icon('i-leaf', 'ico'));
      tip.appendChild(el('span', null, text + ' '));
      var a = el('a', null, T.tipLink);
      a.href = '#tours';
      tip.appendChild(a);
      tip.hidden = false;
    }
    grid.setAttribute('aria-busy', 'false');
  }

  function fail() {
    grid.textContent = '';
    var box = el('p', 'weather__error');
    box.appendChild(icon('i-cloud', 'ico'));
    box.appendChild(el('span', null, T.error));
    grid.appendChild(box);
    grid.setAttribute('aria-busy', 'false');
  }

  var ctrl = 'AbortController' in window ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, TIMEOUT);
  fetch(URL, ctrl ? { signal: ctrl.signal } : {})
    .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
    .then(function (json) {
      clearTimeout(timer);
      var d = json && json.daily;
      if (!d || !d.time || !d.time.length) throw new Error('no data');
      render(json);
    })
    .catch(function () { clearTimeout(timer); fail(); });
})();
