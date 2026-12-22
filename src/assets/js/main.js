(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // زر عكس اللون
  var btn = $('.theme-btn');
  function label() {
    if (!btn) return;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-label', dark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن');
    $('.theme-txt', btn).textContent = dark ? 'فاتح' : 'داكن';
  }
  if (btn) {
    label();
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('aisha-theme', next); } catch (e) {}
      label();
    });
  }

  // ظهور تدريجي بطيء
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && rv.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  // تطبيع عربي (نفس منطق البناء)
  function norm(s) {
    return String(s).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }

  // الأرشيف: بحث + تصنيف + ترتيب
  var list = $('#post-list');
  if (list) {
    var cards = $$('.card', list), q = $('#q'), sort = $('#sort'), chips = $$('.chip'), empty = $('#empty'), cat = '';
    var params = new URLSearchParams(location.search);
    if (params.get('cat')) cat = params.get('cat');
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String((c.dataset.cat || '') === cat)); });
    var apply = function () {
      var term = norm(q.value.trim()), n = 0;
      cards.forEach(function (c) {
        var ok = (!cat || c.dataset.cat === cat) && (!term || c.dataset.text.indexOf(term) > -1);
        c.hidden = !ok; if (ok) n++;
      });
      var asc = sort.value === 'old';
      cards.slice().sort(function (a, b) { return asc ? a.dataset.date.localeCompare(b.dataset.date) : b.dataset.date.localeCompare(a.dataset.date); })
        .forEach(function (c) { list.appendChild(c); });
      empty.hidden = n > 0;
    };
    q.addEventListener('input', apply); sort.addEventListener('change', apply);
    chips.forEach(function (c) { c.addEventListener('click', function () {
      cat = c.dataset.cat || '';
      chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === c)); });
      apply();
    }); });
    apply();
  }

  // التعليقات: تُحمَّل الجديدة من الخادم وتُضاف أمام القديمة
  var car = $('#carousel'), pc = $('#post-comments');
  var titles = {};
  try { titles = JSON.parse((car && car.dataset.posts) || '{}'); } catch (e) {}
  $$('[data-scroll]').forEach(function (b) {
    b.addEventListener('click', function () { if (car) car.scrollBy({ left: Number(b.dataset.scroll) * (car.clientWidth * 0.8), behavior: 'smooth' }); });
  });
  function loadComments() {
    if (!car) return;
    var q = pc ? '?post=' + encodeURIComponent(pc.dataset.post) : '';
    fetch('/api/comments' + q).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
      if (!Array.isArray(rows)) return;
      rows.slice().reverse().forEach(function (c) {
        if (!c || !c.body || $('[data-id="' + c.id + '"]', car)) return;
        var a = document.createElement('article'); a.className = 'cm'; a.dataset.id = c.id;
        var p = document.createElement('p'); p.textContent = c.body;
        var f = document.createElement('footer'), b = document.createElement('b'); b.textContent = c.name || 'مجهول';
        f.appendChild(b);
        if (!pc && titles[c.post]) { var t = document.createElement('a'); t.className = 'tag'; t.href = '/articles/' + encodeURIComponent(c.post) + '/'; t.textContent = 'على: ' + titles[c.post]; f.appendChild(t); }
        a.appendChild(p); a.appendChild(f); car.insertBefore(a, car.firstChild);
        if (pc) pc.hidden = false;
      });
    }).catch(function () {});
  }
  loadComments();

  // النماذج
  function wire(form, url, okMsg, after) {
    if (!form) return;
    var st = $('.status', form), submit = $('button[type=submit]', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      submit.disabled = true; st.textContent = 'جارٍ الإرسال…';
      fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok) { st.textContent = okMsg; form.reset(); if (after) after(); }
          else st.textContent = res.j.error || 'تعذّر الإرسال الآن، حاولي لاحقًا.';
        })
        .catch(function () { st.textContent = 'تعذّر الاتصال، حاولي لاحقًا.'; })
        .then(function () { submit.disabled = false; });
    });
  }
  $$('form[data-api=comments]').forEach(function (f) { wire(f, '/api/comments', 'تم نشر تعليقك. شكرًا لك.', loadComments); });
  wire($('form[data-api=subscribe]'), '/api/subscribe', 'تم الاشتراك. شكرًا لك.');

  // نموذج «اكتب معنا»: يجهّز الرسالة ويعرض طرق إرسالها (لا يُرسل شيء من الموقع)
  var wf = $('#write-form');
  if (wf) wf.addEventListener('submit', function (e) {
    e.preventDefault();
    var st = $('.status', wf), nx = $('#write-next'), f = new FormData(wf);
    if (!f.get('name') || !f.get('title') || !f.get('own') || !f.get('publish') || !f.get('edit') || !f.get('remove') || !f.get('rights')) {
      st.textContent = 'أكملي الاسم والعنوان ووافقي على كل البنود أولًا.'; nx.hidden = true; return;
    }
    var body = ['أرغب في المشاركة في «مساحة الأصدقاء».', '',
      'الاسم: ' + f.get('name') + ' (' + f.get('nameType') + ')',
      'رابط الحساب: ' + (f.get('link') || 'لا يوجد'),
      'عنوان النص: ' + f.get('title'), 'نوعه: ' + f.get('kind'), '',
      'أقرّ بأن:', '- النص من كتابتي.', '- أوافق على نشره في مساحة الأصدقاء بالاسم أعلاه.',
      '- قد يُحرَّر النص لغويًا بغرض التأكد، وسأطّلع على النسخة المحرّرة وأوافق عليها قبل النشر.', '- يمكنني طلب حذفه في أي وقت.', '- الحقوق تبقى لي.', '',
      'النص:', '(الصقي نصك هنا أو أرفقيه)'].join('\n');
    var to = wf.dataset.email, su = 'مساحة الأصدقاء: ' + f.get('title');
    $('#w-gmail').href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(to) + '&su=' + encodeURIComponent(su) + '&body=' + encodeURIComponent(body);
    $('#w-mailto').href = 'mailto:' + to + '?subject=' + encodeURIComponent(su) + '&body=' + encodeURIComponent(body);
    var cp = $('#w-copy');
    cp.onclick = function () {
      var full = 'إلى: ' + to + '\nالموضوع: ' + su + '\n\n' + body, done = function () { cp.textContent = 'تم النسخ ✓'; };
      if (navigator.clipboard) navigator.clipboard.writeText(full).then(done, done); else done();
    };
    st.textContent = '';
    nx.hidden = false; nx.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // المشاركة
  var copy = $('#copy-link');
  if (copy) copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'تم النسخ'; setTimeout(function () { copy.textContent = 'نسخ الرابط'; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done); else done();
  });
  var nat = $('#native-share');
  if (nat) { if (navigator.share) { nat.hidden = false; nat.addEventListener('click', function () { navigator.share({ title: document.title, url: location.href }).catch(function () {}); }); } }
})();
