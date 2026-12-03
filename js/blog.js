(function () {
  var cfg = window.BLOG_CONFIG || {};
  var PAGE_SIZE = 9;

  var allPosts = [];
  var filteredPosts = [];
  var visibleCount = PAGE_SIZE;
  var activeCategory = '';
  var searchQuery = '';

  var navBrand = document.getElementById('nav-brand');
  var navLanding = document.getElementById('nav-landing');
  var navCta = document.getElementById('nav-cta');
  var heroTitle = document.getElementById('hero-title');
  var heroSubtitle = document.getElementById('hero-subtitle');
  var footerBrand = document.getElementById('footer-brand');
  var footerLanding = document.getElementById('footer-landing');
  var footerCta = document.getElementById('footer-cta');
  var footerCopy = document.getElementById('footer-copy');
  var searchForm = document.getElementById('search-form');
  var searchInput = document.getElementById('search-input');
  var categoriesRow = document.getElementById('categories-row');
  var postsStatus = document.getElementById('posts-status');
  var postsGrid = document.getElementById('posts-grid');
  var loadMoreBtn = document.getElementById('load-more-btn');

  function isSafeUrl(url) {
    if (!url || typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return true;
    if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) return true;
    return !trimmed.includes(':');
  }

  function applyConfig() {
    var siteName = cfg.SITE_NAME || 'Mi Blog';
    var landingUrl = isSafeUrl(cfg.LANDING_URL) ? cfg.LANDING_URL : '#';

    if (navBrand) navBrand.textContent = siteName;
    if (footerBrand) footerBrand.textContent = siteName;
    if (navLanding) navLanding.href = landingUrl;
    if (navCta) navCta.href = landingUrl;
    if (footerLanding) footerLanding.href = landingUrl;
    if (footerCta) footerCta.href = landingUrl;
    if (footerCopy) footerCopy.textContent = '© ' + new Date().getFullYear() + ' ' + siteName;
    if (heroSubtitle && cfg.HERO_SUBTITLE) heroSubtitle.textContent = cfg.HERO_SUBTITLE;

    if (heroTitle && (cfg.HERO_TITLE_ACCENT || cfg.HERO_TITLE_REST)) {
      heroTitle.textContent = '';
      var span = document.createElement('span');
      span.className = 'hero-accent';
      span.textContent = cfg.HERO_TITLE_ACCENT || '';
      heroTitle.appendChild(span);
      heroTitle.appendChild(document.createTextNode(' ' + (cfg.HERO_TITLE_REST || '')));
    }
  }

  function extractTextFromBlock(block) {
    var p = (block && block.content_payload) || {};
    return [p.text, p.title, p.code, p.author, p.caption].filter(Boolean).join(' ');
  }

  function computeReadMinutes(pub) {
    var words = 0;
    var blocks = Array.isArray(pub.canvas_blocks) ? pub.canvas_blocks : [];
    for (var i = 0; i < blocks.length; i++) {
      var txt = extractTextFromBlock(blocks[i]);
      if (txt) {
        words += txt.trim().split(/\s+/).filter(Boolean).length;
      }
    }
    return Math.max(1, Math.ceil(words / 200));
  }

  function getCoverImage(pub) {
    var meta = pub.metadata_values || {};
    if (isSafeUrl(meta.cover_image)) return meta.cover_image;
    var blocks = Array.isArray(pub.canvas_blocks) ? pub.canvas_blocks : [];
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].block_type === 'IMAGE' && isSafeUrl(blocks[i].content_payload && blocks[i].content_payload.url)) {
        return blocks[i].content_payload.url;
      }
    }
    return '';
  }

  function formatDate(iso) {
    if (!iso) return 'Reciente';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return 'Reciente';
    return d.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function createCategoryIcon(index) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('aria-hidden', 'true');

    var p = document.createElementNS(ns, 'path');
    var paths = [
      'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
      'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4h16v13H6.5A2.5 2.5 0 0 0 4 19.5V4z',
      'M16 18l6-6-6-6M8 6l-6 6 6 6',
      'M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4',
    ];
    p.setAttribute('d', paths[index % paths.length]);
    svg.appendChild(p);
    return svg;
  }

  function renderCategories() {
    categoriesRow.textContent = '';
    if (allPosts.length === 0) return;

    var counts = {};
    allPosts.forEach(function (post) {
      counts[post.category] = (counts[post.category] || 0) + 1;
    });

    var sorted = Object.keys(counts)
      .sort(function (a, b) {
        return counts[b] - counts[a];
      })
      .slice(0, 4);

    if (sorted.length > 0) {
      var allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'cat-card' + (activeCategory === '' ? ' active' : '');
      var allCircle = document.createElement('span');
      allCircle.className = 'cat-circle tone-0';
      allCircle.appendChild(createCategoryIcon(0));
      var allLabel = document.createElement('span');
      allLabel.className = 'cat-name';
      allLabel.textContent = 'Todas (' + allPosts.length + ')';
      allBtn.appendChild(allCircle);
      allBtn.appendChild(allLabel);
      allBtn.addEventListener('click', function () {
        activeCategory = '';
        visibleCount = PAGE_SIZE;
        applyFilters();
      });
      categoriesRow.appendChild(allBtn);
    }

    sorted.forEach(function (cat, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-card' + (activeCategory === cat ? ' active' : '');

      var circle = document.createElement('span');
      circle.className = 'cat-circle tone-' + (idx % 4);
      circle.appendChild(createCategoryIcon(idx));

      var name = document.createElement('span');
      name.className = 'cat-name';
      name.textContent = cat + ' (' + counts[cat] + ')';

      btn.appendChild(circle);
      btn.appendChild(name);
      btn.addEventListener('click', function () {
        activeCategory = activeCategory === cat ? '' : cat;
        visibleCount = PAGE_SIZE;
        applyFilters();
      });
      categoriesRow.appendChild(btn);
    });
  }

  function createCalendarSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('aria-hidden', 'true');
    var rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', '3');
    rect.setAttribute('y', '4');
    rect.setAttribute('width', '18');
    rect.setAttribute('height', '18');
    rect.setAttribute('rx', '2');
    var line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', '3');
    line.setAttribute('y1', '10');
    line.setAttribute('x2', '21');
    line.setAttribute('y2', '10');
    svg.appendChild(rect);
    svg.appendChild(line);
    return svg;
  }

  function renderPosts() {
    postsGrid.textContent = '';
    postsStatus.hidden = true;

    if (allPosts.length === 0) {
      postsStatus.textContent = 'Aún no hay entradas';
      postsStatus.hidden = false;
      loadMoreBtn.hidden = true;
      return;
    }

    if (filteredPosts.length === 0) {
      postsStatus.textContent = 'Sin resultados';
      postsStatus.hidden = false;
      loadMoreBtn.hidden = true;
      return;
    }

    var slice = filteredPosts.slice(0, visibleCount);
    slice.forEach(function (post) {
      var card = document.createElement('article');
      card.className = 'post-card';

      var mediaWrap = document.createElement('div');
      mediaWrap.className = 'post-cover-wrap';

      if (post.coverImage) {
        var img = document.createElement('img');
        img.src = post.coverImage;
        img.alt = post.title;
        img.loading = 'lazy';
        mediaWrap.appendChild(img);
      } else {
        var fallback = document.createElement('div');
        fallback.className = 'post-cover-fallback';
        fallback.textContent = (post.title || 'B').charAt(0).toUpperCase();
        mediaWrap.appendChild(fallback);
      }

      var body = document.createElement('div');
      body.className = 'post-body';

      var cat = document.createElement('div');
      cat.className = 'post-category';
      cat.textContent = post.category;

      var dateRow = document.createElement('div');
      dateRow.className = 'post-date';
      dateRow.appendChild(createCalendarSvg());
      var dateText = document.createElement('span');
      dateText.textContent = post.dateFormatted;
      dateRow.appendChild(dateText);

      var title = document.createElement('h2');
      title.className = 'post-title';
      title.textContent = post.title;

      var footer = document.createElement('div');
      footer.className = 'post-card-footer';

      var readSpan = document.createElement('span');
      readSpan.className = 'post-read-time';
      readSpan.textContent = post.readMinutes + ' minutos de lectura';

      var readLink = document.createElement('a');
      readLink.className = 'post-read-link';
      readLink.href = './' + encodeURIComponent(post.slug) + '/';
      readLink.textContent = 'Leer artículo →';

      footer.appendChild(readSpan);
      footer.appendChild(readLink);

      body.appendChild(cat);
      body.appendChild(dateRow);
      body.appendChild(title);
      body.appendChild(footer);

      card.appendChild(mediaWrap);
      card.appendChild(body);
      postsGrid.appendChild(card);
    });

    loadMoreBtn.hidden = visibleCount >= filteredPosts.length;
  }

  function applyFilters() {
    var q = searchQuery.trim().toLowerCase();
    filteredPosts = allPosts.filter(function (post) {
      var matchCat = !activeCategory || post.category === activeCategory;
      var matchQuery =
        !q ||
        post.title.toLowerCase().indexOf(q) !== -1 ||
        post.summary.toLowerCase().indexOf(q) !== -1;
      return matchCat && matchQuery;
    });
    renderCategories();
    renderPosts();
  }

  function loadContent() {
    var params = new URLSearchParams(window.location.search);
    var isDemo = params.get('demo') === '1';
    var url = isDemo ? 'data/cms-content.sample.json' : cfg.CONTENT_URL || 'data/cms-content.json';

    fetch(url, { cache: 'no-store' })
      .then(function (res) {
        if (res.status === 404) {
          return { publications: [] };
        }
        if (!res.ok) {
          throw new Error('HTTP ' + res.status);
        }
        return res.json();
      })
      .then(function (data) {
        var rawPubs = Array.isArray(data && data.publications) ? data.publications : [];
        allPosts = rawPubs
          .map(function (pub) {
            var meta = pub.metadata_values || {};
            return {
              id: pub.id || '',
              slug: pub.slug || '',
              title: pub.title || 'Sin título',
              summary: pub.summary || '',
              category: meta.category || 'General',
              coverImage: getCoverImage(pub),
              readMinutes: computeReadMinutes(pub),
              publishedAt: pub.published_at || '',
              dateFormatted: formatDate(pub.published_at),
            };
          })
          .sort(function (a, b) {
            return (b.publishedAt || '').localeCompare(a.publishedAt || '');
          });

        applyFilters();
      })
      .catch(function () {
        postsStatus.textContent = 'No se pudo cargar el contenido del blog.';
        postsStatus.hidden = false;
        loadMoreBtn.hidden = true;
      });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      searchQuery = searchInput ? searchInput.value : '';
      visibleCount = PAGE_SIZE;
      applyFilters();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      visibleCount = PAGE_SIZE;
      applyFilters();
    });
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', function () {
      visibleCount += PAGE_SIZE;
      renderPosts();
    });
  }

  applyConfig();
  loadContent();
})();
