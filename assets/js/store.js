/* Azadi Pool demo data layer. Local browser storage only; not a production backend. */
(function () {
  'use strict';
  const DB_KEY = 'azadiPoolClasses_v1';
  const NEWS_KEY = 'azadiPoolNews_v1';
  const seed = {
    schemaVersion: 2,
    courses: [
      { id: 'course-swimming', title: 'آموزش شنا', description: 'آموزش اصولی شنا برای رده‌های سنی مختلف، از آشنایی با آب تا تقویت مهارت‌های شنا.', price: 0, sessions: 0, ageGroups: [], active: true },
      { id: 'course-canoeing', title: 'آموزش قایقرانی', description: 'آشنایی با مهارت‌های پایه و اصول ایمنی قایقرانی؛ شرایط و زمان‌بندی توسط مدیریت اعلام می‌شود.', price: 0, sessions: 0, ageGroups: [], active: true }
    ],
    coaches: [],
    pools: [],
    schedules: [],
    enrollments: []
  };
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function createId(prefix) {
    return (prefix || 'az') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function normalizeDb(db) {
    const out = db && typeof db === 'object' ? db : clone(seed);
    ['courses', 'coaches', 'pools', 'schedules', 'enrollments'].forEach(key => {
      if (!Array.isArray(out[key])) out[key] = [];
    });
    out.schemaVersion = 2;
    // Migrate existing schedules: price and session count now belong to each coach time slot.
    out.schedules.forEach(schedule => {
      const course = out.courses.find(item => item.id === schedule.courseId);
      if (schedule.price === undefined || schedule.price === null || schedule.price === '') {
        schedule.price = Number(course && course.price) || 0;
      }
      if (schedule.sessions === undefined || schedule.sessions === null || schedule.sessions === '') {
        schedule.sessions = Number(course && course.sessions) || 0;
      }
      if (!Array.isArray(schedule.days)) schedule.days = [];
      if (schedule.gender !== 'female' && schedule.gender !== 'male') schedule.gender = 'female';
    });
    return out;
  }
  function getDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) {
        const initial = clone(seed);
        localStorage.setItem(DB_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw);
      const normalized = normalizeDb(parsed);
      if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
        localStorage.setItem(DB_KEY, JSON.stringify(normalized));
      }
      return normalized;
    } catch (error) {
      return clone(seed);
    }
  }
  function saveDb(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(normalizeDb(db)));
      return true;
    } catch (error) {
      return false;
    }
  }
  function getNews() {
    try {
      const parsed = JSON.parse(localStorage.getItem(NEWS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) { return []; }
  }
  function money(value) {
    const amount = Math.max(0, Number(value) || 0);
    return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
  }
  function latinDigits(value) {
    return String(value == null ? '' : value)
      .replace(/[۰-۹]/g, ch => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)))
      .replace(/[٠-٩]/g, ch => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)));
  }
  function jalaliFormatter(timeZone) {
    return new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
      calendar: 'persian', numberingSystem: 'latn', year: 'numeric', month: 'numeric', day: 'numeric',
      timeZone: timeZone || 'UTC'
    });
  }
  function jalaliParts(date, formatter) {
    const parts = formatter.formatToParts(date);
    const values = {};
    parts.forEach(part => { if (part.type === 'year' || part.type === 'month' || part.type === 'day') values[part.type] = Number(part.value); });
    return values;
  }
  function findGregorianForJalali(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || year < 1200 || year > 1600 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    try {
      const formatter = jalaliFormatter('UTC');
      const start = Date.UTC(year + 621, 2, 15);
      for (let offset = 0; offset <= 370; offset++) {
        const date = new Date(start + offset * 86400000);
        const p = jalaliParts(date, formatter);
        if (p.year === year && p.month === month && p.day === day) return date;
      }
    } catch (_) { return null; }
    return null;
  }
  function parseManualJalaliDate(value) {
    const raw = latinDigits(value).trim().replace(/[.\-]/g, '/');
    const match = raw.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if (!match) return null;
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    const gregorian = findGregorianForJalali(year, month, day);
    if (!gregorian) return null;
    return { year, month, day, gregorian, normalized: String(year).padStart(4, '0') + '/' + String(month).padStart(2, '0') + '/' + String(day).padStart(2, '0') };
  }
  function normalizeJalaliDate(value) {
    const parsed = parseManualJalaliDate(value);
    return parsed ? parsed.normalized : null;
  }
  function ageFromDate(dateValue) {
    const parsed = parseManualJalaliDate(dateValue);
    if (parsed) {
      try {
        const current = jalaliParts(new Date(), jalaliFormatter('Asia/Tehran'));
        let age = current.year - parsed.year;
        if (current.month < parsed.month || (current.month === parsed.month && current.day < parsed.day)) age--;
        return age;
      } catch (_) { return null; }
    }
    // A value that looks like a typed Jalali date but failed validation is invalid.
    if (/^\s*\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}\s*$/.test(latinDigits(dateValue))) return null;
    // Keep compatibility with older test registrations saved as Gregorian ISO dates.
    const d = new Date(dateValue);
    if (!dateValue || Number.isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const beforeBirthday = now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate());
    if (beforeBirthday) age--;
    return age;
  }
  function safeText(value) { return String(value == null ? '' : value); }
  window.AzadiStore = { DB_KEY, NEWS_KEY, createId, getDb, saveDb, getNews, money, ageFromDate, normalizeJalaliDate, safeText };
})();
