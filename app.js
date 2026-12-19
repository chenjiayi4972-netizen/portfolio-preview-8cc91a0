const MAX_DATA_RETRIES = 2;
const state = { data: null, lightboxItems: [], lightboxIndex: 0 };

function markImageReady(image) {
  image.dataset.loading = 'loaded';
  image.classList.remove('image-error');
  const studyFrame = image.closest('.study-image-frame');
  studyFrame?.classList.remove('no-image');
  studyFrame?.classList.add('has-image');
  const placeholderBox = image.closest('.art-placeholder');
  if (placeholderBox) {
    placeholderBox.classList.remove('image-error');
    placeholderBox.classList.add('loaded');
    placeholderBox.closest('.media-art, .card-art, .hero-art, .project-index-art, .profile-photo, .showreel-cover, .lightbox-art')?.classList.add('image-ready');
  }
}

function markImageError(image) {
  image.dataset.loading = 'error';
  image.closest('.art-placeholder')?.classList.add('image-error');
  image.closest('.study-image-frame')?.classList.add('no-image');
}

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

async function loadData(attempt = 0) {
  try {
    const response = await fetch('data/portfolio.json', { cache: 'default' });
    if (!response.ok) throw new Error('portfolio.json load failed');
    state.data = await response.json();
  } catch (error) {
    if (attempt >= MAX_DATA_RETRIES) throw error;
    await new Promise(resolve => setTimeout(resolve, 350 * (attempt + 1)));
    return loadData(attempt + 1);
  }
}

function asset(id) { return state.data.assets[id]; }

function displayPath(item) { return item.displayPath || item.path.replace(/\.(png|jpe?g)$/i, '.webp'); }
function zoomPath(item) { return item.zoomPath || item.path.replace(/\.(png|jpe?g)$/i, '-zoom.webp'); }
function imagePriority(id, item, original = false) {
  if (original) return 200;
  if (['A01', 'B01', 'B10', 'A22', 'G01'].includes(id)) return 120;
  if (item.group === 'guichao/final') return 80;
  return 10;
}

function placeholder(id, extraClass = '', options = {}) {
  const item = asset(id);
  const source = displayPath(item);
  const priority = imagePriority(id, item);
  const zoomSource = options.lightbox ? zoomPath(item) : '';
  const loading = 'eager';
  const fetchPriority = priority >= 100 ? 'high' : priority >= 90 ? 'auto' : 'low';
  return `<div class="art-placeholder ${extraClass}" data-id="${id}" data-path="${item.path}">
    <img class="asset-image" src="${source}" data-zoom-src="${zoomSource}" data-asset-id="${id}" data-priority="${priority}" alt="${item.name}" loading="${loading}" decoding="async" fetchpriority="${fetchPriority}" />
    <div class="placeholder-inner">
      <span class="placeholder-index">${id} / 图像资料</span>
      <span class="placeholder-title">${item.name}</span>
      <span class="placeholder-note">${item.note}</span>
    </div>
  </div>`;
}

function startZoomUpgrade(image) {
  const source = image?.dataset.zoomSrc;
  if (!source || image.dataset.zoomState) return;
  image.dataset.zoomState = 'loading';
  const candidate = new Image();
  candidate.decoding = 'async';
  candidate.fetchPriority = 'high';
  candidate.onload = () => {
    if (!image.isConnected) return;
    image.src = source;
    image.dataset.zoomState = 'loaded';
    image.dataset.loading = 'loaded';
    image.classList.add('zoom-ready');
  };
  candidate.onerror = () => {
    image.dataset.zoomState = 'error';
  };
  candidate.src = source;
}

function setupAssetLoading() {
  const images = $$('img.asset-image');
  if (!images.length) return;
  images.forEach(image => {
    if (image.dataset.loadingBound !== 'true') {
      image.addEventListener('load', () => {
        markImageReady(image);
        startZoomUpgrade(image);
      });
      image.addEventListener('error', () => markImageError(image));
      image.dataset.loadingBound = 'true';
    }
    if (image.complete && image.naturalWidth > 0) {
      markImageReady(image);
      startZoomUpgrade(image);
    }
  });
}

