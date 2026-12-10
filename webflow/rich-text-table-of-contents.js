/**
 * Webflow CMS: build a table of contents from a Rich Text element.
 *
 * Use: give the Rich Text element the class "toc-source" and an empty
 * div the class "toc-target", then paste this into the Collection
 * page's "Before </body> tag" custom code (inside <script> tags).
 * Works with H2 and H3 headings. Adds ids, keeps existing ones, and
 * scrolls smoothly unless the visitor prefers reduced motion.
 */
(function () {
  function slugify(text, used) {
    var base = text.toLowerCase().trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || 'section';
    var slug = base, n = 2;
    while (used[slug] || document.getElementById(slug)) slug = base + '-' + n++;
    used[slug] = true;
    return slug;
  }

  function buildToc() {
    var source = document.querySelector('.toc-source');
    var target = document.querySelector('.toc-target');
    if (!source || !target) return;

    var headings = source.querySelectorAll('h2, h3');
    if (!headings.length) { target.style.display = 'none'; return; }

    var used = {};
    var list = document.createElement('ol');
    list.className = 'toc-list';
    var currentSub = null;

    headings.forEach(function (h) {
      if (!h.id) h.id = slugify(h.textContent, used);
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      li.appendChild(a);

      if (h.tagName === 'H3' && list.lastElementChild) {
        if (!currentSub) {
          currentSub = document.createElement('ol');
          list.lastElementChild.appendChild(currentSub);
        }
        currentSub.appendChild(li);
      } else {
        currentSub = null;
        list.appendChild(li);
      }
    });

    var nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Table of contents');
    nav.appendChild(list);
    target.appendChild(nav);

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nav.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;
      var el = document.getElementById(link.getAttribute('href').slice(1));
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', '#' + el.id);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildToc);
  else buildToc();
})();
