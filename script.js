/**
 * Islam Times - Islamic Prayer Times App
 * Full rewrite: reliable loading, live countdown, working Qibla compass,
 * notifications, PWA install, light/dark mode, share, settings.
 */

// ─── Arabic prayer names lookup ───────────────────────────────────────
const ARABIC = {
    Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر',
    Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء'
};

// ─── Main 5 prayers used for next-prayer logic ────────────────────────
const MAIN_PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

// ─── Country → cities mapping (kept compact; add more as needed) ──────
const CITIES = {
    'Egypt': ['Cairo','Alexandria','Giza','Port Said','Suez','Luxor','Aswan','Asyut','Ismailia','Zagazig','Tanta','Mansoura','Hurghada','Minya','Damietta'],
    'Saudi Arabia': ['Mecca','Medina','Riyadh','Jeddah','Dammam','Taif','Khobar','Tabuk','Abha','Najran'],
    'UAE': ['Dubai','Abu Dhabi','Sharjah','Ajman','Ras Al Khaimah'],
    'Turkey': ['Istanbul','Ankara','Izmir','Bursa','Adana','Gaziantep','Konya','Antalya'],
    'Pakistan': ['Karachi','Lahore','Islamabad','Rawalpindi','Faisalabad','Multan','Peshawar','Quetta'],
    'Bangladesh': ['Dhaka','Chittagong','Khulna','Rajshahi','Sylhet'],
    'Indonesia': ['Jakarta','Bandung','Surabaya','Medan','Semarang','Makassar'],
    'Malaysia': ['Kuala Lumpur','George Town','Johor Bahru','Ipoh','Shah Alam'],
    'India': ['Mumbai','Delhi','Bangalore','Hyderabad','Ahmedabad','Chennai','Kolkata','Lucknow','Patna','Jaipur'],
    'United States': ['New York','Los Angeles','Chicago','Houston','Detroit','Chicago','Dearborn','Jersey City'],
    'United Kingdom': ['London','Birmingham','Manchester','Bradford','Leicester'],
    'Canada': ['Toronto','Montreal','Vancouver','Calgary','Edmonton','Ottawa'],
    'Australia': ['Sydney','Melbourne','Brisbane','Perth','Adelaide'],
    'Germany': ['Berlin','Hamburg','Munich','Cologne','Frankfurt'],
    'France': ['Paris','Marseille','Lyon','Lille','Toulouse'],
    'Morocco': ['Casablanca','Rabat','Fès','Marrakech','Meknès','Agadir'],
    'Tunisia': ['Tunis','Sfax','Sousse','Kairouan'],
    'Algeria': ['Algiers','Oran','Constantine','Annaba'],
    'Libya': ['Tripoli','Benghazi','Misrata'],
    'Jordan': ['Amman','Zarqa','Irbid'],
    'Lebanon': ['Beirut','Tripoli','Sidon'],
    'Syria': ['Damascus','Aleppo','Homs'],
    'Iraq': ['Baghdad','Basra','Mosul','Erbil','Najaf','Karbala'],
    'Iran': ['Tehran','Mashhad','Isfahan','Tabriz','Shiraz'],
    'Kuwait': ['Kuwait City'],
    'Qatar': ['Doha'],
    'Bahrain': ['Manama'],
    'Oman': ['Muscat','Salalah'],
    'Yemen': ['Sana\'a','Aden','Taiz'],
    'Sudan': ['Khartoum','Omdurman'],
    'Somalia': ['Mogadishu'],
    'Palestine': ['Gaza','Hebron','Nablus','Ramallah'],
    'Afghanistan': ['Kabul','Kandahar','Herat','Mazar-i-Sharif'],
    'Kazakhstan': ['Almaty','Nur-Sultan'],
    'Uzbekistan': ['Tashkent','Samarkand','Bukhara'],
    'Russia': ['Moscow','Saint Petersburg','Kazan','Ufa'],
    'China': ['Urumqi','Beijing','Shanghai'],
    'Nigeria': ['Lagos','Abuja','Kano','Ibadan'],
    'South Africa': ['Johannesburg','Cape Town','Durban'],
    'Kenya': ['Nairobi','Mombasa'],
    'Netherlands': ['Amsterdam','Rotterdam','The Hague'],
    'Belgium': ['Brussels','Antwerp'],
    'Sweden': ['Stockholm','Gothenburg','Malmö'],
    'Norway': ['Oslo'],
    'Denmark': ['Copenhagen'],
    'Switzerland': ['Zurich','Geneva','Basel'],
    'Austria': ['Vienna'],
    'Italy': ['Rome','Milan'],
    'Spain': ['Madrid','Barcelona'],
    'Greece': ['Athens','Thessaloniki'],
    'Bosnia and Herzegovina': ['Sarajevo','Banja Luka'],
    'Albania': ['Tirana'],
    'Kosovo': ['Pristina'],
    'North Macedonia': ['Skopje'],
    'Singapore': ['Singapore'],
    'Philippines': ['Cotabato','Marawi','Manila'],
    'Thailand': ['Bangkok','Pattani'],
    'Japan': ['Tokyo','Osaka'],
    'New Zealand': ['Auckland','Wellington'],
    'Brazil': ['São Paulo','Rio de Janeiro'],
    'Argentina': ['Buenos Aires'],
};

// ─── App class ────────────────────────────────────────────────────────
class IslamTimes {
    constructor() {
        const savedNotifOffset = parseInt(localStorage.getItem('it_notif_offset') || '10', 10);

        // Settings with localStorage persistence
        this.s = {
            timeFormat: localStorage.getItem('it_fmt') || '12',
            method: localStorage.getItem('it_method') || '5',
            theme: localStorage.getItem('it_theme') || 'dark',
            palette: localStorage.getItem('pt_palette') || (localStorage.getItem('it_theme') === 'light' ? 'light' : 'midnight'),
            notifs: localStorage.getItem('it_notifs') === 'true',
            notifOffset: [10, 15, 20, 25].includes(savedNotifOffset) ? savedNotifOffset : 10,
            notifSound: localStorage.getItem('it_notif_sound') !== 'false',
            notifSoundStyle: ['soft','double','wood'].includes(localStorage.getItem('pt_notif_sound_style')) ? localStorage.getItem('pt_notif_sound_style') : 'soft',
            notifVolume: Math.max(5,Math.min(80,Number(localStorage.getItem('pt_notif_volume') || 35))),
            school: localStorage.getItem('it_school') || '0'
        };

        // State
        this.loc = null;         // { lat, lng, city, country }
        this.locationMode = localStorage.getItem('it_location_mode') || 'auto';
        this.times = null;       // raw prayer times from API
        this.prayerTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        this.next = null;        // { name, time, diff (ms) }
        this.qibla = 0;          // bearing to Kaaba in degrees
        this.heading = 0;        // device compass heading
        this._cdInterval = null;
        this._clockInterval = null;
        this._pwaPrompt = null;
        this._notifTimers = [];
        this._orientationListening = false;
        this._orientationPermissionRequested = false;
        this._orientationHandler = null;
        this._smoothedHeading = null;
        this._eventsInterval = null;
        this._swRegistration = null;
        this._audioCtx = null;
        this._installing = false;

        window.prayerTimesApp = this;
        this.init();
    }