function mediaCard(id, classes = '', label, detail = '') {
  const item = asset(id);
  return `<figure class="media-card" data-lightbox="${id}">
    <div class="media-art ${classes}" style="aspect-ratio:${item.ratio}">${placeholder(id)}</div>
    <figcaption><span>${label || item.name}</span><span>${item.note}</span>${detail ? `<span class="media-card-detail">${detail}</span>` : ''}</figcaption>
  </figure>`;
}

function videoBlock() {
  const site = state.data.site;
  const coverId = site.videoCover || 'A01';
  const videoUrl = site.videoUrl || '';
  return `<div class="showreel-card">
    <div class="showreel-cover" data-lightbox="${coverId}">${placeholder(coverId, 'showreel-cover-placeholder')}<div class="showreel-cover-footer"><span>UE5 / 最终场景静帧</span><span>点击查看大图 ↗</span></div></div>
    <div class="showreel-qr-panel">
      <span class="eyebrow">二维码观看 / QR VIEWING</span>
      <h3>完整项目视频</h3>
      <p>通过实时场景展示、镜头叙事与交互演示，呈现《归潮》的整体环境氛围、空间设计及游戏美术制作成果。</p>
      <div class="showreel-qr-frame"><img src="${site.videoQr}" alt="《归潮》项目视频二维码" loading="lazy"></div>
      <strong>扫码观看完整项目视频</strong>
      ${videoUrl ? `<a class="button primary showreel-link" href="${videoUrl}" target="_blank" rel="noopener noreferrer">点击观看完整视频 <span>↗</span></a>` : ''}
    </div>
  </div>`;
}

function home() {
  const s = state.data.site;
  return `<div class="page home-page">
    <section class="hero">
      <div class="hero-copy">
        <div class="kicker">${s.role}<span class="kicker-en">${s.roleEn || ''}</span> / 作品集 2026</div>
        <h1>${s.name}<br><em>${s.nameEn}</em></h1>
        <p class="hero-subtitle">${s.tagline}<span class="hero-subtitle-en">${s.taglineEn}</span></p>
        <p class="hero-intro">${s.intro}</p>
        <div class="action-row"><a class="button primary" href="#/projects">查看项目 <span>↗</span></a><a class="button" href="#showreel">观看演示 <span>▶</span></a></div>
      </div>
      <div class="hero-art" data-lightbox="A01">${placeholder('A01')}<div class="art-footer"><span>PROJECT 01 / 归潮</span><span>MAIN VISUAL ↗</span></div></div>
    </section>
    <section class="section" id="selected-projects">
      <div class="section-head"><h2>精选项目 <em>SELECTED PROJECTS</em></h2><p>围绕环境叙事、建筑空间与实时场景，呈现从概念设计到引擎整合的制作过程。</p></div>
      <div class="project-list">
        <article class="project-card"><div class="card-art">${placeholder('A02')}</div><div class="card-meta"><div><div class="card-number">项目 01 / PROJECT 01</div><h3>《归潮》<span>RETURN TO THE TIDE</span></h3><p>潮汕侨乡文化三维游戏环境设计。以码头、断桥与祠堂串联离乡、岁月与归来的空间叙事。</p></div><div class="card-footer"><span>游戏环境美术 / UE5</span><a href="#/projects/return-to-the-tide">查看项目 ↗</a></div></div></article>
        <article class="project-card"><div class="card-art">${placeholder('B01')}</div><div class="card-meta"><div><div class="card-number">项目 02 / PROJECT 02</div><h3>幻想城堡<span>FANTASY CASTLE</span></h3><p>三维辅助环境概念设计。通过模型重组、透视建立与手绘调整，探索西式幻想建筑的空间与氛围。</p></div><div class="card-footer"><span>环境概念设计 / 模型重组</span><a href="#/projects/fantasy-castle">查看项目 ↗</a></div></div></article>
      </div>
    </section>
    <section class="section showreel-section" id="showreel"><div class="section-head"><h2>项目视频展示 <em>PROJECT SHOWREEL</em></h2><p>通过实时场景展示、镜头叙事与交互演示，呈现《归潮》的整体环境氛围、空间设计及游戏美术制作成果。</p></div>${videoBlock()}</section>
    <section class="section"><div class="section-head"><h2>工作方法 <em>WORKING PRINCIPLES</em></h2><p>围绕环境空间、制作流程与视觉判断建立个人工作方法。</p></div><div class="principles"><div class="principle"><span class="eyebrow">01 / SPACE</span><b>建筑与空间</b><p>从比例、路径、构图与环境叙事出发组织场景。</p></div><div class="principle"><span class="eyebrow">02 / PROCESS</span><b>从概念到实时</b><p>保留调研、手绘、资产、材质与UE5整合之间的制作关系。</p></div><div class="principle"><span class="eyebrow">03 / SCOPE</span><b>清晰的制作边界</b><p>区分原创、第三方资产、AI辅助与正在学习的技术内容。</p></div></div></section>
    <section class="section"><div class="index-note"><div><span class="eyebrow">求职方向 / OPEN FOR INTERNSHIP</span><h2>用空间<br>讲述场景。</h2></div><div><p>游戏环境美术 / 地编 / 场景设计。以空间理解、环境叙事与完整制作过程为核心，持续积累实时场景制作经验。</p><a class="button" href="#/about">了解关于我 <span>↗</span></a></div></div></section>
  </div>`;
}

