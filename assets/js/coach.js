(() => {
  'use strict';
  const root = document.getElementById('coachDetailRoot');
  if (!root || !window.AzadiStore) return;
  const Store = window.AzadiStore;
  const e = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = value => Store.money(value);
  const genderLabel = value => value === 'female' ? 'بانوان' : value === 'male' ? 'آقایان' : 'بانوان و آقایان';
  const id = new URLSearchParams(window.location.search).get('id');

  function showNotFound() {
    root.innerHTML = '<div class="coach-not-found"><strong>پروفایل مربی پیدا نشد</strong><p>ممکن است این مربی غیرفعال یا حذف شده باشد.</p><a class="btn btn-primary" href="index.html#coaches">بازگشت به فهرست مربیان</a></div>';
  }

  function render() {
    const db = Store.getDb();
    const coach = db.coaches.find(item => item.id === id && item.active !== false);
    if (!coach) return showNotFound();
    const courses = (coach.courseIds || []).map(courseId => db.courses.find(course => course.id === courseId && course.active !== false)).filter(Boolean);
    const schedules = db.schedules.filter(schedule => schedule.active !== false && schedule.coachId === coach.id && courses.some(course => course.id === schedule.courseId));
    const photo = coach.photo
      ? '<img src="' + e(coach.photo) + '" alt="تصویر ' + e(coach.name) + '">'
      : '<span class="coach-detail-fallback">' + e((coach.name || 'م').trim().charAt(0)) + '</span>';
    const courseLabels = courses.map(course => '<span class="coach-detail-chip">' + e(course.title) + '</span>').join('');
    const scheduleCards = schedules.length ? schedules.map(schedule => {
      const course = courses.find(item => item.id === schedule.courseId);
      const used = db.enrollments.filter(item => item.scheduleId === schedule.id && item.paymentStatus !== 'failed').length;
      const capacity = Number(schedule.capacity) || 0;
      const remaining = capacity > 0 ? Math.max(0, capacity - used) + ' ظرفیت باقی‌مانده' : 'ظرفیت نامحدود';
      const full = capacity > 0 && used >= capacity;
      const action = full
        ? '<span class="btn btn-soft" aria-disabled="true">ظرفیت تکمیل شده</span>'
        : '<a class="btn btn-primary" href="classes.html">ثبت‌نام در این آموزش</a>';
      return '<article class="coach-schedule-card"><div class="coach-schedule-main"><span class="schedule-course-tag">' + e(course ? course.title : 'آموزش') + ' · ' + e(genderLabel(schedule.gender)) + '</span><h3>' + e((schedule.days || []).join('، ')) + '</h3><div class="coach-schedule-meta"><span>ساعت ' + e(schedule.startTime) + ' تا ' + e(schedule.endTime) + '</span><span>' + new Intl.NumberFormat('fa-IR').format(schedule.sessions || 0) + ' جلسه</span><span>' + e(remaining) + '</span></div>' + (schedule.description ? '<p>' + e(schedule.description) + '</p>' : '') + '</div><div class="coach-schedule-side"><strong>' + e(money(schedule.price)) + '</strong>' + action + '</div></article>';
    }).join('') : '<div class="coach-no-schedules"><strong>هنوز تایم فعالی ثبت نشده است</strong><span>برنامه کلاس‌های این مربی پس از ثبت در داشبورد در این قسمت نمایش داده می‌شود.</span></div>';

    root.innerHTML = '<section class="coach-profile-card"><div class="coach-profile-photo">' + photo + '</div><div class="coach-profile-copy"><span class="coach-profile-kicker">معرفی مربی استخر آزادی</span><h1>' + e(coach.name) + '</h1><div class="coach-detail-chips">' + courseLabels + '<span class="coach-detail-chip">' + e(genderLabel(coach.gender)) + '</span></div><p>' + e(coach.bio || 'اطلاعات تکمیلی این مربی هنوز ثبت نشده است.') + '</p>' + (coach.phone ? '<a class="coach-phone-link" href="tel:' + e(coach.phone.replace(/[^+0-9]/g, '')) + '">تماس با مربی: <b dir="ltr">' + e(coach.phone) + '</b></a>' : '') + '</div></section><section class="coach-schedules-section"><div class="coach-section-heading"><span class="news-kicker">برنامه آموزشی</span><h2>تایم‌های کلاسی ' + e(coach.name) + '</h2><p>روزها، ساعت‌ها، تعداد جلسات و هزینه هر دوره را مشاهده کنید.</p></div><div class="coach-schedules-list">' + scheduleCards + '</div></section>';
    document.title = coach.name + ' | مربیان استخر آزادی';
  }
  render();
  window.addEventListener('focus', render);
  window.addEventListener('storage', event => { if (!event.key || event.key === Store.DB_KEY) render(); });
})();