    // ─────────────────────────────────────────────
    // INIT
    // ─────────────────────────────────────────────
    init() {
        this._populateCountries();
        this._applySettings();
        const soundStyle=document.getElementById('notif-sound-style'); if(soundStyle)soundStyle.value=this.s.notifSoundStyle;
        const soundVolume=document.getElementById('notif-sound-volume'); if(soundVolume)soundVolume.value=this.s.notifVolume;
        this._setEl('notif-volume-label',this.s.notifVolume+'%');
        this._bindEvents();
        this._startClock();
        this._startEventCountdowns();

        if ('serviceWorker' in navigator) {
            const needsWarmCache = !navigator.serviceWorker.controller;
            const swUrl = new URL('./sw.js', window.location.href);
            navigator.serviceWorker.register(swUrl.href, { scope: './', updateViaCache: 'none' })
                .then(reg => {
                    this._swRegistration = reg;
                    reg.update().catch(() => {});
                    if (needsWarmCache) {
                        const refreshAfterControl = () => {
                            if (this.loc) this._fetchTimes();
                        };
                        navigator.serviceWorker.ready.then(() => {
                            if (navigator.serviceWorker.controller) refreshAfterControl();
                            else navigator.serviceWorker.addEventListener('controllerchange', refreshAfterControl, { once: true });
                        });
                    }
                })
                .catch(error => console.warn('WIRD offline support could not start:', error));
        }

        // Restore a chosen location first; automatic GPS is only used in Auto mode.
        let savedLocation = null;
        try { savedLocation = JSON.parse(localStorage.getItem('it_location') || 'null'); } catch (_) {}
        if (savedLocation && savedLocation.city && savedLocation.country) {
            this._setLocation({ ...savedLocation, mode: this.locationMode });
        } else {
            this.locationMode = 'auto';
            this._setLocation({ lat: 30.0444, lng: 31.2357, city: 'Cairo', country: 'Egypt', mode: 'auto' });
        }

        window.addEventListener('online', () => this._fetchTimes());
        if (this.locationMode !== 'manual') this._detectGPS();
    }

    // ─────────────────────────────────────────────
    // LOCATION
    // ─────────────────────────────────────────────
    _setLocation(loc) {
        this.loc = loc;
        this.locationMode = loc.mode || this.locationMode || 'auto';
        try {
            localStorage.setItem('it_location_mode', this.locationMode);
            localStorage.setItem('it_location', JSON.stringify({ lat: loc.lat, lng: loc.lng, city: loc.city, country: loc.country, method: loc.method }));
        } catch (_) {}
        this._setEl('loc-label', `${loc.city}, ${loc.country}`);
        this._setEl('qibla-from', `${loc.city}, ${loc.country}`);
        this._calcQibla();
        window.dispatchEvent(new Event('prayer-times-location-updated'));
        this._fetchTimes();
    }