function projectsPage() {
  const projects = Object.entries(state.data.projects);
  return `<div class="page projects-index-page">
    <section class="page-title"><div class="kicker">项目作品 / SELECTED WORK</div><h1>项目作品 <span>PROJECTS</span></h1><p>两个独立项目，分别呈现潮汕地域环境场景与西式幻想建筑概念设计，完整记录从概念到成品的制作过程。</p></section>
    <section class="projects-index reveal is-visible"><div class="projects-index-head"><span class="eyebrow">项目索引 / PROJECT INDEX 02</span><span>游戏环境美术 / 环境概念设计</span></div><div class="projects-index-grid">${projects.map(([id, project], index) => {
      const cover = asset(project.cover);
      const tone = id === 'fantasy-castle' ? 'purple' : 'green';
      return `<article class="project-index-card"><a class="project-index-art ${tone}" href="#/projects/${id}" aria-label="查看${project.title}项目">${placeholder(project.cover)}<span class="project-index-count">${String(index + 1).padStart(2, '0')}</span><span class="project-index-open">查看项目 ↗</span></a><div class="project-index-copy"><div><span class="card-number">${project.number}<small>${project.numberEn || ''}</small></span><h2>${project.title}<span>${project.titleEn}</span></h2><p>${project.type}<span class="project-type-en">${project.typeEn || ''}</span></p><p class="project-index-intro">${project.intro}</p></div><div class="project-index-meta"><span>${project.role}<small>${project.roleEn || ''}</small></span><a href="#/projects/${id}">查看制作过程 ↗</a></div></div></article>`;
    }).join('')}</div></section>
  </div>`;
}

function sectionMedia(section) {
  const ids = section.assets || [];
  let classes = section.layout === 'light' ? 'light' : section.layout === 'castleHero' ? 'purple wide' : section.layout === 'compare' ? 'blue' : '';
  if (section.layout === 'hero') return `<div class="media-grid"><div class="media-card" data-lightbox="${ids[0]}"><div class="media-art wide" style="aspect-ratio:${asset(ids[0]).ratio}">${placeholder(ids[0])}</div><figcaption><span>${asset(ids[0]).name}</span><span>主视觉 / MAIN VISUAL</span></figcaption></div>${ids.slice(1).map(id => mediaCard(id)).join('')}</div>`;
  if (section.layout === 'reference' || section.layout === 'feature' || section.layout === 'castleHero') return `<div class="media-grid single">${ids.map(id => mediaCard(id, classes)).join('')}</div>`;
  if (section.layout === 'assets' || section.layout === 'materials' || section.layout === 'blueprint') return `<div class="media-grid ${ids.length === 3 ? 'three' : ''}">${ids.map(id => mediaCard(id, classes)).join('')}</div>`;
  if (section.layout === 'compare') return `<div class="media-grid">${ids.map((id, index) => mediaCard(id, index === 0 ? 'light' : 'purple', index === 0 ? '制作过程' : '最终效果')).join('')}</div>`;
  return `<div class="media-grid">${ids.map(id => mediaCard(id, classes)).join('')}</div>`;
}

