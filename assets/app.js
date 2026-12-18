
    // 内容、元数据与导航数据由 data/library.js 注入；本文件只负责表现与交互。
    const GREY_LIB = window.__GREY_LIB__ || { sections: [], wheelData: [], archiveMeta: {}, sectorMeta: {} };
    (function injectContentFromLibrary() {
      const main = document.querySelector('main.main-stage');
      if (!main || !Array.isArray(GREY_LIB.sections)) return;
      main.innerHTML = GREY_LIB.sections.map(function (section) {
        return section.html || '';
      }).join('\n');
    })();
    const ARCHIVE_META = GREY_LIB.archiveMeta || {};
    const SECTOR_META = GREY_LIB.sectorMeta || {};

    function openDrawer() {
      document.body.classList.add('drawer-open');
    }

    function closeDrawer() {
      document.body.classList.remove('drawer-open');
    }

    function toggleDrawer() {
      document.body.classList.toggle('drawer-open');
    }

    document.getElementById('topToggleBtn').addEventListener('click', toggleDrawer);
    document.getElementById('drawerCloseBtn').addEventListener('click', closeDrawer);
    document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);

    let marketPageIntent = null;
    let geoPageIntent = null;

    function openMarketPage(page, scroll = true) {
      const market = document.getElementById('view-market');
      if (!market) return;
      market.querySelectorAll('.market-page').forEach(el => {
        el.hidden = el.id !== 'market-page-' + page;
      });
      const diamondOceanPeekBar = document.getElementById('diamondOceanPeekBar');
      if (diamondOceanPeekBar) diamondOceanPeekBar.hidden = page !== 'fragrance-salon';
      if (typeof window.syncDiamondSalonWebGL === 'function') {
        window.syncDiamondSalonWebGL(page === 'fragrance-salon');
      }
      if (scroll) {
        const top = market.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }

    function openGeoPage(page, scroll = true) {
      const geo = document.getElementById('view-geo');
      if (!geo) return;
      geo.querySelectorAll('.geo-page').forEach(el => {
        el.hidden = el.id !== 'geo-page-' + page;
      });
      if (scroll) {
        const top = geo.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }

    // 切换主板块
    function switchSector(sector, keepDrawerOpen = false) {
      if (sector === 'music') return;
      document.querySelectorAll('.view-panel').forEach(el => el.classList.remove('active'));
      const targetPanel = document.getElementById('view-' + sector);
      if (targetPanel) targetPanel.classList.add('active');
      document.body.classList.toggle('home-active', sector === 'home');

      if (sector === 'market') {
        openMarketPage(marketPageIntent || 'home', false);
        marketPageIntent = null;
      } else if (sector === 'geo') {
        openGeoPage(geoPageIntent || 'home', false);
        geoPageIntent = null;
        marketPageIntent = null;
      } else {
        marketPageIntent = null;
        geoPageIntent = null;
      }

      // 同步转轮停靠位置
      if (typeof syncMainWheelToSector === 'function') {
        syncMainWheelToSector(sector);
      }

      document.getElementById('currentSectorStatus').textContent =
        SECTOR_META[sector]?.title || 'VIEW';

      if (!keepDrawerOpen && window.innerWidth <= 900) {
        closeDrawer();
      } else if (!keepDrawerOpen) {
        closeDrawer();
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof syncOtherworldEffect === 'function') {
        syncOtherworldEffect();
      }
    }

    // 检查是否处于异界档案展开态：仅在基础设定可见且异界目下有展开卡片时触发黑白褪色 + 紫字 + 四角魔法纹 + 异界紫海
    function syncOtherworldEffect() {
      const lorePanel = document.getElementById('view-lore');
      const otherworldGroup = document.getElementById('lore-otherworld-group');
      const isLoreActive = lorePanel && lorePanel.classList.contains('active');
      const hasOpenOtherworld =
        otherworldGroup &&
        Array.from(otherworldGroup.querySelectorAll('.punch-card')).some(
          c => !c.classList.contains('is-collapsed')
        );
      const isOtherworld = Boolean(isLoreActive && hasOpenOtherworld);
      document.body.classList.toggle('otherworld-active', isOtherworld);

      const loreBtnText = document.getElementById('loreOceanBtnText');
      const loreBtnCode = document.getElementById('loreOceanBtnCode');
      if (loreBtnText) {
        loreBtnText.textContent = isOtherworld ? '看海...？' : '看海';
      }
      if (loreBtnCode) {
        loreBtnCode.textContent = isOtherworld ? 'OTHERWORLD // GAZE' : 'ARCTIC SEA // OBSERVE';
      }
    }

    // 获取某板块内受「全部展开/折叠」按钮控制的卡片（基础设定中排除异界目下档案）
    function getBatchToggleCards(panel) {
      if (!panel) return [];
      const cards = Array.from(panel.querySelectorAll('.punch-card'));
      const foldable = cards.filter(c => !c.hasAttribute('data-no-collapse'));
      if (panel.id === 'view-lore') {
        return foldable.filter(c => !c.closest('#lore-otherworld-group'));
      }
      return foldable;
    }

    // 将 .punch-card 初始化为可折叠模块（Q&A 保持全展开）
    function syncSectorToggleBtn(panel) {
      if (!panel) return;
      const btn = document.getElementById('toggleAll-' + panel.id);
      if (!btn) return;
      const cards = getBatchToggleCards(panel);
      const allExpanded = cards.length > 0 && cards.every(c => !c.classList.contains('is-collapsed'));
      btn.textContent = allExpanded ? '⊟ 全部折叠' : '⊞ 全部展开';
    }

    function setCardCollapsed(card, collapsed) {
      if (card.hasAttribute('data-no-collapse')) return;
      card.classList.toggle('is-collapsed', collapsed);
      const pill = card.querySelector('.fold-pill');
      if (pill) {
        pill.textContent = collapsed ? '▸ 展开档案' : '▾ 收起档案';
      }
      const toggleEl = card.querySelector('[aria-expanded]');
      if (toggleEl) {
        toggleEl.setAttribute('aria-expanded', String(!collapsed));
      }
      syncSectorToggleBtn(card.closest('.view-panel'));
      const marketPage = card.closest('.market-page');
      if (marketPage) syncMarketPageToggle(marketPage.id);
      syncOtherworldEffect();
    }

    function scrollAnchorToTop(anchor, behavior = 'smooth') {
      if (!anchor) return;
      const y = anchor.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top: Math.max(0, y), behavior });
    }

    function scrollCardTitleToTop(card) {
      const anchor = card.querySelector('.card-title-bar') || card.querySelector('.punch-card-toggle') || card;
      // 卡片展开动画会改变文档高度；等布局稳定后再做一次精确定位。
      requestAnimationFrame(() => scrollAnchorToTop(anchor, 'smooth'));
      setTimeout(() => scrollAnchorToTop(anchor, 'auto'), 360);
    }

    function toggleCard(card) {
      const willExpand = card.classList.contains('is-collapsed');
      setCardCollapsed(card, !willExpand);
      if (willExpand) scrollCardTitleToTop(card);
    }

    function toggleSectorCards(panelId) {
      const panel = document.getElementById(panelId);
      if (!panel) return;
      const cards = getBatchToggleCards(panel);
      const allExpanded = cards.length > 0 && cards.every(c => !c.classList.contains('is-collapsed'));
      cards.forEach(card => setCardCollapsed(card, allExpanded));
    }

    function syncMarketPageToggle(pageId) {
      const page = document.getElementById(pageId);
      if (!page) return;
      const btn = page.querySelector('[data-market-toggle]');
      if (!btn) return;
      const cards = Array.from(page.querySelectorAll('.punch-card'));
      const allExpanded = cards.length > 0 && cards.every(c => !c.classList.contains('is-collapsed'));
      btn.textContent = allExpanded ? '⊟ 全部折叠' : '⊞ 全部展开';
    }

    function toggleMarketPageCards(pageId) {
      const page = document.getElementById(pageId);
      if (!page) return;
      const cards = Array.from(page.querySelectorAll('.punch-card'));
      const allExpanded = cards.length > 0 && cards.every(c => !c.classList.contains('is-collapsed'));
      cards.forEach(card => setCardCollapsed(card, allExpanded));
      syncMarketPageToggle(pageId);
    }

    function initCollapsibles() {
      // 数据卡 (.punch-card)
      document.querySelectorAll('.punch-card').forEach(card => {
        if (card.hasAttribute('data-no-collapse')) return;
        const strip = card.querySelector('.punch-strip');
        const content = card.querySelector('.card-content');
        const title = content ? content.querySelector('.card-title') : null;
        if (!strip || !content || !title) return;

        // 给打孔条右侧加折叠状态徽标（仅匹配 .punch-strip 的直接子 span，避免匹配到 .punch-holes 内的圆孔 span）
        const codeSpan = Array.from(strip.children).find(el => el.tagName === 'SPAN');
        if (codeSpan) {
          const rightWrap = document.createElement('div');
          rightWrap.className = 'punch-strip-right';
          const pill = document.createElement('span');
          pill.className = 'fold-pill';
          pill.textContent = '▸ 展开档案';
          strip.insertBefore(rightWrap, codeSpan);
          rightWrap.appendChild(codeSpan);
          rightWrap.appendChild(pill);
        }

        // 创建标题栏容器，并把 .card-title 移入其中
        const header = document.createElement('div');
        header.className = 'punch-card-toggle';
        header.setAttribute('role', 'button');
        header.setAttribute('tabindex', '0');
        header.setAttribute('aria-expanded', 'false');

        const titleBar = document.createElement('div');
        titleBar.className = 'card-title-bar';
        const chevron = document.createElement('span');
        chevron.className = 'card-chevron';
        chevron.textContent = '▾';

        titleBar.appendChild(title);
        titleBar.appendChild(chevron);

        // 把 strip 和 titleBar 放进可点击头部
        card.insertBefore(header, strip);
        header.appendChild(strip);
        header.appendChild(titleBar);

        // 用折叠动画容器包裹 .card-content
        const wrap = document.createElement('div');
        wrap.className = 'collapse-wrap';
        const inner = document.createElement('div');
        inner.className = 'collapse-inner';
        card.insertBefore(wrap, content);
        inner.appendChild(content);
        wrap.appendChild(inner);

        header.addEventListener('click', () => toggleCard(card));
        header.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleCard(card);
          }
        });

        // 默认折叠，点击标题栏展开
        setCardCollapsed(card, true);
      });
    }

    // 跳转到具体子卡（若目标或其父容器为折叠状态则自动展开）
    function jumpTo(sector, elementId) {
      if (sector === 'music') {
        const trackIndex = Number(String(elementId).replace(/^bgm-/, ''));
        if (Number.isInteger(trackIndex) && typeof window.greyRealmPlayTrack === 'function') {
          window.greyRealmPlayTrack(trackIndex);
        }
        return;
      }
      if (sector === 'geo') {
        const target = document.getElementById(elementId);
        if (target && target.closest('#geo-page-old')) {
          geoPageIntent = 'old';
        } else if (target && target.closest('#geo-page-new')) {
          geoPageIntent = 'new';
        } else if (target && target.closest('#geo-page-guilds')) {
          geoPageIntent = 'guilds';
        } else {
          geoPageIntent = 'home';
        }
      }
      if (sector === 'market') {
        const target = document.getElementById(elementId);
        if (target && target.closest('#market-page-bazaar')) {
          marketPageIntent = 'bazaar';
        } else if (target && target.closest('#market-page-potions')) {
          marketPageIntent = 'potions';
        } else if (target && target.closest('#market-page-cigarettes')) {
          marketPageIntent = 'cigarettes';
        } else if (target && target.closest('#market-page-food')) {
          marketPageIntent = 'food';
        } else if (target && target.closest('#market-page-workshop')) {
          marketPageIntent = 'workshop';
        } else if (target && target.closest('#market-page-fragrance-salon')) {
          marketPageIntent = 'fragrance-salon';
        } else {
          marketPageIntent = 'home';
        }
      }
      switchSector(sector, false);
      setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          const hostCard = el.classList.contains('punch-card') ? el : el.closest('.punch-card');
          if (hostCard) {
            setCardCollapsed(hostCard, false);
          }
          const anchor = (el.classList.contains('punch-card') && hostCard)
            ? (hostCard.querySelector('.card-title-bar') || hostCard)
            : el;
          if (anchor === el) {
            scrollAnchorToTop(anchor, 'smooth');
            setTimeout(() => scrollAnchorToTop(anchor, 'auto'), 360);
          } else {
            scrollAnchorToTop(anchor, 'smooth');
          }
          el.classList.remove('card-flash');
          void el.offsetWidth;
          el.classList.add('card-flash');
          setTimeout(() => el.classList.remove('card-flash'), 1600);
        }
      }, 80);
    }

    // Q&A 分类筛选
    function filterQA(cat, btnEl) {
      document.querySelectorAll('.qa-tab').forEach(t => t.classList.remove('active'));
      btnEl.classList.add('active');
      document.querySelectorAll('.qa-card').forEach(card => {
        const show = cat === 'all' || card.dataset.qaCat === cat;
        card.style.display = show ? 'block' : 'none';
      });
    }

    // 复制登记簿模板
    function copyTemplate() {
      const text = document.getElementById('characterTemplate').innerText;
      navigator.clipboard.writeText(text).then(() => {
        const btn = document.querySelector('.copy-btn');
        const old = btn.textContent;
        btn.textContent = '✓ 已复制至剪贴板';
        setTimeout(() => { btn.textContent = old; }, 1800);
      });
    }

    // 薄瞑剧院算分器数据
    const RES_DESC = {
      '-1': '致命：任何形式的伤害与异常影响都将导致彻底崩溃。',
      '0': '极为脆弱：轻微冲击或基础异常即造成难以愈合的严重创伤。',
      '1': '脆弱：防御低下，受到数次一定伤害便濒临重创（体弱施术者常见）。',
      '2': '与常人无异（常规类人种族基准）：可承受基础磕碰，面对可观伤害易受伤。',
      '3': '一定伤害的寻常冲突、入门戏法与基础攻击已无法造成严重威胁。',
      '4': '可抵御常规武器与一定攻击，短时间内承受多次可观伤害而不重伤。',
      '5': '防御稳固：重型武器与较强法术难以重创，可承受较高伤害多次攻击。'
    };

    const GEAR_DESC = {
      '0': '无任何词条的普通冷兵器装备与法器。',
      '1': '单个常规词条冷兵器/装备，或无词条皮甲（对应防御力盾牌）。',
      '2': '单个常规附魔/高级词条装备，或无词条铁甲 / 无词条枪械。',
      '3': '拥有两个常规词条的冷兵器与装备。',
      '4': '携带单个强效附魔的装备。',
      '5': '携带两个高级/常规附魔词条。'
    };

    const POWER_DESC = {
      '1': '初具战力的寻常技艺，具备有限杀伤性。',
      '2': '普通成年人具备的战斗能力。',
      '3': '受训民兵或法师学徒水准，可使用造成可观伤害的能力但不稳定。',
      '4': '职业士兵或初级战斗法师水准，具备致命性。',
      '5': '老兵层级：短时间制服/杀害寻常人类，或长休息后造成范围较高伤害。'
    };

    function updateCalc() {
      const m = parseInt(document.getElementById('inMagicRes').value, 10);
      const p = parseInt(document.getElementById('inPhysRes').value, 10);
      const g = parseInt(document.getElementById('inGear').value, 10);
      const w = parseInt(document.getElementById('inPower').value, 10);

      document.getElementById('valMagicRes').textContent = m + ' 分';
      document.getElementById('valPhysRes').textContent = p + ' 分';
      document.getElementById('valGear').textContent = g + ' 分';
      document.getElementById('valPower').textContent = w + ' 分';

      document.getElementById('descMagicRes').textContent = RES_DESC[String(m)] || '';
      document.getElementById('descPhysRes').textContent = RES_DESC[String(p)] || '';
      document.getElementById('descGear').textContent = GEAR_DESC[String(g)] || '';
      document.getElementById('descPower').textContent = POWER_DESC[String(w)] || '';

      const total = m + p + g + w;
      document.getElementById('calcTotal').textContent = total;
      document.getElementById('calcActionPool').textContent = '行动力上限：' + (w * 3) + '（野外恢复 ' + Math.ceil((w * 3) / 2) + '）';

      const verdict = document.getElementById('calcVerdict');
      if (total > 11) {
        verdict.className = 'calc-badge warn';
        verdict.textContent = '✕ 超出总分上限 11 分（需下调 ' + (total - 11) + ' 分）';
      } else {
        verdict.className = 'calc-badge ok';
        verdict.textContent = '✓ 符合初始拓殖者配额（剩余可用 ' + (11 - total) + ' 分）';
      }
    }

    // 站内差分机搜索索引
    const searchInput = document.getElementById('archiveSearch');
    const searchClear = document.getElementById('searchClear');
    const searchBox = document.getElementById('searchResultsBox');
    const navTreeBox = document.getElementById('navTreeBox');

    function buildSearchIndex() {
      const items = [];
      const sectorMap = {
        'view-lore': { sector: 'lore', label: 'Ⅰ. 基础设定' },
        'view-character': { sector: 'character', label: 'Ⅱ. 创建角色' },
        'view-qa': { sector: 'qa', label: 'Ⅲ. 常见 Q&A 与守则' },
        'view-guide': { sector: 'guide', label: 'Ⅳ. 游玩指引' },
        'view-geo': { sector: 'geo', label: 'Ⅴ. 人文地理' },
        'view-market': { sector: 'market', label: 'Ⅵ. 市场' }
      };

      document.querySelectorAll('[data-search-title]').forEach(el => {
        const panel = el.closest('.view-panel');
        if (!panel || !sectorMap[panel.id]) return;
        const info = sectorMap[panel.id];
        if (!el.id) {
          el.id = 'sr-' + items.length;
        }
        items.push({
          id: el.id,
          sector: info.sector,
          sectorLabel: info.label,
          title: el.dataset.searchTitle,
          text: el.textContent.replace(/\s+/g, ' ').trim()
        });
      });
      return items;
    }

    const SEARCH_INDEX = buildSearchIndex();

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim();
      searchClear.classList.toggle('visible', q.length > 0);
      if (!q) {
        searchBox.style.display = 'none';
        navTreeBox.style.display = 'flex';
        return;
      }

      const lower = q.toLowerCase();
      const hits = SEARCH_INDEX.filter(item =>
        item.title.toLowerCase().includes(lower) ||
        item.text.toLowerCase().includes(lower)
      );

      navTreeBox.style.display = 'none';
      searchBox.style.display = 'block';

      if (hits.length === 0) {
        searchBox.innerHTML = '<div style="padding:12px;font-size:0.8rem;color:#9c8d7a;">未在差分机数据卡中检索到相关词条。</div>';
        return;
      }

      searchBox.innerHTML = hits.map(hit => {
        const idx = hit.text.toLowerCase().indexOf(lower);
        let snippet = '';
        if (idx >= 0) {
          const start = Math.max(0, idx - 18);
          const end = Math.min(hit.text.length, idx + 42);
          snippet = (start > 0 ? '…' : '') + hit.text.slice(start, end) + (end < hit.text.length ? '…' : '');
        }
        return `
          <button class="search-item" onclick="jumpFromSearch('${hit.sector}','${hit.id}')">
            <span class="search-item-tag">${hit.sectorLabel}</span>
            <span class="search-item-title">${hit.title}</span>
            <span class="search-item-snippet">${snippet.replace(/</g, '&lt;')}</span>
          </button>
        `;
      }).join('');
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchInput.dispatchEvent(new Event('input'));
      searchInput.focus();
    });

    function jumpFromSearch(sector, id) {
      if (sector === 'qa') {
        const allTab = document.querySelector('.qa-tab');
        if (allTab) filterQA('all', allTab);
      }
      jumpTo(sector, id);
    }

    // Esc 关闭抽屉
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
    });

    // 动态统计 Q&A 分类数量与主页档案库计量数据（文献数、万字数、部类数、版本日期）
    function refreshArchiveStats() {
      // 1. 动态统计 Q&A 数量（随实际 DOM 中的 .qa-card 自动变化）
      const qaCards = Array.from(document.querySelectorAll('#view-qa .qa-card'));
      const qaCounts = { all: qaCards.length };
      qaCards.forEach(card => {
        const cat = card.dataset.qaCat;
        if (cat) qaCounts[cat] = (qaCounts[cat] || 0) + 1;
      });
      document.querySelectorAll('.qa-tab[data-qa-filter]').forEach(tab => {
        const key = tab.dataset.qaFilter;
        const label = tab.dataset.label || tab.textContent.replace(/\s*\(\d+\)\s*$/, '');
        const count = qaCounts[key] ?? 0;
        tab.textContent = `${label} (${count})`;
      });
      const qaSectionCountEl = document.getElementById('qaSectionCount');
      if (qaSectionCountEl) {
        qaSectionCountEl.textContent = `SEC 3A.1 · 共 ${qaCards.length} 条`;
      }

      // 2. 动态统计文献数量（单篇档案数据卡 + Q&A 条目，排除 Q&A 外层折叠容器以免重复计数）
      const punchCount = document.querySelectorAll('.punch-card:not([data-doc-container="qa"])').length;
      const qaCount = qaCards.length;
      const totalDocs = punchCount + qaCount;
      document.getElementById('statDocs').textContent = `${totalDocs} 篇`;
      document.getElementById('statDocsSub').textContent = `${punchCount} 卷设定与守则 · ${qaCount} 条问答`;

      // 3. 动态统计馆藏字数（汇总各单篇数据卡与 Q&A 正文及主页导语的有效非空白字符，避免 Q&A 双重计入）
      const textSources = [
        ...document.querySelectorAll('.welcome-folio, .punch-card:not([data-doc-container="qa"]) .card-content, .qa-card')
      ];
      let totalChars = 0;
      textSources.forEach(node => {
        // 排除交互控件及装饰 SVG 印章内的辅助文本，只统计真实文本字符
        const clone = node.cloneNode(true);
        clone.querySelectorAll('button, input, svg, .calc-panel').forEach(el => el.remove());
        const clean = clone.textContent.replace(/\s+/g, '');
        totalChars += clean.length;
      });
      const wanWords = (totalChars / 10000).toFixed(2);
      document.getElementById('statWords').textContent = `约 ${wanWords} 万字`;
      document.getElementById('statWordsSub').textContent = `共计 ${totalChars.toLocaleString('zh-CN')} 字符`;

      // 4. 动态统计收录部类（主内容板块数与子分类数）
      const divisions = document.querySelectorAll('.view-panel:not(#view-home)').length;
      const subCategories =
        document.querySelectorAll('.view-panel:not(#view-home) .punch-card:not([data-doc-container="qa"])').length +
        document.querySelectorAll('.qa-tab[data-qa-filter]:not([data-qa-filter="all"])').length;
      document.getElementById('statDivisions').textContent = `${divisions} 部类`;
      document.getElementById('statDivisionsSub').textContent = `下辖 ${subCategories} 个子目`;

      // 5. 最近更新日期（精确到日）与版本号
      document.getElementById('statRevision').textContent = ARCHIVE_META.updatedAt;
      const versionSubEl = document.getElementById('statVersion');
      if (versionSubEl) {
        versionSubEl.textContent = `${ARCHIVE_META.version}`;
      }
      const engineVerEl = document.getElementById('drawerEngineVer');
      if (engineVerEl) {
        engineVerEl.textContent = `BABBAGE-ENGINE ${ARCHIVE_META.version}`;
      }
    }

    // ================= 1. 精确模数啮合齿轮组（严格按齿数比与相位实时咬合） =================
    function initMeshedHeroGears() {
      const svg = document.getElementById('heroGearSvg');
      if (!svg) return;
      const NS = 'http://www.w3.org/2000/svg';

      const m = 9.2;       // 统一模数
      const z1 = 16;       // 主大齿轮齿数
      const z2 = 10;       // 副小齿轮齿数
      const rp1 = (m * z1) / 2;   // 73.6
      const rp2 = (m * z2) / 2;   // 46.0
      const centerDist = rp1 + rp2; // 119.6

      const cx1 = 142;
      const cy1 = 122;
      const alphaDeg = 36;
      const alphaRad = (alphaDeg * Math.PI) / 180;
      const cx2 = cx1 + centerDist * Math.cos(alphaRad);
      const cy2 = cy1 + centerDist * Math.sin(alphaRad);

      // 生成标准梯形渐开线近似齿廓（局部角 0 处为一个齿的中心）
      function buildGearPath(z, mod) {
        const rp = (mod * z) / 2;
        const ra = rp + 0.82 * mod;  // 齿顶圆
        const rf = rp - 1.05 * mod;  // 齿根圆（保留标准顶隙）
        const pitch = (Math.PI * 2) / z;
        const pts = [];

        for (let i = 0; i < z; i++) {
          const base = i * pitch;
          // 齿槽根部 -> 齿根起点 -> 分度圆 -> 齿顶左 -> 齿顶右 -> 分度圆 -> 齿根终点 -> 下一齿槽
          const a0 = base - pitch * 0.36;
          const a1 = base - pitch * 0.25;
          const a2 = base - pitch * 0.14;
          const a3 = base + pitch * 0.14;
          const a4 = base + pitch * 0.25;
          const a5 = base + pitch * 0.36;
          pts.push([rf * Math.cos(a0), rf * Math.sin(a0)]);
          pts.push([rp * Math.cos(a1), rp * Math.sin(a1)]);
          pts.push([ra * Math.cos(a2), ra * Math.sin(a2)]);
          pts.push([ra * Math.cos(a3), ra * Math.sin(a3)]);
          pts.push([rp * Math.cos(a4), rp * Math.sin(a4)]);
          pts.push([rf * Math.cos(a5), rf * Math.sin(a5)]);
        }

        return (
          'M ' +
          pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L ') +
          ' Z'
        );
      }

      function el(tag, attrs = {}) {
        const node = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
        return node;
      }

      function buildGearGroup(z, mod, spokes) {
        const rp = (mod * z) / 2;
        const rf = rp - 1.05 * mod;
        const innerRim = rf * 0.78;
        const hub = rf * 0.32;
        const g = el('g');

        g.appendChild(el('path', {
          d: buildGearPath(z, mod),
          fill: '#5c431b',
          stroke: '#c89e4b',
          'stroke-width': '1.8',
          'stroke-linejoin': 'round'
        }));
        g.appendChild(el('circle', {
          cx: 0, cy: 0, r: innerRim.toFixed(2),
          fill: '#231b13',
          stroke: '#b68c3d',
          'stroke-width': '1.5'
        }));
        // 辐条
        for (let i = 0; i < spokes; i++) {
          const ang = (i * Math.PI * 2) / spokes;
          g.appendChild(el('line', {
            x1: (hub * Math.cos(ang)).toFixed(2),
            y1: (hub * Math.sin(ang)).toFixed(2),
            x2: (innerRim * Math.cos(ang)).toFixed(2),
            y2: (innerRim * Math.sin(ang)).toFixed(2),
            stroke: '#c89e4b',
            'stroke-width': '2.4'
          }));
        }
        g.appendChild(el('circle', {
          cx: 0, cy: 0, r: hub.toFixed(2),
          fill: '#6d5022',
          stroke: '#d6ae5a',
          'stroke-width': '1.6'
        }));
        g.appendChild(el('circle', {
          cx: 0, cy: 0, r: (hub * 0.42).toFixed(2),
          fill: '#17120d',
          stroke: '#c89e4b',
          'stroke-width': '1.2'
        }));
        return g;
      }

      svg.innerHTML = '';

      // 外圈星盘刻度环（围绕主齿轮同心缓慢反向旋转，保持不透明实色）
      const ringGroup = el('g');
      ringGroup.appendChild(el('circle', {
        cx: 0, cy: 0, r: (rp1 + 32).toFixed(1),
        stroke: '#8b6c34', 'stroke-width': '1.1', 'stroke-dasharray': '3 6'
      }));
      ringGroup.appendChild(el('circle', {
        cx: 0, cy: 0, r: (rp1 + 22).toFixed(1),
        stroke: '#a27e3d', 'stroke-width': '1.1', 'stroke-dasharray': '14 8'
      }));
      const ringWrap = el('g', { transform: `translate(${cx1} ${cy1})` });
      ringWrap.appendChild(ringGroup);
      svg.appendChild(ringWrap);

      // 主大齿轮与副小齿轮
      const g1 = buildGearGroup(z1, m, 6);
      const g1Wrap = el('g', { transform: `translate(${cx1} ${cy1})` });
      g1Wrap.appendChild(g1);
      svg.appendChild(g1Wrap);

      const g2 = buildGearGroup(z2, m, 5);
      const g2Wrap = el('g', { transform: `translate(${cx2.toFixed(2)} ${cy2.toFixed(2)})` });
      g2Wrap.appendChild(g2);
      svg.appendChild(g2Wrap);

      // 啮合初始相位：当 theta1 = alphaDeg 时，主轮齿中心对准连心线；
      // 此时副轮在连心线方向 (alphaDeg + 180) 必须恰好对准一个齿槽中心 (+180/z2)。
      const theta2Base = alphaDeg + 180 - 180 / z2;
      const speedDegPerSec = 5.4; // 优雅沉稳的机械转速（度/秒）
      const isCompactDevice = window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
      const TARGET_FPS = isCompactDevice ? 30 : 60;
      const FRAME_MS = 1000 / TARGET_FPS;
      let elapsed = 0;
      let lastTs = 0;
      let nextFrame = 0;
      let heroVisible = true;
      let gearRaf = 0;
      const reduceGears = window.matchMedia('(prefers-reduced-motion: reduce)');

      function shouldRunGears() {
        const cls = document.body.classList;
        return (
          heroVisible &&
          cls.contains('home-active') &&
          !cls.contains('ocean-view-mode') &&
          !document.hidden &&
          !reduceGears.matches
        );
      }

      function stopGearLoop() {
        if (gearRaf) {
          cancelAnimationFrame(gearRaf);
          gearRaf = 0;
        }
        lastTs = 0;
        nextFrame = 0;
      }

      function syncGearLoop() {
        if (shouldRunGears()) {
          if (!gearRaf) gearRaf = requestAnimationFrame(animateGears);
        } else {
          stopGearLoop();
        }
      }

      if ('IntersectionObserver' in window) {
        const gearObserver = new IntersectionObserver((entries) => {
          heroVisible = entries[0].isIntersecting;
          syncGearLoop();
        }, { rootMargin: '160px 0px' });
        gearObserver.observe(svg);
      }

      function animateGears(ts) {
        if (!shouldRunGears()) {
          stopGearLoop();
          return;
        }
        if (!lastTs) {
          lastTs = ts;
          nextFrame = ts;
        }

        const dt = Math.min(50, ts - lastTs);
        elapsed += dt / 1000;
        lastTs = ts;

        if (ts + 0.5 >= nextFrame) {
          const delta1 = elapsed * speedDegPerSec;
          const theta1 = alphaDeg + delta1;
          const theta2 = theta2Base - (z1 / z2) * delta1;
          const ringDeg = -delta1 * 0.35;

          g1.setAttribute('transform', `rotate(${theta1.toFixed(2)})`);
          g2.setAttribute('transform', `rotate(${theta2.toFixed(2)})`);
          ringGroup.setAttribute('transform', `rotate(${ringDeg.toFixed(2)})`);

          nextFrame += FRAME_MS;
          if (nextFrame < ts) nextFrame = ts + FRAME_MS;
        }

        gearRaf = requestAnimationFrame(animateGears);
      }

      document.addEventListener('visibilitychange', syncGearLoop);
      if (reduceGears.addEventListener) {
        reduceGears.addEventListener('change', syncGearLoop);
      }
      new MutationObserver(syncGearLoop).observe(document.body, {
        attributes: true,
        attributeFilter: ['class']
      });
      syncGearLoop();
    }

    // ================= 2. 左侧抽屉 3D 机械转轮导航 =================
    const WHEEL_DATA = GREY_LIB.wheelData || [];

    let mainWheelIndex = 0;
    let mainGearAngle = 0;
    let subWheelIndex = 0;

    function mod(n, m) {
      return ((n % m) + m) % m;
    }

    // 计算环形最短偏移量（保证循环转轮两侧对称过渡）
    function circularOffset(index, active, total) {
      let diff = index - active;
      const half = total / 2;
      if (diff > half) diff -= total;
      if (diff < -half) diff += total;
      return diff;
    }

    function activateWheelEntry(key) {
      if (key === 'music') return;
      switchSector(key);
    }

    function renderMainWheel() {
      const stage = document.getElementById('mainDrumStage');
      const counter = document.getElementById('mainWheelCounter');
      const sideGear = document.getElementById('drumSideGear');
      if (!stage) return;

      const total = WHEEL_DATA.length;
      if (stage.children.length === 0) {
        WHEEL_DATA.forEach((item, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'drum-item';
          btn.dataset.index = idx;
          btn.innerHTML = `
            <span class="drum-item-name">${item.name}</span>
            <span class="drum-item-sub">${item.desc}</span>
          `;
          btn.addEventListener('click', () => {
            if (idx === mainWheelIndex) {
              activateWheelEntry(item.key);
            } else {
              const step = circularOffset(idx, mainWheelIndex, total);
              rotateMainWheel(step);
            }
          });
          stage.appendChild(btn);
        });
      }

      const isCompact = window.innerWidth <= 820;
      const stepY = isCompact ? 68 : 78;
      const stepZ = isCompact ? 36 : 44;

      Array.from(stage.children).forEach((el, idx) => {
        const diff = circularOffset(idx, mainWheelIndex, total);
        const abs = Math.abs(diff);
        const angle = diff * -34; // 每格 34° 圆柱弯曲
        const ty = diff * stepY;
        const tz = -abs * stepZ;
        const scale = Math.max(0.76, 1 - abs * 0.1);
        const opacity = abs > 2 ? 0 : Math.max(0.24, 1 - abs * 0.36);

        el.style.transform = `translate3d(0, ${ty}px, ${tz}px) rotateX(${angle}deg) scale(${scale})`;
        el.style.opacity = String(opacity);
        el.style.pointerEvents = abs > 2 ? 'none' : 'auto';
        el.classList.toggle('is-center', idx === mainWheelIndex);
      });

      if (counter) {
        counter.textContent = `${String(mainWheelIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      }
      if (sideGear) {
        sideGear.style.transform = `rotate(${mainGearAngle}deg)`;
      }
      const pinionTop = document.getElementById('drumPinionTop');
      const pinionBottom = document.getElementById('drumPinionBottom');
      const pinionAngle = -mainGearAngle * 1.5;
      if (pinionTop) pinionTop.style.transform = `rotate(${pinionAngle}deg)`;
      if (pinionBottom) pinionBottom.style.transform = `rotate(${pinionAngle}deg)`;
      const readWin = document.getElementById('mainReadingWindow');
      if (readWin) {
        readWin.classList.add('is-tick');
        clearTimeout(readWin._tickTimer);
        readWin._tickTimer = setTimeout(() => readWin.classList.remove('is-tick'), 220);
      }
    }

    let subGearAngle = 0;

    function renderSubWheel(resetIndex = false) {
      const stage = document.getElementById('subDrumStage');
      const label = document.getElementById('subWheelLabel');
      const counter = document.getElementById('subWheelCounter');
      const win = document.getElementById('subDrumWindow');
      const controls = document.getElementById('subDrumControls');
      if (!stage) return;

      const sectorObj = WHEEL_DATA[mainWheelIndex];
      const subs = sectorObj.subs || [];
      if (resetIndex) subWheelIndex = 0;

      if (label) {
        label.textContent = subs.length
          ? `${sectorObj.name} · 子目数轮`
          : '卷宗子目数轮 · SUB-INDEX';
      }

      stage.innerHTML = '';
      if (subs.length === 0) {
        if (counter) counter.textContent = '-- / --';
        if (win) win.style.display = 'none';
        if (controls) {
          controls.style.display = 'grid';
          controls.querySelectorAll('button').forEach(b => { b.disabled = true; });
        }
        stage.innerHTML = `<div class="subdrum-empty">当前对准「启明港海关封面」<br>拨动上方主转轮可预览五大部类的全部子目</div>`;
        return;
      }

      if (win) win.style.display = 'block';
      if (controls) {
        controls.style.display = 'grid';
        controls.querySelectorAll('button').forEach(b => { b.disabled = false; });
      }
      subWheelIndex = mod(subWheelIndex, subs.length);

      subs.forEach((sub, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'subdrum-item';
        btn.dataset.subId = sub.id;
        btn.innerHTML = `<span>${sub.label}</span><span class="subdrum-go">▸</span>`;
        btn.addEventListener('pointerdown', () => {
          if (sectorObj.key === 'music' && typeof window.greyRealmPrepareTrack === 'function') {
            window.greyRealmPrepareTrack(sub.track);
          }
        }, { passive: true });
        btn.addEventListener('click', () => {
          if (sectorObj.key === 'music') {
            subWheelIndex = idx;
            updateSubWheelPositions();
            jumpTo(sectorObj.key, sub.id);
            return;
          }
          if (idx === subWheelIndex) {
            jumpTo(sectorObj.key, sub.id);
          } else {
            const step = circularOffset(idx, subWheelIndex, subs.length);
            rotateSubWheel(step);
          }
        });
        stage.appendChild(btn);
      });

      updateSubWheelPositions();
    }

    function updateSubWheelPositions() {
      const stage = document.getElementById('subDrumStage');
      const counter = document.getElementById('subWheelCounter');
      const subs = WHEEL_DATA[mainWheelIndex].subs || [];
      const total = subs.length;
      if (!stage || !total) return;

      const isCompact = window.innerWidth <= 820;
      const stepY = isCompact ? 38 : 44;
      const stepZ = isCompact ? 24 : 28;

      Array.from(stage.children).forEach((el, idx) => {
        const diff = total <= 2 ? (idx - subWheelIndex) : circularOffset(idx, subWheelIndex, total);
        const abs = Math.abs(diff);
        const angle = diff * -28;
        const ty = diff * stepY;
        const tz = -abs * stepZ;
        const scale = Math.max(0.8, 1 - abs * 0.08);
        const opacity = abs > 2 ? 0 : Math.max(0.25, 1 - abs * 0.34);

        el.style.transform = `translate3d(0, ${ty}px, ${tz}px) rotateX(${angle}deg) scale(${scale})`;
        el.style.opacity = String(opacity);
        el.style.pointerEvents = abs > 2 ? 'none' : 'auto';
        el.classList.toggle('is-center', idx === subWheelIndex);
      });

      if (counter) {
        counter.textContent = `${String(subWheelIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      }
    }

    function rotateMainWheel(delta) {
      mainWheelIndex = mod(mainWheelIndex + delta, WHEEL_DATA.length);
      mainGearAngle += delta * 45;
      renderMainWheel();
      renderSubWheel(true);
    }

    function rotateSubWheel(delta) {
      const subs = WHEEL_DATA[mainWheelIndex].subs || [];
      if (!subs.length) return;
      subWheelIndex = mod(subWheelIndex + delta, subs.length);
      subGearAngle += delta * 45;
      const subGear = document.getElementById('subDrumGear');
      if (subGear) subGear.style.transform = `rotate(${subGearAngle}deg)`;
      updateSubWheelPositions();
    }

    function syncMainWheelToSector(sectorKey) {
      const idx = WHEEL_DATA.findIndex(item => item.key === sectorKey);
      if (idx >= 0 && idx !== mainWheelIndex) {
        const diff = circularOffset(idx, mainWheelIndex, WHEEL_DATA.length);
        mainWheelIndex = idx;
        mainGearAngle += diff * 45;
        renderMainWheel();
        renderSubWheel(true);
      }
    }

    function bindDrumGestures(frameEl, onStep, onEnter) {
      if (!frameEl) return;
      let wheelLock = 0;
      frameEl.addEventListener('wheel', (e) => {
        e.preventDefault();
        const now = performance.now();
        if (now - wheelLock < 110) return;
        wheelLock = now;
        if (Math.abs(e.deltaY) > 4) {
          onStep(e.deltaY > 0 ? 1 : -1);
        }
      }, { passive: false });

      let dragStartY = null;
      let dragAccum = 0;
      let didDrag = false;
      let suppressClickUntil = 0;
      let activePointerId = null;

      frameEl.addEventListener('pointerdown', (e) => {
        // 允许直接按在转轮条目上滑动拨动，短按点击仍正常触发选中/打开
        dragStartY = e.clientY;
        dragAccum = 0;
        didDrag = false;
        activePointerId = e.pointerId;
      });
      frameEl.addEventListener('pointermove', (e) => {
        if (dragStartY === null || e.pointerId !== activePointerId) return;
        const dy = e.clientY - dragStartY;
        dragAccum += dy;
        dragStartY = e.clientY;
        if (!didDrag && Math.abs(dragAccum) >= 12) {
          didDrag = true;
          try { frameEl.setPointerCapture(e.pointerId); } catch (_) {}
        }
        if (Math.abs(dragAccum) >= 28) {
          onStep(dragAccum > 0 ? -1 : 1);
          dragAccum = 0;
        }
      });
      const endDrag = (e) => {
        if (didDrag) {
          suppressClickUntil = performance.now() + 260;
        }
        if (activePointerId !== null) {
          try { frameEl.releasePointerCapture(activePointerId); } catch (_) {}
        }
        dragStartY = null;
        dragAccum = 0;
        didDrag = false;
        activePointerId = null;
      };
      frameEl.addEventListener('pointerup', endDrag);
      frameEl.addEventListener('pointercancel', endDrag);
      frameEl.addEventListener('click', (e) => {
        if (performance.now() < suppressClickUntil) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);

      frameEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') { e.preventDefault(); onStep(-1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); onStep(1); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEnter(); }
      });
    }

    function initDrumNavigation() {
      renderMainWheel();
      renderSubWheel(true);

      const mainFrame = document.getElementById('mainDrumFrame');
      const subFrame = document.getElementById('subDrumFrame');

      bindDrumGestures(
        mainFrame,
        (step) => rotateMainWheel(step),
        () => activateWheelEntry(WHEEL_DATA[mainWheelIndex].key)
      );
      bindDrumGestures(
        subFrame,
        (step) => rotateSubWheel(step),
        () => {
          const sec = WHEEL_DATA[mainWheelIndex];
          const sub = sec.subs[subWheelIndex];
          if (sub) jumpTo(sec.key, sub.id);
        }
      );

      document.getElementById('mainWheelPrev')?.addEventListener('click', () => rotateMainWheel(-1));
      document.getElementById('mainWheelNext')?.addEventListener('click', () => rotateMainWheel(1));
      document.getElementById('mainWheelOpen')?.addEventListener('click', () => {
        activateWheelEntry(WHEEL_DATA[mainWheelIndex].key);
      });

      document.getElementById('subWheelPrev')?.addEventListener('click', () => rotateSubWheel(-1));
      document.getElementById('subWheelNext')?.addEventListener('click', () => rotateSubWheel(1));
      document.getElementById('subWheelJump')?.addEventListener('click', () => {
        const sec = WHEEL_DATA[mainWheelIndex];
        const sub = sec.subs[subWheelIndex];
        if (sub) jumpTo(sec.key, sub.id);
      });
    }

    // ================= 3. 四角简约精密异界角标生成（契合维多利亚仪轨/档案卡的克制几何风格） =================
    function initOtherworldSigils() {
      const host = document.getElementById('otherworldSigils');
      if (!host) return;
      const makeSigilSvg = (uid) => `
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="owLineH_${uid}" x1="10" y1="10" x2="188" y2="10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#ebd5ff" stop-opacity="0.9"/>
              <stop offset="45%" stop-color="#bd7eff" stop-opacity="0.58"/>
              <stop offset="100%" stop-color="#8b4ad4" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="owLineV_${uid}" x1="10" y1="10" x2="10" y2="188" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#ebd5ff" stop-opacity="0.9"/>
              <stop offset="45%" stop-color="#bd7eff" stop-opacity="0.58"/>
              <stop offset="100%" stop-color="#8b4ad4" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <g class="sigil-arc-spin" stroke-linecap="round" stroke-linejoin="round">
            <!-- 极简斜角内收主仪轨线（两端平滑渐隐） -->
            <path d="M 10 182 L 10 26 L 26 10" stroke="url(#owLineV_${uid})" stroke-width="1.35"/>
            <path d="M 26 10 L 182 10" stroke="url(#owLineH_${uid})" stroke-width="1.35"/>
            <!-- 内侧细虚线刻度轨（呼应档案卡与差分机刻度） -->
            <path d="M 18 136 L 18 30 L 30 18" stroke="url(#owLineV_${uid})" stroke-width="0.85" stroke-dasharray="10 4 2 4"/>
            <path d="M 30 18 L 136 18" stroke="url(#owLineH_${uid})" stroke-width="0.85" stroke-dasharray="10 4 2 4"/>
            <!-- 单道柔和四分之一星盘细弧 -->
            <path d="M 10 60 A 50 50 0 0 0 60 10" stroke="#d9b0ff" stroke-width="1" stroke-opacity="0.62"/>
            <!-- 角落极简菱形星点与微刻度 -->
            <path d="M 27 20 L 29 25 L 34 27 L 29 29 L 27 34 L 25 29 L 20 27 L 25 25 Z" fill="#efd9ff" fill-opacity="0.82"/>
            <path d="M 78 10 V 15 M 108 10 V 14 M 10 78 H 15 M 10 108 H 14" stroke="#cfa0ff" stroke-width="0.9" stroke-opacity="0.52"/>
          </g>
        </svg>
      `;

      host.innerHTML = ['tl', 'tr', 'bl', 'br']
        .map(pos => `<div class="corner-sigil ${pos}">${makeSigilSvg(pos)}</div>`)
        .join('');
    }

    // 为表格补充移动端字段标签；窄屏下表格转为竖排卡片，避免横向滚动
    function initResponsiveTables() {
      document.querySelectorAll('.archive-table').forEach(table => {
        if (!table.dataset.mobileReady) {
          const headers = Array.from(table.querySelectorAll('thead th')).map(
            th => th.textContent.replace(/\s+/g, ' ').trim()
          );
          table.querySelectorAll('tbody tr').forEach(tr => {
            const cells = Array.from(tr.children);
            if (cells.length === 1 && cells[0].hasAttribute('colspan')) {
              cells[0].classList.add('table-span-cell');
              tr.classList.add('table-divider-row');
              return;
            }
            cells.forEach((td, i) => {
              if (td.hasAttribute('colspan')) {
                td.classList.add('table-span-cell');
              } else {
                td.setAttribute('data-label', headers[i] || '');
              }
            });
          });
          table.dataset.mobileReady = '1';
        }
        if (table.parentElement && table.parentElement.classList.contains('table-scroll-wrap')) return;
        const wrap = document.createElement('div');
        wrap.className = 'table-scroll-wrap';
        table.parentNode.insertBefore(wrap, table);
        wrap.appendChild(table);
      });
    }

    // 移动端滑动手势：左边缘向右滑拉出抽屉，抽屉内向左滑收起（避开转轮与表格横向滑动）
    function initMobileDrawerSwipe() {
      let touchStartX = 0;
      let touchStartY = 0;
      let swipeMode = null;

      document.addEventListener('touchstart', (e) => {
        if (document.body.classList.contains('ocean-view-mode')) { swipeMode = null; return; }
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        touchStartX = t.clientX;
        touchStartY = t.clientY;
        const inScrollable = e.target.closest('.table-scroll-wrap, .qa-filter-bar, input, textarea');
        if (inScrollable) { swipeMode = null; return; }

        if (!document.body.classList.contains('drawer-open') && touchStartX <= 26) {
          swipeMode = 'open';
        } else if (document.body.classList.contains('drawer-open')) {
          swipeMode = 'close';
        } else {
          swipeMode = null;
        }
      }, { passive: true });

      document.addEventListener('touchend', (e) => {
        if (!swipeMode || e.changedTouches.length !== 1) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStartX;
        const dy = t.clientY - touchStartY;
        if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.45) {
          if (swipeMode === 'open' && dx > 0) openDrawer();
          if (swipeMode === 'close' && dx < 0) closeDrawer();
        }
        swipeMode = null;
      }, { passive: true });
    }

    // 阅读进度条与返回顶部黄铜圆钮联动（使用 transform:scaleX 避免滚动触发重排）
    function updateScrollDecor() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      const bar = document.getElementById('readProgressFill');
      if (bar) bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      const topBtn = document.getElementById('backToTopBtn');
      if (topBtn) topBtn.classList.toggle('visible', scrollTop > 260);
    }
    let scrollDecorTicking = false;
    window.addEventListener('scroll', () => {
      if (scrollDecorTicking) return;
      scrollDecorTicking = true;
      requestAnimationFrame(() => {
        updateScrollDecor();
        scrollDecorTicking = false;
      });
    }, { passive: true });
    window.addEventListener('resize', () => {
      updateScrollDecor();
      renderMainWheel();
      updateSubWheelPositions();
    });

    // ===== 关键词跳转：自动把正文中的专有名词变成站内链接 =====
    const WIKI_LINKS = {
      '异界寄染': 'lore-otherworld-taint',
      '异界物品': 'lore-otherworld-goods',
      '异界迷雾': 'lore-mist',
      '迷雾潮汐': 'lore-mist',
      '里世界': 'lore-mist',
      '心灵之火': 'lore-mist',
      '使用魔法': 'lore-magic',
      '世界各地技术水平': 'lore-tech',
      '蒸汽奇械': 'lore-tech',
      '差分机': 'lore-tech',
      '奇械百科': 'lore-machines',
      '潜航钟': 'lore-machines',
      '发条邮差': 'lore-machines',
      '节日蜘蛛': 'lore-machines',
      '海关登记簿': 'char-form',
      '薄瞑剧院': 'char-theater',
      '行动力': 'char-skills',
      '装备可选词条': 'char-traits',
      '伤害威胁': 'char-threat',
      '范例人设': 'char-example',
      '皮尔庞特': 'char-example',
      '光辉十字': 'char-example',
      '圣火骑士团': 'char-example',
      '行会克朗': 'market-kroner',
      '克朗': 'market-kroner',
      '行会凭据': 'market-vouchers',
      '白色凭据': 'market-vouchers',
      '凭据': 'market-vouchers',
      '凭证': 'market-vouchers',
      '深角集市': 'bazaar-outer',
      '启明港的香烟': 'cigarette-low',
      '舌尖上的启明港': 'food-plants',
      '巷道': 'bazaar-lane',
      '中心广场': 'bazaar-plaza',
      '拍卖所': 'bazaar-auction',
      '鉴定处': 'bazaar-appraisal',
      '索缇约工坊': 'bazaar-workshop',
      '魔药学': 'market-potions-lore',
      '魔药商店': 'market-potions-lore',
      '功能性魔药': 'market-potions-functional',
      '临时魔药': 'market-potions-temporary',
      '永久魔药': 'market-recipes-1',
      '一阶永久魔药': 'market-recipes-1',
      '二阶永久魔药': 'market-recipes-2',
      '蒸奇工坊': 'workshop-backpacks',
      '外骨骼组装室': 'workshop-backpacks',
      '香氛沙龙': 'fragrance-story',
      '蒸汽动力背包': 'workshop-backpacks',
      '蒸汽动力': 'workshop-backpacks',
      '上身外骨骼': 'workshop-upper',
      '下身外骨骼': 'workshop-lower',
      '外骨骼附件': 'workshop-attachments',
      '启明港': 'geo-outposts',
      '欧齐亚诺': 'geo-ociano',
      '蓬托斯': 'geo-ociano',
      '卡罗琳': 'geo-caroline',
      '卡罗琳诸国': 'geo-caroline',
      '亚尔诺': 'geo-caroline-arno',
      '鲁恩': 'geo-caroline-ruen',
      '法贡': 'geo-caroline-fagon',
      '雾霭森林': 'geo-caroline-fagon',
      '云国': 'geo-yun',
      '天京': 'geo-yun',
      '塔乌尔': 'geo-taur',
      '奥尔汗苏丹国': 'geo-orhan',
      '奥尔汗': 'geo-orhan',
      '布列塔尼亚': 'geo-brittania',
      '布列塔尼亚领': 'geo-brittania',
      '布列塔尼亚殖民地': 'geo-brittania',
      '欧齐亚诺-布列塔尼亚殖民地': 'geo-brittania',
      '自由佣兵': 'geo-brittania',
      '青衫党': 'geo-brittania',
      '青衫党人': 'geo-brittania',
      '卢德派': 'geo-brittania',
      '穆拉尔贡': 'geo-orhan',
      '大苏丹': 'geo-orhan',
      '帕夏': 'geo-orhan',
      '奇迹城': 'geo-orhan',
      '启示城': 'geo-orhan',
      '斯卡哈': 'geo-orhan',
      '尤格特拉希尔': 'geo-taur',
      '十一行会': 'geo-guilds',
      '蒸汽奇械行会': 'geo-guilds',
      '拓殖者协会': 'geo-colonists',
      '新世界哨站': 'geo-outposts',
      '新世界住民': 'geo-inhabitants',
      '链锤兄弟会': 'geo-flail',
      '托纳米尔海盗': 'geo-pirates',
      '纯白教廷': 'geo-church',
      '此世诸神': 'geo-church',
      '帕斯顿-诺伐消防局': 'geo-firedept',
      '风车镇': 'geo-outposts',
      '望峡关': 'geo-outposts',
      '碎岩崖': 'geo-outposts',
      '铁道都': 'geo-outposts',
      '苏尔密特拉': 'geo-church',
      '科托斯': 'geo-church',
      '克瓦希尔': 'geo-church',
      'DM 守则': 'rule-dm',
      '玩家守则': 'rule-pl'
    };

    function initWikiLinks() {
      if (document.body.dataset.wikiLinksReady) return;
      document.body.dataset.wikiLinksReady = '1';

      const targetInfo = {};
      Object.keys(WIKI_LINKS).forEach(term => {
        const target = WIKI_LINKS[term];
        const el = document.getElementById(target);
        if (!el) return;
        const panel = el.closest('.view-panel');
        if (!panel) return;
        targetInfo[term] = { target, sector: panel.id.replace(/^view-/, '') };
      });

      const terms = Object.keys(targetInfo).sort((a, b) => b.length - a.length);
      if (!terms.length) return;

      const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp('(' + terms.map(escapeRe).join('|') + ')', 'g');

      const SKIP = 'a,button,input,textarea,select,script,style,pre,code,svg,' +
        'h1,h2,h3,h4,h5,h6,.punch-strip,.card-title-num,.dlc-badge,.calc-panel,' +
        '.shop-price,.shop-tags,.potion-type,.workshop-price,.workshop-tag,.cigarette-price,.food-price,' +
        '.telemetry-label,.telemetry-value,.telemetry-sub,.deck-plate-num,' +
        '.rules-group-code,.eyebrow,.score-pill,.voucher-step,.char-stat-value,.fold-pill,.no-wiki-link,' +
        '.sector-banner,.market-page-head,.welcome-folio,.card-content>p,.shop-item,.workshop-item,' +
        '.food-item,.cigarette-item,.potion-field,.mini-plate,.char-stat-card,.char-skill,.char-equip,.threat-item,' +
        '.top-bar,.archive-drawer,.archive-telemetry,.search-box,#searchResultsBox,#navTreeBox,.drum-panel,.subdrum-panel,.page-foot,.ticket-cutscene';
      const BLOCK = '.qa-card,.punch-card,.market-page-head,.sector-banner,.hero-chassis,.view-panel';

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (parent.closest(SKIP)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      const usedByBlock = new Map();

      nodes.forEach(node => {
        const text = node.nodeValue;
        const parent = node.parentElement;
        if (!parent) return;
        const hostCard = parent.closest('.punch-card');
        const block = parent.closest(BLOCK) || document.body;
        let used = usedByBlock.get(block);
        if (!used) {
          used = new Set();
          usedByBlock.set(block, used);
        }

        pattern.lastIndex = 0;
        let match;
        let last = 0;
        let frag = null;

        while ((match = pattern.exec(text)) !== null) {
          const term = match[0];
          const info = targetInfo[term];
          if (!info) continue;
          if (used.has(term)) continue;
          if (hostCard && hostCard.id === info.target) continue;

          used.add(term);
          if (!frag) frag = document.createDocumentFragment();
          frag.appendChild(document.createTextNode(text.slice(last, match.index)));

          const link = document.createElement('a');
          link.className = 'wiki-link';
          link.href = '#' + info.target;
          link.dataset.target = info.target;
          link.dataset.sector = info.sector;
          link.textContent = term;
          frag.appendChild(link);
          last = match.index + term.length;
        }

        if (frag) {
          frag.appendChild(document.createTextNode(text.slice(last)));
          parent.replaceChild(frag, node);
        }
      });

      document.addEventListener('click', (e) => {
        const link = e.target.closest('.wiki-link');
        if (!link) return;
        e.preventDefault();
        jumpTo(link.dataset.sector, link.dataset.target);
      });
    }

    // ================= 3D 褐色金饰船票文件夹过场动画与金色流光引擎 =================
    function initTicketCutscene() {
      const cutscene = document.getElementById('ticketCutscene');
      const folio = document.getElementById('leatherFolio3d');
      const openFolioBtn = document.getElementById('openTicketFolioBtn');
      const completeBtn = document.getElementById('completeTicketBtn');
      const expandBtn = document.getElementById('expandTicketBtn');
      const fxCanvas = document.getElementById('ticketFxCanvas');
      if (!cutscene || !folio || !openFolioBtn || !completeBtn || !expandBtn) return;

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
      const timers = [];
      let state = 'idle'; // idle | entering | ready-open | opening | open | closing | flying
      const ACTION_BTN_DELAY_MS = 620;
      let buttonLit = false;
      let fxRaf = 0;

      function schedule(fn, ms) {
        const id = setTimeout(() => {
          const idx = timers.indexOf(id);
          if (idx >= 0) timers.splice(idx, 1);
          fn();
        }, ms);
        timers.push(id);
        return id;
      }

      function clearSchedules() {
        while (timers.length) clearTimeout(timers.pop());
      }

      function resetCutsceneClasses() {
        cutscene.classList.remove(
          'is-mounted',
          'is-interactive',
          'is-dimmed',
          'stage-enter',
          'stage-open',
          'stage-closing',
          'stage-dissolve',
          'show-open-action',
          'show-action'
        );
        folio.style.transform = '';
      }

      function igniteExpandButton() {
        buttonLit = true;
        expandBtn.disabled = false;
        expandBtn.title = '再次展开启明港海关船票';
        expandBtn.classList.add('is-lit');
        expandBtn.classList.remove('just-lit');
        void expandBtn.offsetWidth;
        expandBtn.classList.add('just-lit');
        schedule(() => {
          expandBtn.classList.remove('just-lit');
        }, 1250);
      }

      // 在全屏 FX 画布上绘制：文件夹化作金光迸发 -> 弧线飞向右上角按钮 -> 点亮瞬间星芒爆发
      function playGoldenFlight(fromPt, toPt, onArrive, onComplete) {
        if (!fxCanvas || reduce.matches) {
          onArrive();
          onComplete();
          return;
        }
        const ctx = fxCanvas.getContext('2d');
        if (!ctx) {
          onArrive();
          onComplete();
          return;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        fxCanvas.width = Math.round(vw * dpr);
        fxCanvas.height = Math.round(vh * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // 控制点形成优美上扬抛物弧线，避开屏幕死角
        const ctrl1 = {
          x: fromPt.x + (toPt.x - fromPt.x) * 0.25 + 64,
          y: fromPt.y - Math.max(90, vh * 0.14)
        };
        const ctrl2 = {
          x: fromPt.x + (toPt.x - fromPt.x) * 0.78 + 38,
          y: Math.max(30, toPt.y + 42)
        };

        function bezier(t) {
          const u = 1 - t;
          const tt = t * t;
          const uu = u * u;
          const uuu = uu * u;
          const ttt = tt * t;
          return {
            x: uuu * fromPt.x + 3 * uu * t * ctrl1.x + 3 * u * tt * ctrl2.x + ttt * toPt.x,
            y: uuu * fromPt.y + 3 * uu * t * ctrl1.y + 3 * u * tt * ctrl2.y + ttt * toPt.y
          };
        }

        const particles = [];
        const trail = [];
        // 初始文件夹聚敛化光粒子
        for (let i = 0; i < 42; i++) {
          const angle = (Math.PI * 2 * i) / 42 + Math.random() * 0.25;
          const dist = 28 + Math.random() * 145;
          particles.push({
            x: fromPt.x + Math.cos(angle) * dist * 1.45,
            y: fromPt.y + Math.sin(angle) * dist * 0.85,
            vx: -Math.cos(angle) * (1.2 + Math.random() * 2.2),
            vy: -Math.sin(angle) * (1.0 + Math.random() * 1.8) - 0.3,
            r: 1.5 + Math.random() * 2.6,
            life: 0,
            maxLife: 0.42 + Math.random() * 0.32,
            hue: 40 + Math.random() * 12,
            kind: 'gather'
          });
        }

        const start = performance.now();
        const gatherDur = 210;
        const flightDur = 760;
        const burstDur = 620;
        const totalDur = gatherDur + flightDur + burstDur;
        let arrived = false;
        let lastNow = start;

        function spawnImpactBurst() {
          for (let i = 0; i < 48; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 1.6 + Math.random() * 6.4;
            particles.push({
              x: toPt.x,
              y: toPt.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              r: 1.2 + Math.random() * 3.0,
              life: 0,
              maxLife: 0.38 + Math.random() * 0.45,
              hue: 38 + Math.random() * 16,
              kind: 'burst'
            });
          }
        }

        function drawGlowOrb(x, y, radius, alpha) {
          if (alpha <= 0.005 || radius <= 0.5) return;
          const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
          g.addColorStop(0, `rgba(255, 252, 232, ${alpha})`);
          g.addColorStop(0.24, `rgba(255, 224, 128, ${(alpha * 0.92).toFixed(3)})`);
          g.addColorStop(0.58, `rgba(235, 168, 52, ${(alpha * 0.42).toFixed(3)})`);
          g.addColorStop(1, 'rgba(220, 145, 32, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        function drawStarFlare(x, y, size, alpha) {
          if (alpha <= 0.01) return;
          ctx.save();
          ctx.translate(x, y);
          ctx.globalAlpha = alpha;
          const gradH = ctx.createLinearGradient(-size, 0, size, 0);
          gradH.addColorStop(0, 'rgba(255, 226, 130, 0)');
          gradH.addColorStop(0.5, 'rgba(255, 250, 226, 1)');
          gradH.addColorStop(1, 'rgba(255, 226, 130, 0)');
          ctx.fillStyle = gradH;
          ctx.fillRect(-size, -1.6, size * 2, 3.2);

          const gradV = ctx.createLinearGradient(0, -size * 0.65, 0, size * 0.65);
          gradV.addColorStop(0, 'rgba(255, 226, 130, 0)');
          gradV.addColorStop(0.5, 'rgba(255, 250, 226, 0.95)');
          gradV.addColorStop(1, 'rgba(255, 226, 130, 0)');
          ctx.fillStyle = gradV;
          ctx.fillRect(-1.4, -size * 0.65, 2.8, size * 1.3);
          ctx.restore();
        }

        function frame(now) {
          const dt = Math.min(0.05, (now - lastNow) * 0.001);
          lastNow = now;
          const elapsed = now - start;

          ctx.clearRect(0, 0, vw, vh);
          ctx.globalCompositeOperation = 'lighter';

          if (elapsed < gatherDur) {
            // 阶段1：文件夹收束为高能金色光球
            const p = elapsed / gatherDur;
            const eased = 1 - Math.pow(1 - p, 2);
            drawGlowOrb(fromPt.x, fromPt.y, 18 + eased * 68, 0.28 + eased * 0.68);
            drawStarFlare(fromPt.x, fromPt.y, 30 + eased * 78, eased * 0.9);
          } else if (elapsed < gatherDur + flightDur) {
            // 阶段2：金色流光沿弧线飞往右上角按钮
            const rawT = (elapsed - gatherDur) / flightDur;
            const t = rawT < 0.5
              ? 4 * rawT * rawT * rawT
              : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
            const head = bezier(t);
            trail.push({ x: head.x, y: head.y, t: elapsed });
            if (trail.length > 26) trail.shift();

            // 沿轨迹撒落闪烁金粉
            for (let k = 0; k < 3; k++) {
              particles.push({
                x: head.x + (Math.random() - 0.5) * 14,
                y: head.y + (Math.random() - 0.5) * 14,
                vx: (Math.random() - 0.5) * 1.8,
                vy: (Math.random() - 0.5) * 1.8 - 0.25,
                r: 1.0 + Math.random() * 2.3,
                life: 0,
                maxLife: 0.32 + Math.random() * 0.34,
                hue: 40 + Math.random() * 14,
                kind: 'trail'
              });
            }

            // 绘制平滑流光彗尾
            for (let i = 1; i < trail.length; i++) {
              const frac = i / trail.length;
              ctx.strokeStyle = `rgba(255, 220, 122, ${(frac * frac * 0.78).toFixed(3)})`;
              ctx.lineWidth = Math.max(1, frac * 11);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
              ctx.lineTo(trail[i].x, trail[i].y);
              ctx.stroke();
            }

            drawGlowOrb(head.x, head.y, 38, 0.95);
            drawGlowOrb(head.x, head.y, 16, 1.0);
            drawStarFlare(head.x, head.y, 44, 0.85);
          } else {
            // 阶段3：命中「展开船票」按钮，点亮并绽放金光星芒
            if (!arrived) {
              arrived = true;
              spawnImpactBurst();
              onArrive();
            }
            const bp = Math.min(1, (elapsed - gatherDur - flightDur) / burstDur);
            const fade = Math.pow(1 - bp, 1.65);

            // 残留短尾快速淡出
            for (let i = 1; i < trail.length; i++) {
              const frac = (i / trail.length) * fade;
              ctx.strokeStyle = `rgba(255, 224, 132, ${(frac * 0.45).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.8, frac * 7);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
              ctx.lineTo(trail[i].x, trail[i].y);
              ctx.stroke();
            }

            // 按钮中心光晕 + 扩散金环
            drawGlowOrb(toPt.x, toPt.y, 58 * (0.55 + bp * 0.75), fade * 0.95);
            drawStarFlare(toPt.x, toPt.y, 68 * (0.65 + bp * 0.65), fade);

            ctx.strokeStyle = `rgba(255, 232, 154, ${(fade * 0.8).toFixed(3)})`;
            ctx.lineWidth = 2.2 * fade + 0.5;
            ctx.beginPath();
            ctx.arc(toPt.x, toPt.y, 12 + bp * 62, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 更新并绘制所有金色粒子
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life += dt;
            if (p.life >= p.maxLife) {
              particles.splice(i, 1);
              continue;
            }
            p.x += p.vx;
            p.y += p.vy;
            if (p.kind === 'burst') {
              p.vx *= 0.93;
              p.vy *= 0.93;
            } else {
              p.vx *= 0.96;
              p.vy *= 0.96;
            }
            const alpha = Math.pow(1 - p.life / p.maxLife, 1.4);
            ctx.fillStyle = `hsla(${p.hue}, 96%, 78%, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.globalCompositeOperation = 'source-over';

          if (elapsed < totalDur || particles.length > 0) {
            fxRaf = requestAnimationFrame(frame);
          } else {
            ctx.clearRect(0, 0, vw, vh);
            fxRaf = 0;
            onComplete();
          }
        }

        if (fxRaf) cancelAnimationFrame(fxRaf);
        fxRaf = requestAnimationFrame(frame);
      }

      // 出场：周围微暗，3D 褐色金饰文件夹合拢浮现，等待点击「打开船票」按钮
      function openCutscene(options = {}) {
        const isInitial = Boolean(options.initial);
        if (state !== 'idle') return;
        if (isInitial && !document.body.classList.contains('home-active')) return;

        clearSchedules();
        state = 'entering';
        resetCutsceneClasses();
        openFolioBtn.disabled = false;
        completeBtn.disabled = false;
        cutscene.setAttribute('aria-hidden', 'false');
        expandBtn.setAttribute('aria-expanded', 'true');

        const scrollBox = cutscene.querySelector('.folio-paper-scroll');
        if (scrollBox) scrollBox.scrollTop = 0;

        cutscene.classList.add('is-mounted', 'is-interactive');
        void cutscene.offsetHeight;

        if (reduce.matches) {
          cutscene.classList.add('is-dimmed', 'stage-enter', 'show-open-action');
          state = 'ready-open';
          return;
        }

        // 1) 周围微微变暗，合拢状态的 3D 褐色金饰文件夹浮现
        cutscene.classList.add('is-dimmed', 'stage-enter');

        // 2) 与翻开后的「完成检查」保持一致延迟（620ms）显示「打开船票」按钮
        schedule(() => {
          state = 'ready-open';
          cutscene.classList.add('show-open-action');
        }, ACTION_BTN_DELAY_MS);
      }

      // 点击「打开船票」：翻开 3D 皮革封面，并以与「打开船票」相同的 620ms 延迟浮现「完成检查」按钮
      function unfoldFolio() {
        if (state !== 'ready-open' && state !== 'entering') return;
        clearSchedules();
        state = 'opening';
        openFolioBtn.disabled = true;
        cutscene.classList.remove('show-open-action');

        if (reduce.matches) {
          cutscene.classList.add('stage-open', 'show-action');
          state = 'open';
          return;
        }

        cutscene.classList.add('stage-open');

        schedule(() => {
          state = 'open';
          cutscene.classList.add('show-action');
        }, ACTION_BTN_DELAY_MS);
      }

      // 点击「完成检查」：关闭文件夹 -> 化作金光飞向右上角 -> 点亮「展开船票」按钮
      function completeInspection() {
        if (state !== 'open' && state !== 'opening') return;
        clearSchedules();
        state = 'closing';
        completeBtn.disabled = true;
        folio.style.transform = '';
        cutscene.classList.remove('show-action');
        expandBtn.setAttribute('aria-expanded', 'false');

        if (reduce.matches) {
          resetCutsceneClasses();
          cutscene.setAttribute('aria-hidden', 'true');
          igniteExpandButton();
          state = 'idle';
          return;
        }

        // 1) 3D 皮革封面合上
        cutscene.classList.remove('stage-open');
        cutscene.classList.add('stage-closing');

        // 2) 文件夹合拢后，化作金光并飞向右上角「展开船票」按钮
        schedule(() => {
          state = 'flying';
          const folioRect = folio.getBoundingClientRect();
          const btnRect = expandBtn.getBoundingClientRect();
          const fromPt = {
            x: folioRect.left + folioRect.width * 0.5,
            y: folioRect.top + folioRect.height * 0.5
          };
          const toPt = btnRect.width > 0
            ? { x: btnRect.left + btnRect.width * 0.5, y: btnRect.top + btnRect.height * 0.5 }
            : { x: window.innerWidth - 110, y: 31 };

          cutscene.classList.remove('stage-closing', 'is-dimmed', 'is-interactive');
          cutscene.classList.add('stage-dissolve');

          playGoldenFlight(
            fromPt,
            toPt,
            () => {
              igniteExpandButton();
            },
            () => {
              resetCutsceneClasses();
              cutscene.setAttribute('aria-hidden', 'true');
              state = 'idle';
            }
          );
        }, 780);
      }

      // 文件夹完全展开后，鼠标移动带来微妙的 3D 立体倾角反馈
      cutscene.addEventListener('pointermove', (e) => {
        if (state !== 'open' || reduce.matches) return;
        const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
        const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
        const rx = 2.5 - ny * 2.8;
        const ry = nx * 3.4;
        folio.style.transform = `translate3d(0, -4px, 24px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1)`;
      });
      cutscene.addEventListener('pointerleave', () => {
        if (state === 'open') {
          folio.style.transform = '';
        }
      });

      openFolioBtn.addEventListener('click', unfoldFolio);
      completeBtn.addEventListener('click', completeInspection);

      expandBtn.addEventListener('click', () => {
        if (!buttonLit || state !== 'idle') return;
        expandBtn.blur();
        openCutscene({ initial: false });
      });

      // 首次进入首页：先看到灰境 WIKI 主板块，短暂停顿后播放船票文件夹过场动画
      schedule(() => {
        openCutscene({ initial: true });
      }, 420);
    }

    // ================= 首页写实海洋与流动迷雾引擎（WebGL Shader + Canvas2D 回退） =================
    function initHomeOcean() {
      const container = document.getElementById('homeOcean');
      const canvas = document.getElementById('homeOceanCanvas');
      if (!container || !canvas) return;

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const isMobileGpu = window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
      let stableMobileHeight = 0;
      let stableMobileWidth = 0;
      let rafId = 0;
      let startTime = performance.now();
      let pausedElapsed = 0;
      let running = false;
      let mode = 'none';
      let gl = null;
      let glState = null;
      let ctx2d = null;
      const TREE_DATA_URL = "data:image/png;base64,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";
      const treeImage = new Image();
      let treeImageLoaded = false;
      let treeGlTexture = null;
      function uploadTreeTextureToGL() {
        if (!gl || !treeImageLoaded) return;
        if (!treeGlTexture) {
          treeGlTexture = gl.createTexture();
        }
        gl.bindTexture(gl.TEXTURE_2D, treeGlTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, treeImage);
      }
      treeImage.onload = function () {
        treeImageLoaded = true;
        uploadTreeTextureToGL();
        if (!running && isActive()) {
          renderFrame(pausedElapsed || 12.0, otherworldMix, skyEyeMix, yaw, moodMix);
        }
      };
      treeImage.src = TREE_DATA_URL;
      let fogPuffs = null;
      let otherworldMix = document.body.classList.contains('otherworld-active') ? 1 : 0;
      let skyEyeMix = (document.body.classList.contains('otherworld-active') && document.body.classList.contains('ocean-view-mode')) ? 1 : 0;
      // 海洋时辰权重（晴昼/雾、黄昏、静夜、阴雨、冬晴冰封）
      const MOOD_TARGETS = {
        day: [1, 0, 0, 0, 0],
        fog: [1, 0, 0, 0, 0],
        dusk: [0, 1, 0, 0, 0],
        night: [0, 0, 1, 0, 0],
        rain: [0, 0, 0, 1, 0],
        snow: [0, 0, 0, 0, 1]
      };
      let currentMoodName = 'day';
      let moodMix = [1, 0, 0, 0, 0];
      let moodTarget = [1, 0, 0, 0, 0];
      window.setOceanMood = function (mood) {
        const key = MOOD_TARGETS[mood] ? mood : 'day';
        currentMoodName = key;
        moodTarget = MOOD_TARGETS[key].slice();
        document.body.classList.toggle('moss-fog-active', key === 'fog');
        document.body.classList.toggle('snow-mood-active', key === 'snow');
        if (typeof window.syncPageSnowfall === 'function') {
          window.syncPageSnowfall(key === 'snow');
        }
        if (reduceMotion.matches && running === false && isActive()) {
          moodMix = moodTarget.slice();
          renderFrame(pausedElapsed || 12.0, otherworldMix, skyEyeMix, yaw, moodMix);
        }
      };
      let yaw = 0;
      let targetYaw = 0;
      let yawVel = 0;
      let isDraggingOcean = false;
      let lastDragX = 0;
      let lastDragTime = 0;
      let activeDragId = null;
      let lastTickNow = performance.now();
      let lastRenderNow = 0;
      let lastScrollActivity = 0;
      let desktopFrameBudget = 0;

      if (isMobileGpu) {
        window.addEventListener('scroll', () => {
          lastScrollActivity = performance.now();
        }, { passive: true });
      }

      function isActive() {
        const cls = document.body.classList;
        return (
          cls.contains('home-active') ||
          cls.contains('otherworld-active') ||
          cls.contains('ocean-view-mode')
        ) && !document.hidden;
      }

      // ---------- WebGL 着色器（按桌面/移动端自动分级编译，兼顾画质与流畅帧率） ----------
      const VERT_SRC = `
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
          vUv = aPos * 0.5 + 0.5;
          gl_Position = vec4(aPos, 0.0, 1.0);
        }
      `;

      const FRAG_SRC = `
        precision highp float;
        #define MOBILE_GPU ${isMobileGpu ? 1 : 0}
        varying vec2 vUv;
        uniform vec2 uRes;
        uniform float uTime;
        uniform float uOtherworld;
        uniform float uEye;
        uniform float uYaw;
        uniform vec4 uMood; // x: day(xqgba), y: dusk(幽灵碑), z: night(NCRVeteranRanger), w: rain(DYYL.)
        uniform float uSnow; // 1.0: snow(Mitchie M · 好き! 雪! 本気マジック — 晴空冰封海面 + 覆雪 + 落雪)
        uniform float uMoss; // 1.0: Moss Islands 灰色雾气海面（新版引擎内实现）
        uniform sampler2D uTreeTex;
        uniform float uTreeReady;

        const float PI = 3.14159265;
        const mat2 OCT_ROT = mat2(0.80, -0.60, 0.60, 0.80);
        const mat2 SEA_ROT = mat2(0.80, 0.60, -0.60, 0.80);

        // 移动端 fp16/fp32 双精度安全哈希（先 mod 64 控幅，再用小常数非线性混合，杜绝安卓 GPU 精度塌陷）
        float hash21(vec2 p) {
          p = mod(p, 64.0);
          float x = fract(p.x * 0.1031 + p.y * 0.1731);
          float y = fract(p.y * 0.1030 + p.x * 0.1373);
          float d = x * (y + 0.3713) + y * (x + 0.5179);
          x = fract((x + d) * 2.7183);
          y = fract((y + d) * 3.1416);
          return fract(x * (y + 0.6180) * 7.3891 + y * 4.6692);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        // 平滑 FBM（桌面 4 层 / 移动端 3 层；减掉最低权重的高频层，肉眼差异很小，显著降低片元算力开销）
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          #if MOBILE_GPU
          for (int i = 0; i < 3; i++) {
          #else
          for (int i = 0; i < 4; i++) {
          #endif
            v += a * vnoise(p);
            p = OCT_ROT * p * 2.02 + vec2(3.7, 5.3);
            a *= 0.5;
          }
          return v;
        }

        // 域扭曲流动迷雾（移动端单层平流卷曲、桌面双层平流卷曲，兼具丝缕流动感与高帧率）
        float flowingFog(vec2 p, float t, vec2 drift) {
          vec2 q = vec2(
            fbm(p + drift * t),
            fbm(p + vec2(5.2, 1.3) + drift * t * 0.82)
          );
          #if MOBILE_GPU
          return fbm(p + 2.05 * q + drift * t * 0.72);
          #else
          vec2 r = vec2(
            fbm(p + 2.35 * q + vec2(1.7, 9.2) + drift * t * 1.18),
            fbm(p + 2.35 * q + vec2(8.3, 2.8) + vec2(drift.x * 0.9, -drift.y * 0.6) * t)
          );
          return fbm(p + 1.85 * r + drift * t * 0.55);
          #endif
        }

        // 尖峰海浪基函数（平滑绝对值 + 安全 pow 钳制，杜绝移动端斜向网格穿帮与 NaN）
        float seaOctave(vec2 uv, float choppy) {
          uv += vnoise(uv) * 0.85;
          vec2 s = sin(uv);
          vec2 c = cos(uv);
          vec2 wv = 1.0 - sqrt(s * s + 0.008);
          vec2 swv = sqrt(c * c + 0.008);
          wv = mix(wv, swv, clamp(wv, 0.0, 1.0));
          float prod = clamp(wv.x * wv.y, 0.002, 0.998);
          float base = clamp(1.0 - pow(prod, 0.65), 0.002, 1.0);
          return pow(base, choppy);
        }

        // 粗海面高度（纯旋转矩阵 + 合理倍频，避免高频爆炸与精度崩坏）
        float seaHeightCoarse(vec2 p, float t) {
          float freq = 0.28;
          float amp = 0.46;
          float choppy = 2.9;
          vec2 uv = p;
          uv.x *= 0.82;
          float h = 0.0;
          #if MOBILE_GPU
          for (int i = 0; i < 2; i++) {
          #else
          for (int i = 0; i < 3; i++) {
          #endif
            float d1 = seaOctave((uv + vec2(t * 0.64, -t * 0.36)) * freq, choppy);
            float d2 = seaOctave((uv + vec2(-t * 0.46, -t * 0.60)) * freq, choppy);
            h += (d1 + d2) * amp;
            uv = SEA_ROT * uv;
            freq *= 1.92;
            amp *= 0.25;
            choppy = mix(choppy, 1.1, 0.24);
          }
          // 低频深海涌浪
          h += 0.20 * sin(p.x * 0.14 + p.y * 0.28 - t * 0.78);
          h += 0.13 * sin(p.x * -0.22 + p.y * 0.19 - t * 0.54 + 1.3);
          return h;
        }

        // 精细海面高度（桌面 5 层 / 移动端 3 层；去掉幅度已极低的高频层，保留浪峰质感同时降低采样开销）
        float seaHeightDetailed(vec2 p, float t, float distFade) {
          float freq = 0.28;
          float amp = 0.46;
          float choppy = 2.9;
          vec2 uv = p;
          uv.x *= 0.82;
          float h = 0.0;
          #if MOBILE_GPU
          for (int i = 0; i < 3; i++) {
            float detailWeight = (i >= 2) ? distFade : 1.0;
          #else
          for (int i = 0; i < 5; i++) {
            float detailWeight = (i >= 3) ? distFade : 1.0;
          #endif
            float d1 = seaOctave((uv + vec2(t * 0.64, -t * 0.36)) * freq, choppy);
            float d2 = seaOctave((uv + vec2(-t * 0.46, -t * 0.60)) * freq, choppy);
            h += (d1 + d2) * amp * detailWeight;
            uv = SEA_ROT * uv;
            freq *= 1.92;
            amp *= 0.24;
            choppy = mix(choppy, 1.05, 0.22);
          }
          h += 0.20 * sin(p.x * 0.14 + p.y * 0.28 - t * 0.78);
          h += 0.13 * sin(p.x * -0.22 + p.y * 0.19 - t * 0.54 + 1.3);
          return h;
        }

        // 射线与起伏海面的稳定求交（紧致高度边界 + 远景平滑过渡）
        float traceSea(vec3 ro, vec3 rd, float t) {
          float denom = min(rd.y, -0.0006);
          float flatD = min(220.0, -ro.y / denom);
          if (flatD > 105.0) return flatD;

          float dMin = max(0.8, (0.95 - ro.y) / denom);
          float dMax = min(130.0, (-0.30 - ro.y) / denom);
          if (dMax <= dMin) return flatD;

          float seaT = t * 0.88;
          float prevD = dMin;
          float lo = dMin;
          float hi = dMax;
          bool found = false;

          #if MOBILE_GPU
          const int LIN_STEPS = 5;
          const int BIN_STEPS = 3;
          #else
          const int LIN_STEPS = 8;
          const int BIN_STEPS = 5;
          #endif

          for (int i = 1; i <= LIN_STEPS; i++) {
            float curD = mix(dMin, dMax, float(i) / float(LIN_STEPS));
            vec3 pos = ro + rd * curD;
            float dispFade = smoothstep(120.0, 26.0, curD);
            float err = pos.y - seaHeightCoarse(pos.xz * 0.48, seaT) * 0.48 * dispFade;
            if (err <= 0.0) {
              lo = prevD;
              hi = curD;
              found = true;
              break;
            }
            prevD = curD;
          }

          if (!found) {
            return flatD;
          }

          for (int j = 0; j < BIN_STEPS; j++) {
            float mid = 0.5 * (lo + hi);
            vec3 pos = ro + rd * mid;
            float dispFade = smoothstep(120.0, 26.0, mid);
            float err = pos.y - seaHeightCoarse(pos.xz * 0.48, seaT) * 0.48 * dispFade;
            if (err > 0.0) lo = mid;
            else hi = mid;
          }
          return 0.5 * (lo + hi);
        }

        // 异界观海时的天空之眼（云雾深处柔焦、写实虹膜纤维、充盈亮紫色柔光，同时自然参与海面反射）
        vec3 blendSkyEye(vec3 skyCol, vec3 rd, float t, float eyeAmt) {
          if (eyeAmt <= 0.002 || rd.y <= 0.0 || rd.z <= 0.08) return skyCol;
          // 近地平线与侧视角采用平滑淡出，彻底消除地平线处光晕硬切线
          eyeAmt *= smoothstep(0.08, 0.35, rd.z) * smoothstep(0.0, 0.09, rd.y);
          if (eyeAmt <= 0.001) return skyCol;

          // 投射到高空天幕平面，中心位于正上方天穹中央（地平线之上）
          vec2 proj = rd.xz / max(rd.z, 0.25);
          vec2 eyeCenter = vec2(0.0, 0.165);
          vec2 ep = vec2(proj.x - eyeCenter.x, (rd.y / max(rd.z, 0.25)) - eyeCenter.y);

          // 整体微弱呼吸感 + 极轻微的大气雾气扰动（让质感柔焦模糊，而非生硬矢量）
          float pulse = 0.5 + 0.5 * sin(t * 0.65);
          float hazeWobble = (fbm(ep * 9.0 + vec2(t * 0.08, -t * 0.04)) - 0.5) * 0.022;

          // 1) 大范围亮紫色大气柔光（远在轮廓之外便弥漫云天，并映照海面）
          vec2 glowP = ep / vec2(0.42, 0.21);
          float outerGlow = exp(-dot(glowP, glowP) * 1.45);
          float midGlow = exp(-dot(ep / vec2(0.24, 0.125), ep / vec2(0.24, 0.125)) * 1.9);
          vec3 vividViolet = vec3(0.76, 0.44, 1.00);
          vec3 softLavender = vec3(0.91, 0.72, 1.00);
          skyCol += vividViolet * outerGlow * (0.34 + 0.08 * pulse) * eyeAmt;
          skyCol += softLavender * midGlow * (0.28 + 0.07 * pulse) * eyeAmt;

          // 2) 柔焦杏仁眼裂（由上下抛物弧构成，边缘大幅羽化与雾气融合）
          float eyeHalfW = 0.245;
          float nx = clamp(ep.x / eyeHalfW, -1.25, 1.25);
          float arch = max(0.0001, 1.0 - nx * nx);
          float lidHalfH = 0.088 * pow(arch, 0.88) + 0.004;
          float lidDist = abs(ep.y + hazeWobble * 0.45) - lidHalfH;

          // 眼窝暗紫云影（像云层裂开的一道幽深阴影）
          float socketShadow = smoothstep(0.095, -0.02, lidDist) * smoothstep(1.22, 0.2, abs(nx));
          vec3 socketCol = vec3(0.16, 0.08, 0.28);
          skyCol = mix(skyCol, socketCol, socketShadow * 0.52 * eyeAmt);

          // 眼裂内部羽化遮罩（故意保持较宽过渡，呈现真实雾中巨眼的模糊轮廓）
          float eyeOpenMask = smoothstep(0.032, -0.024, lidDist) * smoothstep(1.06, 0.65, abs(nx));

          if (eyeOpenMask > 0.001) {
            // 极缓慢的注视扫动
            vec2 gaze = vec2(sin(t * 0.24) * 0.014, cos(t * 0.19) * 0.004);
            vec2 ip = ep - gaze;
            float r = length(ip);
            float ang = atan(ip.y, ip.x);

            // 巩膜（带柔和暗紫球面阴影与雾气散射，不惨白不突兀）
            float scleraGrad = smoothstep(0.05, 0.24, length(ep * vec2(1.0, 1.75)));
            float scleraMist = fbm(ep * 18.0 + vec2(t * 0.05, 0.0));
            vec3 scleraCol = mix(vec3(0.44, 0.28, 0.64), vec3(0.14, 0.07, 0.25), scleraGrad);
            scleraCol += vec3(0.24, 0.12, 0.36) * scleraMist * 0.32;

            // 虹膜（径向丝状纤维 + 柔和模糊边缘 + 亮紫色辉光环）
            float irisR = 0.076;
            float irisMask = smoothstep(irisR + 0.022, irisR - 0.012, r);
            float radialNoise = fbm(vec2(ang * 5.5 + t * 0.06, r * 36.0));
            float fineRays = fbm(vec2(ang * 13.0 - t * 0.04, r * 24.0 + 4.1));
            float irisFrac = clamp(r / irisR, 0.0, 1.0);

            vec3 irisRim = vec3(0.22, 0.08, 0.42);
            vec3 irisBody = vec3(0.64, 0.30, 0.96);
            vec3 irisInnerGlow = vec3(0.95, 0.78, 1.00);
            vec3 irisCol = mix(irisInnerGlow, irisBody, smoothstep(0.20, 0.72, irisFrac));
            irisCol = mix(irisCol, irisRim, smoothstep(0.68, 1.02, irisFrac));
            irisCol += vec3(0.32, 0.16, 0.48) * (radialNoise * 0.65 + fineRays * 0.35 - 0.42);

            // 虹膜外沿柔光晕与瞳孔外圈亮紫发光环
            float pupilR = 0.029 + 0.0025 * sin(t * 0.9);
            float collarette = exp(-pow((r - pupilR * 1.42) / 0.016, 2.0));
            irisCol += vec3(0.92, 0.70, 1.00) * collarette * (0.65 + 0.25 * pulse);

            // 深邃暗紫瞳孔（边缘柔焦，略微纵椭感增强异界凝视感）
            float pr = length(ip * vec2(1.16, 0.96));
            float pupilMask = smoothstep(pupilR + 0.011, pupilR - 0.009, pr);
            vec3 pupilCore = mix(vec3(0.08, 0.03, 0.16), vec3(0.02, 0.006, 0.05), smoothstep(pupilR, 0.0, pr));

            // 眼球湿润朦胧反光（右上侧与下缘柔和紫白光斑）
            float spec1 = exp(-dot((ip - vec2(0.024, 0.022)) / 0.022, (ip - vec2(0.024, 0.022)) / 0.022));
            float spec2 = exp(-dot((ip - vec2(-0.028, -0.018)) / 0.032, (ip - vec2(-0.028, -0.018)) / 0.032));

            // 上眼睑柔和投射阴影
            float upperLidShade = smoothstep(lidHalfH * 0.08, lidHalfH * 1.08, ep.y);

            vec3 eyeCol = mix(scleraCol, irisCol, irisMask);
            eyeCol = mix(eyeCol, pupilCore, pupilMask);
            eyeCol += vec3(0.96, 0.88, 1.00) * (spec1 * 0.46 + spec2 * 0.18);
            eyeCol *= mix(1.0, 0.56, upperLidShade * 0.72);

            // 叠加薄雾散射，使整只眼睛处于“隔雾远观”的朦胧大气深度中
            float veilMist = 0.24 + 0.22 * flowingFog(ep * 5.2 + vec2(0.8, 1.4), t * 0.22, vec2(-0.22, 0.02));
            eyeCol = mix(eyeCol, vec3(0.82, 0.68, 0.98), clamp(veilMist, 0.0, 0.58));

            skyCol = mix(skyCol, eyeCol, eyeOpenMask * 0.86 * eyeAmt);
          }

          // 3) 眼裂边缘与瞳心透出的亮紫色柔光溢散（Bloom）
          float rimGlow = exp(-pow(lidDist / 0.034, 2.0)) * smoothstep(1.12, 0.15, abs(nx));
          float coreBloom = exp(-dot(ep / vec2(0.115, 0.082), ep / vec2(0.115, 0.082)) * 1.65);
          skyCol += vec3(0.82, 0.52, 1.00) * rimGlow * 0.28 * eyeAmt;
          skyCol += vec3(0.92, 0.72, 1.00) * coreBloom * (0.34 + 0.10 * pulse) * eyeAmt;

          return skyCol;
        }

        // 五种主页时辰（晴昼/黄昏/静夜/阴雨三阳/冬日晴空冰封）+ 异界浅紫迷雾天穹色（withClouds=false 用于海面反射与地平线，节省算力）
        vec3 evalSky(vec3 rd, vec3 sunDir, vec3 sunDirRed, vec3 sunDirBlue, vec3 sunDirPurple, float t, float ow, float eyeAmt, vec4 mood, float mSnow, bool withClouds) {
          float h = clamp(rd.y, 0.0, 1.0);
          float mDay = mood.x;
          float mDusk = mood.y;
          float mNight = mood.z;
          float mRain = mood.w;
          float daySunny = mDay + mSnow;

          // 1) 主页天穹底色（白昼澄澈蔚蓝 / 冬日晴空凛冽冰蓝 / 黄昏琥珀绯红 / 深夜墨蓝星穹 / 阴雨铅灰紫霭）
          vec3 zenithNormal =
            vec3(0.24, 0.56, 0.86) * mDay +
            vec3(0.18, 0.54, 0.90) * mSnow +
            vec3(0.20, 0.14, 0.30) * mDusk +
            vec3(0.024, 0.042, 0.105) * mNight +
            vec3(0.11, 0.11, 0.19) * mRain;
          vec3 midSkyNormal =
            vec3(0.49, 0.76, 0.94) * mDay +
            vec3(0.48, 0.79, 0.97) * mSnow +
            vec3(0.76, 0.38, 0.31) * mDusk +
            vec3(0.052, 0.088, 0.175) * mNight +
            vec3(0.22, 0.21, 0.33) * mRain;
          vec3 horizonNormal =
            vec3(0.84, 0.93, 0.98) * mDay +
            vec3(0.89, 0.96, 1.00) * mSnow +
            vec3(0.98, 0.64, 0.36) * mDusk +
            vec3(0.115, 0.175, 0.285) * mNight +
            vec3(0.36, 0.33, 0.46) * mRain;

          vec3 zenith = mix(zenithNormal, vec3(0.52, 0.40, 0.68), ow);
          vec3 midSky = mix(midSkyNormal, vec3(0.71, 0.60, 0.86), ow);
          vec3 horizonCol = mix(horizonNormal, vec3(0.84, 0.75, 0.95), ow);

          vec3 col = mix(horizonCol, midSky, smoothstep(0.0, 0.24, h));
          col = mix(col, zenith, smoothstep(0.20, 0.82, h));

          // 2) 天体与大气散射（异界无太阳/星月，随 ow 平滑隐去）
          float normalVis = 1.0 - ow;
          float singleSunVis = (daySunny + mDusk + mNight) * normalVis;
          float sunAmt = max(dot(rd, sunDir), 0.0001);

          // 晴昼与冬晴灿烂日光 / 黄昏炽烈晚霞落日 / 静夜清冷银月
          if (singleSunVis > 0.001) {
            vec3 sunHaloCol =
              vec3(1.00, 0.96, 0.84) * daySunny +
              vec3(1.00, 0.52, 0.22) * mDusk +
              vec3(0.62, 0.76, 0.96) * mNight;
            vec3 sunCoreCol =
              vec3(1.00, 0.99, 0.93) * daySunny +
              vec3(1.00, 0.88, 0.62) * mDusk +
              vec3(0.92, 0.96, 1.00) * mNight;
            float haloStr = (0.44 * mDay + 0.52 * mSnow + 0.62 * mDusk + 0.24 * mNight) * normalVis;
            float coreStr = (0.78 * mDay + 0.92 * mSnow + 0.92 * mDusk + 0.68 * mNight) * normalVis;
            float corePow = (90.0 * daySunny + 140.0 * mDusk + 460.0 * mNight) / max(daySunny + mDusk + mNight, 0.001);
            col += sunHaloCol * pow(sunAmt, 7.0) * haloStr;
            col += sunCoreCol * pow(sunAmt, corePow) * coreStr;
          }
          // 落日贴近海平线的横展晚霞金带
          if (mDusk > 0.01 && normalVis > 0.01) {
            float sunsetBand = exp(-pow(h / 0.16, 2.0)) * (0.45 + 0.55 * pow(sunAmt, 3.0));
            col += vec3(0.98, 0.44, 0.18) * sunsetBand * 0.32 * mDusk * normalVis;
          }

          // 阴雨三阳：天空中一红一蓝两颗太阳，两颗太阳中间是一颗紫光太阳（同款日晕 pow(7) + 炽亮日核 pow(135/115) 风格）
          float rainSunVis = mRain * normalVis;
          float rainSunScatter = 0.0;
          if (rainSunVis > 0.001) {
            float amtRed = max(dot(rd, sunDirRed), 0.0001);
            float amtBlue = max(dot(rd, sunDirBlue), 0.0001);
            float amtPurple = max(dot(rd, sunDirPurple), 0.0001);

            // 左：绯红太阳
            vec3 redHaloCol = vec3(1.00, 0.04, 0.06);
            vec3 redCoreCol = vec3(1.00, 0.08, 0.06);
            col += redHaloCol * pow(amtRed, 7.5) * 0.68 * rainSunVis;
            col += redCoreCol * pow(amtRed, 145.0) * 1.10 * rainSunVis;

            // 中：紫光太阳（位于红日与蓝日正中间，紫辉更盛）
            vec3 purpleHaloCol = vec3(0.76, 0.28, 1.00);
            vec3 purpleMidCol = vec3(0.90, 0.54, 1.00);
            vec3 purpleCoreCol = vec3(0.97, 0.86, 1.00);
            col += purpleHaloCol * pow(amtPurple, 6.5) * 0.64 * rainSunVis;
            col += purpleMidCol * pow(amtPurple, 24.0) * 0.42 * rainSunVis;
            col += purpleCoreCol * pow(amtPurple, 120.0) * 1.05 * rainSunVis;

            // 右：湛蓝太阳
            vec3 blueHaloCol = vec3(0.00, 0.10, 1.00);
            vec3 blueCoreCol = vec3(0.00, 0.18, 1.00);
            col += blueHaloCol * pow(amtBlue, 7.5) * 0.68 * rainSunVis;
            col += blueCoreCol * pow(amtBlue, 145.0) * 1.10 * rainSunVis;

            // 三阳交汇处的阴雨天际紫霞散射带
            float triBand = exp(-pow((h - 0.16) / 0.18, 2.0)) * (
              pow(amtRed, 4.0) * 0.38 +
              pow(amtPurple, 3.5) * 0.50 +
              pow(amtBlue, 4.0) * 0.32
            );
            col += vec3(0.64, 0.34, 0.88) * triBand * 0.28 * rainSunVis;
            rainSunScatter = max(max(pow(amtRed, 4.0), pow(amtBlue, 4.0)), pow(amtPurple, 3.5));
          }

          // 静夜繁星点缀（仅高空天空可见）
          if (withClouds && mNight > 0.02 && normalVis > 0.01 && rd.y > 0.03) {
            vec2 starUv = (rd.xz / (rd.y + 0.35)) * 28.0;
            vec2 starCell = floor(starUv);
            vec2 starF = fract(starUv) - 0.5;
            float rnd = hash21(starCell);
            if (rnd > 0.955) {
              vec2 jitter = vec2(hash21(starCell + 11.3), hash21(starCell + 27.1)) - 0.5;
              float d = length(starF - jitter * 0.55);
              float twinkle = 0.65 + 0.35 * sin(t * (1.8 + rnd * 4.5) + rnd * 62.8);
              float star = smoothstep(0.14, 0.015, d) * smoothstep(0.03, 0.22, rd.y) * twinkle;
              col += vec3(0.84, 0.91, 1.00) * star * 0.95 * mNight * normalVis;
            }
          }

          // 异界观海模式下的天空之眼（置于高空流云之前/之间，让云雾部分漫过眼球）
          col = blendSkyEye(col, rd, t, eyeAmt);

          // 高空流云纹理（平滑过渡至地平线；阴雨时云层更厚重且被红/紫/蓝三阳透射染亮；冬日大晴天云朵轻盈洁白；异界恢复标准高空紫云）
          if (withClouds && rd.y > 0.005) {
            float normalSnowCloud = mSnow * (1.0 - ow);
            float normalRainCloud = mRain * (1.0 - ow);
            vec2 cloudUv = rd.xz / (rd.y + 0.18) * 0.62;
            float c1 = flowingFog(cloudUv * 1.15, t * 0.28, vec2(0.24, 0.04));
            float c2 = fbm(cloudUv * 2.5 + vec2(t * 0.09, -t * 0.02));
            float cloudLowThresh = mix(0.30, 0.20, normalRainCloud) + 0.08 * normalSnowCloud;
            float cloudHighThresh = mix(0.78, 0.68, normalRainCloud) + 0.04 * normalSnowCloud;
            float cloudMask = smoothstep(cloudLowThresh, cloudHighThresh, c1 * 0.70 + c2 * 0.30);
            float cloudFade = smoothstep(0.005, 0.14, rd.y) * smoothstep(0.92, 0.22, rd.y);
            vec3 cloudDarkNormal =
              vec3(0.60, 0.74, 0.86) * mDay +
              vec3(0.72, 0.85, 0.95) * mSnow +
              vec3(0.32, 0.18, 0.27) * mDusk +
              vec3(0.045, 0.068, 0.13) * mNight +
              vec3(0.13, 0.13, 0.22) * mRain;
            vec3 cloudLitNormal =
              vec3(1.00, 0.99, 0.96) * daySunny +
              vec3(1.00, 0.66, 0.36) * mDusk +
              vec3(0.34, 0.44, 0.62) * mNight +
              vec3(0.66, 0.48, 0.86) * mRain;
            vec3 cloudDark = mix(cloudDarkNormal, vec3(0.42, 0.31, 0.58), ow);
            vec3 cloudLit = mix(cloudLitNormal, vec3(0.92, 0.82, 1.00), ow);
            float sunCloudLit = pow(sunAmt, 4.0) * 0.50 * singleSunVis + rainSunScatter * 0.58 * rainSunVis;
            vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.26, 0.76, c2 + sunCloudLit + eyeAmt * 0.22));
            float normalCloudStr = 0.52 * mDay + 0.36 * mSnow + 0.64 * mDusk + 0.46 * mNight + 0.72 * mRain;
            float owCloudStr = mix(0.58, 0.46, eyeAmt);
            float cloudStrength = mix(normalCloudStr, owCloudStr, ow);
            col = mix(col, cloudCol, cloudMask * cloudFade * cloudStrength);
          }

          return col;
        }

        // 阴雨海面雨幕计算（每列独立随机下落速度 + 每次落入海面的落点高度随机截断，杜绝齐刷刷落底）
        float rainStreakLayer(vec2 uv, float aspect, float yaw, float t, float scaleX, float scaleY, float speed, float slant, float seed, float horizonY) {
          vec2 p = vec2((uv.x - 0.5) * aspect + yaw * 0.82, uv.y);
          p.x += (1.0 - p.y) * slant;
          float gx = p.x * scaleX + seed * 7.13;
          float colId = floor(gx);
          float fx = fract(gx);
          // 每一列拥有独立随机速度，错开下落节奏
          float colHash = hash21(vec2(colId, seed * 19.3));
          float colSpeed = speed * (0.76 + 0.48 * colHash);
          float gy = p.y * scaleY + t * colSpeed + colHash * 13.7;
          float rowId = floor(gy);
          float fy = fract(gy);
          vec2 id = vec2(colId, rowId);
          float rnd = hash21(id + vec2(seed * 13.7, seed * 29.3));
          if (rnd < 0.67) return 0.0;
          // 每一滴雨在海面区域（0.03 ~ horizonY-0.02）拥有独立的随机落水终点高度，落到此高度即入水消失
          float hitSeaY = 0.03 + hash21(id + vec2(31.7, 53.9)) * (horizonY - 0.05);
          if (uv.y < hitSeaY) return 0.0;
          float xOff = 0.16 + 0.68 * hash21(id + vec2(4.7, 9.2));
          float dx = abs(fx - xOff);
          float width = 0.030 + 0.022 * (1.0 - uv.y);
          float lineX = smoothstep(width, 0.0, dx);
          float lenVar = 0.24 + 0.28 * fract(rnd * 17.3);
          float dropY = smoothstep(0.03, 0.16, fy) * smoothstep(0.32 + lenVar, 0.16, fy);
          // 接近各自随机海面落点时的入水微亮水花感与自然消隐
          float splashBoost = 1.0 + exp(-pow((uv.y - hitSeaY) / 0.014, 2.0)) * 0.65;
          return lineX * dropY * (0.45 + 0.55 * fract(rnd * 9.7)) * splashBoost;
        }

        // 海面随机雨滴落点水花与扩散涟漪（每一轮周期在网格内重新随机位置，且多尺度叠加打破网格规律感）
        float rainSeaSplashLayer(vec2 seaP, float t, float scale, float speed, float seed) {
          vec2 uv = seaP * scale + vec2(seed * 5.7, seed * 9.3);
          vec2 cell = floor(uv);
          vec2 f = fract(uv) - 0.5;
          float cellRnd = hash21(cell + seed * 11.1);
          float totalTime = t * speed * (0.78 + 0.44 * cellRnd) + cellRnd * 23.7;
          float cycle = floor(totalTime);
          float phase = fract(totalTime);
          // 每个周期（cycle）重新生成随机开关与随机落点偏移，让每次雨滴落点位置完全随机变化
          float dropActive = step(0.42, hash21(cell + vec2(cycle * 3.17, cycle * 7.43 + seed)));
          vec2 randOffset = (vec2(
            hash21(cell + vec2(cycle * 1.73 + 5.1, seed * 3.7)),
            hash21(cell + vec2(seed * 6.3, cycle * 2.39 + 8.9))
          ) - 0.5) * 0.58;
          float d = length(f - randOffset);
          float radius = phase * 0.42;
          float ring = exp(-pow((d - radius) / 0.036, 2.0)) * (1.0 - phase);
          // 雨滴刚击中海面瞬间（phase < 0.16）的中心白亮水花点
          float impact = smoothstep(0.075, 0.0, d) * smoothstep(0.16, 0.0, phase) * 1.45;
          return (ring + impact) * dropActive;
        }

        // 冰面飘落雪花层（柔焦圆润雪粒 + 随风轻摇慢舞）
        float snowFlakeLayer(vec2 uv, float aspect, float yaw, float t, float gridScale, float fallSpeed, float swayAmp, float seed) {
          vec2 p = vec2((uv.x - 0.5) * aspect + yaw * 0.78, uv.y);
          p.y += t * fallSpeed;
          p.x += sin(p.y * 2.4 + t * 0.85 + seed * 4.1) * swayAmp;
          vec2 st = p * gridScale + vec2(seed * 11.7, seed * 23.3);
          vec2 id = floor(st);
          vec2 f = fract(st) - 0.5;
          float rnd = hash21(id + vec2(seed * 5.3, seed * 17.9));
          if (rnd < 0.42) return 0.0;
          vec2 jitter = (vec2(hash21(id + 3.1), hash21(id + 8.7)) - 0.5) * 0.52;
          jitter.x += sin(t * (1.2 + rnd * 1.6) + rnd * 31.4) * 0.11;
          float d = length(f - jitter);
          float r = 0.040 + 0.045 * fract(rnd * 7.3);
          float core = smoothstep(r, r * 0.15, d);
          float halo = smoothstep(r * 1.9, r * 0.3, d) * 0.35;
          return (core + halo) * (0.55 + 0.45 * fract(rnd * 13.1));
        }

        void main() {
          vec2 uv = gl_FragCoord.xy / uRes.xy;
          float aspect = uRes.x / max(uRes.y, 1.0);
          float t = uTime;
          float ow = clamp(uOtherworld, 0.0, 1.0);
          float eyeAmt = clamp(uEye, 0.0, 1.0) * ow;
          float rawSnow = max(uSnow, 0.0);
          float totalMood = max(uMood.x + uMood.y + uMood.z + uMood.w + rawSnow, 0.001);
          vec4 mood = uMood / totalMood;
          float mSnow = rawSnow / totalMood;
          float mDay = mood.x;
          float mDusk = mood.y;
          float mNight = mood.z;
          float mRain = mood.w;
          float daySunny = mDay + mSnow;

          // 异界海洋永远保持翻涌流动与幽邃光效，不受常规世界冬日冰封（mSnow）冻结影响
          float iceFreeze = mSnow * (1.0 - ow);

          // 地平线位于屏幕上方约 61%（距离顶部约 39%）
          float horizonY = 0.61;
          vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - horizonY);

          // 轻微相机呼吸感（冰封海面时呼吸平稳清澈；异界保持正常海浪呼吸与向前航行流动）+ 左右环视偏航旋转
          float camBob = sin(t * 0.45) * 0.07 * (1.0 - 0.65 * iceFreeze);
          vec3 ro = vec3(0.0, 3.65 + camBob, t * 0.38 * (1.0 - iceFreeze));
          vec3 rd = normalize(vec3(p.x, p.y - 0.035, 1.48));
          float cy = cos(uYaw);
          float sy = sin(uYaw);
          rd.xz = mat2(cy, sy, -sy, cy) * rd.xz;

          // 天体方向随时辰自然变化：晴昼/冬晴高阳 / 黄昏低落日 / 静夜清月 / 阴雨红·紫·蓝三阳并列
          vec3 sunDirDay = normalize(vec3(0.36, 0.34, 1.0));
          vec3 sunDirDusk = normalize(vec3(0.20, 0.095, 1.0));
          vec3 sunDirNight = normalize(vec3(-0.28, 0.29, 1.0));
          vec3 sunDirRed = normalize(vec3(-0.34, 0.22, 1.0));
          vec3 sunDirPurple = normalize(vec3(0.0, 0.24, 1.0));
          vec3 sunDirBlue = normalize(vec3(0.34, 0.22, 1.0));
          vec3 sunDir = normalize(
            sunDirDay * daySunny +
            sunDirDusk * mDusk +
            sunDirNight * mNight +
            sunDirPurple * mRain
          );

          vec3 col;
          float seaDist = 220.0;
          if (rd.y >= 0.0) {
            col = evalSky(rd, sunDir, sunDirRed, sunDirBlue, sunDirPurple, t, ow, eyeAmt, mood, mSnow, true);
          } else {
            vec3 horizonSkyCol = evalSky(normalize(vec3(rd.x, 0.0, rd.z)), sunDir, sunDirRed, sunDirBlue, sunDirPurple, t, ow, eyeAmt * 0.4, mood, mSnow, false);
            // 冰封模式下海面凝固为平坦冰原（异界海洋始终保持动态海浪起伏）
            float flatIceDist = min(220.0, -ro.y / min(rd.y, -0.0006));
            float waveDist = flatIceDist;
            if (iceFreeze < 0.985) {
              waveDist = traceSea(ro, rd, t);
            }
            float dist = mix(waveDist, flatIceDist, iceFreeze);
            seaDist = dist;
            vec3 hitPos = ro + rd * dist;
            vec2 seaP = hitPos.xz * 0.48;
            float seaT = t * 0.88 * (1.0 - iceFreeze);

            // 按距离自适应采样步长与高频衰减，消除远景摩尔纹
            float distFade = exp(-dist * 0.017);
            float eps = max(0.032, dist * 0.0038);

            float iceWaveAmp = 1.0 - 0.86 * iceFreeze;
            float hC = 0.0, hX = 0.0, hZ = 0.0;
            if (iceFreeze > 0.985) {
              // 完整冰封态：跳过逐像素海浪求交，只用低频浪高维持冰面微弱起伏
              hC = seaHeightCoarse(seaP, seaT) * iceWaveAmp;
              hX = seaHeightCoarse(seaP + vec2(eps, 0.0), seaT) * iceWaveAmp;
              hZ = seaHeightCoarse(seaP + vec2(0.0, eps), seaT) * iceWaveAmp;
            } else {
              hC = seaHeightDetailed(seaP, seaT, distFade) * iceWaveAmp;
              hX = seaHeightDetailed(seaP + vec2(eps, 0.0), seaT, distFade) * iceWaveAmp;
              hZ = seaHeightDetailed(seaP + vec2(0.0, eps), seaT, distFade) * iceWaveAmp;
            }

            vec3 nrm = normalize(vec3((hC - hX) * 0.90, eps * 1.38, (hC - hZ) * 0.90));
            nrm = normalize(mix(vec3(0.0, 1.0, 0.0), nrm, smoothstep(190.0, 14.0, dist)));

            vec3 V = -rd;
            float NdotV = clamp(dot(nrm, V), 0.0, 0.999);
            // Schlick 菲涅尔反射
            float fresnel = 0.025 + 0.975 * pow(max(1.0 - NdotV, 0.0001), 4.4);

            // 反射天空（含天空之眼亮紫柔光倒影与三阳倒影；海面反射免去高空流云采样大幅提速）
            vec3 reflDir = reflect(rd, nrm);
            reflDir.y = max(reflDir.y, 0.012);
            vec3 reflCol = evalSky(reflDir, sunDir, sunDirRed, sunDirBlue, sunDirPurple, t, ow, eyeAmt, mood, mSnow, false);

            // 水体色：白昼碧蓝通透 / 冬晴晶莹冰封冰原 / 黄昏深靛琥珀 / 静夜玄青深海 / 阴雨幽靛暗紫海；异界保持幽邃深紫海洋
            float sunVisSea = 1.0 - ow;
            vec3 deepNormal =
              vec3(0.015, 0.145, 0.255) * mDay +
              vec3(0.42, 0.69, 0.88) * mSnow +
              vec3(0.105, 0.018, 0.026) * mDusk +
              vec3(0.008, 0.022, 0.056) * mNight +
              vec3(0.032, 0.042, 0.095) * mRain;
            vec3 shallowNormal =
              vec3(0.055, 0.42, 0.54) * mDay +
              vec3(0.76, 0.91, 0.99) * mSnow +
              vec3(0.50, 0.12, 0.10) * mDusk +
              vec3(0.035, 0.095, 0.165) * mNight +
              vec3(0.14, 0.12, 0.26) * mRain;
            vec3 deepWater = mix(deepNormal, vec3(0.095, 0.038, 0.175), ow);
            vec3 shallowTint = mix(shallowNormal, vec3(0.27, 0.12, 0.44), ow);
            float crestFactor = smoothstep(0.38, 1.32, hC);
            float sssBase = clamp(dot(V, -sunDir + nrm * 0.45), 0.0001, 1.0);
            float sssScale = 0.85 * mDay + 0.72 * mSnow + 0.74 * mDusk + 0.28 * mNight + 0.52 * mRain;
            float sss = pow(sssBase, 3.0) * crestFactor * sssScale * sunVisSea;
            vec3 waterBody = mix(deepWater, shallowTint, clamp(crestFactor * 0.62 + sss + iceFreeze * 0.36, 0.0, 1.0));

            // 混合水体与天空反射
            float reflWeight = mix(0.88 * mDay + 0.68 * mSnow + 0.92 * mDusk + 0.84 * mNight + 0.90 * mRain, 0.74, ow);
            vec3 reflTintNormal =
              vec3(0.98, 1.00, 1.02) * mDay +
              vec3(0.92, 0.98, 1.04) * mSnow +
              vec3(1.04, 0.62, 0.50) * mDusk +
              vec3(0.86, 0.94, 1.08) * mNight +
              vec3(0.94, 0.88, 1.04) * mRain;
            vec3 reflTint = mix(reflTintNormal, vec3(0.86, 0.72, 1.00), ow);
            vec3 seaCol = mix(waterBody, reflCol * reflTint, clamp(fresnel * reflWeight, 0.0, 0.92));

            // 冰封海面专属：冰层纹理、细长冰裂纹、覆雪斑块、阳光钻石冰晶闪点
            float iceVis = mSnow * sunVisSea;
            if (iceVis > 0.005) {
              vec2 iceUv = hitPos.xz * 0.34;
              float frostPatch = fbm(iceUv * 1.45 + vec2(2.1, -1.7));
              float frostFine = vnoise(iceUv * 6.8 + vec2(-3.4, 5.1));
              // 冰面积雪覆霜斑块
              float snowPatchMask = smoothstep(0.42, 0.74, frostPatch * 0.72 + frostFine * 0.28) * smoothstep(130.0, 8.0, dist);
              vec3 snowSurfaceCol = mix(vec3(0.82, 0.92, 0.99), vec3(0.98, 0.995, 1.00), frostFine);
              seaCol = mix(seaCol, snowSurfaceCol, snowPatchMask * 0.64 * iceVis);

              // 冰层裂隙纹理（双频绝对值脊线，模拟清透冰面交错冰纹）
              float cN1 = abs(fbm(iceUv * 2.6 + vec2(1.3, 4.7)) - 0.50);
              float cN2 = abs(fbm(iceUv * 5.4 + vec2(-6.2, 2.9)) - 0.48);
              float crackLine = (smoothstep(0.032, 0.003, cN1) * 0.75 + smoothstep(0.024, 0.002, cN2) * 0.55) * smoothstep(85.0, 5.0, dist);
              seaCol = mix(seaCol, vec3(0.95, 0.99, 1.00), clamp(crackLine * 0.72 * iceVis, 0.0, 0.85));

              // 冰晶在晴朗阳光下的细碎闪烁
              vec2 glintUv = iceUv * 26.0;
              vec2 glintCell = floor(glintUv);
              vec2 glintF = fract(glintUv) - 0.5;
              float glintRnd = hash21(glintCell);
              if (glintRnd > 0.91 && dist < 65.0) {
                float glintPulse = pow(max(0.0, sin(t * (2.2 + glintRnd * 3.0) + glintRnd * 40.0)), 6.0);
                // 每个闪烁格内部再裁成一个小方块，避免白色方块占满整个格子。
                float glintShape = smoothstep(0.24, 0.18, abs(glintF.x)) * smoothstep(0.24, 0.18, abs(glintF.y));
                seaCol += vec3(1.00, 0.99, 0.94) * glintPulse * glintShape * smoothstep(65.0, 6.0, dist) * 0.65 * iceVis;
              }

              // 圣诞树插入冰面的基座积雪环、冰面反光倒影与右侧太阳向左后方投射的长影
              if (uTreeReady > 0.5) {
                vec2 treePosXZ = vec2(-4.4, ro.z + 11.8);
                float treeH = 5.4;
                float treeW = treeH * 0.5768;
                float trunkCenterU = 0.465;
                float embedY = -0.14;
                vec2 relXZ = hitPos.xz - treePosXZ;

                // 1) 右侧太阳（sunDirDay = normalize(0.36, 0.34, 1.0)）投射在冰面左后方的柔和树影
                vec2 shadowDir = normalize(vec2(-0.36, -1.0));
                vec2 shadowOrtho = vec2(-shadowDir.y, shadowDir.x);
                float sAlong = dot(relXZ, shadowDir);
                float sAcross = dot(relXZ, shadowOrtho);
                if (sAlong > -0.15 && sAlong < 7.2) {
                  float shV = clamp((sAlong + 0.1) / 6.2, 0.0, 1.0);
                  float halfW = mix(0.18, 1.45, smoothstep(0.0, 0.22, shV)) * (1.0 - 0.78 * smoothstep(0.22, 1.0, shV));
                  float shadowMask = smoothstep(halfW + 0.35, max(0.02, halfW - 0.18), abs(sAcross))
                    * smoothstep(-0.15, 0.25, sAlong)
                    * smoothstep(6.8, 0.6, sAlong);
                  seaCol = mix(seaCol, vec3(0.32, 0.54, 0.74), shadowMask * 0.36 * iceVis);
                }

                // 2) 冰面垂直镜面模糊倒影（沿着树干下方的冰面展开）
                if (hitPos.z < treePosXZ.y + 0.15 && hitPos.z > treePosXZ.y - 10.5) {
                  float reflV = ( (treePosXZ.y - hitPos.z) * 0.72 - embedY ) / treeH;
                  float reflWobble = (vnoise(iceUv * 12.0 + vec2(0.0, t * 0.15)) - 0.5) * 0.035;
                  float reflU = relXZ.x / treeW + trunkCenterU + reflWobble;
                  if (reflU > 0.01 && reflU < 0.99 && reflV > 0.01 && reflV < 0.99) {
                    vec4 rSample = texture2D(uTreeTex, vec2(reflU, reflV));
                    float rFade = smoothstep(0.95, 0.05, reflV) * (1.0 - snowPatchMask * 0.55);
                    vec3 rCol = mix(rSample.rgb * vec3(0.76, 0.90, 1.04), seaCol, 0.38);
                    seaCol = mix(seaCol, rCol, rSample.a * rFade * 0.38 * iceVis);
                  }
                }

                // 3) 树干插入冰面处的破冰霜圈与隆起积雪堆
                float dBase = length(relXZ * vec2(1.0, 1.45));
                float snowMound = smoothstep(0.75, 0.14, dBase);
                float iceRim = exp(-pow((dBase - 0.38) / 0.14, 2.0));
                float holeAO = smoothstep(0.30, 0.05, dBase);
                seaCol = mix(seaCol, vec3(0.94, 0.98, 1.00), clamp((snowMound * 0.65 + iceRim * 0.35) * iceVis, 0.0, 0.88));
                seaCol = mix(seaCol, vec3(0.24, 0.38, 0.52), holeAO * 0.42 * iceVis);
              }
            }

            // 天空之眼在中轴波面上洒下的亮紫色柔光倒影带
            if (eyeAmt > 0.002) {
              vec3 eyeLightDir = normalize(vec3(0.0, 0.24, 1.0));
              vec3 He = normalize(eyeLightDir + V);
              float NdotHe = max(dot(nrm, He), 0.0001);
              float eyeGlint = pow(NdotHe, 26.0) * 0.34 + pow(NdotHe, 140.0) * 0.95 * distFade;
              seaCol += vec3(0.84, 0.56, 1.00) * eyeGlint * eyeAmt;
            }

            // 天体碎波面高光（晴昼/冰面耀金碎光 / 黄昏熔金波道 / 静夜冷银月影 / 阴雨红·紫·蓝三道波光；异界完全移除）
            float singleSeaSpecVis = (daySunny + mDusk + mNight) * sunVisSea;
            if (singleSeaSpecVis > 0.001) {
              vec3 H = normalize(sunDir + V);
              float NdotH = max(dot(nrm, H), 0.0001);
              float specBroad = pow(NdotH, 28.0) * (0.34 * mDay + 0.42 * mSnow + 0.46 * mDusk + 0.22 * mNight);
              float specSharp = pow(NdotH, 220.0) * (1.75 * mDay + 1.55 * mSnow + 2.05 * mDusk + 1.25 * mNight) * distFade;
              vec3 specTint =
                vec3(1.00, 0.97, 0.88) * daySunny +
                vec3(1.00, 0.42, 0.30) * mDusk +
                vec3(0.76, 0.88, 1.00) * mNight;
              seaCol += specTint * (specBroad + specSharp) * sunVisSea;
            }
            float rainSeaVis = mRain * sunVisSea;
            if (rainSeaVis > 0.001) {
              vec3 HRed = normalize(sunDirRed + V);
              vec3 HPurple = normalize(sunDirPurple + V);
              vec3 HBlue = normalize(sunDirBlue + V);
              float nhRed = max(dot(nrm, HRed), 0.0001);
              float nhPurple = max(dot(nrm, HPurple), 0.0001);
              float nhBlue = max(dot(nrm, HBlue), 0.0001);
              vec3 specRed = vec3(1.00, 0.16, 0.19) * (pow(nhRed, 28.0) * 0.36 + pow(nhRed, 190.0) * 1.45 * distFade);
              vec3 specPurple = vec3(0.86, 0.48, 1.00) * (pow(nhPurple, 24.0) * 0.46 + pow(nhPurple, 175.0) * 1.75 * distFade);
              vec3 specBlue = vec3(0.12, 0.44, 1.00) * (pow(nhBlue, 28.0) * 0.36 + pow(nhBlue, 190.0) * 1.45 * distFade);
              seaCol += (specRed + specPurple + specBlue) * rainSeaVis;

              // 雨点随机落入海面的细密水花与双层错位涟漪闪光（每轮周期随机变换落点坐标）
              float rippleFade = smoothstep(64.0, 4.5, dist);
              if (rippleFade > 0.01) {
                float splashA = rainSeaSplashLayer(seaP, t, 5.8, 1.55, 1.3);
                float splashB = rainSeaSplashLayer(SEA_ROT * seaP, t, 8.4, 1.95, 4.7);
                float splashTotal = (splashA * 0.65 + splashB * 0.55) * rippleFade;
                seaCol += vec3(0.84, 0.78, 0.99) * splashTotal * 0.44 * rainSeaVis;
              }
            }

            // 浪峰白沫蕾丝与风吹泡沫条带 / 冰面霜脊（远景自动跳过采样）
            float foamFade = smoothstep(95.0, 6.5, dist);
            if (foamFade > 0.01) {
              float foamNoise = fbm(seaP * 2.9 + vec2(t * 0.18 * (1.0 - iceFreeze), -t * 0.10 * (1.0 - iceFreeze)));
              float foamFine = vnoise(seaP * 11.0 + vec2(-t * 0.28 * (1.0 - iceFreeze), t * 0.16 * (1.0 - iceFreeze)));
              float slope = 1.0 - clamp(nrm.y, 0.0, 1.0);
              float crestFoam = smoothstep(0.84 - 0.45 * iceFreeze, 1.38 - 0.45 * iceFreeze, hC + foamNoise * 0.46 + slope * 0.45) * (0.42 + 0.58 * foamFine);
              float streakNoise = fbm(vec2(seaP.x * 0.52 + foamNoise * 0.72, seaP.y * 2.2 - t * 0.20 * (1.0 - iceFreeze)));
              float windStreaks = smoothstep(0.62, 0.85, streakNoise) * smoothstep(0.48 - 0.35 * iceFreeze, 1.08 - 0.35 * iceFreeze, hC) * 0.42;
              float foamMask = clamp((crestFoam * 0.68 + windStreaks) * foamFade, 0.0, 0.82);
              vec3 foamDarkNormal =
                vec3(0.68, 0.84, 0.90) * mDay +
                vec3(0.82, 0.92, 0.98) * mSnow +
                vec3(0.56, 0.30, 0.30) * mDusk +
                vec3(0.16, 0.24, 0.36) * mNight +
                vec3(0.36, 0.34, 0.52) * mRain;
              vec3 foamBrightNormal =
                vec3(0.97, 0.99, 1.00) * daySunny +
                vec3(0.98, 0.66, 0.57) * mDusk +
                vec3(0.46, 0.58, 0.76) * mNight +
                vec3(0.76, 0.72, 0.92) * mRain;
              vec3 foamDark = mix(foamDarkNormal, vec3(0.66, 0.52, 0.84), ow);
              vec3 foamBright = mix(foamBrightNormal, vec3(0.89, 0.81, 0.98), ow);
              vec3 foamCol = mix(foamDark, foamBright, 0.5 + 0.5 * clamp(nrm.y, 0.0, 1.0));
              seaCol = mix(seaCol, foamCol, foamMask);
            }

            // 远景大气雾化直接融入地平线精确天色，实现无缝海天交融
            float aerialFog = 1.0 - exp(-pow(max(dist * 0.0175, 0.0001), 1.35));
            float horizonSoft = smoothstep(-0.024, 0.0, rd.y);
            col = mix(seaCol, horizonSkyCol, clamp(max(aerialFog, horizonSoft), 0.0, 1.0));
          }

          // ---------- 冬晴冰封模式：视角左侧插在冰面上的手绘圣诞树（3D 世界空间立牌，与冰面及镜头环视完全同步） ----------
          float treeVis = mSnow * (1.0 - ow) * uTreeReady;
          if (treeVis > 0.005 && rd.z > 0.05) {
            vec3 treeBase = vec3(-4.4, 0.0, ro.z + 11.8);
            float tTree = (treeBase.z - ro.z) / rd.z;
            if (tTree > 0.5 && (rd.y >= 0.0 || tTree < seaDist + 0.25)) {
              vec3 hitT = ro + rd * tTree;
              if (hitT.y >= -0.02) {
                float treeH = 5.4;
                float treeW = treeH * 0.5768;
                float trunkCenterU = 0.465;
                float embedY = -0.14;
                float v = (hitT.y - embedY) / treeH;
                // 树梢随微风极轻微自然摇曳，底部插在冰面纹丝不动
                float windSway = sin(t * 1.15) * 0.009 * smoothstep(0.15, 0.95, clamp(v, 0.0, 1.0));
                float u = (hitT.x - treeBase.x) / treeW + trunkCenterU + windSway;
                if (u > 0.002 && u < 0.998 && v > 0.002 && v < 0.998) {
                  vec4 texCol = texture2D(uTreeTex, vec2(u, v));
                  if (texCol.a > 0.015) {
                    vec3 treeRgb = texCol.rgb;
                    // 右侧太阳暖光迎面勾边，左侧背光微染冰蓝环境光
                    float sunRim = smoothstep(0.36, 0.88, u) * smoothstep(0.08, 0.95, v);
                    treeRgb *= mix(vec3(0.92, 0.96, 1.03), vec3(1.08, 1.05, 0.98), sunRim);
                    // 树干底部插入冰面处的积雪挂霜与环境遮蔽衔接
                    float snowBlend = smoothstep(0.065, 0.0, hitT.y);
                    treeRgb = mix(treeRgb, vec3(0.90, 0.96, 1.00), snowBlend * 0.62);
                    // 适度融入环境冰原大气透视
                    vec3 horizonAtTree = evalSky(normalize(vec3(rd.x, 0.0, rd.z)), sunDir, sunDirRed, sunDirBlue, sunDirPurple, t, ow, 0.0, mood, mSnow, false);
                    treeRgb = mix(treeRgb, horizonAtTree, 0.08);
                    col = mix(col, treeRgb, texCol.a * treeVis);
                  }
                }
              }
            }
          }

          // ---------- 多层流动迷雾系统（白昼/冬晴暖白轻雾 / 黄昏金橘霞雾 / 静夜幽蓝夜岚 / 阴雨灰紫雨雾 / 异界浅紫流雾） ----------
          // 1) 高空厚重流雾层（自左向右持续漫流；冬日大晴天雾气更清透）
          float highBand = smoothstep(0.38, 0.70, uv.y) * smoothstep(1.06, 0.72, uv.y);
          if (highBand > 0.005) {
            vec2 fogUvHigh = vec2((uv.x * aspect + sin(uYaw) * 0.65) * 1.15, uv.y * 2.1);
            float fogHigh = flowingFog(fogUvHigh, t * 0.22, vec2(-0.22, 0.03));
            float highAlpha = smoothstep(0.28, 0.78, fogHigh) * highBand * mix(0.34 * mDay + 0.18 * mSnow + 0.44 * mDusk + 0.36 * mNight + 0.48 * mRain, 0.46, ow);
            vec3 highFogNormal =
              vec3(0.94, 0.97, 1.00) * daySunny +
              vec3(0.95, 0.64, 0.44) * mDusk +
              vec3(0.14, 0.21, 0.34) * mNight +
              vec3(0.38, 0.35, 0.52) * mRain;
            vec3 highFogCol = mix(highFogNormal, vec3(0.88, 0.80, 0.97), ow);
            col = mix(col, highFogCol, highAlpha);
          }

          // 2) 海平线主迷雾墙（双层交错翻涌）
          float horizBand = exp(-pow((uv.y - (horizonY - 0.015)) / 0.165, 2.0));
          if (horizBand > 0.008) {
            vec2 fogUvHoriz = vec2((uv.x * aspect + sin(uYaw) * 0.95) * 1.60, (uv.y - horizonY) * 4.0);
            float fogHorizA = flowingFog(fogUvHoriz, t * 0.32, vec2(-0.30, -0.02));
            #if MOBILE_GPU
            float fogHorizB = fbm(fogUvHoriz * 1.65 + vec2(3.4 + t * 0.18, -1.9 + t * 0.03));
            #else
            float fogHorizB = flowingFog(fogUvHoriz * 1.65 + vec2(3.4, -1.9), t * 0.40, vec2(0.18, 0.03));
            #endif
            float horizDensity = fogHorizA * 0.64 + fogHorizB * 0.36;
            float horizAlpha = smoothstep(0.22, 0.74, horizDensity) * horizBand * mix(0.62 * mDay + 0.34 * mSnow + 0.76 * mDusk + 0.72 * mNight + 0.76 * mRain, 0.82, ow);
            vec3 horizFogANormal =
              vec3(0.80, 0.91, 0.97) * daySunny +
              vec3(0.88, 0.50, 0.34) * mDusk +
              vec3(0.10, 0.16, 0.28) * mNight +
              vec3(0.28, 0.26, 0.40) * mRain;
            vec3 horizFogBNormal =
              vec3(0.98, 0.99, 1.00) * daySunny +
              vec3(1.00, 0.76, 0.48) * mDusk +
              vec3(0.24, 0.34, 0.50) * mNight +
              vec3(0.56, 0.48, 0.72) * mRain;
            vec3 horizFogA = mix(horizFogANormal, vec3(0.75, 0.64, 0.90), ow);
            vec3 horizFogB = mix(horizFogBNormal, vec3(0.93, 0.86, 0.99), ow);
            vec3 horizFogCol = mix(horizFogA, horizFogB, smoothstep(0.32, 0.76, fogHorizB));
            col = mix(col, horizFogCol, horizAlpha);
          }

          // 3) 海面掠波低空平流雾带（丝缕状贴水滑行，流动方向清晰可见）
          float lowBand = smoothstep(0.0, 0.30, uv.y) * smoothstep(0.68, 0.26, uv.y);
          if (lowBand > 0.005) {
            vec2 fogUvLow = vec2((uv.x * aspect + sin(uYaw) * 1.25) * 2.05, uv.y * 3.0);
            float fogLow = flowingFog(fogUvLow + vec2(0.0, 2.5), t * 0.44, vec2(-0.42, 0.045));
            float fogWisp = fbm(fogUvLow * 2.7 + vec2(-t * 0.28, t * 0.06));
            float lowAlpha = smoothstep(0.36, 0.78, fogLow * 0.68 + fogWisp * 0.32) * lowBand * mix(0.32 * mDay + 0.18 * mSnow + 0.42 * mDusk + 0.40 * mNight + 0.44 * mRain, 0.44, ow);
            vec3 lowFogANormal =
              vec3(0.78, 0.90, 0.96) * daySunny +
              vec3(0.76, 0.44, 0.38) * mDusk +
              vec3(0.09, 0.15, 0.27) * mNight +
              vec3(0.24, 0.23, 0.36) * mRain;
            vec3 lowFogBNormal =
              vec3(0.96, 0.98, 1.00) * daySunny +
              vec3(0.98, 0.72, 0.46) * mDusk +
              vec3(0.22, 0.32, 0.48) * mNight +
              vec3(0.50, 0.44, 0.68) * mRain;
            vec3 lowFogA = mix(lowFogANormal, vec3(0.78, 0.67, 0.93), ow);
            vec3 lowFogB = mix(lowFogBNormal, vec3(0.92, 0.85, 0.99), ow);
            vec3 lowFogCol = mix(lowFogA, lowFogB, smoothstep(0.35, 0.82, fogWisp));
            col = mix(col, lowFogCol, lowAlpha);
          }

          // 4) 前景近海流雾丝缕（桌面端保留，移动端已由低空雾带覆盖以省下整屏片元算力）
          #if !MOBILE_GPU
          float edgeWeight = 0.52 + 0.48 * smoothstep(0.15, 0.95, abs(uv.x - 0.5) * 2.0);
          float foreBand = smoothstep(0.56, 0.0, uv.y) * edgeWeight;
          if (foreBand > 0.005) {
            vec2 fogUvFore = vec2((uv.x * aspect + sin(uYaw) * 1.55) * 1.50, uv.y * 2.35);
            float fogFore = flowingFog(fogUvFore + vec2(7.1, 4.3), t * 0.54, vec2(-0.52, -0.03));
            float foreAlpha = smoothstep(0.42, 0.84, fogFore) * foreBand * mix(0.24 * mDay + 0.14 * mSnow + 0.32 * mDusk + 0.32 * mNight + 0.36 * mRain, 0.34, ow);
            vec3 foreFogNormal =
              vec3(0.76, 0.88, 0.94) * daySunny +
              vec3(0.68, 0.38, 0.36) * mDusk +
              vec3(0.08, 0.14, 0.24) * mNight +
              vec3(0.22, 0.20, 0.34) * mRain;
            vec3 foreFogCol = mix(foreFogNormal, vec3(0.76, 0.64, 0.92), ow);
            col = mix(col, foreFogCol, foreAlpha);
          }
          #endif

          // ---------- 5) 阴雨天气：海洋区域斜雨雨幕（在海洋空间内随机高度落水，映带红·紫·蓝三阳微光） ----------
          float rainVis = mRain * (1.0 - ow);
          if (rainVis > 0.005) {
            float rFar = rainStreakLayer(uv, aspect, sin(uYaw), t, 88.0, 5.2, 6.2, 0.13, 1.1, horizonY);
            float rMid = rainStreakLayer(uv, aspect, sin(uYaw), t, 54.0, 3.8, 8.0, 0.15, 2.7, horizonY);
            #if MOBILE_GPU
            float rNear = 0.0;
            #else
            float rNear = rainStreakLayer(uv, aspect, sin(uYaw), t, 30.0, 2.5, 10.2, 0.17, 4.3, horizonY);
            #endif
            // 越往海面（地平线及以下）雨势与溅落雨雾越清晰，高空云端渐隐
            float oceanFocus = smoothstep(0.95, 0.50, uv.y);
            float rainMask = (rFar * 0.38 + rMid * 0.58 + rNear * 0.75) * oceanFocus;
            // 雨丝被左红、中紫、右蓝三颗太阳微微染色
            float screenX = clamp((p.x / max(aspect * 0.5, 0.01)) * 0.5 + 0.5, 0.0, 1.0);
            vec3 rainTint = mix(
              vec3(1.00, 0.30, 0.34),
              vec3(0.30, 0.58, 1.00),
              screenX
            );
            rainTint = mix(rainTint, vec3(0.88, 0.76, 1.00), exp(-pow((screenX - 0.5) / 0.28, 2.0)));
            col += rainTint * rainMask * 0.46 * rainVis;
          }

          // ---------- 6) 冬晴冰封模式：冰面上空纷飞飘落的晶莹雪花 ----------
          float snowFallVis = mSnow * (1.0 - ow);
          if (snowFallVis > 0.005) {
            float sFar = snowFlakeLayer(uv, aspect, sin(uYaw), t, 26.0, 0.11, 0.025, 1.3);
            float sMid = snowFlakeLayer(uv, aspect, sin(uYaw), t, 16.0, 0.16, 0.042, 3.7);
            #if MOBILE_GPU
            float sNear = 0.0;
            #else
            float sNear = snowFlakeLayer(uv, aspect, sin(uYaw), t, 9.5, 0.22, 0.060, 6.1);
            #endif
            float snowFlakeMask = clamp(sFar * 0.45 + sMid * 0.75 + sNear * 0.95, 0.0, 1.0);
            col = mix(col, vec3(0.99, 0.995, 1.00), snowFlakeMask * 0.88 * snowFallVis);
          }

          // Moss Islands：旧版灰色海面的氛围反推——去色、抬灰、叠加缓慢流动的雾。
          float mossAmt = clamp(uMoss, 0.0, 1.0);
          if (mossAmt > 0.001) {
            float lum = dot(col, vec3(0.299, 0.587, 0.114));
            vec3 mossCol = vec3(lum * 0.90 + 0.035, lum * 0.94 + 0.040, lum * 0.92 + 0.045);
            float mistField = fbm(vec2(uv.x * aspect * 1.25 + t * 0.018, uv.y * 2.4 - t * 0.012));
            float mistMask = smoothstep(0.30, 0.82, mistField) * (0.28 + uv.y * 0.35);
            mossCol = mix(mossCol, vec3(0.70, 0.74, 0.75), clamp(mistMask, 0.0, 0.55));
            col = mix(col, mossCol, mossAmt);
          }

          // 电影级柔和暗角
          vec2 vigUv = uv * 2.0 - 1.0;
          float vig = 1.0 - dot(vigUv * vec2(0.56, 0.50), vigUv * vec2(0.56, 0.50));
          col *= mix(0.64, 1.03, clamp(vig, 0.0, 1.0));

          // 轻微抖动消除暗部色带
          float dither = (hash21(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
          col = clamp(col + dither, 0.0, 1.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `;

      function compileShader(context, type, source) {
        const shader = context.createShader(type);
        if (!shader) return null;
        context.shaderSource(shader, source);
        context.compileShader(shader);
        if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
          context.deleteShader(shader);
          return null;
        }
        return shader;
      }

      function setupWebGL() {
        const context = canvas.getContext('webgl', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'low-power',
          preserveDrawingBuffer: false
        }) || canvas.getContext('experimental-webgl');
        if (!context) return false;

        const vs = compileShader(context, context.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(context, context.FRAGMENT_SHADER, FRAG_SRC);
        if (!vs || !fs) {
          if (vs) context.deleteShader(vs);
          if (fs) context.deleteShader(fs);
          return false;
        }

        const program = context.createProgram();
        context.attachShader(program, vs);
        context.attachShader(program, fs);
        context.linkProgram(program);
        context.deleteShader(vs);
        context.deleteShader(fs);

        if (!context.getProgramParameter(program, context.LINK_STATUS)) {
          context.deleteProgram(program);
          return false;
        }

        const buf = context.createBuffer();
        context.bindBuffer(context.ARRAY_BUFFER, buf);
        context.bufferData(
          context.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          context.STATIC_DRAW
        );

        const aPos = context.getAttribLocation(program, 'aPos');
        context.useProgram(program);
        context.enableVertexAttribArray(aPos);
        context.vertexAttribPointer(aPos, 2, context.FLOAT, false, 0, 0);

        gl = context;
        document.body.classList.remove('ocean-2d-mode');
        glState = {
          program,
          uRes: context.getUniformLocation(program, 'uRes'),
          uTime: context.getUniformLocation(program, 'uTime'),
          uOtherworld: context.getUniformLocation(program, 'uOtherworld'),
          uEye: context.getUniformLocation(program, 'uEye'),
          uYaw: context.getUniformLocation(program, 'uYaw'),
          uMood: context.getUniformLocation(program, 'uMood'),
          uSnow: context.getUniformLocation(program, 'uSnow'),
          uMoss: context.getUniformLocation(program, 'uMoss'),
          uTreeTex: context.getUniformLocation(program, 'uTreeTex'),
          uTreeReady: context.getUniformLocation(program, 'uTreeReady')
        };
        treeGlTexture = null;
        uploadTreeTextureToGL();
        mode = 'webgl';
        return true;
      }

      // ---------- Canvas 2D 回退渲染（无 WebGL 环境时仍保持写实透视海浪与流雾） ----------
      function setupCanvas2D() {
        const context = canvas.getContext('2d');
        if (!context) return false;
        ctx2d = context;
        document.body.classList.add('ocean-2d-mode');
        fogPuffs = Array.from({ length: 22 }, (_, i) => {
          const band = i % 3;
          return {
            x: (i * 0.193) % 1.4 - 0.2,
            y: band === 0 ? 0.14 + (i % 5) * 0.045 : band === 1 ? 0.34 + (i % 4) * 0.04 : 0.48 + (i % 5) * 0.07,
            rx: 0.22 + (i % 5) * 0.075,
            ry: 0.055 + (i % 4) * 0.025,
            speed: (band === 0 ? 0.008 : band === 1 ? 0.015 : 0.022) * (0.75 + (i % 4) * 0.2),
            alpha: band === 1 ? 0.22 : 0.13,
            phase: i * 1.7
          };
        });
        mode = '2d';
        return true;
      }

      function render2D(elapsedSec, isOtherworld, eyeAmt, yawVal = 0, moodName = 'day') {
        const w = canvas.width;
        const h = canvas.height;
        const horizon = h * 0.39;
        const panPx = -Math.sin(yawVal) * w * 0.55;
        const isDusk = !isOtherworld && moodName === 'dusk';
        const isNight = !isOtherworld && moodName === 'night';
        const isRain = !isOtherworld && moodName === 'rain';
        const isSnow = !isOtherworld && moodName === 'snow';

        // 天空渐变
        const skyGrad = ctx2d.createLinearGradient(0, 0, 0, horizon + h * 0.08);
        if (isOtherworld) {
          skyGrad.addColorStop(0, '#8b72b4');
          skyGrad.addColorStop(0.55, '#b59bd8');
          skyGrad.addColorStop(1, '#d8c5ef');
        } else if (isRain) {
          skyGrad.addColorStop(0, '#1c1b30');
          skyGrad.addColorStop(0.55, '#373554');
          skyGrad.addColorStop(1, '#5d5575');
        } else if (isDusk) {
          skyGrad.addColorStop(0, '#36234d');
          skyGrad.addColorStop(0.55, '#c2614f');
          skyGrad.addColorStop(1, '#faa35c');
        } else if (isNight) {
          skyGrad.addColorStop(0, '#070c1b');
          skyGrad.addColorStop(0.55, '#0e172d');
          skyGrad.addColorStop(1, '#1d2d49');
        } else {
          skyGrad.addColorStop(0, '#3c8fdc');
          skyGrad.addColorStop(0.55, '#7cc2f0');
          skyGrad.addColorStop(1, '#d6eefc');
        }
        ctx2d.fillStyle = skyGrad;
        ctx2d.fillRect(0, 0, w, horizon + h * 0.08);

        // 天体微光（晴昼灿烂太阳 / 黄昏低落日 / 静夜清月 / 阴雨红·紫·蓝三阳；异界无太阳）
        if (!isOtherworld) {
          if (isRain) {
            const suns = [
              { x: w * 0.33 + panPx * 0.85, y: h * 0.22, r: w * 0.26, core: 'rgba(255, 32, 22, 0.98)', mid: 'rgba(255, 0, 8, 0.58)', out: 'rgba(255, 12, 20, 0)' },
              { x: w * 0.50 + panPx * 0.85, y: h * 0.20, r: w * 0.32, core: 'rgba(248, 220, 255, 0.94)', mid: 'rgba(190, 66, 255, 0.46)', out: 'rgba(190, 66, 255, 0)' },
              { x: w * 0.67 + panPx * 0.85, y: h * 0.22, r: w * 0.26, core: 'rgba(0, 96, 255, 0.98)', mid: 'rgba(0, 24, 255, 0.58)', out: 'rgba(8, 64, 255, 0)' }
            ];
            for (let s = 0; s < suns.length; s++) {
              const sc = suns[s];
              const sg = ctx2d.createRadialGradient(sc.x, sc.y, 3, sc.x, sc.y, sc.r);
              sg.addColorStop(0, sc.core);
              sg.addColorStop(0.12, sc.core);
              sg.addColorStop(0.45, sc.mid);
              sg.addColorStop(1, sc.out);
              ctx2d.fillStyle = sg;
              ctx2d.fillRect(0, 0, w, horizon + h * 0.12);
            }
          } else {
            const sunX = (isNight ? w * 0.34 : (isDusk ? w * 0.58 : w * 0.68)) + panPx * 0.85;
            const sunY = isDusk ? h * 0.32 : h * 0.16;
            const sunGrad = ctx2d.createRadialGradient(sunX, sunY, 4, sunX, sunY, w * 0.34);
            if (isDusk) {
              sunGrad.addColorStop(0, 'rgba(255, 224, 152, 0.78)');
              sunGrad.addColorStop(0.45, 'rgba(255, 132, 62, 0.32)');
              sunGrad.addColorStop(1, 'rgba(255, 132, 62, 0)');
            } else if (isNight) {
              sunGrad.addColorStop(0, 'rgba(234, 244, 255, 0.65)');
              sunGrad.addColorStop(0.42, 'rgba(142, 180, 238, 0.22)');
              sunGrad.addColorStop(1, 'rgba(142, 180, 238, 0)');
            } else {
              sunGrad.addColorStop(0, 'rgba(255, 252, 232, 0.72)');
              sunGrad.addColorStop(0.45, 'rgba(255, 240, 200, 0.24)');
              sunGrad.addColorStop(1, 'rgba(255, 240, 200, 0)');
            }
            ctx2d.fillStyle = sunGrad;
            ctx2d.fillRect(0, 0, w, horizon + h * 0.12);
          }
        }

        // 2D 回退：仅在异界观海模式下绘制柔焦亮紫天空之眼
        if (isOtherworld && eyeAmt > 0.01) {
          const ex = w * 0.5 + panPx * 0.9;
          const ey = h * 0.21;
          const ew = Math.min(w * 0.22, h * 0.34);
          const eh = ew * 0.42;
          ctx2d.save();
          ctx2d.globalAlpha = eyeAmt;
          if ('filter' in ctx2d) ctx2d.filter = 'blur(8px)';

          const bloom = ctx2d.createRadialGradient(ex, ey, ew * 0.08, ex, ey, ew * 1.75);
          bloom.addColorStop(0, 'rgba(224, 168, 255, 0.65)');
          bloom.addColorStop(0.42, 'rgba(176, 102, 255, 0.32)');
          bloom.addColorStop(1, 'rgba(176, 102, 255, 0)');
          ctx2d.fillStyle = bloom;
          ctx2d.beginPath();
          ctx2d.ellipse(ex, ey, ew * 1.75, eh * 2.1, 0, 0, Math.PI * 2);
          ctx2d.fill();

          // 柔焦杏仁眼廓
          ctx2d.beginPath();
          ctx2d.moveTo(ex - ew, ey);
          ctx2d.quadraticCurveTo(ex, ey - eh * 1.85, ex + ew, ey);
          ctx2d.quadraticCurveTo(ex, ey + eh * 1.85, ex - ew, ey);
          ctx2d.closePath();
          ctx2d.fillStyle = 'rgba(42, 18, 72, 0.58)';
          ctx2d.fill();

          const iris = ctx2d.createRadialGradient(ex, ey, eh * 0.18, ex, ey, eh * 0.92);
          iris.addColorStop(0, 'rgba(24, 8, 44, 0.9)');
          iris.addColorStop(0.36, 'rgba(232, 180, 255, 0.88)');
          iris.addColorStop(0.7, 'rgba(156, 74, 240, 0.72)');
          iris.addColorStop(1, 'rgba(54, 20, 96, 0)');
          ctx2d.fillStyle = iris;
          ctx2d.beginPath();
          ctx2d.arc(ex, ey, eh * 0.92, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
        }

        // 海洋底色（冬日冰封模式下为冻结冰面）
        const seaGrad = ctx2d.createLinearGradient(0, horizon, 0, h);
        if (isSnow) {
          seaGrad.addColorStop(0, '#e3f4ff');
          seaGrad.addColorStop(0.18, '#b8dff8');
          seaGrad.addColorStop(0.55, '#7dbbe6');
          seaGrad.addColorStop(1, '#4c88b8');
        } else if (isDusk) {
          seaGrad.addColorStop(0, '#963c3b');
          seaGrad.addColorStop(0.14, '#722529');
          seaGrad.addColorStop(0.48, '#43141b');
          seaGrad.addColorStop(1, '#1c070c');
        } else {
          seaGrad.addColorStop(0, isOtherworld ? '#8d6eb4' : '#8e9aa3');
          seaGrad.addColorStop(0.14, isOtherworld ? '#4f2a7c' : '#50606b');
          seaGrad.addColorStop(0.48, isOtherworld ? '#2c144e' : '#26343e');
          seaGrad.addColorStop(1, isOtherworld ? '#160829' : '#10181e');
        }
        ctx2d.fillStyle = seaGrad;
        ctx2d.fillRect(0, horizon, w, h - horizon);

        if (isSnow) {
          // 2D 回退：冻结冰面的冰裂纹与覆雪光泽
          ctx2d.save();
          ctx2d.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          for (let r = 0; r < 18; r++) {
            const depth = r / 17;
            const persp = depth * depth;
            const y = horizon + persp * (h - horizon);
            ctx2d.lineWidth = 0.6 + persp * 1.4;
            ctx2d.beginPath();
            ctx2d.moveTo(0, y);
            for (let s = 1; s <= 16; s++) {
              const x = (s / 16) * w;
              const offset = Math.sin(s * 1.9 + r * 2.3) * (2 + persp * 9);
              ctx2d.lineTo(x, y + offset);
            }
            ctx2d.stroke();
          }
          ctx2d.restore();

          // 2D 回退：视角左侧插在冰面上的圣诞树（与镜头视角同步）
          if (treeImageLoaded) {
            const aspect2d = w / Math.max(h, 1);
            const cy2d = Math.cos(yawVal);
            const sy2d = Math.sin(yawVal);
            const wx = -4.4;
            const wz = 11.8;
            const vx = cy2d * wx - sy2d * wz;
            const vz = sy2d * wx + cy2d * wz;
            if (vz > 1.5) {
              const focal = 1.48;
              const camH = 3.65;
              const treeHWorld = 5.4;
              const treeWWorld = treeHWorld * 0.5768;
              const baseX = (0.5 + (vx / vz) * (focal / aspect2d)) * w;
              const baseY = (1.0 - (0.61 + (-camH / vz) * focal + 0.035)) * h;
              const topY = (1.0 - (0.61 + ((treeHWorld - 0.14 - camH) / vz) * focal + 0.035)) * h;
              const drawH = Math.max(10, baseY - topY);
              const drawW = drawH * (treeWWorld / treeHWorld);
              const drawX = baseX - drawW * 0.465;
              const drawY = baseY - drawH * (1.0 - 0.14 / treeHWorld);

              ctx2d.save();
              // 右侧太阳向左后方投射的柔和冰面长影
              ctx2d.fillStyle = 'rgba(56, 102, 148, 0.24)';
              ctx2d.beginPath();
              ctx2d.ellipse(baseX - drawW * 0.28, baseY - drawH * 0.02, drawW * 0.42, drawH * 0.045, -0.18, 0, Math.PI * 2);
              ctx2d.fill();

              // 冰面柔和倒影
              ctx2d.save();
              ctx2d.globalAlpha = 0.26;
              ctx2d.translate(drawX, baseY * 2 - (drawY + drawH));
              ctx2d.scale(1, -0.68);
              ctx2d.drawImage(treeImage, 0, 0, drawW, drawH);
              ctx2d.restore();

              // 圣诞树本体
              ctx2d.drawImage(treeImage, drawX, drawY, drawW, drawH);

              // 树干插入冰面处的积雪环
              const snowGrad = ctx2d.createRadialGradient(baseX, baseY, 1, baseX, baseY, drawW * 0.16);
              snowGrad.addColorStop(0, 'rgba(242, 250, 255, 0.92)');
              snowGrad.addColorStop(0.6, 'rgba(218, 238, 252, 0.55)');
              snowGrad.addColorStop(1, 'rgba(218, 238, 252, 0)');
              ctx2d.fillStyle = snowGrad;
              ctx2d.beginPath();
              ctx2d.ellipse(baseX, baseY, drawW * 0.16, drawH * 0.024, 0, 0, Math.PI * 2);
              ctx2d.fill();
              ctx2d.restore();
            }
          }
        } else {
          // 透视分层波浪与碎光
          const rows = 30;
          for (let r = 0; r < rows; r++) {
            const depth = r / (rows - 1);
            const persp = depth * depth;
            const baseY = horizon + persp * (h - horizon);
            const amp = (1.2 + persp * 11.5);
            const freq = 0.008 / (0.28 + persp * 1.4);
            const speed = elapsedSec * (0.45 + persp * 1.35);

            ctx2d.beginPath();
            ctx2d.moveTo(0, h);
            const steps = 36;
            for (let s = 0; s <= steps; s++) {
              const x = (s / steps) * w;
              const y = baseY
                + Math.sin(x * freq + speed + r * 1.3) * amp
                + Math.sin(x * freq * 2.1 - speed * 0.7 + r * 2.1) * amp * 0.45;
              ctx2d.lineTo(x, y);
            }
            ctx2d.lineTo(w, h);
            ctx2d.closePath();

            const shadeR = isOtherworld ? Math.round(112 - persp * 82) : (isDusk ? Math.round(164 - persp * 124) : Math.round(118 - persp * 94));
            const shadeG = isOtherworld ? Math.round(76 - persp * 64) : (isDusk ? Math.round(50 - persp * 36) : Math.round(130 - persp * 96));
            const shadeB = isOtherworld ? Math.round(158 - persp * 108) : (isDusk ? Math.round(48 - persp * 34) : Math.round(138 - persp * 95));
            ctx2d.fillStyle = `rgba(${shadeR}, ${shadeG}, ${shadeB}, ${0.38 + persp * 0.48})`;
            ctx2d.fill();

            // 波峰微亮反光
            ctx2d.strokeStyle = isOtherworld
              ? `rgba(222, 196, 252, ${(0.07 + persp * 0.15).toFixed(3)})`
              : `rgba(214, 226, 234, ${(0.06 + persp * 0.14).toFixed(3)})`;
            ctx2d.lineWidth = 0.8 + persp * 1.4;
            ctx2d.stroke();
          }
        }

        // 流动迷雾团（持续向右平流并无缝循环）
        for (let i = 0; i < fogPuffs.length; i++) {
          const puff = fogPuffs[i];
          const px = ((puff.x + elapsedSec * puff.speed) % 1.5 - 0.25) * w;
          const py = (puff.y + Math.sin(elapsedSec * 0.22 + puff.phase) * 0.015) * h;
          const rx = puff.rx * w;
          const ry = puff.ry * h;

          ctx2d.save();
          ctx2d.translate(px, py);
          ctx2d.scale(1, ry / Math.max(rx, 1));
          const fg = ctx2d.createRadialGradient(0, 0, 0, 0, 0, rx);
          fg.addColorStop(0, isOtherworld ? `rgba(232, 212, 252, ${puff.alpha})` : `rgba(226, 233, 238, ${puff.alpha})`);
          fg.addColorStop(0.52, isOtherworld ? `rgba(196, 168, 232, ${(puff.alpha * 0.45).toFixed(3)})` : `rgba(196, 206, 214, ${(puff.alpha * 0.45).toFixed(3)})`);
          fg.addColorStop(1, isOtherworld ? 'rgba(196, 168, 232, 0)' : 'rgba(196, 206, 214, 0)');
          ctx2d.fillStyle = fg;
          ctx2d.beginPath();
          ctx2d.arc(0, 0, rx, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
        }

        // 2D 回退：阴雨天气下在海洋上绘制随机落点的斜落雨丝与海面溅落水花涟漪
        if (isRain) {
          ctx2d.save();
          const dropCount = 105;
          for (let i = 0; i < dropCount; i++) {
            const speed = 0.58 + ((i * 37) % 19) * 0.045;
            const totalT = elapsedSec * speed + i * 0.6180339887;
            const cycle = Math.floor(totalT);
            const prog = totalT - cycle;
            // 每个下落周期（cycle）重新哈希生成随机横向位置与随机海面落点深度
            const randX = Math.abs(Math.sin(i * 127.1 + cycle * 311.7) * 43758.5453) % 1;
            const randSeaDepth = Math.abs(Math.sin(i * 269.5 + cycle * 183.3) * 31415.9265) % 1;
            const startY = h * (0.04 + (i % 7) * 0.03);
            const targetSeaY = horizon + (0.04 + randSeaDepth * 0.92) * (h - horizon);
            const x = (randX * w + panPx - prog * (targetSeaY - startY) * 0.15 + w * 2) % w;
            const y = startY + prog * (targetSeaY - startY);
            if (prog < 0.88) {
              const len = 12 + (i % 5) * 4.5;
              ctx2d.strokeStyle = 'rgba(216, 198, 255, 0.44)';
              ctx2d.lineWidth = 1.15;
              ctx2d.beginPath();
              ctx2d.moveTo(x, y);
              ctx2d.lineTo(x - len * 0.15, Math.min(targetSeaY, y + len));
              ctx2d.stroke();
            } else {
              // 抵达各自随机海面落点时激起椭圆涟漪水圈
              const splashP = (prog - 0.88) / 0.12;
              const rx = (3 + splashP * 11) * (0.45 + randSeaDepth * 0.75);
              const ry = rx * 0.34;
              ctx2d.strokeStyle = `rgba(226, 210, 255, ${((1 - splashP) * 0.55).toFixed(3)})`;
              ctx2d.lineWidth = 1.0;
              ctx2d.beginPath();
              ctx2d.ellipse(x, targetSeaY, rx, ry, 0, 0, Math.PI * 2);
              ctx2d.stroke();
            }
          }
          ctx2d.restore();
        }

        // 2D 回退：冬日冰封模式下在冰面上空绘制飘落雪花
        if (isSnow) {
          ctx2d.save();
          ctx2d.fillStyle = 'rgba(255, 255, 255, 0.88)';
          const flakeCount = 85;
          for (let i = 0; i < flakeCount; i++) {
            const seed = (i * 0.6180339887) % 1;
            const speed = 0.08 + (i % 5) * 0.025;
            const prog = (seed + elapsedSec * speed) % 1;
            const sway = Math.sin(elapsedSec * 1.1 + i * 1.7) * 16;
            const x = (((i * 89.23) % w) + panPx + sway + w * 2) % w;
            const y = prog * h;
            const rad = 0.8 + (i % 4) * 0.45;
            ctx2d.beginPath();
            ctx2d.arc(x, y, rad, 0, Math.PI * 2);
            ctx2d.fill();
          }
          ctx2d.restore();
        }
      }

      function resize() {
        const vw = Math.max(1, Math.round(window.innerWidth || 1280));
        let vh;
        if (isMobileGpu) {
          if (Math.abs(vw - stableMobileWidth) > 2) {
            stableMobileWidth = vw;
            stableMobileHeight = 0;
          }
          if (!stableMobileHeight) {
            // 取一个不随地址栏/底栏伸缩的“大视口”高度，避免反复重设画布。
            stableMobileHeight = Math.max(
              window.innerHeight || 0,
              window.visualViewport ? window.visualViewport.height : 0,
              window.screen ? window.screen.height : 0
            );
          }
          vh = stableMobileHeight;
        } else {
          vh = window.innerHeight || 720;
        }
        vh = Math.max(1, Math.round(vh));
        // 按设备分级控制渲染像素预算（兼顾清晰度与手机端 120Hz 下的流畅帧率）
        const dpr = Math.min(window.devicePixelRatio || 1, isMobileGpu ? 0.9 : (mode === 'webgl' ? 1.2 : 1.0));
        const maxW = isMobileGpu ? 460 : (mode === 'webgl' ? 1360 : 1280);
        const maxPixels = isMobileGpu ? 210000 : 1100000;
        let scale = Math.min(dpr, maxW / Math.max(vw, 1));
        const pxScale = Math.sqrt(maxPixels / Math.max(vw * vh, 1));
        scale = Math.min(scale, pxScale);
        const targetW = Math.max(240, Math.round(vw * scale));
        const targetH = Math.max(180, Math.round(vh * scale));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        if (mode === 'webgl' && gl) {
          gl.viewport(0, 0, canvas.width, canvas.height);
        }
      }

      function renderFrame(elapsedSec, owValue, eyeValue, yawValue, moodValue) {
        const ow = typeof owValue === 'number'
          ? owValue
          : (document.body.classList.contains('otherworld-active') ? 1 : 0);
        const eye = typeof eyeValue === 'number'
          ? eyeValue
          : (document.body.classList.contains('otherworld-active') && document.body.classList.contains('ocean-view-mode') ? 1 : 0);
        const curYaw = typeof yawValue === 'number' ? yawValue : yaw;
        const curMood = Array.isArray(moodValue) ? moodValue : moodMix;
        if (mode === 'webgl' && gl && glState) {
          gl.useProgram(glState.program);
          gl.uniform2f(glState.uRes, canvas.width, canvas.height);
          gl.uniform1f(glState.uTime, elapsedSec);
          if (glState.uOtherworld) gl.uniform1f(glState.uOtherworld, ow);
          if (glState.uEye) gl.uniform1f(glState.uEye, eye);
          if (glState.uYaw) gl.uniform1f(glState.uYaw, curYaw);
          const moss = document.body.classList.contains('moss-fog-active') && !document.body.classList.contains('otherworld-active') ? 1 : 0;
          if (glState.uMood) gl.uniform4f(glState.uMood, curMood[0], curMood[1], curMood[2], curMood[3] || 0);
          if (glState.uSnow) gl.uniform1f(glState.uSnow, curMood[4] || 0);
          if (glState.uMoss) gl.uniform1f(glState.uMoss, moss);
          if (glState.uTreeReady) gl.uniform1f(glState.uTreeReady, (treeImageLoaded && treeGlTexture) ? 1.0 : 0.0);
          if (treeImageLoaded && treeGlTexture && glState.uTreeTex) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, treeGlTexture);
            gl.uniform1i(glState.uTreeTex, 0);
          }
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        } else if (mode === '2d' && ctx2d) {
          render2D(elapsedSec, ow >= 0.5, eye, curYaw, currentMoodName);
        }
      }

      function tick(now) {
        if (!running) return;
        const frameDeltaMs = Math.min(100, Math.max(0, now - lastTickNow));
        const dt = Math.min(0.1, Math.max(0.001, frameDeltaMs * 0.001));
        lastTickNow = now;
        const cls = document.body.classList;
        const isOw = cls.contains('otherworld-active');
        const isOceanView = cls.contains('ocean-view-mode');
        const targetOw = isOw ? 1 : 0;
        const targetEye = (isOw && isOceanView) ? 1 : 0;
        let moodChanging = false;
        for (let i = 0; i < 5; i++) {
          if (Math.abs(moodTarget[i] - moodMix[i]) > 0.001) {
            moodMix[i] += (moodTarget[i] - moodMix[i]) * Math.min(1, dt * 1.8);
            moodChanging = true;
          } else {
            moodMix[i] = moodTarget[i];
          }
        }
        const transitioning =
          moodChanging ||
          Math.abs(targetOw - otherworldMix) > 0.001 ||
          Math.abs(targetEye - skyEyeMix) > 0.001 ||
          isDraggingOcean ||
          Math.abs(yawVel) > 0.002 ||
          Math.abs(targetYaw - yaw) > 0.001;

        if (Math.abs(targetOw - otherworldMix) > 0.001) {
          otherworldMix += (targetOw - otherworldMix) * Math.min(1, dt * 4.5);
        } else {
          otherworldMix = targetOw;
        }
        if (Math.abs(targetEye - skyEyeMix) > 0.001) {
          skyEyeMix += (targetEye - skyEyeMix) * Math.min(1, dt * 2.2);
        } else {
          skyEyeMix = targetEye;
        }
        // 观海模式松手惯性滑行；退出观海后平滑回正视角
        if (!isOceanView) {
          targetYaw = 0;
          yawVel = 0;
        } else if (!isDraggingOcean && Math.abs(yawVel) > 0.0005) {
          targetYaw += yawVel * dt;
          yawVel *= Math.exp(-dt * 4.8);
          if (Math.abs(yawVel) <= 0.0005) yawVel = 0;
        }
        if (Math.abs(targetYaw - yaw) > 0.0002) {
          yaw += (targetYaw - yaw) * Math.min(1, dt * (isDraggingOcean ? 18 : 6.5));
        } else {
          yaw = targetYaw;
        }

        // 桌面端非转场状态将海洋背景限制在约 60fps，避免 120/144Hz 屏幕持续满帧渲染；拖动与换季转场仍保持全帧率。
        if (!isMobileGpu) {
          if (transitioning) {
            desktopFrameBudget = 0;
          } else {
            const desktopFrameMs = 1000 / 60;
            desktopFrameBudget += frameDeltaMs;
            if (desktopFrameBudget < desktopFrameMs - 0.5) {
              rafId = requestAnimationFrame(tick);
              return;
            }
            desktopFrameBudget = Math.max(0, desktopFrameBudget - desktopFrameMs);
          }
        }

        // 移动端自适应帧率节流：防止 120Hz 屏幕下背景海面抢占主线程与 GPU，优先保障页面滚动跟手
        if (isMobileGpu) {
          const isScrollingPage = !isOceanView && (now - lastScrollActivity < 140);
          const drawerCovering = cls.contains('drawer-open') && !isOceanView;
          const minInterval = transitioning
            ? 20   // 拖动/切换态约 50fps
            : (isOceanView ? 30 : 45); // 观海态约 33fps，正文背景约 22fps
          if (isScrollingPage || drawerCovering || (now - lastRenderNow < minInterval)) {
            rafId = requestAnimationFrame(tick);
            return;
          }
        }
        lastRenderNow = now;
        const elapsedSec = pausedElapsed + (now - startTime) * 0.001;
        renderFrame(elapsedSec, otherworldMix, skyEyeMix, yaw, moodMix);
        rafId = requestAnimationFrame(tick);
      }

      function startLoop() {
        if (mode === 'none') return;
        resize();
        const isOw = document.body.classList.contains('otherworld-active');
        const targetOw = isOw ? 1 : 0;
        const targetEye = (isOw && document.body.classList.contains('ocean-view-mode')) ? 1 : 0;
        if (reduceMotion.matches) {
          stopLoop();
          otherworldMix = targetOw;
          skyEyeMix = targetEye;
          renderFrame(pausedElapsed || 12.0, otherworldMix, skyEyeMix, yaw);
          return;
        }
        if (running) return;
        otherworldMix = targetOw;
        skyEyeMix = targetEye;
        running = true;
        startTime = performance.now();
        lastTickNow = startTime;
        desktopFrameBudget = 0;
        rafId = requestAnimationFrame(tick);
      }

      // 观海模式左右拖动环视（支持手机触控与鼠标拖拽，带惯性阻尼）
      function beginOceanDrag(clientX, pointerId) {
        if (!document.body.classList.contains('ocean-view-mode')) return;
        isDraggingOcean = true;
        activeDragId = pointerId;
        lastDragX = clientX;
        lastDragTime = performance.now();
        yawVel = 0;
        document.body.classList.add('is-ocean-dragging');
      }

      function moveOceanDrag(clientX) {
        if (!isDraggingOcean) return;
        const now = performance.now();
        const dx = clientX - lastDragX;
        const dt = Math.max(0.008, (now - lastDragTime) * 0.001);
        lastDragX = clientX;
        lastDragTime = now;
        const sens = (Math.PI * 0.85) / Math.max(window.innerWidth || 390, 320);
        const deltaYaw = -dx * sens;
        targetYaw += deltaYaw;
        yawVel = yawVel * 0.35 + (deltaYaw / dt) * 0.65;
        if (reduceMotion.matches) {
          yaw = targetYaw;
          renderFrame(pausedElapsed || 12.0, otherworldMix, skyEyeMix, yaw);
        }
      }

      function endOceanDrag() {
        if (!isDraggingOcean) return;
        isDraggingOcean = false;
        activeDragId = null;
        document.body.classList.remove('is-ocean-dragging');
      }

      window.addEventListener('pointerdown', (e) => {
        if (!document.body.classList.contains('ocean-view-mode')) return;
        if (e.target && e.target.closest && e.target.closest('button')) return;
        if (activeDragId !== null) return;
        beginOceanDrag(e.clientX, e.pointerId);
      }, { passive: true });

      window.addEventListener('pointermove', (e) => {
        if (!isDraggingOcean || e.pointerId !== activeDragId) return;
        moveOceanDrag(e.clientX);
      }, { passive: true });

      window.addEventListener('pointerup', (e) => {
        if (e.pointerId === activeDragId) endOceanDrag();
      }, { passive: true });

      window.addEventListener('pointercancel', (e) => {
        if (e.pointerId === activeDragId) endOceanDrag();
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (isDraggingOcean && document.body.classList.contains('ocean-view-mode')) {
          e.preventDefault();
        }
      }, { passive: false });

      function stopLoop() {
        if (running) {
          pausedElapsed += (performance.now() - startTime) * 0.001;
          running = false;
        }
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      function syncRunState() {
        if (isActive()) startLoop();
        else stopLoop();
      }

      if (!setupWebGL() && !setupCanvas2D()) {
        return;
      }

      document.body.classList.add('ocean-engine-ready');
      resize();
      syncRunState();

      function handleViewportResize() {
        resize();
        if (isActive()) {
          renderFrame(pausedElapsed || 12.0);
        }
      }
      window.addEventListener('resize', handleViewportResize, { passive: true });

      document.addEventListener('visibilitychange', syncRunState);

      const bodyObserver = new MutationObserver(syncRunState);
      bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

      if (reduceMotion.addEventListener) {
        reduceMotion.addEventListener('change', syncRunState);
      }

      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        stopLoop();
      }, false);

      canvas.addEventListener('webglcontextrestored', () => {
        if (setupWebGL()) {
          resize();
          syncRunState();
        }
      }, false);

      // 退出/进入观海时清除可能残留的拖拽指针状态，避免手机端 touchmove preventDefault 吞掉后续点按。
      window.resetOceanViewDragState = function () {
        isDraggingOcean = false;
        activeDragId = null;
        yawVel = 0;
        targetYaw = 0;
        document.body.classList.remove('is-ocean-dragging');
      };
      window.addEventListener('blur', () => window.resetOceanViewDragState());
    }

    // ================= 观海模式（「看看海洋」/「看看海洋...？」隐藏全部 UI /「回去」恢复） =================
    function initOceanViewMode() {
      const enterBtns = [
        document.getElementById('viewOceanBtn'),
        document.getElementById('loreViewOceanBtn')
      ].filter(Boolean);
      const exitBtn = document.getElementById('exitOceanBtn');
      if (!enterBtns.length || !exitBtn) return;

      function enterOceanMode(triggerBtn) {
        closeDrawer();
        document.body.classList.add('ocean-view-mode');
        if (typeof window.resetOceanViewDragState === 'function') window.resetOceanViewDragState();
        if (triggerBtn) triggerBtn.blur();
      }

      function exitOceanMode() {
        document.body.classList.remove('ocean-view-mode');
        if (typeof window.resetOceanViewDragState === 'function') window.resetOceanViewDragState();
        exitBtn.blur();
      }

      enterBtns.forEach(btn => btn.addEventListener('click', () => enterOceanMode(btn)));
      exitBtn.addEventListener('click', exitOceanMode);

      // 触屏上 click 偶尔会被拖拽/过渡吞掉：同一根手指按下并抬起在「回去」上时也直接退出。
      let exitTapPointerId = null;
      exitBtn.addEventListener('pointerdown', (e) => {
        if (document.body.classList.contains('ocean-view-mode')) exitTapPointerId = e.pointerId;
      }, { passive: true });
      exitBtn.addEventListener('pointerup', (e) => {
        if (exitTapPointerId !== null && e.pointerId === exitTapPointerId) {
          exitTapPointerId = null;
          exitOceanMode();
        }
      }, { passive: true });
      exitBtn.addEventListener('pointercancel', () => { exitTapPointerId = null; }, { passive: true });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && document.body.classList.contains('ocean-view-mode')) {
          exitOceanMode();
        }
      });
    }

    // ================= 统一商品价格位置：单开一行移至卡片左下角 =================
    function initUnifiedItemPrices() {
      const pairs = [
        ['.shop-item', '.shop-item-head .shop-price'],
        ['.cigarette-item', '.cigarette-head .cigarette-price'],
        ['.food-item', '.food-head .food-price']
      ];
      pairs.forEach(([cardSel, priceSel]) => {
        document.querySelectorAll(cardSel).forEach(card => {
          const price = card.querySelector(priceSel);
          if (price) card.appendChild(price);
        });
      });
    }

    // ================= 背景音乐控制（五首外置曲目，按需加载，柔和淡入淡出 + 首次交互自动解锁） =================
    function initBgMusic() {
      const audio = document.getElementById('bgMusicAudio');
      const btn = document.getElementById('bgmToggleBtn');
      const textEl = document.getElementById('bgmBtnText');
      if (!audio || !btn) return;

      const TARGET_VOL = 0.5;
      // 五首 BGM 作为独立静态音频按需加载；不再以 base64 内嵌进 HTML。
      const BGM_TRACKS = [
        { src: 'assets/audio/moss-islands-pt-1.mp3?v=e948693886', title: 'xqgba · Moss Islands Pt 1', mood: 'fog' },
        { src: 'assets/audio/dusk-05.mp3?v=ffa41b28cc', title: '幽灵碑 · 05_dusk_a_05', mood: 'dusk' },
        { src: 'assets/audio/would-you-even-know.mp3?v=f83a3b5930', title: 'NCRVeteranRanger · Would You Even Know', mood: 'night' },
        { src: 'assets/audio/rain-love-dj.mp3?v=169e1d02b7', title: 'DYYL. · 雨爱 (DJ版)', mood: 'rain' },
        { src: 'assets/audio/snow-magic.mp3?v=39aa2275ff', title: 'Mitchie M feat. 初音ミク · 好き! 雪! 本気マジック', mood: 'snow' }
      ];
      let currentTrack = -1;
      let playQueue = [];
      // 打开网页时按当前时钟秒数选首曲：1~N 对应 1~N 首，之后按曲目数取模循环。
      const initialSeconds = Number.isInteger(window.__GREY_OPEN_SECOND) ? window.__GREY_OPEN_SECOND : new Date().getSeconds();
      let initialTrackPending = true;
      let fadeRaf = 0;
      let userPaused = false;
      let unlocked = false;
      let playPending = false;
      let preloadAudio = null;

      audio.volume = 0;

      function cancelFade() {
        if (fadeRaf) {
          cancelAnimationFrame(fadeRaf);
          fadeRaf = 0;
        }
      }

      function fadeVolume(toVol, durationMs, onDone) {
        cancelFade();
        const fromVol = audio.volume;
        const start = performance.now();
        function step(now) {
          const t = Math.min(1, (now - start) / Math.max(1, durationMs));
          const ease = t * (2 - t);
          audio.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * ease));
          if (t < 1) {
            fadeRaf = requestAnimationFrame(step);
          } else {
            fadeRaf = 0;
            if (onDone) onDone();
          }
        }
        fadeRaf = requestAnimationFrame(step);
      }

      function syncBtn(playing) {
        const loading = playing === 'loading';
        btn.classList.toggle('is-loading', loading);
        btn.classList.toggle('is-playing', playing === true);
        btn.setAttribute('aria-pressed', playing === true ? 'true' : 'false');
        if (textEl) {
          textEl.textContent = loading ? '载入中…' : (playing === true ? '乐声中' : (userPaused ? '已静音' : '背景音乐'));
        }
      }

      // 首曲按打开网页时的秒数决定；之后按曲目数顺序循环。
      function fillNextTrackQueue() {
        playQueue = [];
        if (initialTrackPending) {
          const index = (((initialSeconds - 1) % BGM_TRACKS.length) + BGM_TRACKS.length) % BGM_TRACKS.length;
          playQueue.push(index);
          initialTrackPending = false;
          return;
        }
        const next = currentTrack < 0 ? 0 : (currentTrack + 1) % BGM_TRACKS.length;
        playQueue.push(next);
      }

      function resolveTrackSrc(track) {
        return track.src || '';
      }

      function selectNextTrack() {
        if (!playQueue.length) fillNextTrackQueue();
        const next = playQueue.shift();
        currentTrack = next;
        const track = BGM_TRACKS[next];
        audio.pause();
        audio.innerHTML = '';
        const source = document.createElement('source');
        source.src = resolveTrackSrc(track);
        source.type = 'audio/mpeg';
        audio.appendChild(source);
        audio.load();
        btn.title = `播放 / 暂停背景音乐：${track.title}`;
        window.greyRealmCurrentMood = track.mood;
        if (typeof window.setOceanMood === 'function') {
          window.setOceanMood(track.mood);
        }
      }

      function startMusic(fadeMs = 1200) {
        if (currentTrack < 0) selectNextTrack();
        // 直接给到目标音量，避免 requestAnimationFrame 被系统/WebView 暂停时音量卡在 0。
        audio.volume = TARGET_VOL;
        playPending = true;
        syncBtn('loading');
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            unlocked = true;
            playPending = false;
            syncBtn(true);
            audio.volume = TARGET_VOL;
          }).catch(() => {
            playPending = false;
            syncBtn(false);
          });
        } else {
          unlocked = true;
          playPending = false;
          syncBtn(true);
        }
      }

      function playTrackAt(index) {
        if (!Number.isInteger(index) || index < 0 || index >= BGM_TRACKS.length) return;
        initialTrackPending = false;
        playQueue = [index];
        userPaused = false;
        selectNextTrack();
        startMusic(600);
      }
      window.greyRealmPlayTrack = playTrackAt;
      window.greyRealmPrepareTrack = function(index) {
        if (!Number.isInteger(index) || index < 0 || index >= BGM_TRACKS.length) return;
        try {
          if (!preloadAudio) preloadAudio = new Audio();
          preloadAudio.preload = 'auto';
          preloadAudio.src = resolveTrackSrc(BGM_TRACKS[index]);
          preloadAudio.load();
        } catch (e) {}
      };

      function pauseMusic() {
        syncBtn(false);
        fadeVolume(0, 380, () => {
          audio.pause();
        });
        // 淡出失败时也保证最终能暂停。
        setTimeout(() => {
          if (userPaused) audio.pause();
        }, 520);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (playPending) return;
        if (audio.paused) {
          userPaused = false;
          startMusic(700);
        } else {
          userPaused = true;
          pauseMusic();
        }
        btn.blur();
      });

      // 先按当前秒数选曲；首次进入尝试自动播放，被拦截则在首次点击/按键时启动
      selectNextTrack();
      startMusic(1400);

      function unlockOnGesture(e) {
        if (unlocked || userPaused || playPending || !audio.paused) return;
        if (e.target && e.target.closest && e.target.closest('#bgmToggleBtn, #subDrumFrame, .subdrum-item')) return;
        startMusic(1200);
      }
      window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
      window.addEventListener('touchstart', unlockOnGesture, { passive: true });
      window.addEventListener('touchend', unlockOnGesture, { passive: true });
      window.addEventListener('click', unlockOnGesture, { passive: true });
      window.addEventListener('keydown', unlockOnGesture, { passive: true });

      audio.addEventListener('play', () => {
        if (!playPending) syncBtn(true);
      });
      audio.addEventListener('playing', () => {
        playPending = false;
        unlocked = true;
        syncBtn(true);
        // 当前曲目开始后，后台预载下一首，减少自然切歌时的等待。
        const nextTrack = BGM_TRACKS[(currentTrack + 1) % BGM_TRACKS.length];
        if (nextTrack) {
          try {
            if (!preloadAudio) preloadAudio = new Audio();
            preloadAudio.preload = 'auto';
            preloadAudio.src = resolveTrackSrc(nextTrack);
            preloadAudio.load();
          } catch (e) {}
        }
      });
      audio.addEventListener('pause', () => {
        playPending = false;
        if (!fadeRaf) syncBtn(false);
      });
      audio.addEventListener('ended', () => {
        if (userPaused) return;
        audio.volume = 0;
        selectNextTrack();
        startMusic(700);
      });
      audio.addEventListener('error', () => {
        playPending = false;
        if (userPaused) return;
        audio.volume = 0;
        selectNextTrack();
        startMusic(500);
      });
    }

    // ================= 统一商品价格位置：单开一行移至卡片左下角 =================
    function initUnifiedItemPrices() {
      const pairs = [
        ['.shop-item', '.shop-item-head .shop-price'],
        ['.cigarette-item', '.cigarette-head .cigarette-price'],
        ['.food-item', '.food-head .food-price']
      ];
      pairs.forEach(([cardSel, priceSel]) => {
        document.querySelectorAll(cardSel).forEach(card => {
          const price = card.querySelector(priceSel);
          if (price) card.appendChild(price);
        });
      });
    }

    // ================= 主页飘雪效果（播放《好き! 雪! 本気マジック》时主页板块上飘落雪花） =================
    function initPageSnowfall() {
      const overlay = document.getElementById('pageSnowfallOverlay');
      const canvas = document.getElementById('pageSnowfallCanvas');
      if (!overlay || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const isMobile = window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
      let w = 0;
      let h = 0;
      let rafId = 0;
      let running = false;
      let lastTime = performance.now();
      let flakes = [];
      let softSprite = null;
      let lastFrameTime = 0;
      let frameBudget = 0;

      // 缓存柔焦雪粒精灵，避免每帧为每个雪粒重新创建径向渐变
      function buildSoftSprite() {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const g = c.getContext('2d');
        if (!g) return;
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.55, 'rgba(232, 246, 255, 0.55)');
        grad.addColorStop(1, 'rgba(232, 246, 255, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(32, 32, 32, 0, Math.PI * 2);
        g.fill();
        softSprite = c;
      }
      buildSoftSprite();

      function createFlakes() {
        const count = isMobile ? 42 : 76;
        flakes = Array.from({ length: count }, (_, i) => {
          const isCrystal = i % 4 === 0;
          return {
            x: Math.random() * Math.max(w, 320),
            y: Math.random() * Math.max(h, 480),
            r: isCrystal ? (1.6 + Math.random() * 1.4) : (0.75 + Math.random() * 1.3),
            vy: 28 + Math.random() * 44,
            vx: (Math.random() - 0.5) * 16,
            swayAmp: 12 + Math.random() * 22,
            swayFreq: 0.7 + Math.random() * 1.1,
            phase: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.9,
            alpha: 0.45 + Math.random() * 0.48,
            isCrystal
          };
        });
      }

      function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
        w = Math.max(1, window.innerWidth || 1280);
        h = Math.max(1, window.innerHeight || 720);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!flakes.length) createFlakes();
      }

      function drawCrystalFlake(f) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.strokeStyle = `rgba(244, 250, 255, ${f.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        const R = f.r * 1.45;
        for (let b = 0; b < 3; b++) {
          const a = (b * Math.PI) / 3;
          const dx = Math.cos(a) * R;
          const dy = Math.sin(a) * R;
          ctx.beginPath();
          ctx.moveTo(-dx, -dy);
          ctx.lineTo(dx, dy);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, f.alpha + 0.15).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, f.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function render(now) {
        if (!running) return;
        // 桌面与移动端都按 60fps 预算渲染飘雪：60Hz 屏逐帧，高刷屏自动隔帧。
        const frameDeltaMs = Math.min(100, Math.max(0, now - lastFrameTime));
        lastFrameTime = now;
        if (!reduceMotion.matches) {
          frameBudget += frameDeltaMs;
          if (frameBudget < 1000 / 60 - 0.5) {
            rafId = requestAnimationFrame(render);
            return;
          }
          frameBudget = Math.max(0, frameBudget - 1000 / 60);
        }
        const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) * 0.001));
        lastTime = now;
        const t = now * 0.001;

        ctx.clearRect(0, 0, w, h);

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          if (!reduceMotion.matches) {
            f.y += f.vy * dt;
            f.x += (f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * dt;
            f.rot += f.vRot * dt;
            if (f.y > h + 14) {
              f.y = -12;
              f.x = Math.random() * w;
            }
            if (f.x > w + 14) f.x = -12;
            else if (f.x < -14) f.x = w + 12;
          }

          if (f.isCrystal) {
            drawCrystalFlake(f);
          } else {
            const rr = f.r * 1.7;
            ctx.globalAlpha = f.alpha;
            if (softSprite) ctx.drawImage(softSprite, f.x - rr, f.y - rr, rr * 2, rr * 2);
            ctx.globalAlpha = 1;
          }
        }

        if (!reduceMotion.matches) {
          rafId = requestAnimationFrame(render);
        } else {
          running = false;
        }
      }

      function shouldRun() {
        const cls = document.body.classList;
        return (
          cls.contains('snow-mood-active') &&
          !cls.contains('otherworld-active') &&
          !cls.contains('ocean-view-mode') &&
          !cls.contains('diamond-sea-open') &&
          !document.hidden
        );
      }

      function sync() {
        if (shouldRun()) {
          if (!w || !h) resize();
          if (!running) {
            running = true;
            lastTime = performance.now();
            lastFrameTime = lastTime;
            frameBudget = 0;
            rafId = requestAnimationFrame(render);
          }
        } else {
          if (running) {
            running = false;
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          }
        }
      }

      window.syncPageSnowfall = sync;
      resize();
      window.addEventListener('resize', resize, { passive: true });
      document.addEventListener('visibilitychange', sync);
      const obs = new MutationObserver(sync);
      obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      sync();
    }

    const bootTasks = [
      ['整理市场标价', initUnifiedItemPrices],
      ['校正响应式表格', initResponsiveTables],
      ['整理可折叠条目', initCollapsibles],
      ['整理抽屉手势', initMobileDrawerSwipe],
      ['校验数轮导航', initDrumNavigation],
      ['啮合主页齿轮', initMeshedHeroGears],
      ['校准异界符印', initOtherworldSigils],
      ['刷新档案统计', refreshArchiveStats],
      ['准备角色计算器', updateCalc],
      ['更新滚动装饰', updateScrollDecor],
      ['同步异界迷雾', syncOtherworldEffect],
      ['织入站内链接', initWikiLinks],
      ['铺开主页飘雪', initPageSnowfall],
      ['装载唱片机', initBgMusic],
      ['启动冰海渲染', initHomeOcean],
      ['校准唱片机时辰', () => {
        const mood = window.greyRealmCurrentMood;
        if (mood && typeof window.setOceanMood === 'function') {
          window.setOceanMood(mood);
        }
      }],
      ['准备观海模式', initOceanViewMode],
      ['展开海关船票', initTicketCutscene]
    ];
    const loaderStatus = document.getElementById('pageLoaderStatus');
    let bootIndex = 0;
    let bootRevealPending = false;
    function setLoaderStatus(text) {
      if (loaderStatus && text) loaderStatus.textContent = text;
    }
    function waitForImages() {
      const imgs = Array.from(document.images || []);
      return Promise.all(imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      }));
    }
    function finishArchiveBoot() {
      if (bootRevealPending) return;
      bootRevealPending = true;
      setLoaderStatus('档案已就绪');
      const loadWait = document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
      const fontWait = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.all([loadWait, fontWait, waitForImages()]).then(() => {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          document.body.classList.remove('is-booting');
        }));
      });
    }
    function runNextBootTask() {
      if (bootIndex >= bootTasks.length) {
        finishArchiveBoot();
        return;
      }
      const [label, task] = bootTasks[bootIndex];
      setLoaderStatus(label + '…');
      setTimeout(() => {
        try {
          task();
        } catch (err) {
          console.error('[boot]', label, err);
        }
        bootIndex++;
        runNextBootTask();
      }, 24);
    }
    setLoaderStatus('正在启动差分机…');
    setTimeout(runNextBootTask, 60);

    // ===== 香氛沙龙 DLC · 阳光钻石切面 WebGL 折射渲染器 =====
    (function initFragranceDiamondWebGL() {
      let gl = null;
      let program = null;
      let uRes = null;
      let uTime = null;
      let rafId = 0;
      let active = false;
      let startTs = 0;
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

      const VS_SRC = `
        attribute vec2 aPos;
        void main() {
          gl_Position = vec4(aPos, 0.0, 1.0);
        }
      `;

      const FS_SRC = `
        precision mediump float;
        uniform vec2 uRes;
        uniform float uTime;

        vec2 hash2(vec2 p) {
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453);
        }

        // 高饱和光谱色散（钻石火彩：电光青、洋红粉、柠檬黄、翠绿、紫罗兰）
        vec3 spectrum(float t) {
          vec3 a = vec3(0.52, 0.52, 0.54);
          vec3 b = vec3(0.50, 0.50, 0.50);
          vec3 c = vec3(1.0, 1.0, 1.0);
          vec3 d = vec3(0.00, 0.33, 0.67);
          vec3 col = a + b * cos(6.28318 * (c * t + d));
          // 提升饱和度，避免发白
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          return clamp(mix(vec3(lum), col, 1.48), 0.0, 1.0);
        }

        void main() {
          vec2 uv = gl_FragCoord.xy / max(uRes, vec2(1.0));
          float aspect = uRes.x / max(uRes.y, 1.0);
          vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5) * 3.8;

          // Voronoi 晶体切面
          vec2 n = floor(p);
          vec2 f = fract(p);
          float md = 8.0;
          float md2 = 8.0;
          vec2 cellId = vec2(0.0);
          vec2 bestVec = vec2(0.0);

          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = hash2(n + g);
              o = 0.5 + 0.38 * sin(uTime * 0.25 + 6.2831 * o);
              vec2 r = g + o - f;
              float d = dot(r, r);
              if (d < md) {
                md2 = md;
                md = d;
                cellId = n + g;
                bestVec = r;
              } else if (d < md2) {
                md2 = d;
              }
            }
          }

          vec2 cidHash = hash2(cellId);
          // 切面法线近似与阳光方向
          vec3 normal = normalize(vec3((cidHash - 0.5) * 1.85 + bestVec * 0.45, 0.85));
          vec3 sunDir = normalize(vec3(cos(uTime * 0.22) * 0.65, sin(uTime * 0.16) * 0.55 + 0.25, 0.78));
          float diff = clamp(dot(normal, sunDir), 0.0, 1.0);
          float spec = pow(clamp(dot(reflect(-sunDir, normal), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 10.0);

          // 切面棱线与内折射色散带（收窄范围，使火彩占比约 30%）
          float borderDist = sqrt(md2) - sqrt(md);
          float edge = smoothstep(0.055, 0.0, borderDist);
          float prismBand = smoothstep(0.11, 0.015, borderDist);

          // 阳光下的澄澈白钻基底（约 70% 主导：浅银白到纯白，保留干净切面层次）
          vec3 shadowFacet = vec3(0.74, 0.77, 0.82);
          vec3 midFacet    = vec3(0.90, 0.92, 0.95);
          vec3 brightFacet = vec3(0.99, 0.995, 1.0);
          vec3 baseCrystal = diff < 0.45
            ? mix(shadowFacet, midFacet, diff / 0.45)
            : mix(midFacet, brightFacet, (diff - 0.45) / 0.55);

          // 钻石色散火彩（仅在棱线与强高光角点缀，约占 30%）
          float dispPhase = cidHash.x * 3.0 + cidHash.y * 1.8 + diff * 1.9 + uTime * 0.1;
          vec3 fireA = spectrum(dispPhase);
          vec3 fireB = spectrum(dispPhase + 0.25);
          float specFire = smoothstep(0.28, 0.85, spec);
          float fireMask = clamp(prismBand * 0.42 + specFire * 0.65, 0.0, 0.72);

          vec3 col = mix(baseCrystal, fireA, fireMask * 0.52);
          col += fireB * specFire * 0.22;
          col += vec3(1.0, 0.995, 0.98) * (edge * 0.32 + pow(spec, 3.0) * 0.48);

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `;

      function setup(canvas) {
        if (gl) return true;
        gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
        if (!gl) return false;

        function compile(type, src) {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            gl.deleteShader(sh);
            return null;
          }
          return sh;
        }

        const vs = compile(gl.VERTEX_SHADER, VS_SRC);
        const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
        if (!vs || !fs) { gl = null; return false; }

        program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl = null;
          return false;
        }

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(program, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        uRes = gl.getUniformLocation(program, 'uRes');
        uTime = gl.getUniformLocation(program, 'uTime');
        return true;
      }

      function render(ts) {
        if (!active) return;
        const canvas = document.getElementById('fragranceDiamondCanvas');
        if (!canvas || !gl) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }

        if (!startTs) startTs = ts;
        const elapsed = reduceMotion && reduceMotion.matches ? 2.4 : (ts - startTs) * 0.001;

        gl.useProgram(program);
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uTime, elapsed);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        if (!(reduceMotion && reduceMotion.matches)) {
          rafId = requestAnimationFrame(render);
        }
      }

      window.syncDiamondSalonWebGL = function (isOpen) {
        active = !!isOpen;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (!active) return;
        const canvas = document.getElementById('fragranceDiamondCanvas');
        if (!canvas) return;
        if (!setup(canvas)) return;
        rafId = requestAnimationFrame(render);
      };
    })();

    // ===== 香氛沙龙 DLC · 全屏「钻石火彩海」WebGL 观海模式 =====
    (function initDiamondFireSeaView() {
      let overlay = null;
      let canvas = null;
      let gl = null;
      let program = null;
      let uRes = null;
      let uTime = null;
      let uYaw = null;
      let rafId = 0;
      let open = false;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const isMobileGpu = window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
      let stableMobileWidth = 0;
      let stableMobileHeight = 0;
      let running = false;
      let pausedElapsed = 0;
      let startTime = 0;
      let lastTickNow = 0;
      let lastRenderNow = 0;
      let desktopFrameBudget = 0;
      let yaw = 0;
      let targetYaw = 0;
      let yawVel = 0;
      let isDraggingOcean = false;
      let activeDragId = null;
      let lastDragX = 0;
      let lastDragTime = 0;

      const VS_SRC = `
        attribute vec2 aPos;
        void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
      `;

      const FS_SRC = `
#define MOBILE_GPU ${isMobileGpu ? 1 : 0}
        precision mediump float;
        uniform vec2 uRes;
        uniform float uTime;
        uniform float uYaw;

        const mat2 SEA_ROT = mat2(0.80, 0.60, -0.60, 0.80);

        float hash21(vec2 p) {
          p = mod(p, 64.0);
          float x = fract(p.x * 0.1031 + p.y * 0.1731);
          float y = fract(p.y * 0.1030 + p.x * 0.1373);
          float d = x * (y + 0.3713) + y * (x + 0.5179);
          x = fract((x + d) * 2.7183);
          y = fract((y + d) * 3.1416);
          return fract(x * (y + 0.6180) * 7.3891 + y * 4.6692);
        }

        vec2 hash2(vec2 p) {
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        // 套用主海洋引擎的尖峰海浪基函数与高度场参数
        float seaOctave(vec2 uv, float choppy) {
          uv += vnoise(uv) * 0.85;
          vec2 s = sin(uv);
          vec2 c = cos(uv);
          vec2 wv = 1.0 - sqrt(s * s + 0.008);
          vec2 swv = sqrt(c * c + 0.008);
          wv = mix(wv, swv, clamp(wv, 0.0, 1.0));
          float prod = clamp(wv.x * wv.y, 0.002, 0.998);
          float base = clamp(1.0 - pow(prod, 0.65), 0.002, 1.0);
          return pow(base, choppy);
        }

        float seaHeightCoarse(vec2 p, float t) {
          float freq = 0.28;
          float amp = 0.46;
          float choppy = 2.9;
          vec2 uv = p;
          uv.x *= 0.82;
          float h = 0.0;
          #if MOBILE_GPU
          for (int i = 0; i < 2; i++) {
          #else
          for (int i = 0; i < 3; i++) {
          #endif
            float d1 = seaOctave((uv + vec2(t * 0.64, -t * 0.36)) * freq, choppy);
            float d2 = seaOctave((uv + vec2(-t * 0.46, -t * 0.60)) * freq, choppy);
            h += (d1 + d2) * amp;
            uv = SEA_ROT * uv;
            freq *= 1.92;
            amp *= 0.25;
            choppy = mix(choppy, 1.1, 0.24);
          }
          h += 0.20 * sin(p.x * 0.14 + p.y * 0.28 - t * 0.78);
          h += 0.13 * sin(p.x * -0.22 + p.y * 0.19 - t * 0.54 + 1.3);
          return h;
        }

        float seaHeightDetailed(vec2 p, float t, float distFade) {
          float freq = 0.28;
          float amp = 0.46;
          float choppy = 2.9;
          vec2 uv = p;
          uv.x *= 0.82;
          float h = 0.0;
          #if MOBILE_GPU
          for (int i = 0; i < 3; i++) {
            float detailWeight = (i >= 2) ? distFade : 1.0;
          #else
          for (int i = 0; i < 5; i++) {
            float detailWeight = (i >= 3) ? distFade : 1.0;
          #endif
            float d1 = seaOctave((uv + vec2(t * 0.64, -t * 0.36)) * freq, choppy);
            float d2 = seaOctave((uv + vec2(-t * 0.46, -t * 0.60)) * freq, choppy);
            h += (d1 + d2) * amp * detailWeight;
            uv = SEA_ROT * uv;
            freq *= 1.92;
            amp *= 0.24;
            choppy = mix(choppy, 1.05, 0.22);
          }
          h += 0.20 * sin(p.x * 0.14 + p.y * 0.28 - t * 0.78);
          h += 0.13 * sin(p.x * -0.22 + p.y * 0.19 - t * 0.54 + 1.3);
          return h;
        }

        float traceSea(vec3 ro, vec3 rd, float t) {
          float denom = min(rd.y, -0.0006);
          float flatD = min(220.0, -ro.y / denom);
          if (flatD > 105.0) return flatD;

          float dMin = max(0.8, (0.95 - ro.y) / denom);
          float dMax = min(130.0, (-0.30 - ro.y) / denom);
          if (dMax <= dMin) return flatD;

          float seaT = t * 0.88;
          float prevD = dMin;
          float lo = dMin;
          float hi = dMax;
          bool found = false;

          #if MOBILE_GPU
          const int LIN_STEPS = 5;
          const int BIN_STEPS = 3;
          #else
          const int LIN_STEPS = 8;
          const int BIN_STEPS = 5;
          #endif

          for (int i = 1; i <= LIN_STEPS; i++) {
            float curD = mix(dMin, dMax, float(i) / float(LIN_STEPS));
            vec3 pos = ro + rd * curD;
            float dispFade = smoothstep(120.0, 26.0, curD);
            float err = pos.y - seaHeightCoarse(pos.xz * 0.48, seaT) * 0.48 * dispFade;
            if (err <= 0.0) {
              lo = prevD;
              hi = curD;
              found = true;
              break;
            }
            prevD = curD;
          }
          if (!found) return flatD;

          for (int j = 0; j < BIN_STEPS; j++) {
            float mid = 0.5 * (lo + hi);
            vec3 pos = ro + rd * mid;
            float dispFade = smoothstep(120.0, 26.0, mid);
            float err = pos.y - seaHeightCoarse(pos.xz * 0.48, seaT) * 0.48 * dispFade;
            if (err > 0.0) lo = mid;
            else hi = mid;
          }
          return 0.5 * (lo + hi);
        }

        vec3 spectrum(float t) {
          vec3 a = vec3(0.54, 0.54, 0.56);
          vec3 b = vec3(0.48, 0.48, 0.48);
          vec3 c = vec3(1.0, 1.0, 1.0);
          vec3 d = vec3(0.00, 0.33, 0.67);
          vec3 col = a + b * cos(6.28318 * (c * t + d));
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          return clamp(mix(vec3(lum), col, 1.48), 0.0, 1.0);
        }

        vec3 evalDiamondSky(vec3 rd, vec3 sunDir, float t) {
          float y = clamp(rd.y, 0.0, 1.0);
          vec3 sky = mix(vec3(0.96, 0.98, 1.0), vec3(0.74, 0.83, 0.94), pow(y, 0.68));
          float sdot = max(dot(rd, sunDir), 0.0);
          float sunDisc = smoothstep(0.9965, 0.9994, sdot);
          float sunHalo = pow(sdot, 18.0) * 0.42 + pow(sdot, 4.0) * 0.14;
          // 柔和钻石日晕色散环
          float haloRing = exp(-pow((acos(clamp(sdot, -1.0, 1.0)) - 0.22) * 14.0, 2.0));
          vec3 ringPrism = spectrum(sdot * 12.0 + t * 0.06);
          sky += vec3(1.0, 0.99, 0.96) * (sunDisc * 1.1 + sunHalo);
          sky = mix(sky, ringPrism, haloRing * 0.16);
          return clamp(sky, 0.0, 1.0);
        }

        void main() {
          vec2 uv = gl_FragCoord.xy / max(uRes, vec2(1.0));
          float aspect = uRes.x / max(uRes.y, 1.0);
          float t = uTime;

          // 与主海洋引擎完全一致的相机高度、地平线位置、呼吸与环视矩阵
          float horizonY = 0.61;
          vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - horizonY);
          float camBob = sin(t * 0.45) * 0.07;
          vec3 ro = vec3(0.0, 3.65 + camBob, t * 0.38);
          vec3 rd = normalize(vec3(p.x, p.y - 0.035, 1.48));
          float cy = cos(uYaw);
          float sy = sin(uYaw);
          rd.xz = mat2(cy, sy, -sy, cy) * rd.xz;

          vec3 sunDir = normalize(vec3(0.36, 0.34, 1.0));

          vec3 col;
          if (rd.y >= 0.0) {
            col = evalDiamondSky(rd, sunDir, t);
          } else {
            vec3 horizonSkyCol = evalDiamondSky(normalize(vec3(rd.x, 0.0, rd.z)), sunDir, t);
            float dist = traceSea(ro, rd, t);
            vec3 hitPos = ro + rd * dist;
            vec2 seaP = hitPos.xz * 0.48;
            float seaT = t * 0.88;

            float distFade = exp(-dist * 0.017);
            float eps = max(0.032, dist * 0.0038);
            float hC = seaHeightDetailed(seaP, seaT, distFade);
            float hX = seaHeightDetailed(seaP + vec2(eps, 0.0), seaT, distFade);
            float hZ = seaHeightDetailed(seaP + vec2(0.0, eps), seaT, distFade);

            vec3 nrm = normalize(vec3((hC - hX) * 0.90, eps * 1.38, (hC - hZ) * 0.90));
            nrm = normalize(mix(vec3(0.0, 1.0, 0.0), nrm, smoothstep(190.0, 14.0, dist)));

            vec3 V = -rd;
            float NdotV = clamp(dot(nrm, V), 0.0, 0.999);
            float fresnel = 0.025 + 0.975 * pow(max(1.0 - NdotV, 0.0001), 4.4);

            vec3 reflDir = reflect(rd, nrm);
            reflDir.y = max(reflDir.y, 0.012);
            vec3 reflCol = evalDiamondSky(reflDir, sunDir, t);

            // 70% 澄澈白钻海体 + 浪峰透光
            float crestFactor = smoothstep(0.38, 1.32, hC);
            float sssBase = clamp(dot(V, -sunDir + nrm * 0.45), 0.0001, 1.0);
            float sss = pow(sssBase, 3.0) * crestFactor * 0.72;
            vec3 deepDiamond = vec3(0.68, 0.75, 0.84);
            vec3 shallowDiamond = vec3(0.96, 0.98, 1.0);
            vec3 waterBody = mix(deepDiamond, shallowDiamond, clamp(crestFactor * 0.65 + sss, 0.0, 1.0));

            vec3 seaCol = mix(waterBody, reflCol, clamp(fresnel * 0.82, 0.0, 0.92));

            // 阳光碎钻火彩：由真实波面法线驱动的连续高光 + 流动焦散光纹。
            // 不再使用固定的 Voronoi 晶格：高光与色散会随海浪自然流动、变形。
            vec3 halfV = normalize(sunDir + V);
            float ndh = clamp(dot(nrm, halfV), 0.0, 1.0);
            float sunBroad = pow(ndh, 20.0);
            float sunSharp = pow(ndh, 180.0) * distFade;

            // 色散：红、绿、蓝对略微错开的半程向量响应不同，高光边缘自然分出细彩边。
            vec3 hR = normalize(halfV + vec3(0.018, 0.0, 0.0));
            vec3 hB = normalize(halfV - vec3(0.018, 0.0, 0.0));
            vec3 prism = vec3(
              pow(clamp(dot(nrm, hR), 0.0, 1.0), 120.0),
              pow(ndh, 120.0),
              pow(clamp(dot(nrm, hB), 0.0, 1.0), 120.0)
            );
            seaCol += prism * 0.9 * distFade;
            seaCol += vec3(1.0, 0.995, 0.98) * sunSharp * 0.8;

            // 焦散光纹：两组被海浪法线与低频噪声共同扭曲的干涉光带，随水流向太阳方向漂移。
            float warpA = vnoise(seaP * 1.6 + vec2(t * 0.15, 3.7));
            float warpB = vnoise(seaP * 1.25 + vec2(-5.3, -t * 0.12));
            float causticA = sin(seaP.x * 3.8 + seaP.y * 2.4 + nrm.x * 2.0 + hC * 4.0 + t * 0.80 + (warpA - 0.5) * 4.5);
            float causticB = sin(seaP.x * -1.8 + seaP.y * 5.2 - nrm.z * 2.0 - hC * 3.2 - t * 0.55 + 1.7 + (warpB - 0.5) * 4.0);
            float caustic = pow(clamp(1.0 - abs(causticA * causticB), 0.0, 1.0), 7.0);
            float flowFire = caustic * (sunBroad * 0.75 + sunSharp * 0.45) * distFade;
            vec3 fireHue = spectrum(hC * 2.4 + seaP.x * 0.08 + seaP.y * 0.05 + t * 0.08);
            seaCol += fireHue * flowFire * 0.60;

            // 受光波面的薄彩光泽，让大面积的太阳反光也有柔和虹彩层次。
            float sheen = sunBroad * (0.5 + 0.5 * sin(seaP.x * 1.7 + seaP.y * 1.2 + hC * 3.0 + t * 0.30));
            seaCol += spectrum(hC * 1.3 + nrm.x * 2.0 + t * 0.04) * sheen * 0.10 * distFade;

            // 浪脊上流动的细彩光带，让火彩沿浪形游走。
            float ribbon = pow(0.5 + 0.5 * sin(hC * 9.0 - t * 0.9 + seaP.x * 2.5 + nrm.x * 4.0), 9.0);
            seaCol += spectrum(hC * 2.7 + t * 0.12 + seaP.y * 0.2) * ribbon * (0.06 + 0.10 * crestFactor) * distFade;

            // 远景柔和海天雾化衔接
            float fogAmt = smoothstep(32.0, 185.0, dist);
            col = mix(seaCol, horizonSkyCol, fogAmt);
          }

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `;

      function ensureOverlay() {
        if (overlay) return;
        overlay = document.createElement('div');
        overlay.className = 'diamond-sea-overlay';
        overlay.innerHTML =
          '<canvas id="diamondSeaFullscreenCanvas"></canvas>' +
          '<button class="ocean-toggle-btn diamond-sea-return-btn" type="button" aria-label="返回灰境 WIKI 界面">' +
          '<span class="ocean-toggle-code">PRISM SEA // RETURN</span>' +
          '<span class="ocean-toggle-label"><span class="ocean-toggle-dot" aria-hidden="true"></span>回去</span>' +
          '</button>';
        document.body.appendChild(overlay);
        canvas = overlay.querySelector('canvas');
        overlay.querySelector('.diamond-sea-return-btn').addEventListener('click', closeSea);

        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          gl = null;
          stopLoop();
        }, false);
        canvas.addEventListener('webglcontextrestored', () => {
          if (open && setupGL()) {
            resize();
            syncRunState();
          }
        }, false);
      }

      function setupGL() {
        if (gl) return true;
        gl = canvas.getContext('webgl', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'low-power',
          preserveDrawingBuffer: false
        }) || canvas.getContext('experimental-webgl');
        if (!gl) return false;
        function compile(type, src) {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
          return sh;
        }
        const vs = compile(gl.VERTEX_SHADER, VS_SRC);
        const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
        if (!vs || !fs) { gl = null; return false; }
        program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl = null; return false; }

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(program, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        uRes = gl.getUniformLocation(program, 'uRes');
        uTime = gl.getUniformLocation(program, 'uTime');
        uYaw = gl.getUniformLocation(program, 'uYaw');
        return true;
      }

      // 与主海洋完全相同的分辨率预算、DPR 上限、动态视口与 viewport 更新方式。
      function resize() {
        if (!canvas) return;
        const vw = Math.max(1, Math.round(window.innerWidth || 1280));
        let vh;
        if (isMobileGpu) {
          if (Math.abs(vw - stableMobileWidth) > 2) {
            stableMobileWidth = vw;
            stableMobileHeight = 0;
          }
          if (!stableMobileHeight) {
            stableMobileHeight = Math.max(
              window.innerHeight || 0,
              window.visualViewport ? window.visualViewport.height : 0,
              window.screen ? window.screen.height : 0
            );
          }
          vh = stableMobileHeight;
        } else {
          vh = window.innerHeight || 720;
        }
        vh = Math.max(1, Math.round(vh));
        const dpr = Math.min(window.devicePixelRatio || 1, isMobileGpu ? 0.9 : 1.2);
        const maxW = isMobileGpu ? 460 : 1360;
        const maxPixels = isMobileGpu ? 210000 : 1100000;
        let scale = Math.min(dpr, maxW / Math.max(vw, 1));
        const pxScale = Math.sqrt(maxPixels / Math.max(vw * vh, 1));
        scale = Math.min(scale, pxScale);
        const targetW = Math.max(240, Math.round(vw * scale));
        const targetH = Math.max(180, Math.round(vh * scale));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      }

      function renderFrame(elapsedSec) {
        if (!gl || !canvas) return;
        gl.useProgram(program);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, elapsedSec);
        gl.uniform1f(uYaw, yaw);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      function tick(now) {
        if (!running) return;
        const frameDeltaMs = Math.min(100, Math.max(0, now - lastTickNow));
        const dt = Math.min(0.1, Math.max(0.001, frameDeltaMs * 0.001));
        lastTickNow = now;
        const transitioning =
          isDraggingOcean ||
          Math.abs(yawVel) > 0.002 ||
          Math.abs(targetYaw - yaw) > 0.001;

        // 松手惯性滑行，与主海洋同一阻尼与阻尼系数。
        if (!isDraggingOcean && Math.abs(yawVel) > 0.0005) {
          targetYaw += yawVel * dt;
          yawVel *= Math.exp(-dt * 4.8);
          if (Math.abs(yawVel) <= 0.0005) yawVel = 0;
        }
        if (Math.abs(targetYaw - yaw) > 0.0002) {
          yaw += (targetYaw - yaw) * Math.min(1, dt * (isDraggingOcean ? 18 : 6.5));
        } else {
          yaw = targetYaw;
        }

        // 桌面端限制到约 60fps；拖动或惯性滑行时仍保持全帧率。
        if (!isMobileGpu) {
          if (transitioning) {
            desktopFrameBudget = 0;
          } else {
            const desktopFrameMs = 1000 / 60;
            desktopFrameBudget += frameDeltaMs;
            if (desktopFrameBudget < desktopFrameMs - 0.5) {
              rafId = requestAnimationFrame(tick);
              return;
            }
            desktopFrameBudget = Math.max(0, desktopFrameBudget - desktopFrameMs);
          }
        }

        // 移动端观海约 33fps、拖动/惯性态约 50fps，与主海洋一致。
        if (isMobileGpu) {
          const minInterval = transitioning ? 20 : 30;
          if (now - lastRenderNow < minInterval) {
            rafId = requestAnimationFrame(tick);
            return;
          }
        }
        lastRenderNow = now;
        const elapsedSec = pausedElapsed + (now - startTime) * 0.001;
        renderFrame(elapsedSec);
        rafId = requestAnimationFrame(tick);
      }

      function startLoop() {
        if (!open || !gl) return;
        resize();
        if (reduceMotion.matches) {
          stopLoop();
          renderFrame(pausedElapsed || 12.0);
          return;
        }
        if (running) return;
        running = true;
        startTime = performance.now();
        lastTickNow = startTime;
        desktopFrameBudget = 0;
        rafId = requestAnimationFrame(tick);
      }

      function stopLoop() {
        if (running) {
          pausedElapsed += (performance.now() - startTime) * 0.001;
          running = false;
        }
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      function isActive() { return open && !document.hidden; }
      function syncRunState() { if (isActive()) startLoop(); else stopLoop(); }

      // 观海模式左右拖动环视（支持手机触控与鼠标拖拽，带惯性阻尼）——参数与主海洋一致。
      function beginOceanDrag(clientX, pointerId) {
        if (!open) return;
        isDraggingOcean = true;
        activeDragId = pointerId;
        lastDragX = clientX;
        lastDragTime = performance.now();
        yawVel = 0;
        if (overlay) overlay.classList.add('is-dragging');
        document.body.classList.add('is-ocean-dragging');
      }

      function moveOceanDrag(clientX) {
        if (!isDraggingOcean) return;
        const now = performance.now();
        const dx = clientX - lastDragX;
        const dt = Math.max(0.008, (now - lastDragTime) * 0.001);
        lastDragX = clientX;
        lastDragTime = now;
        const sens = (Math.PI * 0.85) / Math.max(window.innerWidth || 390, 320);
        const deltaYaw = -dx * sens;
        targetYaw += deltaYaw;
        yawVel = yawVel * 0.35 + (deltaYaw / dt) * 0.65;
        if (reduceMotion.matches) {
          yaw = targetYaw;
          renderFrame(pausedElapsed || 12.0);
        }
      }

      function endOceanDrag() {
        if (!isDraggingOcean) return;
        isDraggingOcean = false;
        activeDragId = null;
        if (overlay) overlay.classList.remove('is-dragging');
        document.body.classList.remove('is-ocean-dragging');
      }

      window.addEventListener('pointerdown', (e) => {
        if (!open) return;
        if (e.target && e.target.closest && e.target.closest('button')) return;
        if (activeDragId !== null) return;
        beginOceanDrag(e.clientX, e.pointerId);
      }, { passive: true });

      window.addEventListener('pointermove', (e) => {
        if (!isDraggingOcean || e.pointerId !== activeDragId) return;
        moveOceanDrag(e.clientX);
      }, { passive: true });

      window.addEventListener('pointerup', (e) => {
        if (e.pointerId === activeDragId) endOceanDrag();
      }, { passive: true });

      window.addEventListener('pointercancel', (e) => {
        if (e.pointerId === activeDragId) endOceanDrag();
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (isDraggingOcean && open) e.preventDefault();
      }, { passive: false });

      window.addEventListener('resize', () => {
        if (!canvas) return;
        resize();
        if (open && !document.hidden) renderFrame(pausedElapsed || 12.0);
      }, { passive: true });

      document.addEventListener('visibilitychange', syncRunState);
      if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', syncRunState);

      function openSea() {
        if (open) return;
        ensureOverlay();
        if (!setupGL()) return;
        yaw = 0;
        targetYaw = 0;
        yawVel = 0;
        isDraggingOcean = false;
        activeDragId = null;
        // 首次打开时先触发一次样式计算，让新插入的覆盖层也能走完整的 0.8s 淡入。
        void overlay.offsetWidth;
        open = true;
        overlay.classList.add('is-open');
        document.body.classList.add('diamond-sea-open');
        if (typeof window.syncDiamondSalonWebGL === 'function') {
          window.syncDiamondSalonWebGL(false);
        }
        syncRunState();
      }

      function closeSea() {
        if (!open) return;
        open = false;
        stopLoop();
        isDraggingOcean = false;
        activeDragId = null;
        yaw = 0;
        targetYaw = 0;
        yawVel = 0;
        if (overlay) overlay.classList.remove('is-open', 'is-dragging');
        document.body.classList.remove('diamond-sea-open', 'is-ocean-dragging');
        const salonPage = document.getElementById('market-page-fragrance-salon');
        if (salonPage && !salonPage.hidden && typeof window.syncDiamondSalonWebGL === 'function') {
          window.syncDiamondSalonWebGL(true);
        }
      }

      document.addEventListener('click', (e) => {
        if (e.target.closest('#fragranceViewOceanBtn')) {
          const salonPage = document.getElementById('market-page-fragrance-salon');
          const marketView = document.getElementById('view-market');
          if (!salonPage || salonPage.hidden || !marketView || !marketView.classList.contains('active')) return;
          openSea();
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && open) closeSea();
      });
    })();
  