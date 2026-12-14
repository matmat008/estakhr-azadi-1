(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const Store = window.AzadiStore;
  if (!Store) return;
  const PASSWORD = 'azadi1405';
  const SETTINGS_KEY = 'azadiPoolSiteSettings_v1';
  let heroPhotoData = '';
  const loginPanel = $('loginPanel'), dashboardPanel = $('dashboardPanel');
  let db = Store.getDb();
  let coachPhotoData = '';
  const e = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const faNum = n => new Intl.NumberFormat('fa-IR').format(Number(n) || 0);
  const genderLabel = g => g === 'female' ? 'بانوان' : g === 'male' ? 'آقایان' : 'بانوان و آقایان';
  function alertMessage(id, message, error) {
    const el = $(id); if (!el) return;
    el.textContent = message; el.className = 'dash-alert visible' + (error ? ' error' : '');
  }
  function clearAlert(id) { const el = $(id); if (el) { el.textContent = ''; el.className = 'dash-alert'; } }
  function save(messageId, message) {
    if (!Store.saveDb(db)) { alertMessage(messageId, 'ذخیره انجام نشد؛ فضای مرورگر ممکن است پر شده باشد. حجم تصویر مربی را کاهش دهید.', true); return false; }
    db = Store.getDb(); refresh(); alertMessage(messageId, message, false); return true;
  }
  function getSiteSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }
  function renderHeroSettings() {
    const preview = $('heroPhotoPreview');
    if (!preview) return;
    const settings = getSiteSettings();
    heroPhotoData = settings.heroImage || '';
    preview.src = heroPhotoData || 'assets/images/pool-background.webp';
    preview.hidden = false;
  }
  function storeHeroImage(data) {
    try {
      const settings = getSiteSettings();
      if (data) settings.heroImage = data;
      else delete settings.heroImage;
      if (Object.keys(settings).length) localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      else localStorage.removeItem(SETTINGS_KEY);
      renderHeroSettings();
      return true;
    } catch (_) {
      alertMessage('heroImageMessage', 'ذخیره تصویر انجام نشد؛ حجم تصویر را کمتر کنید یا فضای ذخیره مرورگر را بررسی کنید.', true);
      return false;
    }
  }
  function switchTab(name) {
    document.querySelectorAll('.dash-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.dash-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
    if (name === 'schedules') populateScheduleSelectors();
  }
  function refresh() { renderStats(); renderCourses(); renderCoaches(); renderSchedules(); renderEnrollments(); populateCoachCourseChecks(); populateScheduleSelectors(); }
  function renderStats() {
    const paid = db.enrollments.filter(x => x.paymentStatus === 'paid_test').length;
    $('statsGrid').innerHTML = [
      ['رشته‌های آموزشی', db.courses.filter(x => x.active !== false).length],
      ['مربی‌های فعال', db.coaches.filter(x => x.active !== false).length],
      ['تایم‌های فعال', db.schedules.filter(x => x.active !== false).length],
      ['پرداخت‌های آزمایشی موفق', paid]
    ].map(x => '<div class="stat-card"><span>' + e(x[0]) + '</span><strong>' + faNum(x[1]) + '</strong></div>').join('');
  }
  function addActionButtons(type, id) {
    const extra = type === 'coach' ? '<button class="schedule-action" type="button" data-new-schedule="' + e(id) + '">افزودن تایم</button>' : '';
    return '<div class="management-actions">' + extra + '<button class="edit-action" type="button" data-edit="' + type + '" data-id="' + e(id) + '">ویرایش</button><button class="delete-action" type="button" data-delete="' + type + '" data-id="' + e(id) + '">حذف</button></div>';
  }
  function renderCourses() {
    $('courseCount').textContent = '(' + faNum(db.courses.length) + ')';
    $('coursesList').innerHTML = db.courses.length ? db.courses.map(c => '<div class="management-item"><div class="course-mark">' + (c.id.includes('canoe') ? 'قایق' : 'شنا') + '</div><div class="management-item-main"><strong>' + e(c.title) + (c.active === false ? ' (غیرفعال)' : '') + '</strong><small>' + e(c.description || 'بدون توضیحات') + '</small><small>' + faNum((c.ageGroups || []).length) + ' رده سنی تعریف‌شده</small></div>' + addActionButtons('course', c.id) + '</div>').join('') : '<div class="empty-management">هنوز رشته آموزشی ثبت نشده است.</div>';
  }
  function renderCoaches() {
    $('coachCount').textContent = '(' + faNum(db.coaches.length) + ')';
    $('coachesList').innerHTML = db.coaches.length ? db.coaches.map(c => {
      const courses = (c.courseIds || []).map(id => db.courses.find(x => x.id === id)).filter(Boolean).map(x => x.title).join('، ');
      const photo = c.photo ? '<img src="' + e(c.photo) + '" alt="تصویر ' + e(c.name) + '" loading="lazy">' : '<span>' + e((c.name || 'م').charAt(0)) + '</span>';
      const scheduleCount = db.schedules.filter(s => s.coachId === c.id).length;
      return '<article class="coach-management-card"><div class="coach-management-photo">' + photo + '</div><div class="coach-management-copy"><strong>' + e(c.name) + (c.active === false ? ' · غیرفعال' : '') + '</strong><span class="coach-management-meta">' + e(genderLabel(c.gender)) + ' · ' + faNum(scheduleCount) + ' تایم ثبت‌شده</span><p>' + e(c.bio || 'توضیحی ثبت نشده است.') + '</p><small>آموزش‌ها: ' + e(courses || 'تعیین نشده') + '</small>' + (c.phone ? '<small>تماس: ' + e(c.phone) + '</small>' : '') + '<div class="coach-card-actions">' + addActionButtons('coach', c.id) + '</div></div></article>';
    }).join('') : '<div class="empty-management">هنوز مربی‌ای ثبت نشده است.</div>';
  }
  function renderSchedules() {
    $('scheduleCount').textContent = '(' + faNum(db.schedules.length) + ')';
    $('schedulesList').innerHTML = db.schedules.length ? db.schedules.map(s => {
      const course = db.courses.find(x => x.id === s.courseId), coach = db.coaches.find(x => x.id === s.coachId);
      const price = s.price !== undefined ? s.price : (course && course.price) || 0;
      return '<div class="management-item schedule-management-item"><div class="management-item-main"><strong>' + e(course ? course.title : 'آموزش حذف‌شده') + ' · ' + e(genderLabel(s.gender)) + (s.active === false ? ' · غیرفعال' : '') + '</strong><small>مربی: ' + e(coach ? coach.name : 'مربی حذف‌شده') + '</small><small>' + e((s.days || []).join('، ')) + ' · ' + e(s.startTime) + ' تا ' + e(s.endTime) + '</small><small>' + e(Store.money(price)) + ' · ' + faNum(s.sessions || 0) + ' جلسه · ظرفیت ' + faNum(s.capacity || 0) + '</small>' + (s.description ? '<small>' + e(s.description) + '</small>' : '') + '</div>' + addActionButtons('schedule', s.id) + '</div>';
    }).join('') : '<div class="empty-management">هنوز تایمی تعریف نشده است. ابتدا یک مربی ثبت کنید و سپس برای او تایم بسازید.</div>';
  }
  function renderEnrollments() {
    const tbody = $('enrollmentsBody');
    if (!db.enrollments.length) { tbody.innerHTML = '<tr><td colspan="8">هنوز ثبت‌نامی انجام نشده است.</td></tr>'; return; }
    tbody.innerHTML = db.enrollments.map(x => {
      const status = x.paymentStatus === 'paid_test' ? '<span class="status-pill paid">پرداخت آزمایشی موفق</span>' : x.paymentStatus === 'failed' ? '<span class="status-pill failed">ناموفق</span>' : '<span class="status-pill">در انتظار پرداخت</span>';
      const date = x.createdAt ? new Date(x.createdAt).toLocaleDateString('fa-IR') : '-';
      return '<tr><td>' + e(x.student && x.student.fullName) + '</td><td>' + e(x.courseTitle) + ' / ' + e(genderLabel(x.gender)) + '</td><td>' + e(x.coachName) + '</td><td>' + e((x.scheduleDays || '') + ' ' + (x.startTime || '') + ' تا ' + (x.endTime || '')) + '</td><td>' + e((x.student && x.student.preferredStartDate) || '—') + '</td><td>' + e(Store.money(x.price)) + '</td><td>' + status + '</td><td>' + e(date) + '</td></tr>'; 
    }).join('');
  }
  function populateCoachCourseChecks(selected) {
    $('coachCourses').innerHTML = db.courses.map(c => '<label><input type="checkbox" value="' + e(c.id) + '" ' + ((selected || []).includes(c.id) ? 'checked' : '') + '> ' + e(c.title) + '</label>').join('') || '<small>ابتدا یک رشته آموزشی تعریف کنید.</small>';
  }
  function populateScheduleSelectors(selectedCoach, selectedCourse, selectedGender) {
    const coachEl = $('scheduleCoach'), courseEl = $('scheduleCourse'), genderEl = $('scheduleGender');
    if (!coachEl || !courseEl || !genderEl) return;
    const coachValue = selectedCoach || coachEl.value;
    const courseValue = selectedCourse || courseEl.value;
    const genderValue = selectedGender || genderEl.value;
    coachEl.innerHTML = '<option value="">انتخاب مربی</option>' + db.coaches.filter(c => c.active !== false).map(c => '<option value="' + e(c.id) + '">' + e(c.name) + '</option>').join('');
    if (coachValue && db.coaches.some(c => c.id === coachValue && c.active !== false)) coachEl.value = coachValue;
    const coach = db.coaches.find(c => c.id === coachEl.value);
    const availableCourses = coach ? db.courses.filter(c => c.active !== false && (coach.courseIds || []).includes(c.id)) : [];
    courseEl.innerHTML = '<option value="">' + (coach ? 'انتخاب رشته آموزشی' : 'ابتدا مربی را انتخاب کنید') + '</option>' + availableCourses.map(c => '<option value="' + e(c.id) + '">' + e(c.title) + '</option>').join('');
    if (courseValue && availableCourses.some(c => c.id === courseValue)) courseEl.value = courseValue;
    const genders = coach ? (coach.gender === 'both' ? ['female', 'male'] : [coach.gender]) : [];
    genderEl.innerHTML = '<option value="">انتخاب گروه</option>' + genders.map(g => '<option value="' + g + '">' + genderLabel(g) + '</option>').join('');
    if (genderValue && genders.includes(genderValue)) genderEl.value = genderValue;
  }
  function addAgeRow(data) {
    const row = document.createElement('div'); row.className = 'age-row';
    row.innerHTML = '<input class="age-label" maxlength="50" placeholder="عنوان رده" aria-label="عنوان رده سنی"><input class="age-min" type="number" min="0" max="110" placeholder="از سن" aria-label="حداقل سن"><input class="age-max" type="number" min="0" max="110" placeholder="تا سن" aria-label="حداکثر سن"><button type="button" aria-label="حذف رده">×</button>';
    if (data) { row.querySelector('.age-label').value = data.label || ''; row.querySelector('.age-min').value = data.minAge; row.querySelector('.age-max').value = data.maxAge; }
    row.querySelector('button').addEventListener('click', () => row.remove()); $('ageGroupsEditor').appendChild(row);
  }
  function resetCourse() { $('courseForm').reset(); $('courseId').value = ''; $('courseActive').checked = true; $('ageGroupsEditor').replaceChildren(); $('courseFormTitle').textContent = 'افزودن آموزش'; $('cancelCourseEdit').hidden = true; clearAlert('courseMessage'); }
  function resetCoach() { $('coachForm').reset(); $('coachId').value = ''; coachPhotoData = ''; $('coachPhotoPreview').hidden = true; $('coachPhotoPlaceholder').hidden = false; $('coachActive').checked = true; populateCoachCourseChecks(); $('coachFormTitle').textContent = 'افزودن مربی جدید'; $('cancelCoachEdit').hidden = true; clearAlert('coachMessage'); }
  function resetSchedule() { $('scheduleForm').reset(); $('scheduleId').value = ''; $('scheduleCapacity').value = '10'; $('scheduleSessions').value = '8'; $('schedulePrice').value = '0'; $('scheduleActive').checked = true; $('scheduleFormTitle').textContent = 'افزودن تایم جدید برای مربی'; $('cancelScheduleEdit').hidden = true; document.querySelectorAll('#scheduleDays input').forEach(x => x.checked = false); populateScheduleSelectors(); clearAlert('scheduleMessage'); }
  function readPhoto(file, maxDimension = 1100, preferredQuality = .76) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('یک فایل تصویری معتبر انتخاب کنید.'));
      const url = URL.createObjectURL(file), image = new Image();
      image.onload = () => {
        try {
          const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext('2d'); context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0, canvas.width, canvas.height);
          let data = canvas.toDataURL('image/jpeg', preferredQuality);
          if (data.length > 900000) data = canvas.toDataURL('image/jpeg', .58);
          URL.revokeObjectURL(url); resolve(data);
        } catch (err) { URL.revokeObjectURL(url); reject(err); }
      };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('خواندن تصویر ناموفق بود.')); }; image.src = url;
    });
  }
  function editItem(type, id) {
    if (type === 'course') {
      const c = db.courses.find(x => x.id === id); if (!c) return; switchTab('courses'); $('courseId').value = c.id; $('courseTitle').value = c.title; $('courseDescription').value = c.description || ''; $('courseActive').checked = c.active !== false; $('ageGroupsEditor').replaceChildren(); (c.ageGroups || []).forEach(a => addAgeRow(a)); $('courseFormTitle').textContent = 'ویرایش آموزش'; $('cancelCourseEdit').hidden = false;
    } else if (type === 'coach') {
      const c = db.coaches.find(x => x.id === id); if (!c) return; switchTab('coaches'); $('coachId').value = c.id; $('coachName').value = c.name; $('coachGender').value = c.gender; $('coachPhone').value = c.phone || ''; $('coachBio').value = c.bio || ''; $('coachActive').checked = c.active !== false; coachPhotoData = c.photo || ''; populateCoachCourseChecks(c.courseIds || []); $('coachPhotoPreview').src = coachPhotoData; $('coachPhotoPreview').hidden = !coachPhotoData; $('coachPhotoPlaceholder').hidden = !!coachPhotoData; $('coachFormTitle').textContent = 'ویرایش مشخصات مربی'; $('cancelCoachEdit').hidden = false;
    } else if (type === 'schedule') {
      const s = db.schedules.find(x => x.id === id); if (!s) return; switchTab('schedules'); $('scheduleId').value = s.id; populateScheduleSelectors(s.coachId, s.courseId, s.gender); $('scheduleStart').value = s.startTime; $('scheduleEnd').value = s.endTime; $('schedulePrice').value = s.price || 0; $('scheduleSessions').value = s.sessions || 1; $('scheduleCapacity').value = s.capacity || 0; $('scheduleDescription').value = s.description || ''; $('scheduleActive').checked = s.active !== false; document.querySelectorAll('#scheduleDays input').forEach(x => x.checked = (s.days || []).includes(x.value)); $('scheduleFormTitle').textContent = 'ویرایش تایم مربی'; $('cancelScheduleEdit').hidden = false;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function deleteItem(type, id) {
    if (!confirm('این مورد حذف شود؟ زمان‌بندی‌های وابسته نیز در صورت نیاز حذف خواهند شد.')) return;
    if (type === 'course') { db.courses = db.courses.filter(x => x.id !== id); db.coaches.forEach(c => c.courseIds = (c.courseIds || []).filter(x => x !== id)); db.schedules = db.schedules.filter(x => x.courseId !== id); }
    if (type === 'coach') { db.coaches = db.coaches.filter(x => x.id !== id); db.schedules = db.schedules.filter(x => x.coachId !== id); }
    if (type === 'schedule') db.schedules = db.schedules.filter(x => x.id !== id);
    const messageId = type === 'course' ? 'courseMessage' : type === 'coach' ? 'coachMessage' : 'scheduleMessage';
    save(messageId, 'مورد حذف شد.');
  }
  function startScheduleForCoach(id) {
    resetSchedule(); switchTab('schedules'); populateScheduleSelectors(id, '', ''); $('scheduleCoach').value = id; populateScheduleSelectors(id, '', ''); $('scheduleCourse').focus(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('loginForm').addEventListener('submit', event => { event.preventDefault(); if ($('adminPassword').value !== PASSWORD) { $('loginError').textContent = 'رمز ورود صحیح نیست.'; $('loginError').className = 'dash-alert visible error'; return; } loginPanel.hidden = true; dashboardPanel.hidden = false; db = Store.getDb(); refresh(); });
  $('logoutButton').addEventListener('click', () => { dashboardPanel.hidden = true; loginPanel.hidden = false; $('adminPassword').value = ''; });
  document.querySelectorAll('.dash-tab').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  $('addAgeGroup').addEventListener('click', () => addAgeRow());
  $('courseForm').addEventListener('submit', event => {
    event.preventDefault(); const title = $('courseTitle').value.trim();
    const rows = [...$('ageGroupsEditor').querySelectorAll('.age-row')], ageGroups = [];
    for (const row of rows) {
      const label = row.querySelector('.age-label').value.trim(), min = Number(row.querySelector('.age-min').value), max = Number(row.querySelector('.age-max').value);
      if (!label || row.querySelector('.age-min').value === '' || row.querySelector('.age-max').value === '' || min < 0 || max < min || max > 110) { alertMessage('courseMessage', 'عنوان و بازه سنی هر رده را درست وارد کنید.', true); return; }
      ageGroups.push({ id: Store.createId('age'), label, minAge: min, maxAge: max });
    }
    const id = $('courseId').value || Store.createId('course'), existing = db.courses.find(x => x.id === id);
    const item = { id, title, description: $('courseDescription').value.trim(), price: existing ? existing.price || 0 : 0, sessions: existing ? existing.sessions || 0 : 0, ageGroups, active: $('courseActive').checked };
    if (existing) db.courses = db.courses.map(x => x.id === id ? item : x); else db.courses.push(item);
    if (save('courseMessage', 'اطلاعات آموزش ذخیره شد.')) resetCourse();
  });
  $('cancelCourseEdit').addEventListener('click', resetCourse);
  $('heroPhoto').addEventListener('change', async () => {
    const file = $('heroPhoto').files[0];
    if (!file) return;
    try {
      heroPhotoData = await readPhoto(file, 1500, .74);
      $('heroPhotoPreview').src = heroPhotoData;
      $('heroPhotoPreview').hidden = false;
      clearAlert('heroImageMessage');
    } catch (err) { alertMessage('heroImageMessage', err.message || 'خواندن تصویر ناموفق بود.', true); }
  });
  $('heroImageForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!heroPhotoData) { alertMessage('heroImageMessage', 'ابتدا یک تصویر انتخاب کنید.', true); return; }
    if (storeHeroImage(heroPhotoData)) alertMessage('heroImageMessage', 'تصویر اصلی ذخیره شد. صفحه خانه را در همین مرورگر بازخوانی کنید.', false);
  });
  $('resetHeroImage').addEventListener('click', () => {
    heroPhotoData = '';
    $('heroPhoto').value = '';
    if (storeHeroImage('')) alertMessage('heroImageMessage', 'تصویر صفحه اصلی به حالت پیش‌فرض برگشت.', false);
  });
  $('coachPhoto').addEventListener('change', async () => { const file = $('coachPhoto').files[0]; if (!file) return; try { coachPhotoData = await readPhoto(file); $('coachPhotoPreview').src = coachPhotoData; $('coachPhotoPreview').hidden = false; $('coachPhotoPlaceholder').hidden = true; } catch (err) { alertMessage('coachMessage', err.message, true); } });
  $('coachForm').addEventListener('submit', event => {
    event.preventDefault(); const courseIds = [...$('coachCourses').querySelectorAll('input:checked')].map(x => x.value);
    if (!courseIds.length) { alertMessage('coachMessage', 'حداقل یک رشته آموزشی برای مربی انتخاب کنید.', true); return; }
    if (!coachPhotoData) { alertMessage('coachMessage', 'لطفاً تصویر مربی را انتخاب کنید.', true); return; }
    const id = $('coachId').value || Store.createId('coach'), existing = db.coaches.find(x => x.id === id);
    const item = { id, name: $('coachName').value.trim(), gender: $('coachGender').value, phone: $('coachPhone').value.trim(), courseIds, bio: $('coachBio').value.trim(), photo: coachPhotoData, active: $('coachActive').checked };
    if (existing) db.coaches = db.coaches.map(x => x.id === id ? item : x); else db.coaches.push(item);
    if (save('coachMessage', 'مشخصات و تصویر مربی ذخیره شد. حالا می‌توانید تایم‌های او را اضافه کنید.')) resetCoach();
  });
  $('cancelCoachEdit').addEventListener('click', resetCoach);
  $('scheduleCoach').addEventListener('change', () => { $('scheduleCourse').value = ''; $('scheduleGender').value = ''; populateScheduleSelectors($('scheduleCoach').value, '', ''); });
  $('scheduleCourse').addEventListener('change', () => populateScheduleSelectors($('scheduleCoach').value, $('scheduleCourse').value, ''));
  $('scheduleForm').addEventListener('submit', event => {
    event.preventDefault();
    const days = [...$('scheduleDays').querySelectorAll('input:checked')].map(x => x.value);
    if (!days.length) { alertMessage('scheduleMessage', 'حداقل یک روز را انتخاب کنید.', true); return; }
    const start = $('scheduleStart').value, end = $('scheduleEnd').value;
    if (!start || !end || start >= end) { alertMessage('scheduleMessage', 'ساعت شروع باید قبل از ساعت پایان باشد.', true); return; }
    const coach = db.coaches.find(x => x.id === $('scheduleCoach').value), course = db.courses.find(x => x.id === $('scheduleCourse').value);
    if (!coach || !course || !(coach.courseIds || []).includes(course.id)) { alertMessage('scheduleMessage', 'مربی و رشته آموزشی معتبر انتخاب کنید.', true); return; }
    if (!['female', 'male'].includes($('scheduleGender').value)) { alertMessage('scheduleMessage', 'گروه کلاس را انتخاب کنید.', true); return; }
    const sessions = Number($('scheduleSessions').value), price = Number($('schedulePrice').value);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(sessions) || sessions < 1) { alertMessage('scheduleMessage', 'قیمت و تعداد جلسات را درست وارد کنید.', true); return; }
    const id = $('scheduleId').value || Store.createId('schedule');
    const item = { id, courseId: course.id, gender: $('scheduleGender').value, coachId: coach.id, days, startTime: start, endTime: end, price, sessions, capacity: Number($('scheduleCapacity').value) || 0, description: $('scheduleDescription').value.trim(), active: $('scheduleActive').checked };
    if (db.schedules.some(x => x.id === id)) db.schedules = db.schedules.map(x => x.id === id ? item : x); else db.schedules.push(item);
    if (save('scheduleMessage', 'تایم مربی ذخیره شد.')) resetSchedule();
  });
  $('cancelScheduleEdit').addEventListener('click', resetSchedule);
  document.addEventListener('click', event => {
    const edit = event.target.closest('[data-edit]'), del = event.target.closest('[data-delete]'), addSchedule = event.target.closest('[data-new-schedule]');
    if (edit) editItem(edit.dataset.edit, edit.dataset.id);
    if (del) deleteItem(del.dataset.delete, del.dataset.id);
    if (addSchedule) startScheduleForCoach(addSchedule.dataset.newSchedule);
  });
  $('exportEnrollments').addEventListener('click', () => {
    const rows = [['نام', 'کدملی', 'شماره همراه', 'آموزش', 'گروه', 'مربی', 'روزها', 'ساعت', 'تاریخ پیشنهادی شروع', 'قیمت', 'وضعیت پرداخت']];
    db.enrollments.forEach(x => rows.push([x.student?.fullName || '', x.student?.nationalId || '', x.student?.mobile || '', x.courseTitle || '', genderLabel(x.gender), x.coachName || '', x.scheduleDays || '', (x.startTime || '') + ' تا ' + (x.endTime || ''), x.student?.preferredStartDate || '', x.price || 0, x.paymentStatus || '']));
    const csv = '\uFEFF' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'azadi-enrollments.csv'; a.click(); URL.revokeObjectURL(url);
  });
  populateCoachCourseChecks(); populateScheduleSelectors(); renderHeroSettings();
})();