function flow(type) {
  const labels = type === 'castle' ? [['01','初期构图','空间探索'],['02','建筑设计','概念草图'],['03','模型重组','KITBASHING'],['04','渲染通道','3D基础'],['05','手绘调整','PAINTOVER'],['06','最终效果','CONCEPT']] : [['01','码头','离乡'],['02','断桥','岁月'],['03','林间石板路','路径引导'],['04','祠堂门楼','视觉焦点'],['05','前埕','空间过渡'],['06','主祠堂','归来']];
  return `<div class="path-flow">${labels.map(([n, title, sub]) => `<div class="path-step"><i>${n}</i><b>${title}</b><small>${sub}</small></div>`).join('')}</div>`;
}

function projectPage(id) {
  const p = state.data.projects[id];
  if (!p) return notFound();
  return `<div class="page project-page">
    <section class="project-hero"><div><div class="kicker">${p.number.replace('PROJECT', '项目')} / 个人项目</div><h1>${p.title}<span>${p.titleEn}</span></h1><p class="project-hero-intro">${p.intro}</p><div class="project-status"><div><small>项目类型 / TYPE</small><b>${p.type}<span class="project-type-en">${p.typeEn || ''}</span></b></div><div><small>制作工具 / TOOLS</small><b>${p.software}</b></div></div></div><div class="hero-art project-hero-visual ${id === 'fantasy-castle' ? 'purple' : ''}" data-lightbox="${id === 'fantasy-castle' ? 'B01' : 'A01'}">${placeholder(id === 'fantasy-castle' ? 'B01' : 'A01')}<div class="art-footer"><span>${p.role}<small>${p.roleEn || ''}</small></span><span>查看主视觉 ↗</span></div></div></section>
    ${id === 'return-to-the-tide' ? `<section class="project-video" id="project-video"><div class="section-head"><h2>项目视频展示 <em>PROJECT SHOWREEL</em></h2><p>通过实时场景展示、镜头叙事与交互演示，呈现《归潮》的整体环境氛围、空间设计及游戏美术制作成果。</p></div>${videoBlock()}</section>` : ''}
    <nav class="project-nav" aria-label="项目章节">${id === 'return-to-the-tide' ? '<a href="#project-video">项目视频 / SHOWREEL</a>' : ''}${p.sections.map(s => `<a href="#${s.id}">${s.no} / ${s.cn}</a>`).join('')}</nav>
    ${p.sections.map(section => `<section class="project-section" id="${section.id}"><div class="project-section-title"><span class="section-no">${section.no}</span><h2>${section.cn}<span>${section.title}</span></h2></div><div class="project-section-body"><div><p>${section.body}</p>${section.keywords ? `<div class="note-box">${section.keywords}</div>` : ''}${section.note ? `<div class="note-box">${section.note}</div>` : ''}</div>${section.layout === 'flow' ? flow('guichao') : section.layout === 'flowCastle' ? flow('castle') : section.assets ? sectionMedia(section) : ''}</div></section>`).join('')}
  </div>`;
}

function phaseTitle(kicker, title, english, intro) {
  return `<section class="page-title"><div class="kicker">${kicker}</div><h1>${title} <span>${english}</span></h1><p>${intro}</p></section>`;
}

function artStudiesPage() {
  return `<div class="page art-studies-page">${phaseTitle('美术练习 / ART STUDIES', '美术练习与基础训练', 'ART STUDIES', '围绕造型、结构、三维辅助手绘与环境色彩展开日常训练，建立服务于游戏环境设计的观察与表现能力。')}
    <section class="study-intro"><div><span class="eyebrow">练习索引 / STUDY INDEX 06—11</span><h2>观察结构。<br><em>建立视觉语言。</em></h2></div></section>
    <section class="study-feature study-feature--still-life"><div class="study-feature-copy"><span class="eyebrow">色彩与光影 / B10</span><h2>静物色彩与<br>光影表现练习</h2><p>通过日常食物与静物组合，练习色彩关系、光影塑造、材质区分、画面构图与视觉层次，探索不同物体在统一光照环境下的绘画表现。</p><span class="study-feature-en">Still Life &amp; Color Study</span></div>${mediaCard('B10','light','色彩练习')}</section>
    <section class="section compact-section"><div class="section-head"><h2>造型练习 <em>FORM STUDIES</em></h2><p>基础几何体、结构组合、造型推演与机械细化设计。</p></div><div class="media-grid three">${mediaCard('B07','light','基础造型练习')}${mediaCard('B06','light','硬表面练习')}${mediaCard('B11','light','环境绘画练习','关注日常建筑空间、透视、光影关系、色彩氛围与生活场景观察。')}</div></section>
    <section class="section compact-section"><div class="section-head"><h2>三维辅助手绘 <em>3D-ASSISTED PAINTING</em></h2></div><div class="compare-strip">${mediaCard('B08','blue','三维基础')}${mediaCard('B09','purple','手绘调整')}</div></section>
  </div>`;
}

