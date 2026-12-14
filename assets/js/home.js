(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const Store = window.AzadiStore;
  if (!Store) return;

  const SETTINGS_KEY = 'azadiPoolSiteSettings_v1';
  const e = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const genderLabel = value => value === 'female' ? 'بانوان' : value === 'male' ? 'آقایان' : 'بانوان و آقایان';

  function getSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }

  function renderHeroImage() {
    const img = $('heroImage');
    if (!img) return;
    const settings = getSettings();
    if (settings.heroImage) {
      img.src = settings.heroImage;
    } else {
      img.src = 'assets/images/pool-background.webp';
    }
  }

  function renderCourses() {
    const grid = $('homeCoursesGrid');
    if (!grid) return;
    const courses = Store.getDb().courses.filter(course => course.active !== false);
    if (!courses.length) {
      grid.innerHTML = '<div class="home-empty"><strong>آموزشی برای نمایش ثبت نشده است</strong><span>به‌زودی اطلاعات دوره‌های استخر آزادی در این قسمت قرار می‌گیرد.</span></div>';
      return;
    }
    grid.innerHTML = courses.map((course, index) => {
      const isCanoe = /قایقرانی|قایق|کانو/i.test(course.title || '');
      const icon = isCanoe
        ? '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M7 42c11-12 39-12 50 0-10 8-40 8-50 0Z"/><path d="M32 8 19 54M45 10 19 54"/><path d="M7 53c8 4 15 4 23 0s15-4 27 0"/></svg>'
        : '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M5 24c9-8 16-8 25 0s16 8 29 0M5 39c9-8 16-8 25 0s16 8 29 0"/><path d="M31 7c-6 8-6 13 0 19 7-6 8-12 0-19Z"/></svg>';
      const ageCount = (course.ageGroups || []).length;
      return '<article class="training-card training-card-' + (index % 3 + 1) + '">' +
        '<div class="training-art ' + (isCanoe ? 'training-art-canoe' : 'training-art-swim') + '"><span class="training-art-orbit"></span><span class="training-art-icon">' + icon + '</span><span class="training-art-label">' + (isCanoe ? 'PADDLING' : 'SWIMMING') + '</span></div>' +
        '<div class="training-card-copy"><span class="training-card-kicker">رشته آموزشی</span><h3>' + e(course.title) + '</h3><p>' + e(course.description || 'برای آشنایی با مربیان، زمان‌بندی و شرایط ثبت‌نام این آموزش وارد صفحه دوره شوید.') + '</p><div class="training-card-meta"><span>' + new Intl.NumberFormat('fa-IR').format(ageCount) + ' رده سنی</span><span>ثبت‌نام مرحله‌ای</span></div><a class="training-card-link" href="classes.html">مشاهده و ثبت‌نام <span aria-hidden="true">←</span></a></div>' +
        '</article>';
    }).join('');
  }

  function renderCoaches() {
    const grid = $('homeCoachesGrid');
    if (!grid) return;
    const db = Store.getDb();
    const coaches = db.coaches.filter(coach => coach.active !== false && (coach.courseIds || []).some(id => db.courses.some(course => course.id === id && course.active !== false)));
    if (!coaches.length) {
      grid.innerHTML = '<div class="home-empty coach-empty"><strong>مربیان استخر آزادی به‌زودی معرفی می‌شوند</strong><span>پس از ثبت مشخصات و تصویر مربیان در داشبورد، کارت معرفی آن‌ها در همین قسمت نمایش داده می‌شود.</span><a href="admin.html">ورود مدیر به داشبورد</a></div>';
      return;
    }
    grid.innerHTML = coaches.map(coach => {
      const names = (coach.courseIds || []).map(id => db.courses.find(course => course.id === id && course.active !== false)).filter(Boolean).map(course => course.title);
      const scheduleCount = db.schedules.filter(schedule => schedule.active !== false && schedule.coachId === coach.id).length;
      const photo = coach.photo
        ? '<img src="' + e(coach.photo) + '" alt="تصویر ' + e(coach.name) + '" loading="lazy">'
        : '<span class="coach-photo-fallback">' + e((coach.name || 'م').trim().charAt(0)) + '</span>';
      return '<a class="home-coach-card" href="coach.html?id=' + encodeURIComponent(coach.id) + '"><div class="home-coach-photo">' + photo + '<span class="coach-photo-shade"></span><span class="coach-photo-open">مشاهده پروفایل <b>←</b></span></div><div class="home-coach-info"><span class="home-coach-specialty">' + e(names.slice(0, 2).join(' · ') || 'مربی آموزشی') + '</span><h3>' + e(coach.name) + '</h3><div class="home-coach-meta"><span>' + e(genderLabel(coach.gender)) + '</span><span>' + new Intl.NumberFormat('fa-IR').format(scheduleCount) + ' برنامه کلاسی</span></div><span class="home-coach-link">مشاهده مشخصات و تایم‌ها <b>←</b></span></div></a>';
    }).join('');
  }

  function renderAll() { renderHeroImage(); renderCourses(); renderCoaches(); }
  renderAll();
  window.addEventListener('focus', renderAll);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === Store.DB_KEY || event.key === SETTINGS_KEY) renderAll();
  });
})();
