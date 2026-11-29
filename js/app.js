/* 主应用：路由、首页、章节渲染、导航、档案 */
(function () {
  const C = () => window.CMA_CONTENT;
  const S = () => window.CMAStore;
  const E = () => window.CMAExercises;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let state = { view: 'home', book: null, chapter: null };

  const app = {
    toast(msg) {
      document.querySelectorAll('.toast').forEach(t => t.remove());
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2600);
    },

    init() {
      const hash = location.hash.replace(/^#\/?/, '');
      if (hash.startsWith('chapter/')) {
        const [, book, ch] = hash.split('/');
        this.renderChapter(book, ch);
      } else if (hash.startsWith('book/')) {
        this.renderBook(hash.split('/')[1]);
      } else {
        this.renderHome();
      }
      window.addEventListener('hashchange', () => this.init());
    },

    updateProgress() {
      const all = [];
      Object.keys(C().books).forEach(b => {
        (C().books[b].chapters || []).forEach(ch => all.push(ch.id));
      });
      const done = all.filter(id => S().isDone(id)).length;
      const pct = all.length ? Math.round(done / all.length * 100) : 0;
      const bar = document.querySelector('#global-progress-bar');
      const label = document.querySelector('#global-progress-label');
      if (bar) bar.style.width = pct + '%';
      if (label) label.textContent = `${done}/${all.length} 章`;
      document.querySelectorAll('.chapter-link').forEach(a => {
        a.classList.toggle('done', S().isDone(a.getAttribute('data-ch')));
      });
    },

    topbar(crumb) {
      return `<header class="topbar">
        <div class="brand" onclick="location.hash='/'"><span class="brand-mark">知</span><span>认知武学典籍</span></div>
        <div class="crumb">${crumb || ''}</div>
        <div class="topbar-spacer"></div>
        <div class="progress-ring"><span id="global-progress-label">0/0 章</span><div class="progress-bar"><i id="global-progress-bar" style="width:0%"></i></div></div>
        <button class="icon-btn" onclick="CMA.openArchive()">认知档案</button>
        <button class="icon-btn" onclick="CMA.openTools()">工具</button>
      </header>`;
    },

    /* ---------- 首页 ---------- */
    renderHome() {
      state = { view: 'home', book: null, chapter: null };
      document.body.setAttribute('data-book', '');
      const books = C().books;
      const totalCh = Object.values(books).reduce((n, b) => n + (b.chapters || []).length, 0);
      const doneCh = Object.values(books).reduce((n, b) => n + (b.chapters || []).filter(c => S().isDone(c.id)).length, 0);
      const cards = Object.keys(books).map((bid, i) => {
        const b = books[bid];
        const chs = b.chapters || [];
        const done = chs.filter(c => S().isDone(c.id)).length;
        const pct = chs.length ? Math.round(done / chs.length * 100) : 0;
        return `<div class="stage-card" onclick="location.hash='book/${bid}'">
          ${b.cover ? `<div class="stage-cover"><img src="${esc(b.cover)}" alt="${esc(b.title)}主题插画" loading="lazy"></div>` : ''}
          <div class="stage-num">第 ${b.stage || i + 1} 阶段 · ${esc(b.stageName || '')}</div>
          <h3>${esc(b.title)}</h3>
          <div class="orig">${esc(b.subtitle)} · ${esc(b.author)}</div>
          <div class="q">${esc(b.coreQuestion)}</div>
          <div class="desc">${esc(b.description)}</div>
          <div class="foot"><span>${done}/${chs.length} 章</span><div class="bar"><i style="width:${pct}%"></i></div><span>${pct}%</span></div>
        </div>`;
      }).join('');

      document.body.innerHTML = this.topbar() + `<main class="home">
        <div class="home-hero">
          <div class="kicker">THREE PATHS TO CLEARER THINKING</div>
          <h1>认知武学典籍<br><em>三大心法修炼系统</em></h1>
          <p>通过理性、哲学与现实案例，重构认知模型，提升独立思考能力。目标不是记住三部作品讲了什么，而是逐渐拥有它们所训练的思维能力。</p>
          <div class="home-stats">
            <div><b>3</b><span>部典籍</span></div>
            <div><b>${totalCh}</b><span>个章节</span></div>
            <div><b>${doneCh}</b><span>已完成</span></div>
            <div><b>${S().getNotes().length}</b><span>条笔记</span></div>
          </div>
        </div>
        <div class="home-section">
          <h2>三条修炼路径</h2>
          <div class="stage-row">${cards}</div>
        </div>
        <div class="home-section">
          <h2>推荐学习顺序</h2>
          <div class="path-box">
            <div class="path-step"><b>阶段一</b><p>发现自己可能想错了——建立认知纠错机制，破除错误信念。</p></div>
            <div class="path-step"><b>阶段二</b><p>发现自己理解世界的方式有局限——重构价值与认识的方式。</p></div>
            <div class="path-step"><b>阶段三</b><p>把新的思维方式应用到复杂现实——跨学科分析与推理。</p></div>
          </div>
        </div>
        <div class="home-section">
          <h2>长期训练</h2>
          <div class="tool-row">
            <div class="tool-card" onclick="CMA.openArchive()"><h4>个人认知档案</h4><p>记录观点的改变、促成的证据与仍存的疑问。</p></div>
            <div class="tool-card" onclick="CMA.openTools()"><h4>备份与导出</h4><p>JSON 全量备份、Markdown 档案导出、笔记管理。</p></div>
          </div>
        </div>
      </main>`;
      this.updateProgress();
    },

    /* ---------- 典籍目录页 ---------- */
    renderBook(bid) {
      const b = C().books[bid];
      if (!b) { this.renderHome(); return; }
      state = { view: 'book', book: bid, chapter: null };
      document.body.setAttribute('data-book', bid);
      const chs = b.chapters || [];
      const rows = chs.map(ch => {
        const done = S().isDone(ch.id);
        const planned = ch.status === 'planned';
        return `<li><button class="chapter-link ${done ? 'done' : ''} ${planned ? 'planned' : ''}" data-ch="${ch.id}"
          ${planned ? 'disabled' : `onclick="location.hash='chapter/${bid}/${ch.id}'"`}>
          <span class="idx">${String(ch.index).padStart(2, '0')}</span>
          <span>${esc(ch.title)}${ch.subtitle ? `<br><small style="color:var(--text-faint);font-weight:400">${esc(ch.subtitle)}</small>` : ''}</span>
          ${planned ? '<span class="badge">待制作</span>' : '<span class="dot"></span>'}
        </button></li>`;
      }).join('');
      const done = chs.filter(c => S().isDone(c.id)).length;

      document.body.innerHTML = this.topbar(`<b>${esc(b.title)}</b> · 课程目录`) + `<div class="layout">
        <aside class="sidebar">
          <div class="panel"><h3>典籍切换</h3><div class="book-switch">${this.bookTabs(bid)}</div></div>
          <div class="panel"><h3>课程目录</h3><ul class="chapter-list">${rows}</ul></div>
        </aside>
        <main class="main"><article class="article">
          <div class="article-hero book-hero">
            ${b.cover ? `<img class="book-hero-art" src="${esc(b.cover)}" alt="${esc(b.title)}主题插画">` : ''}
            <span class="eyebrow">第 ${b.stage} 阶段 · ${esc(b.stageName)}</span>
            <h1>${esc(b.title)}</h1>
            <p class="sub">${esc(b.description)}</p>
            <div class="meta"><span>作者：${esc(b.author)}</span><span>修炼方向：${esc(b.direction)}</span><span>已完成 ${done}/${chs.length} 章</span></div>
          </div>
          <div class="section">
            <h2 style="margin-top:0;color:var(--accent-light)">这一阶段要解决什么问题</h2>
            <p style="color:var(--text-dim)">${esc(b.coreQuestion)}</p>
            <div class="reveal"><b>关于原作：</b>${esc(b.sourceNote || '')}</div>
          </div>
          <div class="section">
            <h2 style="margin-top:0;color:var(--accent-light)">从这里开始</h2>
            <div class="path-box">
              ${chs.filter(c => c.status !== 'planned').slice(0, 2).map(c =>
                `<div class="tool-card" onclick="location.hash='chapter/${bid}/${c.id}'"><h4>${c.index}. ${esc(c.title)}</h4><p>${esc(c.subtitle)} · 约 ${c.minutes} 分钟</p></div>`
              ).join('')}
            </div>
          </div>
        </article></main>
        <aside class="rail"><div class="panel"><h3>修炼方向</h3><div class="keyterms"><span>${esc(b.direction)}</span><span>${esc(b.stageName)}</span></div></div></aside>
      </div>`;
      this.updateProgress();
    },

    bookTabs(active) {
      return Object.keys(C().books).map((bid, i) => {
        const b = C().books[bid];
        return `<button class="book-tab ${bid === active ? 'active' : ''}" onclick="location.hash='book/${bid}'">
          <span class="num">${i + 1}</span><span>${esc(b.title)}<small>${esc(b.direction)}</small></span>
        </button>`;
      }).join('');
    },

    /* ---------- 章节页 ---------- */
    renderChapter(bid, cid) {
      const book = C().books[bid];
      const ch = book && book.chaptersData ? book.chaptersData[cid] : null;
      if (!ch) { this.renderBook(bid); return; }
      state = { view: 'chapter', book: bid, chapter: cid };
      document.body.setAttribute('data-book', bid);

      const s = ch.sections || {};
      const concepts = (s.concepts || []).map((c, i) =>
        `<div class="concept ${i === 0 ? 'open' : ''}">
          <div class="concept-head"><h3>${esc(c.name)}</h3><span class="concept-tag">${esc(c.tag)}</span><span class="chevron">⌄</span></div>
          <div class="concept-body"><dl>
            <dt>它是什么</dt><dd>${esc(c.definition)}</dd>
            <dt>解决什么问题</dt><dd>${esc(c.solves)}</dd>
            <dt>为什么成立</dt><dd>${esc(c.why)}</dd>
            <dt>适用边界</dt><dd>${esc(c.limit)}</dd>
            <dt>最容易误解</dt><dd>${esc(c.misunderstanding)}</dd>
            ${c.boundaryNote ? `<dt>边界补充</dt><dd class="boundary-note">${esc(c.boundaryNote)}</dd>` : ''}
          </dl></div>
        </div>`
      ).join('');

      const steps = (s.mechanism && s.mechanism.steps || []).map(st =>
        `<div class="step"><div class="step-n">${st.n}</div><div><div class="step-name">${esc(st.name)}</div><div class="step-detail">${esc(st.detail)}</div></div></div>`
      ).join('');

      const figs = (ch.visuals || []).map(v =>
        `<figure class="figure"><img src="${esc(v.file)}" alt="${esc(v.caption)}"><figcaption>${esc(v.caption)}</figcaption></figure>`
      ).join('');

      const cases = (s.cases || []).map(c =>
        `<div class="case"><div class="kind">${esc(c.label)}</div><h4>${esc(c.title)}</h4><p>${esc(c.body)}</p><div class="analysis"><b>分析：</b>${esc(c.analysis)}</div></div>`
      ).join('');

      const b = s.boundaries || {};
      const boundaries = `<div class="boundary-grid">
        <div class="boundary support"><b>✓ 支持案例</b>${esc(b.support)}</div>
        <div class="boundary counter"><b>✗ 反例</b>${esc(b.counter)}</div>
        <div class="boundary limit"><b>◈ 适用边界</b>${esc(b.limit)}</div>
        <div class="boundary misuse"><b>! 容易误用</b>${esc(b.misuse)}</div>
      </div>`;

      const transfer = (s.transfer || []).map(t =>
        `<div class="transfer"><div class="domain">${esc(t.domain)}</div><div class="q">${esc(t.question)}</div><div class="hint">提示：${esc(t.hint)}</div></div>`
      ).join('');

      const sources = (ch.sources || []).map(src =>
        `<li><a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.label)}</a> — ${esc(src.note)}</li>`
      ).join('');

      const idx = book.chapters.findIndex(c => c.id === cid);
      const prev = book.chapters[idx - 1];
      const next = book.chapters[idx + 1];
      const ctx = { chapterId: cid, bookTitle: book.title, chapterTitle: `${ch.index}. ${ch.title}` };

      document.body.innerHTML = this.topbar(`<b>${esc(book.title)}</b> › 第 ${ch.index} 章 ${esc(ch.title)}`) + `<div class="layout">
        <aside class="sidebar">
          <div class="panel"><h3>典籍切换</h3><div class="book-switch">${this.bookTabs(bid)}</div></div>
          <div class="panel"><h3>课程目录</h3><ul class="chapter-list">${book.chapters.map(c =>
            `<li><button class="chapter-link ${c.id === cid ? 'active' : ''} ${S().isDone(c.id) ? 'done' : ''} ${c.status === 'planned' ? 'planned' : ''}" data-ch="${c.id}"
              ${c.status === 'planned' ? 'disabled' : `onclick="location.hash='chapter/${bid}/${c.id}'"`}>
              <span class="idx">${String(c.index).padStart(2, '0')}</span><span>${esc(c.title)}</span><span class="dot"></span>
            </button></li>`).join('')}</ul></div>
          <div class="panel"><h3>全站搜索</h3><div class="search-box"><input id="site-search" placeholder="搜索章节、概念……"></div><div class="search-results" id="search-results"></div></div>
        </aside>

        <main class="main"><article class="article" id="chapter-article">
          <div class="article-hero">
            <span class="eyebrow">第 ${ch.index} 章 · 约 ${ch.estimatedMinutes} 分钟</span>
            <h1>${esc(ch.title)}</h1>
            <p class="sub">${esc(ch.subtitle)}</p>
            <div class="meta"><span>${esc(book.title)}</span><span>${esc(ch.learningObjectives.length)} 个学习目标</span><span>${(ch.sources || []).length} 条来源</span></div>
          </div>

          ${E().renderHook(s.hook)}

          <div class="section" id="sec-objectives">
            <div class="section-head"><h2>这一章要带走什么</h2><span class="tag">学习目标</span></div>
            <ol style="margin:0;padding-left:22px;color:var(--text-dim)">${(ch.learningObjectives || []).map(o => `<li style="margin:6px 0">${esc(o)}</li>`).join('')}</ol>
          </div>

          <div class="section" id="sec-concepts">
            <div class="section-head"><h2>概念拆解</h2><span class="tag">点击展开</span></div>
            <div class="concept-grid">${concepts}</div>
          </div>

          <div class="section" id="sec-mechanism">
            <div class="section-head"><h2>机制分析</h2><span class="tag">为什么会这样</span></div>
            <p class="mechanism-intro">${esc(s.mechanism.intro)}</p>
            ${s.mechanism.note ? `<div class="model-note"><b>关于这个模型：</b>${esc(s.mechanism.note)}</div>` : ''}
            <div class="steps">${steps}</div>
            ${figs}
          </div>

          <div class="section" id="sec-cases">
            <div class="section-head"><h2>三个案例</h2><span class="tag">日常 · 商业科技 · 特殊</span></div>
            <div class="case-grid">${cases}</div>
          </div>

          <div class="section" id="sec-boundaries">
            <div class="section-head"><h2>反例与边界</h2><span class="tag">不把模型当万能公式</span></div>
            ${boundaries}
          </div>

          ${E().renderInteractive(s.interactive, cid)}

          <div class="section" id="sec-transfer">
            <div class="section-head"><h2>迁移到现实</h2><span class="tag">今天学到的能用在哪</span></div>
            <div class="transfer-grid">${transfer}</div>
          </div>

          ${E().renderDrill(ch.drill)}

          ${E().renderQuiz(s.quiz)}

          ${E().renderBreakthrough(ch.breakthrough)}

          <div class="section" id="sec-sources">
            <div class="section-head"><h2>资料来源</h2><span class="tag">可核查</span></div>
            <div class="reveal" style="margin-bottom:12px">${esc(ch.sourceNote || '')}</div>
            <ul style="color:var(--text-dim);font-size:13px;padding-left:20px">${sources}</ul>
          </div>

          <div class="article-foot">
            <button class="btn" ${prev ? `onclick="location.hash='chapter/${bid}/${prev.id}'"` : 'disabled'}>← 上一章</button>
            <button class="btn" onclick="CMA.openNotes('${cid}')">写笔记</button>
            <button class="btn" ${next ? `onclick="location.hash='chapter/${bid}/${next.id}'"` : 'disabled'}>下一章 →</button>
          </div>
        </article></main>

        <aside class="rail">
          <div class="panel"><h3>本章目录</h3><ul class="toc">
            <li><a href="#sec-hook">先想一下</a></li>
            <li><a href="#sec-objectives">学习目标</a></li>
            <li><a href="#sec-concepts">概念拆解</a></li>
            <li><a href="#sec-mechanism">机制分析</a></li>
            <li><a href="#sec-cases">三个案例</a></li>
            <li><a href="#sec-boundaries">反例与边界</a></li>
            <li><a href="#sec-interactive">动手推演</a></li>
            <li><a href="#sec-transfer">迁移到现实</a></li>
            ${ch.drill ? '<li><a href="#sec-drill">实战修炼</a></li>' : ''}
            <li><a href="#sec-quiz">修炼测试</a></li>
            <li><a href="#sec-breakthrough">突破卡片</a></li>
            <li><a href="#sec-sources">资料来源</a></li>
          </ul></div>
          <div class="panel"><h3>关键概念</h3><div class="keyterms">${(s.concepts || []).map(c => `<span>${esc(c.name)}</span>`).join('')}</div></div>
          <div class="panel"><h3>学习提示</h3><p style="color:var(--text-dim);font-size:12px;margin:0">先自己判断，再看解析。概念卡可以展开；互动和测验的反馈会解释「为什么」。</p></div>
        </aside>
      </div>`;

      E().bindHook(document, s.hook);
      E().bindInteractives(document, s.interactive, ctx);
      E().bindDrill(document, ch.drill, ctx);
      E().bindQuiz(document, s.quiz, cid);
      E().bindCards(document, ch.breakthrough, cid);

      document.querySelectorAll('.concept-head').forEach(h => {
        h.addEventListener('click', () => h.parentElement.classList.toggle('open'));
      });

      const search = document.querySelector('#site-search');
      if (search) search.addEventListener('input', e => this.doSearch(e.target.value));

      this.updateProgress();
    },

    doSearch(q) {
      const box = document.querySelector('#search-results');
      if (!box) return;
      q = q.trim().toLowerCase();
      if (!q) { box.innerHTML = ''; return; }
      const hits = [];
      Object.keys(C().books).forEach(bid => {
        const b = C().books[bid];
        (b.chapters || []).forEach(c => {
          if ((c.title + (c.subtitle || '')).toLowerCase().includes(q)) {
            hits.push({ label: `${b.title} · ${c.index}. ${c.title}`, hash: `chapter/${bid}/${c.id}` });
          }
          const data = b.chaptersData && b.chaptersData[c.id];
          if (data && data.sections && data.sections.concepts) {
            data.sections.concepts.forEach(con => {
              if (con.name.toLowerCase().includes(q) || con.definition.toLowerCase().includes(q)) {
                hits.push({ label: `概念：${con.name}（${c.title}）`, hash: `chapter/${bid}/${c.id}` });
              }
            });
          }
        });
      });
      const notes = S().getNotes().filter(n => (n.text || '').toLowerCase().includes(q));
      notes.forEach(n => hits.push({ label: `笔记：${(n.text || '').slice(0, 30)}…`, hash: '' }));
      box.innerHTML = hits.length
        ? hits.slice(0, 12).map(h => `<button onclick="${h.hash ? `location.hash='${h.hash}'` : 'CMA.openArchive()'}">${esc(h.label)}</button>`).join('')
        : '<div class="empty">没有找到相关内容</div>';
    },

    /* ---------- 弹层 ---------- */
    closeModal() { const m = document.querySelector('.modal-mask'); if (m) m.remove(); },
    modal(html) {
      this.closeModal();
      const mask = document.createElement('div');
      mask.className = 'modal-mask';
      mask.innerHTML = `<div class="modal">${html}</div>`;
      mask.addEventListener('click', e => { if (e.target === mask) this.closeModal(); });
      document.body.appendChild(mask);
    },

    openNotes(chapterId) {
      const notes = S().getNotes().filter(n => !chapterId || n.chapterId === chapterId);
      const chapters = [];
      Object.keys(C().books).forEach(bid => (C().books[bid].chapters || []).forEach(c => chapters.push({ id: c.id, title: `${C().books[bid].title} · ${c.title}` })));
      this.modal(`<h2>写笔记</h2>
        <div class="row"><label>章节</label><select id="note-chapter" class="btn" style="width:100%">
          ${chapters.map(c => `<option value="${c.id}" ${c.id === chapterId ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}
        </select></div>
        <div class="row"><label>笔记内容</label><textarea class="note-input" id="note-text" placeholder="记下你的疑问、反驳、或者突然想通的地方……"></textarea></div>
        <div class="modal-actions"><button class="btn" onclick="CMA.closeModal()">取消</button><button class="btn btn-primary" onclick="CMA.saveNote()">保存笔记</button></div>
        <h3 style="font-size:15px;margin-top:24px">已有笔记（${notes.length}）</h3>
        <ul class="note-list">${notes.length ? notes.map(n => `<li>${esc(n.text)}<div class="meta2">${new Date(n.at).toLocaleString('zh-CN')} <button class="btn" style="padding:2px 8px;font-size:11px" onclick="CMA.deleteNote('${n.id}')">删除</button></div></li>`).join('') : '<div class="empty">暂无笔记</div>'}</ul>`);
    },

    saveNote() {
      const text = document.querySelector('#note-text').value.trim();
      if (!text) { this.toast('请先写点什么'); return; }
      const cid = document.querySelector('#note-chapter').value;
      let title = '';
      Object.keys(C().books).forEach(bid => (C().books[bid].chapters || []).forEach(c => { if (c.id === cid) title = `${C().books[bid].title} · ${c.title}`; }));
      S().addNote({ text, chapterId: cid, chapterTitle: title });
      this.closeModal();
      this.toast('笔记已保存');
    },

    deleteNote(id) { S().removeNote(id); this.openNotes(); },

    openArchive() {
      const p = S().getProfile();
      const drills = S().getDrills();
      const drillRows = [];
      Object.keys(drills).forEach(cid => {
        const list = Array.isArray(drills[cid]) ? drills[cid] : [];
        if (!list.length) return;
        let title = cid;
        Object.keys(C().books).forEach(bid => {
          const ch = C().books[bid].chaptersData && C().books[bid].chaptersData[cid];
          if (ch && ch.drill) title = `${C().books[bid].title} · ${ch.drill.title}`;
        });
        list.forEach(r => drillRows.push({ cid, r, title }));
      });
      this.modal(`<h2>个人认知档案</h2>
        <p style="color:var(--text-dim);font-size:13px;margin-top:0">记录「我以前怎么想 → 现在怎么想 → 为什么改变」。这些记录会随 Markdown 一起导出。</p>
        <div class="row"><label>以前的观点</label><textarea class="note-input" id="pf-old" style="min-height:70px" placeholder="我以前确信……"></textarea></div>
        <div class="row"><label>现在的观点</label><textarea class="note-input" id="pf-new" style="min-height:70px" placeholder="现在我认为……"></textarea></div>
        <div class="row"><label>为什么改变 / 促成改变的证据</label><textarea class="note-input" id="pf-why" style="min-height:70px"></textarea></div>
        <div class="row"><label>仍然存在的疑问</label><textarea class="note-input" id="pf-q" style="min-height:60px"></textarea></div>
        <div class="modal-actions"><button class="btn" onclick="CMA.closeModal()">取消</button><button class="btn btn-primary" onclick="CMA.saveProfile()">存入档案</button></div>
        <h3 style="font-size:15px;margin-top:24px">历史记录（${p.length}）</h3>
        <ul class="note-list">${p.length ? p.map(x => `<li><b>${esc(x.oldView || '')}</b> → ${esc(x.newView || '')}<div class="meta2">${new Date(x.at).toLocaleString('zh-CN')}</div></li>`).join('') : '<div class="empty">暂无记录</div>'}</ul>
        <h3 style="font-size:15px;margin-top:24px">实战修炼记录（${drillRows.length}）</h3>
        <ul class="note-list">${drillRows.length ? drillRows.map(x => `<li>${esc(x.title)}<div class="meta2">${new Date(x.r.at).toLocaleString('zh-CN')} · <button class="btn" style="padding:2px 8px;font-size:11px" onclick="CMA.openArchiveDrill('${x.cid}','${x.r.id}')">查看</button></div></li>`).join('') : '<div class="empty">暂无实战记录</div>'}</ul>`);
    },

    openArchiveDrill(cid, id) {
      const record = S().getDrills(cid).find(r => r.id === id);
      let drill = null, chapterTitle = cid;
      Object.keys(C().books).forEach(bid => {
        const b = C().books[bid];
        const ch = b.chaptersData && b.chaptersData[cid];
        if (ch && ch.drill) { drill = ch.drill; chapterTitle = `${b.title} · ${ch.title}`; }
      });
      if (!record || !drill) { this.toast('找不到这条记录'); return; }
      this.modal(`<h2>${esc(drill.title)}</h2>
        <p style="color:var(--text-dim);font-size:12px;margin-top:0">${esc(chapterTitle)} · 保存于 ${new Date(record.at).toLocaleString('zh-CN')}</p>
        ${(drill.steps || []).map(st => {
          const sv = (record.values && record.values[st.id]) || {};
          return `<div class="drill-view-step"><b>${esc(st.label)}</b>${(st.fields || []).map(f => {
            const v = sv[f.key];
            const shown = Array.isArray(v) ? v.join('、') : (v == null || v === '' ? '—' : String(v));
            return `<div class="drill-view-field"><span>${esc(f.label)}</span><div>${esc(shown)}</div></div>`;
          }).join('')}</div>`;
        }).join('')}
        <div class="modal-actions"><button class="btn" onclick="CMA.closeModal()">关闭</button></div>`);
    },

    saveProfile() {
      const oldView = document.querySelector('#pf-old').value.trim();
      const newView = document.querySelector('#pf-new').value.trim();
      if (!oldView && !newView) { this.toast('请至少填写一个观点'); return; }
      S().addProfile({
        oldView, newView,
        why: document.querySelector('#pf-why').value.trim(),
        questions: document.querySelector('#pf-q').value.trim()
      });
      this.closeModal();
      this.toast('已存入认知档案');
    },

    openTools() {
      const notes = S().getNotes().length, prof = S().getProfile().length, fav = S().getFavorites().length;
      const drillCount = Object.values(S().getDrills()).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
      this.modal(`<h2>工具：备份、导出与恢复</h2>
        <div class="reveal" style="margin-bottom:18px">当前数据：${notes} 条笔记 · ${prof} 条认知记录 · ${drillCount} 条实战记录 · ${fav} 张收藏卡片。数据保存在本机浏览器，不会上传。</div>
        <div class="row"><h3 style="font-size:15px">导出</h3>
          <button class="btn" onclick="CMA.download('cma-backup.json', CMAStore.exportJSON(), 'application/json')">↓ 导出 JSON 全量备份</button>
          <button class="btn" style="margin-left:8px" onclick="CMA.download('cma-archive.md', CMAStore.exportMarkdown(), 'text/markdown')">↓ 导出 Markdown 档案</button>
        </div>
        <div class="row" style="margin-top:22px"><h3 style="font-size:15px">恢复</h3>
          <input type="file" id="import-file" accept=".json" style="color:var(--text-dim);font-size:12px">
          <button class="btn" style="margin-left:8px" onclick="CMA.doImport()">导入备份</button>
        </div>
        <div class="modal-actions"><button class="btn" onclick="CMA.closeModal()">关闭</button></div>`);
    },

    download(name, content, type) {
      const blob = new Blob([content], { type: type + ';charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      this.toast('已导出：' + name);
    },

    doImport() {
      const f = document.querySelector('#import-file').files[0];
      if (!f) { this.toast('请先选择备份文件'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          S().importJSON(reader.result);
          this.closeModal();
          this.toast('恢复成功，正在刷新');
          setTimeout(() => location.reload(), 800);
        } catch (e) { this.toast('导入失败：' + e.message); }
      };
      reader.readAsText(f, 'utf-8');
    }
  };

  window.CMA = app;
  document.addEventListener('DOMContentLoaded', () => app.init());
})();
