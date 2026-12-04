/* 소식 글 좋아요 (Supabase). 설정이 비어 있으면 아무것도 보이지 않음. */
(function () {
  var SUPABASE_URL = 'https://gjtkegamirfxnupukzhm.supabase.co';      // 예: https://abcd.supabase.co
  var SUPABASE_KEY = 'sb_publishable_GYRLgBdUaU4D_MIlP7goFA_n2lT2DLi';      // publishable 키 — 공개돼도 되는 키, 권한은 DB 정책으로 막혀 있음

  var box = document.querySelector('[data-engage]');
  var slug = new URLSearchParams(location.search).get('id');
  if (!box || !slug || !SUPABASE_URL || !SUPABASE_KEY || !window.fetch) return;

  var H = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
  function api(path, opt) {
    opt = opt || {};
    return fetch(SUPABASE_URL + '/rest/v1/' + path, {
      method: opt.method || 'GET', headers: Object.assign({}, H, opt.headers || {}),
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.status === 204 || r.status === 201 ? null : r.json();
    });
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  var cid = store('kairos-cid');
  if (!cid) { cid = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); store('kairos-cid', cid); }

  box.innerHTML =
    '<div class="eg-like"><button type="button" class="eg-heart" aria-pressed="false">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>' +
    '<span class="eg-lbl">좋아요</span><b class="eg-n">0</b></button>' +
    '<span class="eg-hint">이 소식이 은혜가 되셨다면 눌러 주세요</span></div>';
  box.hidden = false;

  var heart = box.querySelector('.eg-heart'), num = box.querySelector('.eg-n');
  function showLike(s) { if (!s) return; num.textContent = s.count; heart.classList.toggle('on', !!s.liked); heart.setAttribute('aria-pressed', s.liked ? 'true' : 'false'); }
  api('rpc/news_like_state', { method: 'POST', body: { p_slug: slug, p_client: cid } }).then(showLike).catch(function () {});
  heart.addEventListener('click', function () {
    if (heart.disabled) return; heart.disabled = true;
    var on = !heart.classList.contains('on'), n = +num.textContent || 0;
    showLike({ count: Math.max(0, n + (on ? 1 : -1)), liked: on });
    api('rpc/news_like_toggle', { method: 'POST', body: { p_slug: slug, p_client: cid } })
      .then(showLike).catch(function () { showLike({ count: n, liked: !on }); })
      .then(function () { heart.disabled = false; });
  });

})();