function aiWorkflowPage() {
  const steps = [['01','参考与方向','REFERENCE','已有作品与视觉方向'],['02','提示词迭代','PROMPT','提示词设计与迭代'],['03','图像筛选','SELECT','图像筛选与视觉判断'],['04','综合调整','REFINE','手绘 / 三维 / 后期调整']];
  return `<div class="page">${phaseTitle('AI辅助创作 / AI WORKFLOW', 'AI辅助创作与视觉设计', 'AI WORKFLOW', '将AI作为辅助创意探索、视觉迭代和设计效率提升的工具，并结合自身美术判断、手绘能力、三维制作及后期调整完成设计。')}
    <section class="ai-split"><div><span class="eyebrow">角色定位 / SUPPORTING TOOL</span><h2>AI辅助创作<br><em>SUPPORTING TOOL</em></h2><p>AI内容作为独立的视觉设计实践展示，并标明其与手绘、三维资产及UE5场景制作的关系。</p></div><div class="ai-boundary"><span class="eyebrow">制作范围 / SCOPE</span><ul><li>辅助视觉方向探索</li><li>基于已有作品的视觉延展</li><li>海报与项目包装设计</li><li>与传统设计软件结合</li><li>保留人工筛选、调整与判断</li></ul></div></section>
    <section class="section compact-section"><div class="section-head"><h2>工作流程 <em>WORKFLOW MAP</em></h2><p>从已有素材到可控的视觉迭代。</p></div><div class="ai-flow">${steps.map(([no,title,en,cn]) => `<div class="ai-step"><span>${no}</span><b>${title}</b><small>${en} / ${cn}</small></div>`).join('')}</div></section>
    <section class="section compact-section"><div class="section-head"><h2>视觉设计实践 <em>VISUAL DESIGN PRACTICE</em></h2><p>以《归潮》项目视觉延展为案例，记录从文化元素提取到版式完成的设计实践。</p></div><div class="ai-case"><div class="ai-case-copy"><span class="eyebrow">A22 / 项目视觉延展</span><h2>AI辅助视觉设计</h2><span class="ai-case-title-en">AI-Assisted Visual Design</span><p>以《归潮》的潮汕侨乡文化主题为基础，结合祠堂、红头船、传统建筑与东方水墨等视觉元素，运用生成式AI进行视觉探索，通过提示词迭代、构图筛选、色彩控制与版式设计，形成统一的项目视觉风格，拓展三维场景作品的跨媒介表达。</p><div class="note-box">文化符号提取 / AI视觉探索 / 美术风格控制 / 跨媒介设计</div></div>${mediaCard('A22','purple','《归潮》项目主视觉海报 / AI辅助创作')}</div></section>
  </div>`;
}

