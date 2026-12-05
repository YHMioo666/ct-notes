/* 综合范畴论 · 研究生导读 —— 页面脚本
 * 依赖：marked（Markdown）、KaTeX（公式），均已本地化，无外部 CDN。
 */
(function () {
  'use strict';

  var MD_PATH = 'content/synthetic-category-theory-notes.md';

  var article = document.getElementById('article');
  var tocList = document.getElementById('tocList');
  var sidebar = document.getElementById('toc');
  var menuBtn = document.getElementById('menuBtn');
  var mask = document.getElementById('drawerMask');
  var progress = document.getElementById('progress');

  /* ---------- 工具 ---------- */
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- 保护代码块与公式，避免被 Markdown 语法破坏 ---------- */
  var TOKEN_RE = /KXTOK(\d+)KX/g;
  var store = []; // {tex, display} 或 {code, lang}

  function addToken(entry) {
    var i = store.length;
    store.push(entry);
    return 'KXTOK' + i + 'KX';
  }

  function protectFences(src) {
    var lines = src.split('\n');
    var out = [];
    var i = 0;
    while (i < lines.length) {
      var m = /^\s*(```+|~~~+)\s*([\w+-]*)\s*$/.exec(lines[i]);
      if (m) {
        var fence = m[1].slice(0, 3);
        var lang = m[2] || '';
        var body = [];
        i++;
        while (i < lines.length && !new RegExp('^\\s*' + fence[0] + '{3,}\\s*$').test(lines[i])) {
          body.push(lines[i]);
          i++;
        }
        i++; // 跳过结束围栏
        var tok = addToken({ code: body.join('\n'), lang: lang });
        out.push('', tok, '');
        continue;
      }
      out.push(lines[i]);
      i++;
    }
    return out.join('\n');
  }

  function protectMath(src) {
    // 块级 $$ ... $$
    src = src.replace(/\$\$([\s\S]+?)\$\$/g, function (_, tex) {
      return '\n\n' + addToken({ tex: tex.trim(), display: true }) + '\n\n';
    });
    // 行内 $...$（不跨行、避开转义的 \$）
    src = src.replace(/(^|[^\\$])\$(?!\$)([^$\n]+?)\$(?!\$)/g, function (m, pre, tex) {
      return pre + addToken({ tex: tex.trim(), display: false });
    });
    return src;
  }

  function renderToken(entry) {
    if (entry.code !== undefined) {
      var cls = entry.lang ? ' class="language-' + escapeHtml(entry.lang) + '"' : '';
      return '<pre><code' + cls + '>' + escapeHtml(entry.code) + '</code></pre>';
    }
    try {
      return katex.renderToString(entry.tex, {
        displayMode: !!entry.display,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
        output: 'htmlAndMathml'
      });
    } catch (e) {
      return '<code class="math-error">' + escapeHtml(entry.tex) + '</code>';
    }
  }

  /* ---------- 目录 ---------- */
  var usedIds = Object.create(null);

  // 生成稳定、URL 友好的锚点：二级 s3，三级 s3-2
  function assignHeadingIds(root) {
    var heads = root.querySelectorAll('h1, h2, h3');
    var s2 = 0;
    var s3 = 0;
    for (var i = 0; i < heads.length; i++) {
      var el = heads[i];
      var id;
      if (el.tagName === 'H1') {
        id = 'title';
      } else if (el.tagName === 'H2') {
        s2 += 1;
        s3 = 0;
        id = 's' + s2;
      } else {
        s3 += 1;
        id = 's' + Math.max(s2, 1) + '-' + s3;
      }
      var base = id;
      var k = 2;
      while (usedIds[id]) { id = base + '-' + k++; }
      usedIds[id] = true;
      el.id = id;
    }
  }

  function buildToc(root) {
    var heads = root.querySelectorAll('h2, h3');
    var frag = document.createDocumentFragment();
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      var li = document.createElement('li');
      li.className = h.tagName === 'H3' ? 'lv3' : 'lv2';
      var a = document.createElement('a');
      a.href = '#' + h.id;
      // 克隆标题内容（含已渲染公式），去掉重复 id
      var clone = h.cloneNode(true);
      clone.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      while (clone.firstChild) a.appendChild(clone.firstChild);
      li.appendChild(a);
      frag.appendChild(li);
    }
    tocList.appendChild(frag);
    return Array.prototype.slice.call(heads);
  }

  /* ---------- 滚动高亮与进度 ---------- */
  var headingEls = [];
  var tocLinks = [];

  function onScroll() {
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var y = window.scrollY || document.documentElement.scrollTop;
    progress.style.width = (docH > 0 ? Math.min(100, (y / docH) * 100) : 0) + '%';

    var atBottom = docH > 0 && y >= docH - 4;
    var active = headingEls.length ? headingEls[0] : null;
    for (var i = 0; i < headingEls.length; i++) {
      if (headingEls[i].getBoundingClientRect().top <= 96) active = headingEls[i];
      else break;
    }
    if (atBottom && headingEls.length) active = headingEls[headingEls.length - 1];

    for (var j = 0; j < tocLinks.length; j++) {
      var isOn = active && tocLinks[j].getAttribute('href') === '#' + active.id;
      tocLinks[j].classList.toggle('is-active', !!isOn);
      // 仅在桌面侧栏内跟随高亮，抽屉模式下保持目录从头显示
      if (isOn && window.innerWidth > 1000 && tocLinks[j].offsetTop < sidebar.scrollTop) {
        sidebar.scrollTop = tocLinks[j].offsetTop - 80;
      }
    }
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });

  /* ---------- 主题 ---------- */
  function initTheme() {
    var btn = document.getElementById('themeBtn');
    btn.addEventListener('click', function () {
      var root = document.documentElement;
      var isDark = root.getAttribute('data-theme') === 'dark';
      var next = isDark ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('sct-theme', next); } catch (e) {}
    });
  }

  /* ---------- 移动端抽屉 ---------- */
  function initDrawer() {
    if (!menuBtn || !sidebar) return;
    function setOpen(open) {
      sidebar.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      if (mask) mask.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
    }
    menuBtn.addEventListener('click', function () {
      setOpen(!sidebar.classList.contains('is-open'));
    });
    if (mask) mask.addEventListener('click', function () { setOpen(false); });
    sidebar.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1000) setOpen(false);
    });
  }

  /* ---------- 仓库链接 ---------- */
  function initRepoLink() {
    var host = location.hostname;
    var path = location.pathname.split('/').filter(Boolean)[0] || '';
    var url = '#';
    if (/\.github\.io$/i.test(host)) {
      var user = host.replace(/\.github\.io$/i, '');
      url = 'https://github.com/' + user + (path ? '/' + path : '');
    }
    ['repoLink', 'repoLinkFoot'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        if (url !== '#') el.href = url;
        else el.removeAttribute('href');
      }
    });
  }

  /* ---------- 主流程 ---------- */
  function fail(msg) {
    article.innerHTML =
      '<div class="noscript-note"><p><strong>讲义内容没有载入。</strong></p>' +
      '<p>' + escapeHtml(msg) + '</p>' +
      '<p>如果你是在本地双击打开这个页面，浏览器会出于安全限制拒绝读取 Markdown 文件。' +
      '请在项目目录运行 <code>npx serve</code> 或 <code>python -m http.server</code>，' +
      '再访问它给出的本地网址。</p>' +
      '<p>也可以直接查看 <a href="' + MD_PATH + '">纯 Markdown 源文件</a>。</p></div>';
  }

  fetch(MD_PATH, { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    })
    .then(function (md) {
      var src = protectMath(protectFences(md));

      marked.setOptions({ gfm: true, breaks: false, headerIds: false, mangle: false });
      var html = marked.parse(src);

      var box = document.createElement('div');
      box.innerHTML = html;

      assignHeadingIds(box);

      // 还原公式与代码
      box.innerHTML = box.innerHTML.replace(TOKEN_RE, function (m, n) {
        var entry = store[+n];
        return entry ? renderToken(entry) : m;
      });
      // 独占一段的块级公式去掉多余的 <p> 包裹
      box.querySelectorAll('p').forEach(function (p) {
        var only = p.firstElementChild;
        if (p.childNodes.length === 1 && only && only.classList && only.classList.contains('katex-display')) {
          p.replaceWith(only);
        }
      });

      article.innerHTML = box.innerHTML;
      article.classList.add('is-ready');

      headingEls = buildToc(article);
      tocLinks = Array.prototype.slice.call(tocList.querySelectorAll('a'));

      // 正文渲染完成后补一次深链接跳转（首次渲染时锚点还不存在）
      if (location.hash.length > 1) {
        var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) requestAnimationFrame(function () { target.scrollIntoView(); });
      }

      // 目录中的链接点击后关闭抽屉
      onScroll();
    })
    .catch(function (err) {
      fail(err && err.message ? err.message : String(err));
    });

  initTheme();
  initDrawer();
  initRepoLink();

  var printBtn = document.getElementById('printBtn');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
})();
