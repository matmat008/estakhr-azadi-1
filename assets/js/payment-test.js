(() => {
  'use strict';
  const params = new URLSearchParams(location.search), id = params.get('id');
  const Store = window.AzadiStore, summary = document.getElementById('orderSummary');
  const error = document.getElementById('gatewayError');
  const db = Store ? Store.getDb() : null;
  const enrollment = db && db.enrollments.find(x => x.id === id);
  const e = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  if (!enrollment) {
    summary.innerHTML = '<p>اطلاعات ثبت‌نام پیدا نشد. لطفاً دوباره از صفحه آموزش‌ها شروع کنید.</p>';
    document.getElementById('successPayment').disabled = true;
    document.getElementById('failedPayment').disabled = true;
    return;
  }
  const schedule = (enrollment.scheduleDays || '') + ' · ' + (enrollment.startTime || '') + ' تا ' + (enrollment.endTime || '');
  summary.innerHTML = '<dl><dt>شماره پیگیری آزمایشی</dt><dd>' + e(enrollment.id) + '</dd><dt>هنرجو</dt><dd>' + e(enrollment.student.fullName) + '</dd><dt>آموزش</dt><dd>' + e(enrollment.courseTitle) + '</dd><dt>مربی</dt><dd>' + e(enrollment.coachName) + '</dd><dt>گروه</dt><dd>' + e(enrollment.gender === 'female' ? 'بانوان' : 'آقایان') + '</dd><dt>زمان کلاس</dt><dd>' + e(schedule) + '</dd>' + (enrollment.student.preferredStartDate ? '<dt>تاریخ پیشنهادی شروع</dt><dd>' + e(enrollment.student.preferredStartDate) + '</dd>' : '') + '<dt>هزینه دوره</dt><dd>' + e(Store.money(enrollment.price)) + '</dd></dl>';
  function complete(success) {
    const currentDb = Store.getDb(), item = currentDb.enrollments.find(x => x.id === id);
    if (!item) { error.hidden = false; error.textContent = 'ثبت‌نام پیدا نشد.'; return; }
    item.paymentStatus = success ? 'paid_test' : 'failed';
    item.paymentReference = 'TEST-' + Date.now().toString().slice(-8);
    item.paymentUpdatedAt = new Date().toISOString();
    if (!Store.saveDb(currentDb)) { error.hidden = false; error.textContent = 'ذخیره نتیجه آزمایشی ناموفق بود.'; return; }
    location.href = 'registration-result.html?id=' + encodeURIComponent(id) + '&status=' + (success ? 'success' : 'failed');
  }
  document.getElementById('successPayment').addEventListener('click', () => complete(true));
  document.getElementById('failedPayment').addEventListener('click', () => complete(false));
})();