    async _detectGPS() {
        if (!navigator.geolocation || this.locationMode === 'manual') return;
        try {
            const pos = await new Promise((res, rej) =>
                navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 300000 })
            );
            const { latitude: lat, longitude: lng } = pos.coords;
            if (this.locationMode === 'manual') return;
            const { city, country } = await this._reverseGeocode(lat, lng);
            if (this.locationMode !== 'manual') this._setLocation({ lat, lng, city, country, mode: 'auto' });
        } catch (_) { /* keep default Cairo */ }
    }

    async _reverseGeocode(lat, lng) {
        try {
            const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
            const d = await r.json();
            return { city: d.city || d.locality || 'Unknown', country: d.countryName || 'Unknown' };
        } catch (_) {
            return { city: `${lat.toFixed(3)}°`, country: `${lng.toFixed(3)}°` };
        }
    }

    async _searchCity() {
        const city = this._getEl('city-inp')?.value.trim();
        const country = this._getEl('country-sel')?.value;
        if (!country) { this._locErr('Please select a country first.'); return; }
        if (!city) { this._locErr('Please enter a city name.'); return; }

        const btn = this._getEl('search-btn');
        if (!btn) return;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>Searching...';
        btn.disabled = true;

        try {
            // Try geocoding for accurate coordinates
            const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&language=en&limit=1`);
            const d = await r.json();
            if (d.results?.length) {
                const g = d.results[0];
                this._setLocation({ lat: g.latitude, lng: g.longitude, city, country, mode: 'manual' });
            } else {
                // Fall back to city-based API endpoint
                this.loc = { city, country, method: 'city', mode: 'manual' };
                this.locationMode = 'manual';
                try { localStorage.setItem('it_location_mode', 'manual'); localStorage.setItem('it_location', JSON.stringify(this.loc)); } catch (_) {}
                this._setEl('loc-label', `${city}, ${country}`);
                window.dispatchEvent(new Event('prayer-times-location-updated'));
                this._setEl('qibla-from', `${city}, ${country}`);
                await this._fetchTimes();
            }
            this._closeLocPanel();
        } catch (e) {
            this._locErr('City not found. Please check the spelling.');
        } finally {
            btn.innerHTML = '<i class="fas fa-magnifying-glass"></i>Search';
            btn.disabled = false;
        }
    }

    // ─────────────────────────────────────────────
    // PRAYER TIMES API
    // ─────────────────────────────────────────────
    async _fetchTimes() {
        if (!this.loc) return;
        clearTimeout(this._retryTimer);
        const base = 'https://api.aladhan.com/v1';
        const ts = Math.floor(Date.now() / 1000);
        const url = this.loc.lat !== undefined
            ? `${base}/timings/${ts}?latitude=${this.loc.lat}&longitude=${this.loc.lng}&method=${this.s.method}&school=${this.s.school}`
            : `${base}/timingsByCity?city=${encodeURIComponent(this.loc.city)}&country=${encodeURIComponent(this.loc.country)}&method=${this.s.method}&school=${this.s.school}`;
        const cacheKey = 'it_last_times';
        let lastErr = null;
        for (let attempt = 0; attempt < 2; attempt++) {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 7000);
            try {
                const r = await fetch(url, { signal: ctrl.signal });
                const d = await r.json();
                if (d.code !== 200 || !d.data || !d.data.timings) throw new Error(d.status || 'API error');
                this.times = d.data.timings;
                this.prayerTimezone = d.data.meta?.timezone || this.prayerTimezone;
                this._setEl('countdown-location', this.loc?.city || 'Local time');
                try {
                    localStorage.setItem(cacheKey, JSON.stringify({
                        times: d.data.timings, date: d.data.date, timezone: d.data.meta?.timezone || this.prayerTimezone, method: this.s.method, school: this.s.school,
                        city: this.loc.city, country: this.loc.country, lat: this.loc.lat, lng: this.loc.lng, savedAt: Date.now()
                    }));
                } catch (_) {}
                this._updateDates(d.data.date);
                this._renderTimes();
                this._calcNext();
                this._startCountdown();
                if (this.s.notifs) this._scheduleNotifications();
                return;
            } catch (e) {
                lastErr = e;
                if (attempt < 1) await new Promise(res => setTimeout(res, 700));
            } finally {
                clearTimeout(timer);
            }
        }
        // All attempts failed: show last good times if we have them, then keep retrying.
        let shown = false;
        try {
            const c = JSON.parse(localStorage.getItem(cacheKey) || 'null');
            if (c && c.times && c.method === this.s.method && String(c.school ?? '0') === String(this.s.school) && c.city === this.loc.city && c.country === this.loc.country && c.lat === this.loc.lat && c.lng === this.loc.lng) {
                this.times = c.times;
                this.prayerTimezone = c.timezone || this.prayerTimezone;
                this._setEl('countdown-location', this.loc?.city || 'Local time');
                this._updateDates(c.date);
                this._renderTimes();
                this._calcNext();
                this._startCountdown();
                shown = true;
            }
        } catch (_) {}
        this._showErr(shown
            ? 'No connection. Showing your last saved prayer times. Retrying...'
            : 'Failed to load prayer times. Check your connection. Retrying...');
        this._retryTimer = setTimeout(() => this._fetchTimes(), 30000);
    }

    // ─────────────────────────────────────────────
    // RENDER DATES
    // ─────────────────────────────────────────────
    _updateDates(dateData) {
        const g = dateData.gregorian;
        const h = dateData.hijri;
        this._setEl('gregorian-date', `${g.weekday.en}, ${g.day} ${g.month.en} ${g.year}`);
        this._setEl('hijri-date', `${h.day} ${h.month.en} ${h.year} هـ`);
    }

    // ─────────────────────────────────────────────
    // RENDER PRAYER TIMES
    // ─────────────────────────────────────────────
    _renderTimes() {
        if (!this.times) return;
        const map = {
            Fajr: 'fajr-time', Sunrise: 'sunrise-time', Dhuhr: 'dhuhr-time',
            Asr: 'asr-time', Maghrib: 'maghrib-time', Isha: 'isha-time',
            Imsak: 'imsak-time', Midnight: 'midnight-time',
            Firstthird: 'firstthird-time', Lastthird: 'lastthird-time'
        };
        for (const [prayer, elId] of Object.entries(map)) {
            const raw = this.times[prayer] || this.times[prayer.charAt(0).toUpperCase() + prayer.slice(1)];
            if (raw) this._setEl(elId, this._fmt(raw));
        }
        this._highlightCurrent();
    }

    // ─────────────────────────────────────────────
    // FORMAT TIME  "14:30" → "2:30 PM" or "14:30"
    // ─────────────────────────────────────────────
    _fmt(t) {
        if (!t) return '--:--';
        // Strip seconds if present e.g. "05:12 (CEST)"
        const clean = t.replace(/\s+\(.*\)/, '').replace(/:\d\d$/, (m) => m.length > 3 ? '' : m).trim();
        if (this.s.timeFormat === '24') return clean;
        const [hStr, mStr] = clean.split(':');
        const h = parseInt(hStr);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12}:${mStr} ${ampm}`;
    }

    // ─────────────────────────────────────────────
    // NEXT PRAYER CALCULATION
    // ─────────────────────────────────────────────
    _zonedParts(date = new Date()) {
        const parts = new Intl.DateTimeFormat('en-GB', { timeZone: this.prayerTimezone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23' }).formatToParts(date);
        const out = {};
        for (const p of parts) if (p.type !== 'literal') out[p.type] = Number(p.value);
        return out;
    }

    _zonedTimeToDate(year, month, day, hour, minute) {
        const desired = Date.UTC(year, month - 1, day, hour, minute, 0);
        let guess = desired;
        for (let i = 0; i < 3; i++) {
            const p = this._zonedParts(new Date(guess));
            const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
            guess += desired - represented;
        }
        return new Date(guess);
    }

    _calcNext() {
        if (!this.times) return;
        const now = new Date();
        const local = this._zonedParts(now);
        const todayStart = Date.UTC(local.year, local.month - 1, local.day);
        let best = null;
        for (const name of MAIN_PRAYERS) {
            const raw = this.times[name];
            if (!raw) continue;
            const [h, m] = raw.replace(/\s+\(.*\)/,'').split(':').map(Number);
            let target = this._zonedTimeToDate(local.year, local.month, local.day, h, m);
            if (target.getTime() <= now.getTime()) {
                const tomorrow = new Date(todayStart + 86400000);
                target = this._zonedTimeToDate(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth()+1, tomorrow.getUTCDate(), h, m);
            }
            const diff = target.getTime() - now.getTime();
            if (!best || diff < best.diff) best = { name, time: raw, diff, timestamp: target.getTime() };
        }
        if (best) {
            this.next = best;
            this._setEl('next-name', best.name);
            this._setEl('next-arabic', ARABIC[best.name] || '');
            this._setEl('next-time', this._fmt(best.time));
            this._highlightCurrent();
            this._updateDayCycle(now);
        }
    }

    // ─────────────────────────────────────────────
    // COUNTDOWN TIMER
    // ─────────────────────────────────────────────
    _startCountdown() {
        if (this._cdInterval) clearInterval(this._cdInterval);
        this._cdInterval = setInterval(() => this._tickCountdown(), 1000);
        this._tickCountdown();
    }

    _tickCountdown() {
        if (!this.next) return;
        const now = new Date();
        let diff = (this.next.timestamp || now.getTime()) - now.getTime();
        if (diff <= 0) {
            this._calcNext();
            diff = (this.next?.timestamp || now.getTime()) - now.getTime();
        }
        diff = Math.max(0, diff);
        const hrs = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        const units = document.querySelectorAll('#countdown [data-countdown-unit]');
        if (units.length) {
            const values = {hours:hrs,minutes:mins,seconds:secs};
            units.forEach(el => { const key = el.dataset.countdownUnit; el.textContent = String(values[key] ?? 0).padStart(2,'0'); });
        } else this._setEl('countdown', `${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`);
        this._updateDayCycle(now);
        this._updateMobileReminder(now);
    }

    _updateDayCycle(now = new Date()) {
        if (!this.times) return;
        const toMinutes = key => {
            const raw = this.times[key];
            if (!raw) return null;
            const m = raw.replace(/\s+\(.*\)/,'').match(/^(\d{1,2}):(\d{2})/);
            return m ? Number(m[1])*60 + Number(m[2]) : null;
        };
        const sunrise = toMinutes('Sunrise'), sunset = toMinutes('Maghrib');
        if (sunrise === null || sunset === null) return;
        const p = this._zonedParts(now), minute = p.hour*60+p.minute;
        const span = Math.max(1,sunset-sunrise);
        const isDay = minute >= sunrise && minute < sunset;
        const progress = isDay ? Math.max(0,Math.min(100,(minute-sunrise)/span*100)) : (minute >= sunset ? 100 : 0);
        let phase = 'night', label = 'Night';
        if (minute >= sunrise && minute < sunrise+45) {phase='morning';label='Early morning';}
        else if (isDay && minute < sunset-45) {phase='day';label='Daytime';}
        else if (isDay) {phase='sunset';label='Sunset';}
        const card=document.getElementById('countdown-section');
        if(card)card.dataset.dayPhase=phase;
        const cycle=document.getElementById('day-cycle');
        if(cycle){cycle.dataset.cycle=isDay?'day':'night';cycle.setAttribute('aria-label',label);}
        const sky=document.getElementById('sky-visual');
        if(sky)sky.dataset.phase=phase;
        this._setEl('day-cycle-label',label);
    }

    // ─────────────────────────────────────────────
    // LIVE CLOCK
    // ─────────────────────────────────────────────
    _startClock() {
        this._updateClock();
        this._clockInterval = setInterval(() => this._updateClock(), 1000);
    }

    _updateClock() {
        const now = new Date();
        let s;
        if (this.s.timeFormat === '12') {
            s = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        } else {
            s = now.toTimeString().slice(0, 8);
        }
        this._setEl('current-time', s);
    }

    // ─────────────────────────────────────────────
    // ISLAMIC EVENTS COUNTDOWNS
    // ─────────────────────────────────────────────
    _startEventCountdowns() {
        this._updateEventCountdowns();
        if (this._eventsInterval) clearInterval(this._eventsInterval);
        this._eventsInterval = setInterval(() => this._updateEventCountdowns(), 60 * 60 * 1000);
    }

    _updateEventCountdowns() {
        const events = [
            { key: 'ramadan', month: 9, day: 1, dateEl: 'ramadan-date', countdownEl: 'ramadan-countdown' },
            { key: 'eidFitr', month: 10, day: 1, dateEl: 'eid-fitr-date', countdownEl: 'eid-fitr-countdown' },
            { key: 'eidAdha', month: 12, day: 10, dateEl: 'eid-adha-date', countdownEl: 'eid-adha-countdown' }
        ];

        for (const ev of events) {
            const target = this._findNextIslamicDate(ev.month, ev.day);
            if (!target) {
                this._setEl(ev.dateEl, 'Not available');
                this._setEl(ev.countdownEl, '--');
                continue;
            }

            this._setEl(ev.dateEl, target.toLocaleDateString('en-GB', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            }));
            this._setEl(ev.countdownEl, this._daysUntilLabel(target));
        }
    }

    _daysUntilLabel(targetDate) {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const target = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
        const days = Math.ceil((target - start) / 86400000);

        if (days <= 0) return 'Today';
        if (days === 1) return '1 day';
        return `${days} days`;
    }

    _findNextIslamicDate(targetMonth, targetDay) {
        const today = new Date();
        for (let i = 0; i < 900; i++) {
            const probe = new Date(today);
            probe.setDate(today.getDate() + i);
            probe.setHours(12, 0, 0, 0);

            const h = this._getIslamicDateParts(probe);
            if (!h) continue;
            if (h.month === targetMonth && h.day === targetDay) return probe;
        }
        return null;
    }

    _getIslamicDateParts(date) {
        try {
            const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
                day: 'numeric',
                month: 'numeric',
                year: 'numeric'
            });
            const parts = fmt.formatToParts(date);
            const day = parseInt(parts.find(p => p.type === 'day')?.value, 10);
            const month = parseInt(parts.find(p => p.type === 'month')?.value, 10);
            const year = parseInt(parts.find(p => p.type === 'year')?.value, 10);
            if ([day, month, year].some(Number.isNaN)) return null;
            return { day, month, year };
        } catch (_) {
            return null;
        }
    }

    // ─────────────────────────────────────────────
    // HIGHLIGHT CURRENT ACTIVE PRAYER CARD
    // ─────────────────────────────────────────────
    _highlightCurrent() {
        document.querySelectorAll('.prayer-card').forEach(c => c.classList.remove('active'));
        if (this.next) {
            const card = document.querySelector(`[data-prayer="${this.next.name}"]`);
            if (card) card.classList.add('active');
        }
    }

    // ─────────────────────────────────────────────
    // QIBLA COMPASS
    // ─────────────────────────────────────────────
    _calcQibla() {
        if (!this.loc || this.loc.lat === undefined) return;

        // Kaaba coordinates
        const kLat = 21.4225, kLng = 39.8262;
        const lat1 = this.loc.lat * Math.PI / 180;
        const lat2 = kLat * Math.PI / 180;
        const dLng = (kLng - this.loc.lng) * Math.PI / 180;

        const y = Math.sin(dLng) * Math.cos(lat2);
        const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
        let bearing = Math.atan2(y, x) * 180 / Math.PI;
        bearing = (bearing + 360) % 360;

        this.qibla = bearing;
        this._renderQibla();
    }

    _renderQibla() {
        const b = Math.round(this.qibla);
        this._setEl('qibla-deg', `${b}°`);
        this._setEl('debug-bearing', `${b}°`);

        // Direction name
        const dirs = [
            [337.5, 360, 'North ↑'], [0, 22.5, 'North ↑'],
            [22.5, 67.5, 'Northeast ↗'], [67.5, 112.5, 'East →'],
            [112.5, 157.5, 'Southeast ↘'], [157.5, 202.5, 'South ↓'],
            [202.5, 247.5, 'Southwest ↙'], [247.5, 292.5, 'West ←'],
            [292.5, 337.5, 'Northwest ↖']
        ];
        let dir = 'North';
        for (const [lo, hi, name] of dirs) {
            if (b >= lo && b < hi) { dir = name; break; }
        }
        this._setEl('qibla-dir', dir);

        // Rotate needle (static, no device orientation yet)
        this._rotateNeedle(this.qibla - this.heading);
    }

    _rotateNeedle(angle) {
        const wrap = this._getEl('needle-wrap');
        if (wrap) wrap.style.transform = `rotate(${angle}deg)`;
    }

    _setupDeviceOrientation() {
        if (this._orientationListening || this._orientationPermissionRequested) return;

        // iOS 13+ requires explicit permission
        if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
            this._orientationPermissionRequested = true;
            document.addEventListener('click', () => {
                DeviceOrientationEvent.requestPermission()
                    .then(s => {
                        this._orientationPermissionRequested = false;
                        if (s === 'granted') this._listenOrientation();
                    })
                    .catch(() => {
                        this._orientationPermissionRequested = false;
                    });
            }, { once: true });
        } else if (window.DeviceOrientationEvent) {
            this._listenOrientation();
        }
    }

    _listenOrientation() {
        if (this._orientationListening) return;

        const handler = (e) => {
            const rawHeading = this._extractHeading(e);
            if (rawHeading === null) return;

            const previous = this._smoothedHeading ?? rawHeading;
            const delta = this._shortestAngleDelta(previous, rawHeading);

            if (Math.abs(delta) < 1.2) return;

            const smoothing = e.absolute ? 0.18 : 0.1;
            this._smoothedHeading = (previous + delta * smoothing + 360) % 360;
            this.heading = this._smoothedHeading;
            this._rotateNeedle(this.qibla - this.heading);
            this._setEl('dbg-heading', `${Math.round(this.heading)}°`);
        };

        this._orientationHandler = handler;
        window.addEventListener('deviceorientationabsolute', handler);
        window.addEventListener('deviceorientation', handler);
        this._orientationListening = true;
    }

    // ─────────────────────────────────────────────
    // NOTIFICATIONS
    // ─────────────────────────────────────────────
    async _requestNotifPermission() {
        if (!('Notification' in window)) {
            this._showErr('Your browser does not support notifications.'); return false;
        }
        if (Notification.permission === 'granted') return true;
        const perm = await Notification.requestPermission();
        return perm === 'granted';
    }

    async _toggleNotifs() {
        if (!this.s.notifs) {
            const ok = await this._requestNotifPermission();
            if (!ok) {
                if (typeof window.updateAlertsBadge === 'function') window.updateAlertsBadge();
                this._showErr('Please allow notifications in your browser settings.');
                return;
            }
        }
        this.s.notifs = !this.s.notifs;
        localStorage.setItem('it_notifs', this.s.notifs);
        this._updateNotifToggle();
        if (this.s.notifs && this.times) this._scheduleNotifications();
        else this._clearNotifTimers();
    }

    async _sendTestNotification() {
        const ok = await this._requestNotifPermission();
        if (!ok) {
            if (typeof window.updateAlertsBadge === 'function') window.updateAlertsBadge();
            this._showErr('Please allow notifications in your browser settings.');
            return;
        }

        const title = 'PrayerTimes Test Notification';
        const body = 'Notifications are working for prayer reminders.';

        const payload = {
            body,
            icon: 'icons/app-icon.svg?v=5',
            badge: 'icons/notification-badge.svg?v=1',
            tag: 'prayer-test-notification',
            silent: !this.s.notifSound
        };

        if (this._swRegistration?.showNotification) {
            await this._swRegistration.showNotification(title, payload);
        } else {
            new Notification(title, payload);
        }

        if (this.s.notifSound) this._playNotifSound();
        this._showToast('Test notification sent.');
        if (typeof window.updateAlertsBadge === 'function') window.updateAlertsBadge();
    }

    _updateNotifToggle() {
        const track = document.getElementById('notif-track');
        const lbl = document.getElementById('notif-lbl');
        if (track) {
            track.classList.toggle('on', this.s.notifs);
            track.dataset.on = this.s.notifs ? 'true' : 'false';
        }
        if (lbl) lbl.textContent = this.s.notifs ? 'On' : 'Off';
        document.getElementById('notif-row')?.setAttribute('aria-pressed', String(this.s.notifs));
        this._updateNotifOffsetSummary();
        if (typeof window.updateAlertsBadge === 'function') window.updateAlertsBadge();
    }

    _toggleNotifSound() {
        this.s.notifSound = !this.s.notifSound;
        localStorage.setItem('it_notif_sound', this.s.notifSound ? 'true' : 'false');
        this._updateNotifSoundToggle();
    }

    _updateNotifSoundToggle() {
        const track = document.getElementById('notif-sound-track');
        const lbl = document.getElementById('notif-sound-lbl');
        if (track) {
            track.classList.toggle('on', this.s.notifSound);
            track.dataset.on = this.s.notifSound ? 'true' : 'false';
        }
        if (lbl) lbl.textContent = this.s.notifSound ? 'On' : 'Off';
        document.getElementById('notif-sound-row')?.setAttribute('aria-pressed', String(this.s.notifSound));
    }

    _updateNotifOffsetSummary() {
        const desc = document.getElementById('notif-description');
        if (desc) {
            desc.textContent = `Receive reminders ${this.s.notifOffset} minutes before upcoming prayers.`;
        }
        this._updateMobileReminder();
    }

    _getNextReminder(now = new Date()) {
        if (!this.times) return null;

        let best = null;
        let bestDiff = Infinity;
        const offsetMs = this.s.notifOffset * 60000;

        for (const name of MAIN_PRAYERS) {
            const raw = this.times[name];
            if (!raw) continue;

            const [h, m] = raw.split(':').map(Number);
            const reminderDate = new Date(now);
            reminderDate.setHours(h, m, 0, 0);
            reminderDate.setTime(reminderDate.getTime() - offsetMs);

            let diff = reminderDate.getTime() - now.getTime();
            if (diff <= 0) {
                reminderDate.setDate(reminderDate.getDate() + 1);
                diff = reminderDate.getTime() - now.getTime();
            }

            if (diff < bestDiff) {
                bestDiff = diff;
                best = {
                    name,
                    prayerTime: raw,
                    reminderDate,
                    diff
                };
            }
        }

        return best;
    }

    _updateMobileReminder(now = new Date()) {
        const nameEl = this._getEl('mobile-reminder-name');
        const detailEl = this._getEl('mobile-reminder-detail');
        const countdownEl = this._getEl('mobile-reminder-countdown');
        if (!nameEl || !detailEl || !countdownEl) return;

        if (!this.times) {
            nameEl.textContent = 'Loading...';
            detailEl.textContent = 'Checking the next pre-prayer reminder.';
            countdownEl.textContent = '--:--:--';
            return;
        }

        const reminder = this._getNextReminder(now);
        if (!reminder) {
            nameEl.textContent = 'Unavailable';
            detailEl.textContent = 'Reminder timing is not available right now.';
            countdownEl.textContent = '--:--:--';
            return;
        }

        const totalSeconds = Math.max(0, Math.floor(reminder.diff / 1000));
        const hrs = Math.floor(totalSeconds / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;

        nameEl.textContent = `${this.s.notifOffset} min before ${reminder.name}`;
        detailEl.textContent = `${this._fmt(reminder.prayerTime)} prayer time${this.s.notifs ? '' : ' • alerts are off'}`;
        countdownEl.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    _scheduleNotifications() {
        this._clearNotifTimers();
        if (!this.times || !this.s.notifs) return;
        const now = new Date();
        const offsetMs = this.s.notifOffset * 60000;

        for (const name of MAIN_PRAYERS) {
            const raw = this.times[name];
            if (!raw) continue;
            const [h, m] = raw.split(':').map(Number);
            const target = new Date();
            target.setHours(h, m, 0, 0);
            target.setTime(target.getTime() - offsetMs);
            let diff = target - now;
            if (diff <= 0) diff += 86400000;
            if (diff > 0 && diff < 86400000) {
                const t = setTimeout(() => {
                    if (Notification.permission === 'granted') {
                        const shouldPlaySound = this.s.notifSound;
                        const payload = {
                            body: `${this.s.notifOffset} minutes until ${name} prayer (${this._fmt(raw)})`,
                            icon: 'icons/app-icon.svg?v=5',
                            badge: 'icons/notification-badge.svg?v=1',
                            tag: `prayer-${name.toLowerCase()}-${this.s.notifOffset}`,
                            silent: !shouldPlaySound
                        };

                        if (this._swRegistration?.showNotification) {
                            this._swRegistration.showNotification(`Prayer Reminder: ${name}`, payload);
                        } else {
                            new Notification(`Prayer Reminder: ${name}`, payload);
                        }

                        if (shouldPlaySound) this._playNotifSound();
                    }
                }, diff);
                this._notifTimers.push(t);
            }
        }
    }

    _clearNotifTimers() {
        this._notifTimers.forEach(t => clearTimeout(t));
        this._notifTimers = [];
    }

    async _playNotifSound() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) { this._showToast('Audio is not supported in this browser.'); return; }
            if (!this._audioCtx) this._audioCtx = new AudioCtx();
            const ctx=this._audioCtx;
            if(ctx.state==='suspended') await ctx.resume();
            const patterns = {
                soft: [{f:784,t:0,d:.22},{f:587,t:.24,d:.28}],
                double: [{f:880,t:0,d:.16},{f:880,t:.22,d:.16},{f:659,t:.48,d:.28}],
                wood: [{f:523,t:0,d:.2,w:'triangle'},{f:392,t:.25,d:.3,w:'triangle'}]
            };
            const volume=this.s.notifVolume/100, pattern=patterns[this.s.notifSoundStyle]||patterns.soft, start=ctx.currentTime;
            pattern.forEach(note=>{
                const osc=ctx.createOscillator(),gain=ctx.createGain(),at=start+note.t;
                osc.type=note.w||'sine';osc.frequency.setValueAtTime(note.f,at);
                gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.max(.001,volume*.22),at+.025);gain.gain.exponentialRampToValueAtTime(.0001,at+note.d);
                osc.connect(gain);gain.connect(ctx.destination);osc.start(at);osc.stop(at+note.d+.02);
            });
        } catch (_) { this._showToast('Tap Test Notification once to enable sound in this browser.'); }
    }

    // ─────────────────────────────────────────────
    // SHARE
    // ─────────────────────────────────────────────
    _share() {
        if (!this.times) { this._showToast('Prayer times not loaded yet.'); return; }

        const loc = this.loc ? `${this.loc.city}, ${this.loc.country}` : 'Cairo, Egypt';
        const lines = MAIN_PRAYERS.map(p => `${p}: ${this._fmt(this.times[p])}`).join('\n');
        const shareUrl = window.location.href.split('#')[0];
        const text = `PrayerTimes — ${loc}\n\n${lines}\n\n${shareUrl}`;

        if (navigator.share) {
            navigator.share({ title: 'Prayer Times', text, url: shareUrl }).catch(() => {});
        } else {
            navigator.clipboard.writeText(text).then(() => this._showToast('Copied to clipboard! ✓')).catch(() => this._showToast('Sharing is unavailable in this browser.'));
        }
    }

    // ─────────────────────────────────────────────
    // THEME
    // ─────────────────────────────────────────────
    _toggleTheme() {
        this.s.theme = this.s.theme === 'light' ? 'dark' : 'light';
        this.s.palette = this.s.theme === 'light' ? 'light' : 'midnight';
        localStorage.setItem('it_theme', this.s.theme);
        localStorage.setItem('pt_palette', this.s.palette);
        this._applyTheme();
    }

    _applyTheme() {
        const palette = this.s.palette || localStorage.getItem('pt_palette') || (this.s.theme === 'light' ? 'light' : 'midnight');
        this.s.palette = palette;
        const isLight = palette === 'light' || palette === 'sand';
        document.documentElement.classList.toggle('dark', !isLight);
        document.documentElement.classList.toggle('light', isLight);
        document.body.classList.toggle('dark', !isLight);
        document.body.classList.toggle('light', isLight);
        document.documentElement.dataset.theme = palette;
        document.body.dataset.theme = palette;
        document.body.style.colorScheme = isLight ? 'light' : 'dark';
        const themeMeta = document.querySelector('meta[name="theme-color"]');
        const colors = {midnight:'#101a2a',emerald:'#062c25',ocean:'#071f35',violet:'#211638',sand:'#eee4d2',rose:'#301b25',light:'#edf3f8'};
        if (themeMeta) themeMeta.setAttribute('content', colors[palette] || colors.midnight);
        const selector = document.getElementById('appearance-theme');
        if (selector && selector.value !== palette) selector.value = palette;
        const button = this._getEl('theme-btn');
        if (button) {
            const buttonIcon = button.querySelector('i');
            const buttonText = button.querySelector('span');
            if (buttonIcon) buttonIcon.className = isLight ? 'fas fa-sun mr-3 text-xl' : 'fas fa-moon mr-3 text-xl';
            if (buttonText) buttonText.textContent = isLight ? 'Light Mode - الوضع الفاتح' : 'Dark Mode - الوضع المظلم';
        }
    }

    _applyExtraPreferences() {
        const palette = this.s.palette || localStorage.getItem('pt_palette') || 'midnight';
        const selector = document.getElementById('appearance-theme');
        if (selector) selector.value = palette;
        ['completion-celebration','completion-vibration','compact-display'].forEach(id => {
            const control = document.getElementById(id);
            if (control) control.checked = localStorage.getItem('pt_' + id) === 'true' || (id === 'completion-celebration' && localStorage.getItem('pt_completion-celebration') !== 'false');
        });
        document.body.classList.toggle('pt-compact', localStorage.getItem('pt_compact-display') === 'true');
    }

    // ─────────────────────────────────────────────
    // SETTINGS APPLY
    // ─────────────────────────────────────────────
    _applySettings() {
        // Theme
        this._applyTheme();
        this._applyExtraPreferences();

        // Selects
        const methodSel = this._getEl('method-sel');
        const fmtSel = this._getEl('format-sel');
        const notifOffsetSel = this._getEl('notif-offset-sel');
        const schoolSel = this._getEl('school-sel');
        if (methodSel) methodSel.value = this.s.method;
        if (fmtSel) fmtSel.value = this.s.timeFormat;
        if (notifOffsetSel) notifOffsetSel.value = String(this.s.notifOffset);
        if (schoolSel) schoolSel.value = this.s.school;

        // Notif toggle
        this._updateNotifToggle();
        this._updateNotifSoundToggle();
    }

    // ─────────────────────────────────────────────
    // COUNTRY / CITY DROPDOWNS
    // ─────────────────────────────────────────────
    _populateCountries() {
        const sel = this._getEl('country-sel');
        if (!sel) return;
        if (sel.options.length > 1) return;
        Object.keys(CITIES).sort().forEach(c => {
            const opt = document.createElement('option');
            opt.value = c; opt.textContent = c;
            sel.appendChild(opt);
        });
    }

    _onCountryChange(country) {
        const inp = this._getEl('city-inp');
        const drop = this._getEl('city-drop');
        if (!inp || !drop) return;

        inp.disabled = !country;
        inp.value = '';
        inp.placeholder = country ? `Type or choose a city in ${country}` : 'Select country first';
        drop.innerHTML = '';
        drop.classList.add('hidden');

        if (country && CITIES[country]) {
            this._renderCityDrop(CITIES[country]);
        }
    }

    _renderCityDrop(cities) {
        const drop = this._getEl('city-drop');
        if (!drop) return;
        drop.innerHTML = cities.map(c =>
            `<li data-city="${c}">${c}</li>`
        ).join('');
        drop.classList.remove('hidden');
    }

    _filterCities(q) {
        const country = this._getEl('country-sel')?.value;
        if (!country || !CITIES[country]) return;
        const filtered = CITIES[country].filter(c => c.toLowerCase().includes(q.toLowerCase()));
        if (filtered.length) this._renderCityDrop(filtered);
        else this._getEl('city-drop')?.classList.add('hidden');
    }

    // ─────────────────────────────────────────────
    // PWA INSTALL
    // ─────────────────────────────────────────────
    _showInstallBtn() {
        const btn = this._getEl('install-btn');
        if (!btn || this._isStandalone()) return;
        this._updateInstallButtonLabel();
        btn.classList.remove('hidden');
        btn.classList.add('flex');
        btn.classList.add('visible');
    }

    _hideInstallBtn() {
        const btn = this._getEl('install-btn');
        if (!btn) return;
        btn.classList.remove('visible');
        btn.classList.remove('flex');
        btn.classList.add('hidden');
    }

    _syncInstallButtonVisibility() {
        if (this._isStandalone()) {
            this._hideInstallBtn();
            return;
        }

        const canInstall = Boolean(this._pwaPrompt);
        const canGuideIos = this._isIos() && this._isMobileViewport();
        if (canInstall || canGuideIos) this._showInstallBtn();
        else this._hideInstallBtn();
    }

    async _installApp() {
        if (this._installing) return;
        this._installing = true;

        try {
            if (this._isStandalone()) {
                this._showToast('The app is already installed.');
                this._hideInstallBtn();
                return;
            }

            if (this._pwaPrompt) {
                this._pwaPrompt.prompt();
                const { outcome } = await this._pwaPrompt.userChoice;
                if (outcome === 'accepted') this._hideInstallBtn();
                this._pwaPrompt = null;
                this._updateInstallButtonLabel();
                return;
            }

            if (this._isIos()) {
                this._showToast('On iPhone: tap Share, then Add to Home Screen.');
                return;
            }

            if (this._isMobileViewport()) {
                this._showToast('Open the browser menu and choose Install app or Add to Home screen.');
                return;
            }

            this._showToast('Use your browser menu to install this app.');
        } finally {
            this._installing = false;
        }
    }

    _updateInstallButtonLabel() {
        const label = this._getEl('install-button-label');
        if (!label) return;

        if (this._isIos()) {
            label.textContent = 'Add to Home Screen - تثبيت التطبيق';
            return;
        }

        if (this._isMobileViewport() && !this._pwaPrompt) {
            label.textContent = 'Install Guide - تثبيت التطبيق';
            return;
        }

        label.textContent = 'Install App - تثبيت التطبيق';
    }

    // ─────────────────────────────────────────────
    // BIND ALL EVENTS
    // ─────────────────────────────────────────────
    _bindEvents() {

        // Header buttons
        this._getEl('notif-btn')?.addEventListener('click', () => this._toggleNotifs());
        this._getEl('share-btn')?.addEventListener('click', () => this._share());
        this._getEl('theme-btn')?.addEventListener('click', () => this._toggleTheme());
        document.getElementById('appearance-theme')?.addEventListener('change', e => {
            const palette = e.target.value;
            this.s.palette = palette;
            this.s.theme = (palette === 'light' || palette === 'sand') ? 'light' : 'dark';
            localStorage.setItem('pt_palette', palette);
            localStorage.setItem('it_theme', this.s.theme);
            this._applyTheme();
        });
        ['completion-celebration','completion-vibration','compact-display'].forEach(id => {
            document.getElementById(id)?.addEventListener('change', e => {
                localStorage.setItem('pt_' + id, String(e.target.checked));
                this._applyExtraPreferences();
            });
        });

        // Location panel
        this._getEl('loc-btn')?.addEventListener('click', () => this._toggleLocPanel());
        this._getEl('loc-close')?.addEventListener('click', () => this._closeLocPanel());
        this._getEl('detect-btn')?.addEventListener('click', async () => {
            this.locationMode = 'auto';
            try { localStorage.setItem('it_location_mode', 'auto'); } catch (_) {}
            const btn = this._getEl('detect-btn');
            if (!btn) return;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>Detecting...';
            btn.disabled = true;
            await this._detectGPS();
            this._closeLocPanel();
            btn.innerHTML = '<i class="fas fa-crosshairs"></i>Auto-detect';
            btn.disabled = false;
        });
        this._getEl('search-btn')?.addEventListener('click', () => this._searchCity());

        // Country/city selects
        this._getEl('country-sel')?.addEventListener('change', e => this._onCountryChange(e.target.value));
        this._getEl('city-inp')?.addEventListener('input', e => this._filterCities(e.target.value));
        this._getEl('city-inp')?.addEventListener('focus', () => {
            const country = this._getEl('country-sel')?.value;
            if (country && CITIES[country]) this._renderCityDrop(CITIES[country]);
        });
        this._getEl('city-inp')?.addEventListener('blur', () => {
            setTimeout(() => this._getEl('city-drop')?.classList.add('hidden'), 180);
        });
        this._getEl('city-drop')?.addEventListener('click', e => {
            const li = e.target.closest('li');
            if (li?.dataset.city) {
                this._getEl('city-inp').value = li.dataset.city;
                this._getEl('city-drop').classList.add('hidden');
            }
        });
        this._getEl('city-inp')?.addEventListener('keypress', e => {
            if (e.key === 'Enter') this._searchCity();
        });

        // Settings
        this._getEl('school-sel')?.addEventListener('change', e => {
            this.s.school = e.target.value === '1' ? '1' : '0';
            localStorage.setItem('it_school', this.s.school);
            this._fetchTimes();
        });
        this._getEl('method-sel')?.addEventListener('change', e => {
            this.s.method = e.target.value;
            localStorage.setItem('it_method', this.s.method);
            this._fetchTimes();
        });
        this._getEl('format-sel')?.addEventListener('change', e => {
            this.s.timeFormat = e.target.value;
            localStorage.setItem('it_fmt', this.s.timeFormat);
            this._renderTimes();
            this._calcNext();
        });
        this._getEl('notif-offset-sel')?.addEventListener('change', e => {
            this.s.notifOffset = parseInt(e.target.value, 10) || 10;
            localStorage.setItem('it_notif_offset', String(this.s.notifOffset));
            this._updateNotifOffsetSummary();
            if (this.s.notifs && this.times) this._scheduleNotifications();
        });
        document.getElementById('notif-sound-row')?.addEventListener('click', () => this._toggleNotifSound());
        document.getElementById('notif-sound-style')?.addEventListener('change', e => { this.s.notifSoundStyle=e.target.value; localStorage.setItem('pt_notif_sound_style',e.target.value); });
        document.getElementById('notif-sound-volume')?.addEventListener('input', e => { this.s.notifVolume=Math.max(5,Math.min(80,Number(e.target.value))); localStorage.setItem('pt_notif_volume',String(this.s.notifVolume)); this._setEl('notif-volume-label',this.s.notifVolume+'%'); });

        document.getElementById('notif-sound-row')?.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                this._toggleNotifSound();
            }
        });

        // In-settings toggles (duplicate of header for convenience)
        document.getElementById('notif-row')?.addEventListener('click', () => this._toggleNotifs());
        document.getElementById('test-notification-button')?.addEventListener('click', () => this._sendTestNotification());
        document.getElementById('theme-row')?.addEventListener('click', () => this._toggleTheme());

        // PWA install
        window.addEventListener('beforeinstallprompt', e => {
            e.preventDefault();
            this._pwaPrompt = e;
            this._syncInstallButtonVisibility();
        });
        window.addEventListener('appinstalled', () => {
            this._hideInstallBtn();
            this._showToast('PrayerTimes installed successfully.');
        });
        const installBtn = this._getEl('install-btn');
        installBtn?.addEventListener('click', () => this._installApp());

        window.addEventListener('load', () => this._syncInstallButtonVisibility(), { once: true });
        window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', () => this._syncInstallButtonVisibility());
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) this._syncInstallButtonVisibility();
        });

        // Close location panel when clicking outside
        document.addEventListener('click', e => {
            const panel = this._getEl('loc-panel');
            const btn = this._getEl('loc-btn');
            if (panel && !panel.classList.contains('hidden') &&
                !panel.contains(e.target) && !btn?.contains(e.target)) {
                this._closeLocPanel();
            }
        });
    }

    // ─────────────────────────────────────────────
    // LOCATION PANEL
    // ─────────────────────────────────────────────
    _toggleLocPanel() {
        const p = this._getEl('loc-panel');
        if (p) p.classList.toggle('hidden');
    }

    _closeLocPanel() {
        this._getEl('loc-panel')?.classList.add('hidden');
    }

    _locErr(msg) {
        const el = this._getEl('loc-err');
        if (el) { el.textContent = msg; el.style.display = 'block'; }
    }

    // ─────────────────────────────────────────────
    // ERROR BANNER
    // ─────────────────────────────────────────────
    _showErr(msg) {
        // Remove existing
        document.querySelectorAll('.err-banner').forEach(e => e.remove());
        const div = document.createElement('div');
        div.className = 'err-banner';
        div.innerHTML = `<i class="fas fa-triangle-exclamation" style="margin-top:2px;flex-shrink:0;"></i><span>${msg}</span><button onclick="this.closest('.err-banner').remove()" style="margin-left:auto;background:none;border:none;color:#fff;cursor:pointer;flex-shrink:0;">✕</button>`;
        document.body.appendChild(div);
        setTimeout(() => div.remove(), 7000);
    }

    // ─────────────────────────────────────────────
    // TOAST
    // ─────────────────────────────────────────────
    _showToast(msg) {
        document.querySelectorAll('.toast').forEach(t => t.remove());
        const t = document.createElement('div');
        t.className = 'toast';
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 2800);
    }

    // ─────────────────────────────────────────────
    // UTIL
    // ─────────────────────────────────────────────
    _setEl(id, val) {
        const el = this._getEl(id);
        if (el) el.textContent = val;
    }

    _getEl(id) {
        const aliases = {
            'loc-label': ['current-location'],
            'qibla-from': ['qibla-location'],
            'qibla-deg': ['qibla-angle'],
            'qibla-dir': ['qibla-direction'],
            'needle-wrap': ['qibla-needle'],
            'dbg-heading': ['debug-heading'],
            'install-btn': ['install-button'],
            'theme-btn': ['theme-toggle'],
            'method-sel': ['calculation-method'],
            'format-sel': ['time-format'],
            'notif-offset-sel': ['notification-offset'],
            'country-sel': ['country-input'],
            'city-inp': ['city-input'],
            'city-drop': ['city-suggestion-list'],
            'search-btn': ['manual-location'],
            'detect-btn': ['detect-location'],
            'loc-btn': ['location-toggle'],
            'loc-panel': ['location-settings'],
            'next-name': ['next-prayer-name'],
            'next-time': ['next-prayer-time'],
            'school-sel': ['asr-school'],
            'mobile-reminder-name': ['mobile-reminder-name'],
            'mobile-reminder-detail': ['mobile-reminder-detail'],
            'mobile-reminder-countdown': ['mobile-reminder-countdown'],
            'install-button-label': ['install-button-label']
        };

        for (const candidate of [id, ...(aliases[id] || [])]) {
            const el = document.getElementById(candidate);
            if (el) return el;
        }
        return null;
    }

    _extractHeading(e) {
        if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
            return (e.webkitCompassHeading + 360) % 360;
        }

        if (typeof e.alpha !== 'number' || Number.isNaN(e.alpha)) {
            return null;
        }

        if (e.absolute === false && window.ondeviceorientationabsolute !== undefined) {
            return null;
        }

        return (360 - e.alpha + 360) % 360;
    }

    _shortestAngleDelta(from, to) {
        return ((to - from + 540) % 360) - 180;
    }

    _isStandalone() {
        return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
    }

    _isIos() {
        return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    }

    _isMobileViewport() {
        return window.matchMedia?.('(max-width: 768px)').matches ?? window.innerWidth <= 768;
    }
}

// ─── Boot ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // Hide loading and show app after a short moment
    const loading = document.getElementById('loading');
    const app = document.getElementById('main-content');

    try {
        new IslamTimes();
    } catch (error) {
        console.error('WIRD initialization error:', error);
    }

    // Never leave the entire app hidden if an optional initializer fails.
    setTimeout(() => {
        if (app) { app.style.opacity = '1'; }
        if (loading) {
            loading.style.opacity = '0';
            loading.style.pointerEvents = 'none';
        }
        setTimeout(() => loading?.remove(), 500);
    }, 260);
});