function gameStudiesPage() {
  const studies = state.data.gameStudies;
  return `<div class="page game-study-page">
    ${phaseTitle('游戏美术研究 / GAME STUDIES', '游戏环境美术研究笔记', 'GAME ENVIRONMENT STUDIES', '围绕环境构图、空间设计、视觉引导、灯光氛围与环境叙事展开观察，记录《荒野大镖客：救赎2》的两项场景分析。')}
    <section class="game-study-list">${studies.map(item => {
      const image = asset(item.asset);
      const priority = imagePriority(item.asset, image);
      const loading = 'eager';
      const fetchPriority = priority >= 120 ? 'high' : 'low';
      return `<article class="game-study-case" id="${item.id}">
        <div class="game-study-case-head"><span class="game-study-number">${item.no}</span><div><h2>${item.title}</h2><p>${item.titleEn}</p></div><span class="game-study-source">《荒野大镖客：救赎2》 / RDR2</span></div>
        <figure class="study-image-figure" data-lightbox="${item.asset}"><div class="study-image-frame"><img class="asset-image study-asset-image" src="${displayPath(image)}" data-asset-id="${item.asset}" data-priority="${priority}" alt="${item.title} / 《荒野大镖客：救赎2》" loading="${loading}" decoding="async" fetchpriority="${fetchPriority}"><div class="study-image-fallback"><span>${item.asset} / 场景研究</span><b>${item.title}</b></div></div><figcaption><span>${item.asset} / 游戏环境研究</span><span>Red Dead Redemption II</span></figcaption></figure>
        <div class="game-study-analysis"><div><span class="eyebrow">分析要点 / OBSERVATION</span><ul>${item.analysis.map(point => `<li>${point}</li>`).join('')}</ul></div><div class="game-study-keywords"><span class="eyebrow">关键词 / KEYWORDS</span><div>${item.keywords.map(keyword => `<span>${keyword}</span>`).join('')}</div></div></div>
      </article>`;
    }).join('')}</section>
  </div>`;
}

function aboutPage() {
  const s = state.data.site, p = state.data.profile;
  return `<div class="page">${phaseTitle('关于我 / ABOUT', '关于我', 'ABOUT ME', p.bio)}
    <section class="profile-hero"><div class="profile-photo">${placeholder('A01','profile-placeholder')}<div class="profile-label">个人肖像 / PORTRAIT</div></div><div class="profile-copy"><span class="eyebrow">职业方向 / POSITIONING</span><h2>游戏环境美术<br><em>空间与场景设计</em></h2><p>${p.goal}</p><div class="profile-facts"><div><small>教育经历 / EDUCATION</small><b>${p.education}</b></div><div><small>求职方向 / DIRECTION</small><b>${s.direction}<span class="fact-en">${s.directionEn || ''}</span></b></div></div></div></section>
    <section class="section compact-section"><div class="section-head"><h2>专业能力 <em>CAPABILITIES</em></h2><p>按实际使用过的工具与流程整理能力范围。</p></div><div class="capability-grid">${p.skills.map(([group,tool,desc]) => `<article class="capability"><span class="eyebrow">${group}</span><h3>${tool}</h3><p>${desc}</p></article>`).join('')}</div></section>
    <section class="section compact-section"><div class="index-note"><div><span class="eyebrow">求职方向 / OPEN FOR INTERNSHIP</span><h2>用空间<br>讲述场景。</h2></div><div><p>希望在实际游戏项目中继续提升环境构图、模块化资产、实时场景整合与性能分析能力。</p><span class="eyebrow">欢迎通过申请渠道联系 / OPEN FOR INTERNSHIP</span></div></div></section>
  </div>`;
}

function futurePage(kind) {
  if (kind === 'art-studies') return artStudiesPage();
  if (kind === 'ai-workflow') return aiWorkflowPage();
  if (kind === 'game-studies') return gameStudiesPage();
  if (kind === 'about') return aboutPage();
  return notFound();
}

function notFound() { return `<div class="page"><section class="page-title"><div class="kicker">页面未找到 / 404</div><h1>页面未找到 <span>NOT FOUND</span></h1><p>当前地址不存在，请返回主页继续浏览。</p><a class="button primary" href="#/">返回主页 ↗</a></section></div>`; }

function render() {
  if (!state.data) return;
  const path = location.hash.replace(/^#\/?/, '').replace(/\/$/, '') || 'home';
  const parts = path.split('/');
  let html = parts[0] === 'home' ? home() : parts[0] === 'projects' && parts[1] ? projectPage(parts[1]) : parts[0] === 'projects' ? projectsPage() : ['art-studies','ai-workflow','game-studies','about'].includes(parts[0]) ? futurePage(parts[0]) : notFound();
  $('#app').innerHTML = html;
  $$('.main-nav a').forEach(a => a.classList.toggle('active', a.dataset.route === parts[0] || (parts[0] === 'projects' && a.dataset.route === 'projects')));
  $('.main-nav')?.classList.remove('open');
  $('.menu-toggle')?.setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'instant' });
  bindPageInteractions();
}

