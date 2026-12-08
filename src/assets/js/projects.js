'use strict';

(function () {
  const projects = Array.isArray(window.RENFF_PROJECTS) ? window.RENFF_PROJECTS : [];

  function createIcon(name) {
    const wrapper = document.createElement('span');
    wrapper.className = 'project-icon';
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.appendChild(window.RenffIcons.create(name));
    return wrapper;
  }

  function createPreviewImage(src, alt) {
    const image = document.createElement('img');
    image.src = src;
    image.alt = alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    return image;
  }

  function createProjectCover(project, compact) {
    const media = document.createElement('figure');
    media.className = 'project-img';

    const repositoryLink = document.createElement('a');
    repositoryLink.className = 'project-media-link';
    repositoryLink.href = compact ? './projects.html#' + project.slug : project.repository;
    repositoryLink.setAttribute('aria-label', '查看 ' + project.title);

    if (!compact) {
      repositoryLink.target = '_blank';
      repositoryLink.rel = 'noopener noreferrer';
    }

    const hoverIcon = document.createElement('span');
    hoverIcon.className = 'project-item-icon-box';
    hoverIcon.appendChild(window.RenffIcons.create('logo-github'));

    const image = createPreviewImage(project.cover, project.coverAlt || project.title + ' 项目封面');
    repositoryLink.append(hoverIcon, image);
    media.appendChild(repositoryLink);
    return media;
  }

  function createSoundDemo(project) {
    const demo = document.createElement('figure');
    demo.className = 'project-demo';
    const image = createPreviewImage(project.cover, project.coverAlt);
    image.className = 'project-demo-cover';

    const audio = document.createElement('audio');
    audio.preload = 'none';
    audio.src = project.demo.audio;
    const controls = document.createElement('figcaption');
    controls.className = 'project-sound-controls';
    const button = document.createElement('button');
    button.className = 'project-demo-button project-play-button';
    button.type = 'button';
    const progress = document.createElement('span');
    progress.className = 'project-sound-progress';
    progress.setAttribute('aria-hidden', 'true');
    const duration = document.createElement('small');
    duration.textContent = '约 3 秒';

    const fallback = document.createElement('a');
    fallback.className = 'project-sound-fallback';
    fallback.href = project.demo.audio;
    fallback.target = '_blank';
    fallback.rel = 'noopener noreferrer';
    fallback.textContent = '直接打开音频';
    fallback.hidden = true;

    function updatePlayback() {
      const playing = !audio.paused && !audio.ended;
      button.replaceChildren(
        createIcon(playing ? 'pause-outline' : 'play-outline'),
        document.createTextNode(playing ? '暂停试听' : '试听提示音')
      );
    }

    button.addEventListener('click', () => {
      if (!audio.paused) {
        audio.pause();
        return;
      }
      fallback.hidden = true;
      audio.play().catch(error => {
        if (error.name !== 'AbortError') fallback.hidden = false;
        updatePlayback();
      });
    });
    for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, updatePlayback);
    audio.addEventListener('timeupdate', () => {
      const fraction = audio.duration > 0 ? audio.currentTime / audio.duration : 0;
      progress.style.setProperty('--sound-progress', (fraction * 100) + '%');
    });

    updatePlayback();
    controls.append(button, progress, duration, fallback);
    demo.append(image, controls, audio);
    return demo;
  }

  function createComparisonDemo(project) {
    const demo = document.createElement('figure');
    demo.className = 'project-demo';
    const frame = document.createElement('div');
    frame.className = 'project-comparison';
    const before = createPreviewImage(project.demo.before, '示例文献在添加标签前');
    const after = createPreviewImage(project.demo.after, '同一篇文献添加标签后');
    after.className = 'project-comparison-after';

    const divider = document.createElement('span');
    divider.className = 'project-comparison-divider';
    divider.setAttribute('aria-hidden', 'true');
    divider.append(window.RenffIcons.create('arrows-horizontal-outline'));

    const range = document.createElement('input');
    range.type = 'range';
    range.min = '0';
    range.max = '100';
    range.value = '50';
    range.setAttribute('aria-label', '比较整理前后的文献标签');

    function updateComparison() {
      frame.style.setProperty('--comparison-position', range.value + '%');
      divider.hidden = range.value === '0' || range.value === '100';
      range.setAttribute('aria-valuetext', range.value === '100' ? '整理前'
        : range.value === '0' ? '整理后' : '整理前占 ' + range.value + '%');
    }

    range.addEventListener('input', updateComparison);
    frame.append(before, after, divider, range);
    const controls = document.createElement('figcaption');
    controls.className = 'project-comparison-controls';

    function jumpButton(label, value) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'project-demo-button';
      button.textContent = label;
      button.addEventListener('click', () => {
        range.value = value;
        updateComparison();
      });
      return button;
    }

    const caption = document.createElement('span');
    caption.textContent = '拖动比较标签变化';
    controls.append(jumpButton('整理前', 100), caption, jumpButton('整理后', 0));
    demo.append(frame, controls);
    updateComparison();
    return demo;
  }

  function createProjectCard(project, compact) {
    const item = document.createElement('li');
    item.className = 'project-item active';
    item.id = project.slug;
    item.dataset.projectSlug = project.slug;
    item.dataset.category = project.category;

    const card = document.createElement('article');
    card.className = 'project-card';
    const demo = !compact && project.demo;
    let media;
    if (demo?.audio) media = createSoundDemo(project);
    else if (demo?.before && demo.after) media = createComparisonDemo(project);
    else media = createProjectCover(project, compact);

    const content = document.createElement('div');
    content.className = 'project-content';

    const topLine = document.createElement('div');
    topLine.className = 'project-topline';

    const kicker = document.createElement('p');
    kicker.className = 'project-kicker';
    kicker.textContent = project.kicker;

    const status = document.createElement('span');
    status.className = 'project-status';
    status.textContent = project.status;

    topLine.append(kicker, status);

    const title = document.createElement('h3');
    title.className = 'project-title';

    const titleLink = document.createElement('a');
    titleLink.href = compact ? './projects.html#' + project.slug : project.repository;
    titleLink.textContent = project.title;

    if (!compact) {
      titleLink.target = '_blank';
      titleLink.rel = 'noopener noreferrer';
    }

    title.appendChild(titleLink);

    const meta = document.createElement('div');
    meta.className = 'project-meta';

    [
      ['calendar-outline', project.year],
      ['person-outline', project.role]
    ].forEach(function (entry) {
      const metaItem = document.createElement('span');
      metaItem.append(createIcon(entry[0]), document.createTextNode(entry[1]));
      meta.appendChild(metaItem);
    });

    const description = document.createElement('p');
    description.className = 'project-description';
    description.textContent = compact ? project.summary : project.description;

    const highlights = document.createElement('ul');
    highlights.className = 'project-highlights';

    (project.highlights || []).forEach(function (highlight) {
      const highlightItem = document.createElement('li');
      highlightItem.append(
        createIcon('checkmark-outline'),
        document.createTextNode(highlight)
      );
      highlights.appendChild(highlightItem);
    });

    const tags = document.createElement('ul');
    tags.className = 'project-tags';
    tags.setAttribute('aria-label', project.title + ' 技术栈');

    (project.tags || []).forEach(function (tag) {
      const tagItem = document.createElement('li');
      tagItem.textContent = tag;
      tags.appendChild(tagItem);
    });

    const actions = document.createElement('div');
    actions.className = 'project-actions';

    const repoAction = document.createElement('a');
    repoAction.className = 'project-action primary';
    repoAction.href = project.repository;
    repoAction.target = '_blank';
    repoAction.rel = 'noopener noreferrer';
    repoAction.append(
      createIcon('logo-github'),
      document.createTextNode('Repository')
    );

    const readmeAction = document.createElement('a');
    readmeAction.className = 'project-action';
    readmeAction.href = project.readme;
    readmeAction.target = '_blank';
    readmeAction.rel = 'noopener noreferrer';
    readmeAction.append(
      createIcon('book-open-outline'),
      document.createTextNode('README')
    );

    actions.append(repoAction, readmeAction);

    const posts = window.RENFF_BLOG_POSTS || [];
    const article = posts.find(function (post) {
      return post.slug === project.articleSlug;
    });

    if (article) {
      const articleLink = document.createElement('a');
      articleLink.className = 'project-action';
      articleLink.href = article.url;
      articleLink.textContent = '开发复盘';
      actions.appendChild(articleLink);
    }

    content.append(topLine, title, meta, description, highlights, tags, actions);
    card.append(media, content);
    item.appendChild(card);

    return item;
  }

  function filterProjects(value, scope) {
    const items = scope.querySelectorAll('[data-project-slug]');

    items.forEach(function (item) {
      const isMatch = value === 'all' || item.dataset.category === value;
      item.hidden = !isMatch;
      item.classList.toggle('is-filtered-out', !isMatch);
      if (!isMatch) item.querySelector('audio')?.pause();
    });
  }

  function setupFilters(scope) {
    const filterRoot = scope.querySelector('[data-project-filters]');

    if (!filterRoot) {
      return;
    }

    filterRoot.addEventListener('click', function (event) {
      const button = event.target.closest('[data-project-filter]');

      if (!button) {
        return;
      }

      filterRoot.querySelectorAll('[data-project-filter]').forEach(function (item) {
        const isSelected = item === button;
        item.classList.toggle('active', isSelected);
        item.setAttribute('aria-pressed', String(isSelected));
      });

      filterProjects(button.dataset.projectFilter, scope);
    });
  }

  function renderProjectList(list) {
    const limit = Number(list.dataset.projectLimit || projects.length);
    const compact = list.dataset.projectCompact === 'true';
    const cards = projects.slice(0, limit).map(function (project) {
      return createProjectCard(project, compact);
    });

    list.replaceChildren(...cards);
  }

  function updateStats() {
    document.querySelectorAll('[data-project-stat]').forEach(function (element) {
      const stat = element.dataset.projectStat;

      if (stat === 'count') {
        element.textContent = String(projects.length);
      }

      if (stat === 'languages') {
        const languages = new Set(projects.map(function (project) {
          return project.categoryLabel;
        }));
        element.textContent = String(languages.size);
      }
    });
  }

  function initialize() {
    document.querySelectorAll('[data-project-list]').forEach(function (list) {
      renderProjectList(list);
      setupFilters(list.closest('[data-project-section]') || document);
    });

    updateStats();
    window.RenffIcons.render(document);
  }

  window.RenffProjects = {
    createProjectCard: createProjectCard,
    filterProjects: filterProjects,
    render: function (list) {
      renderProjectList(list);
      window.RenffIcons.render(list);
    }
  };

  initialize();
}());
