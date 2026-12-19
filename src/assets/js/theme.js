// يُطبَّق قبل الرسم: الداكن هو الافتراضي، والاختيار محفوظ في المتصفح.
(function () {
  var d = document.documentElement, t = 'dark';
  try { var s = localStorage.getItem('aisha-theme'); if (s === 'light' || s === 'dark') t = s; } catch (e) {}
  d.setAttribute('data-theme', t);
  d.classList.add('js');
})();