function bindPageInteractions() {
  $$('[data-lightbox]').forEach(el => el.addEventListener('click', event => {
    event.preventDefault();
    const id = el.dataset.lightbox;
    const sectionItems = $$('[data-lightbox]', $('#app')).map(item => item.dataset.lightbox).filter(Boolean);
    state.lightboxItems = [...new Set(sectionItems)];
    state.lightboxIndex = Math.max(0, state.lightboxItems.indexOf(id));
    openLightbox();
  }));
  setupReveal();
  setupSectionSpy();
  setupAssetLoading();
}

function setupReveal() {
  const targets = $$('#app .section, #app .project-section, #app .page-title, #app .future-grid, #app .profile-hero, #app .study-feature, #app .study-intro, #app .ai-split, #app .observation-note, #app .project-video');
  if (!targets.length) return;
  targets.forEach((element, index) => {
    element.classList.add('reveal');
    element.style.setProperty('--reveal-delay', `${Math.min(index * 45, 220)}ms`);
  });
  if (!('IntersectionObserver' in window)) {
    targets.forEach(element => element.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }), { threshold: 0.08, rootMargin: '0px 0px -40px' });
  targets.forEach(element => observer.observe(element));
}

function setupSectionSpy() {
  const sections = $$('.project-section[id], .project-video[id]');
  const links = $$('.project-nav a');
  if (!sections.length || !links.length || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    links.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
  }), { rootMargin: '-28% 0px -62% 0px', threshold: 0 });
  sections.forEach(section => observer.observe(section));
}

function openLightbox() {
  const id = state.lightboxItems[state.lightboxIndex];
  const item = asset(id);
  $('#lightboxArt').innerHTML = placeholder(id, 'lightbox-placeholder', { lightbox: true });
  $('#lightboxCaption').textContent = `${id} / ${item.name} / ${item.path}`;
  $('#lightbox').classList.add('open');
  $('#lightbox').setAttribute('aria-hidden','false');
  $('#lightbox').focus();
  document.body.classList.add('is-lightbox-open');
  setupAssetLoading();
}
function closeLightbox() { $('#lightbox').classList.remove('open'); $('#lightbox').setAttribute('aria-hidden','true'); document.body.classList.remove('is-lightbox-open'); }
function stepLightbox(delta) { if (!state.lightboxItems.length) return; state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxItems.length) % state.lightboxItems.length; openLightbox(); }

window.addEventListener('hashchange', () => {
  const anchor = location.hash.replace(/^#/, '');
  if (anchor && !anchor.includes('/') && document.getElementById(anchor)) return;
  render();
});
window.addEventListener('scroll', () => $('.back-top')?.classList.toggle('visible', window.scrollY > 500));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeLightbox(); if (event.key === 'ArrowLeft') stepLightbox(-1); if (event.key === 'ArrowRight') stepLightbox(1); });
document.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const chapterLink = event.target.closest('.project-nav a[href^="#"]');
  if (chapterLink) {
    const target = document.querySelector(chapterLink.getAttribute('href'));
    if (target) {
      event.preventDefault();
      const headerOffset = 130;
      const targetTop = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo(0, Math.max(0, targetTop));
      history.replaceState(null, '', `${location.pathname}${location.search}${chapterLink.getAttribute('href')}`);
      return;
    }
  }
  if (event.target === $('#lightbox')) closeLightbox();
  if (event.target.closest('.lightbox-close')) closeLightbox();
  if (event.target.closest('.lightbox-prev')) stepLightbox(-1);
  if (event.target.closest('.lightbox-next')) stepLightbox(1);
  if (event.target.closest('.back-top')) window.scrollTo({ top: 0, behavior: 'smooth' });
  if (event.target.closest('.menu-toggle')) { const nav = $('.main-nav'); const open = nav.classList.toggle('open'); $('.menu-toggle').setAttribute('aria-expanded', String(open)); }
}, true);

loadData().then(render).catch(error => { console.error(error); $('#app').innerHTML = '<div class="loading">PORTFOLIO DATA FAILED TO LOAD</div>'; });
