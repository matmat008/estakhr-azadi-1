(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const content = $('stepContent');
  const heading = $('stepHeading');
  const counter = $('stepCounter');
  const fill = $('progressFill');
  const back = $('backButton');
  if (!content || !window.AzadiStore) return;

  const Store = window.AzadiStore;
  const state = { step: 1, course: null, gender: '', coach: null, schedule: null };
  const titles = ['انتخاب آموزش', 'انتخاب گروه', 'انتخاب مربی', 'انتخاب زمان کلاس', 'مشخصات و ثبت‌نام'];
  const genderNames = { female: 'بانوان', male: 'آقایان' };
  const e = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const db = () => Store.getDb();
  const faNum = value => new Intl.NumberFormat('fa-IR').format(Number(value) || 0);
  function setStep(step) { state.step = Math.max(1, Math.min(5, step)); render(); }
  function makeSummary() {
    const bits = [];
    if (state.course) bits.push(state.course.title);
    if (state.gender) bits.push(genderNames[state.gender]);
    if (state.coach) bits.push('مربی: ' + state.coach.name);
    return '<div class="selection-summary">' + bits.map(x => '<span class="summary-chip">' + e(x) + '</span>').join('') + '</div>';
  }
  function empty(title, text) { return '<div class="empty-state"><strong>' + e(title) + '</strong><p>' + e(text) + '</p></div>'; }
  function renderCourses() {
    const courses = db().courses.filter(x => x.active !== false);
    if (!courses.length) return empty('آموزشی برای نمایش وجود ندارد', 'مدیریت هنوز آموزشی را فعال نکرده است.');
    return '<div class="choice-grid">' + courses.map((c, i) => '<button class="choice-card" type="button" data-course="' + e(c.id) + '"><span class="choice-icon">' + (i % 2 ? '◉' : '≋') + '</span><span class="choice-copy"><h3>' + e(c.title) + '</h3><p>' + e(c.description || 'جزئیات این آموزش توسط مدیریت تکمیل می‌شود.') + '</p><small>مشاهده مربیان و زمان‌های فعال</small></span><span class="choice-arrow">←</span></button>').join('') + '</div>';
  }
  function renderGender() {
    return makeSummary() + '<p class="form-note">گروه مورد نظر را انتخاب کنید تا مربیان و زمان‌های مرتبط نمایش داده شوند.</p><div class="choice-grid compact"><button class="choice-card" data-gender="female" type="button"><span class="choice-icon">♀</span><span class="choice-copy"><h3>بانوان</h3><p>مشاهده مربیان و زمان‌های ویژه بانوان</p></span><span class="choice-arrow">←</span></button><button class="choice-card" data-gender="male" type="button"><span class="choice-icon">♂</span><span class="choice-copy"><h3>آقایان</h3><p>مشاهده مربیان و زمان‌های ویژه آقایان</p></span><span class="choice-arrow">←</span></button></div>';
  }
  function renderCoaches() {
    const currentDb = db();
    const coaches = currentDb.coaches.filter(c => c.active !== false && (c.courseIds || []).includes(state.course.id) && (c.gender === 'both' || c.gender === state.gender) && currentDb.schedules.some(s => s.active !== false && s.coachId === c.id && s.courseId === state.course.id && s.gender === state.gender));
    if (!coaches.length) return makeSummary() + empty('مربی فعالی برای این انتخاب ثبت نشده است', 'لطفاً با مدیریت استخر تماس بگیرید یا بعداً دوباره بررسی کنید.');
    return makeSummary() + '<p class="form-note">یکی از مربیان را انتخاب کنید تا زمان‌های ثبت‌شده برای او نمایش داده شود.</p><div class="coach-cards">' + coaches.map(c => '<article class="coach-public-card"><div class="coach-public-photo">' + (c.photo ? '<img src="' + e(c.photo) + '" alt="' + e(c.name) + '" loading="lazy">' : '<span>' + e((c.name || 'م').charAt(0)) + '</span>') + '</div><div class="coach-public-copy"><span class="coach-tag">' + e(genderNames[state.gender]) + '</span><h3>' + e(c.name) + '</h3><p>' + e(c.bio || 'مربی ' + state.course.title) + '</p><button class="btn btn-primary select-button" type="button" data-coach="' + e(c.id) + '">مشاهده زمان‌های مربی ←</button></div></article>').join('') + '</div>';
  }
  function scheduleOccupancy(schedule) { return db().enrollments.filter(x => x.scheduleId === schedule.id && x.paymentStatus !== 'failed').length; }
  function renderSchedules() {
    const currentDb = db();
    const schedules = currentDb.schedules.filter(s => s.active !== false && s.coachId === state.coach.id && s.courseId === state.course.id && s.gender === state.gender);
    if (!schedules.length) return makeSummary() + empty('زمان فعالی برای این مربی ثبت نشده است', 'مدیریت هنوز روزها و ساعت‌های کلاس این مربی را مشخص نکرده است.');
    return makeSummary() + '<p class="form-note">زمان مناسب را انتخاب کنید. قیمت و تعداد جلسات هر برنامه جداگانه تعیین شده است.</p><div class="stack-list">' + schedules.map(s => {
      const occupied = scheduleOccupancy(s), capacity = Number(s.capacity) || 0, full = capacity > 0 && occupied >= capacity;
      const remaining = capacity > 0 ? Math.max(0, capacity - occupied) + ' نفر باقی‌مانده' : 'ظرفیت نامحدود';
      const price = s.price !== undefined ? s.price : state.course.price;
      return '<article class="schedule-card"><div><span class="schedule-label">' + e(state.course.title) + ' · ' + e(genderNames[s.gender]) + '</span><h3>' + e((s.days || []).join('، ')) + '</h3><div class="schedule-meta"><span>ساعت: ' + e(s.startTime) + ' تا ' + e(s.endTime) + '</span><span>' + e((s.sessions || state.course.sessions || 0) ? faNum(s.sessions || state.course.sessions) + ' جلسه' : 'تعداد جلسات اعلام نشده') + '</span><span>' + e(remaining) + '</span></div>' + (s.description ? '<p class="schedule-description">' + e(s.description) + '</p>' : '') + '</div><div class="schedule-side"><div class="schedule-price">' + e(Store.money(price)) + '</div><button class="btn ' + (full ? 'btn-soft' : 'btn-primary') + ' select-button" type="button" data-schedule="' + e(s.id) + '" ' + (full ? 'disabled' : '') + '>' + (full ? 'ظرفیت تکمیل است' : 'انتخاب این زمان') + '</button></div></article>';
    }).join('') + '</div>';
  }
  function ageOptions() {
    return (state.course.ageGroups || []).map(a => '<option value="' + e(a.id) + '">' + e(a.label) + ' (' + e(a.minAge) + ' تا ' + e(a.maxAge) + ' سال)</option>').join('');
  }
  function renderRegistration() {
    const groups = state.course.ageGroups || [];
    if (!groups.length) return makeSummary() + empty('رده سنی این آموزش هنوز تنظیم نشده است', 'مدیریت باید برای این آموزش دست‌کم یک رده سنی تعریف کند.');
    const days = (state.schedule.days || []).join('، ');
    const price = state.schedule.price !== undefined ? state.schedule.price : state.course.price;
    const sessions = state.schedule.sessions || state.course.sessions || 0;
    return makeSummary() + '<div class="price-panel"><div><span>هزینه این برنامه' + (sessions ? ' · ' + e(faNum(sessions)) + ' جلسه' : '') + '</span><br><strong>' + e(Store.money(price)) + '</strong></div><div><span>زمان انتخابی</span><br><strong>' + e(days) + ' · ' + e(state.schedule.startTime) + '</strong></div></div>' +
      '<p class="form-note">مشخصات را با دقت تکمیل کنید. تاریخ تولد باید با رده سنی انتخابی مطابقت داشته باشد.</p>' +
      '<div class="form-alert" id="registrationAlert" role="alert"></div>' +
      '<form id="registrationForm" class="form-grid" novalidate>' +
      '<div class="form-field full"><label for="ageGroup">رده سنی *</label><select id="ageGroup" required><option value="">انتخاب رده سنی</option>' + ageOptions() + '</select></div>' +
      '<div class="form-field"><label for="fullName">نام و نام خانوادگی هنرجو *</label><input id="fullName" maxlength="100" required autocomplete="name"></div>' +
      '<div class="form-field"><label for="nationalId">کد ملی *</label><input id="nationalId" inputmode="numeric" maxlength="10" required placeholder="۱۰ رقم"></div>' +
      '<div class="form-field"><label for="birthDate">تاریخ تولد شمسی *</label><input id="birthDate" type="text" inputmode="numeric" dir="ltr" maxlength="10" placeholder="۱۴۰۵/۰۲/۱۵" autocomplete="bday" required><small class="field-hint">تاریخ را دستی به‌شکل سال/ماه/روز بنویسید.</small></div>' +
      '<div class="form-field"><label for="courseStartDate">تاریخ دلخواه شروع دوره (اختیاری)</label><input id="courseStartDate" type="text" inputmode="numeric" dir="ltr" maxlength="10" placeholder="۱۴۰۵/۰۲/۱۵"><small class="field-hint">در صورت تمایل، تاریخ پیشنهادی شروع دوره را دستی وارد کنید.</small></div>' +
      '<div class="form-field"><label for="mobile">شماره همراه هنرجو یا مسئول ثبت‌نام *</label><input id="mobile" inputmode="tel" maxlength="11" placeholder="09xxxxxxxxx" required></div>' +
      '<div class="form-field"><label for="emergencyPhone">شماره تماس اضطراری *</label><input id="emergencyPhone" inputmode="tel" maxlength="11" placeholder="09xxxxxxxxx" required></div>' +
      '<div class="form-field"><label for="email">ایمیل (اختیاری)</label><input id="email" type="email" maxlength="120" placeholder="name@example.com"></div>' +
      '<div class="form-field full"><label for="address">نشانی محل سکونت *</label><textarea id="address" maxlength="500" required></textarea></div>' +
      '<div class="guardian-fields" id="guardianFields"><div class="form-field"><label for="guardianName">نام و نام خانوادگی ولی *</label><input id="guardianName" maxlength="100"></div><div class="form-field"><label for="guardianPhone">شماره همراه ولی *</label><input id="guardianPhone" inputmode="tel" maxlength="11" placeholder="09xxxxxxxxx"></div></div>' +
      '<div class="form-field full"><label for="notes">توضیحات تکمیلی (اختیاری)</label><textarea id="notes" maxlength="500" placeholder="در صورت نیاز توضیحی بنویسید..."></textarea></div>' +
      '<label class="terms-row"><input id="demoTerms" type="checkbox" required><span>اطلاع دارم که این ثبت‌نام و پرداخت صرفاً آزمایشی است و اطلاعات به سامانه واقعی ارسال نمی‌شود.</span></label>' +
      '<div class="form-field full"><button class="btn btn-primary" type="submit">ثبت اطلاعات و رفتن به درگاه آزمایشی ←</button></div>' +
      '</form>';
  }
  function render() {
    heading.textContent = titles[state.step - 1];
    counter.textContent = 'مرحله ' + Store.safeText(state.step) + ' از ۵';
    fill.style.width = (state.step * 20) + '%';
    back.hidden = state.step === 1;
    if (state.step === 1) content.innerHTML = renderCourses();
    if (state.step === 2) content.innerHTML = renderGender();
    if (state.step === 3) content.innerHTML = renderCoaches();
    if (state.step === 4) content.innerHTML = renderSchedules();
    if (state.step === 5) { content.innerHTML = renderRegistration(); bindRegistration(); }
    bindChoices();
  }
  function bindChoices() {
    content.querySelectorAll('[data-course]').forEach(button => button.addEventListener('click', () => {
      state.course = db().courses.find(c => c.id === button.dataset.course);
      state.gender = ''; state.coach = null; state.schedule = null; setStep(2);
    }));
    content.querySelectorAll('[data-gender]').forEach(button => button.addEventListener('click', () => {
      state.gender = button.dataset.gender; state.coach = null; state.schedule = null; setStep(3);
    }));
    content.querySelectorAll('[data-coach]').forEach(button => button.addEventListener('click', () => {
      state.coach = db().coaches.find(c => c.id === button.dataset.coach); state.schedule = null; setStep(4);
    }));
    content.querySelectorAll('[data-schedule]').forEach(button => button.addEventListener('click', () => {
      state.schedule = db().schedules.find(s => s.id === button.dataset.schedule); setStep(5);
    }));
  }
  function bindRegistration() {
    const form = $('registrationForm');
    if (!form) return;
    const birth = $('birthDate'), startDate = $('courseStartDate'), guardian = $('guardianFields');
    const applyManualDateMask = input => {
      if (!input) return;
      const convert = value => String(value).replace(/[۰-۹]/g, ch => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch))).replace(/[٠-٩]/g, ch => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)));
      const digits = convert(input.value).replace(/\D/g, '').slice(0, 8);
      let formatted = digits;
      if (digits.length > 6) formatted = digits.slice(0, 4) + '/' + digits.slice(4, 6) + '/' + digits.slice(6);
      else if (digits.length > 4) formatted = digits.slice(0, 4) + '/' + digits.slice(4);
      input.value = formatted;
    };
    [birth, startDate].forEach(input => input && input.addEventListener('input', () => applyManualDateMask(input)));
    const updateGuardian = () => {
      const age = Store.ageFromDate(birth.value);
      guardian.classList.toggle('visible', age !== null && age < 18);
      $('guardianName').required = age !== null && age < 18;
      $('guardianPhone').required = age !== null && age < 18;
    };
    birth.addEventListener('input', updateGuardian);
    birth.addEventListener('blur', updateGuardian);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const alert = $('registrationAlert');
      const fail = message => { alert.textContent = message; alert.classList.add('visible'); };
      alert.classList.remove('visible');
      const age = Store.ageFromDate(birth.value);
      const normalizedBirthDate = Store.normalizeJalaliDate(birth.value);
      const rawStartDate = $('courseStartDate').value.trim();
      const preferredStartDate = rawStartDate ? Store.normalizeJalaliDate(rawStartDate) : '';
      const ageGroup = (state.course.ageGroups || []).find(a => a.id === $('ageGroup').value);
      const mobile = $('mobile').value.trim(), emergencyPhone = $('emergencyPhone').value.trim();
      const guardianPhone = $('guardianPhone').value.trim(), nationalId = $('nationalId').value.replace(/\D/g, '');
      if (!ageGroup) return fail('لطفاً رده سنی را انتخاب کنید.');
      if (!normalizedBirthDate || age === null || age < 0 || age > 110) return fail('تاریخ تولد شمسی را به شکل سال/ماه/روز و به‌صورت معتبر وارد کنید.');
      if (rawStartDate && !preferredStartDate) return fail('تاریخ دلخواه شروع دوره معتبر نیست؛ آن را به شکل سال/ماه/روز وارد کنید.');
      if (age < Number(ageGroup.minAge) || age > Number(ageGroup.maxAge)) return fail('سن بر اساس تاریخ تولد با رده سنی انتخابی مطابقت ندارد.');
      if (!/^\d{10}$/.test(nationalId)) return fail('کد ملی آزمایشی باید ۱۰ رقم باشد.');
      if (!/^09\d{9}$/.test(mobile) || !/^09\d{9}$/.test(emergencyPhone)) return fail('شماره همراه باید با 09 شروع شود و ۱۱ رقم باشد.');
      if (age < 18 && (!$('guardianName').value.trim() || !/^09\d{9}$/.test(guardianPhone))) return fail('برای هنرجوی زیر ۱۸ سال، نام و شماره همراه ولی لازم است.');
      if (!$('demoTerms').checked) return fail('تأیید آزمایشی بودن فرآیند الزامی است.');
      const currentDb = db(), currentSchedule = currentDb.schedules.find(s => s.id === state.schedule.id);
      if (!currentSchedule || currentSchedule.active === false) return fail('این زمان دیگر در دسترس نیست. لطفاً دوباره انتخاب کنید.');
      const occupied = scheduleOccupancy(currentSchedule);
      if (Number(currentSchedule.capacity) > 0 && occupied >= Number(currentSchedule.capacity)) return fail('ظرفیت این برنامه تکمیل شده است. لطفاً زمان دیگری انتخاب کنید.');
      const selectedPrice = currentSchedule.price !== undefined ? currentSchedule.price : state.course.price;
      const entry = {
        id: Store.createId('enroll'), createdAt: new Date().toISOString(),
        courseId: state.course.id, courseTitle: state.course.title, gender: state.gender,
        coachId: state.coach.id, coachName: state.coach.name, scheduleId: currentSchedule.id,
        scheduleDays: (currentSchedule.days || []).join('، '), startTime: currentSchedule.startTime, endTime: currentSchedule.endTime,
        sessions: currentSchedule.sessions || state.course.sessions || 0,
        ageGroup: ageGroup.label, price: Number(selectedPrice) || 0, paymentStatus: 'pending',
        student: {
          fullName: $('fullName').value.trim(), nationalId,
          birthDate: normalizedBirthDate, preferredStartDate, age, mobile, emergencyPhone,
          email: $('email').value.trim(), address: $('address').value.trim(),
          guardianName: $('guardianName').value.trim(), guardianPhone,
          notes: $('notes').value.trim()
        }
      };
      currentDb.enrollments.unshift(entry);
      if (!Store.saveDb(currentDb)) return fail('ذخیره اطلاعات در این مرورگر ممکن نشد. فضای ذخیره‌سازی را بررسی کنید.');
      window.location.href = 'payment-test.html?id=' + encodeURIComponent(entry.id);
    });
  }
  back.addEventListener('click', () => setStep(state.step - 1));
  render();
})();
