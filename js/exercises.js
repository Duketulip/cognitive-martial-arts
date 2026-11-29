/* 互动练习与测验引擎 */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const Exercises = {
    /* 渲染认知冲击：先判断后揭晓 */
    renderHook(hook) {
      if (!hook) return '';
      const opts = (hook.options || []).map((o, i) =>
        `<button class="option" data-hook-opt="${i}"><span class="letter">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`
      ).join('');
      return `<div class="section" id="sec-hook">
        <div class="section-head"><h2>先想一下</h2><span class="tag">${esc(hook.eyebrow || '认知冲击')}</span></div>
        <div class="story">${esc(hook.story)}</div>
        <div class="question-box">
          <div class="q">${esc(hook.question)}</div>
          <div class="hook-options">${opts}</div>
          <div class="hook-feedback"></div>
        </div>
        <div class="reveal" style="display:none">${esc(hook.reveal)}</div>
      </div>`;
    },

    bindHook(root, hook) {
      if (!hook) return;
      root.querySelectorAll('[data-hook-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-hook-opt'));
          root.querySelectorAll('[data-hook-opt]').forEach(b => b.classList.remove('correct', 'wrong'));
          const fb = root.querySelector('.hook-feedback');
          const reveal = root.querySelector('#sec-hook .reveal');
          if (i === hook.answer) {
            btn.classList.add('correct');
            fb.innerHTML = `<div class="feedback good"><b>你的判断：</b>${esc(hook.feedback.correct)}</div>`;
          } else {
            btn.classList.add('wrong');
            fb.innerHTML = `<div class="feedback bad"><b>再想想：</b>${esc(hook.feedback.wrong)}</div>`;
          }
          reveal.style.display = 'block';
        });
      });
    },

    /* 互动练习 */
    renderInteractive(list, chapterId) {
      if (!list || !list.length) return '';
      const blocks = list.map((it, idx) => {
        let inner = '';
        if (it.type === 'classify') {
          const chips = ['fact', 'interpretation', 'hypothesis'];
          const labels = { fact: '事实', interpretation: '解释', hypothesis: '假设' };
          inner = (it.items || []).map((item, i) =>
            `<div class="classify-row" data-item="${i}">
              <span class="txt">${esc(item.text)}</span>
              <span class="chips">${chips.map(c => `<button class="chip" data-cat="${c}">${labels[c]}</button>`).join('')}</span>
            </div>`
          ).join('') + `<div class="classify-result"></div>`;
        } else if (it.type === 'choice') {
          inner = (it.options || []).map((o, i) =>
            `<button class="option" data-opt="${i}"><span class="letter">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`
          ).join('') + `<div class="interactive-feedback"></div>`;
        } else if (it.type === 'writing') {
          inner = `<textarea class="note-input" placeholder="${esc(it.placeholder || '')}"></textarea>
            <div style="margin-top:10px"><button class="btn btn-primary" data-save-writing>存入认知档案</button></div>`;
        }
        return `<div class="interactive" id="${esc(it.id)}" data-type="${esc(it.type)}">
          <h3>${esc(it.title)}</h3>
          <div class="instr">${esc(it.instruction)}</div>
          ${inner}
          ${it.note ? `<div class="reveal" style="display:none;margin-top:14px">${esc(it.note)}</div>` : ''}
        </div>`;
      }).join('');
      return `<div class="section" id="sec-interactive">
        <div class="section-head"><h2>动手推演</h2><span class="tag">${list.length} 个练习</span></div>
        ${blocks}
      </div>`;
    },

    bindInteractives(root, list, ctx) {
      if (!list) return;
      list.forEach((it, idx) => {
        const el = root.querySelector('#' + it.id);
        if (!el) return;
        if (it.type === 'classify') {
          const choices = {};
          el.querySelectorAll('.classify-row').forEach(row => {
            const i = Number(row.getAttribute('data-item'));
            row.querySelectorAll('.chip').forEach(chip => {
              chip.addEventListener('click', () => {
                choices[i] = chip.getAttribute('data-cat');
                row.querySelectorAll('.chip').forEach(c => c.classList.remove('sel'));
                chip.classList.add('sel');
              });
            });
          });
          const check = document.createElement('button');
          check.className = 'btn btn-primary';
          check.style.marginTop = '12px';
          check.textContent = '查看解析';
          el.appendChild(check);
          check.addEventListener('click', () => {
            let ok = 0;
            it.items.forEach((item, i) => {
              if (choices[i] === item.answer) ok++;
              const row = el.querySelector(`[data-item="${i}"]`);
              row.querySelectorAll('.chip').forEach(c => {
                c.classList.remove('sel');
                if (c.getAttribute('data-cat') === item.answer) c.classList.add('sel');
              });
            });
            el.querySelector('.classify-result').innerHTML =
              `<div class="feedback ${ok === it.items.length ? 'good' : 'bad'}">分类正确 <b>${ok}/${it.items.length}</b>。${esc(it.note || '')}</div>
               <div style="margin-top:10px;color:var(--text-dim);font-size:12px">${it.items.map(x => `<div>· <b>${esc({fact:'事实',interpretation:'解释',hypothesis:'假设'}[x.answer])}</b>：${esc(x.text)} — ${esc(x.why)}</div>`).join('')}</div>`;
          });
        } else if (it.type === 'choice') {
          el.querySelectorAll('[data-opt]').forEach(btn => {
            btn.addEventListener('click', () => {
              const i = Number(btn.getAttribute('data-opt'));
              el.querySelectorAll('[data-opt]').forEach(b => b.classList.remove('correct', 'wrong'));
              const good = i === it.answer;
              btn.classList.add(good ? 'correct' : 'wrong');
              el.querySelector('.interactive-feedback').innerHTML =
                `<div class="feedback ${good ? 'good' : 'bad'}">${esc(good ? it.feedback.correct : it.feedback.wrong)}</div>`;
              const note = el.querySelector('.reveal');
              if (note) note.style.display = 'block';
            });
          });
        } else if (it.type === 'writing') {
          const btn = el.querySelector('[data-save-writing]');
          const ta = el.querySelector('textarea');
          btn.addEventListener('click', () => {
            if (!ta.value.trim()) { window.CMA.toast('请先写下你的观点'); return; }
            window.CMAStore.addProfile({
              oldView: ta.value.trim(),
              bookTitle: ctx.bookTitle,
              chapterTitle: ctx.chapterTitle,
              kind: 'belief-source'
            });
            window.CMA.toast('已存入个人认知档案');
            btn.textContent = '已保存 ✓';
          });
        }
      });
    },

    /* 测验 */
    renderQuiz(list) {
      if (!list || !list.length) return '';
      const labels = { basic: '基础理解', scenario: '情境应用', counter: '反例分析', open: '开放思考' };
      const items = list.map((q, i) => {
        let input;
        if (q.type === 'open') {
          input = `<textarea class="note-input" data-open="${i}" placeholder="写下你的思考……"></textarea>`;
        } else {
          input = (q.options || []).map((o, j) =>
            `<button class="option" data-q="${i}" data-a="${j}"><span class="letter">${'ABCD'[j]}</span><span>${esc(o)}</span></button>`
          ).join('');
        }
        return `<div class="quiz-item">
          <div class="qnum">第 ${i + 1} 题 · ${labels[q.type] || q.type}</div>
          <div class="qtext">${esc(q.prompt)}</div>
          ${input}
          <div class="q-feedback" data-fb="${i}"></div>
        </div>`;
      }).join('');
      return `<div class="section" id="sec-quiz">
        <div class="section-head"><h2>修炼测试</h2><span class="tag">${list.length} 题</span></div>
        <div id="quiz-items">${items}</div>
        <div class="quiz-score"><span>客观题得分</span><b id="quiz-score-val">—</b><span id="quiz-score-note" style="color:var(--text-dim);font-size:12px"></span></div>
      </div>`;
    },

    bindQuiz(root, list, chapterId) {
      if (!list) return;
      const answers = {};
      const grade = () => {
        const objective = list.filter(q => q.type !== 'open');
        let score = 0;
        objective.forEach((q, idx) => {
          if (answers[idx] === q.answer) score++;
        });
        root.querySelector('#quiz-score-val').textContent = `${score}/${objective.length}`;
        root.querySelector('#quiz-score-note').textContent = score === objective.length ? '全部答对，看看反例题你怎么想。' : '错题的解析已展开，重点看「为什么」。';
        window.CMAStore.markDone(chapterId, { score, total: objective.length });
        window.CMA.updateProgress();
        const open = list.findIndex(q => q.type === 'open');
        if (open >= 0) {
          const text = root.querySelector(`[data-open="${open}"]`).value.trim();
          if (text) {
            window.CMAStore.addProfile({
              oldView: text,
              chapterTitle: window.CMA_CONTENT ? '章节练习' : '',
              kind: 'open-question'
            });
          }
        }
        window.CMA.toast('测验完成，进度已保存');
      };

      list.forEach((q, i) => {
        if (q.type === 'open') return;
        root.querySelectorAll(`[data-q="${i}"]`).forEach(btn => {
          btn.addEventListener('click', () => {
            const a = Number(btn.getAttribute('data-a'));
            answers[i] = a;
            root.querySelectorAll(`[data-q="${i}"]`).forEach(b => b.classList.remove('correct', 'wrong'));
            const good = a === q.answer;
            btn.classList.add(good ? 'correct' : 'wrong');
            root.querySelector(`[data-fb="${i}"]`).innerHTML =
              `<div class="feedback ${good ? 'good' : 'bad'}">${esc(q.feedback)}</div>`;
          });
        });
      });
      const wrap = root.querySelector('#quiz-items');
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.style.marginTop = '16px';
      btn.textContent = '提交并计分';
      btn.addEventListener('click', grade);
      wrap.appendChild(btn);
    },

    /* 认知突破卡片 */
    renderBreakthrough(bt) {
      if (!bt) return '';
      const cards = (bt.cards || []).map((c, i) =>
        `<div class="bcard" data-card="${i}">
          <div class="bcard-inner">
            <div class="bcard-face">
              <span class="lbl">原有认知</span>
              <span class="val">${esc(c.old)}</span>
              <span class="bcard-hint">点击翻面 ↻</span>
            </div>
            <div class="bcard-face back">
              <span class="lbl">新的认知</span>
              <div class="row"><b>新：</b>${esc(c.new)}</div>
              <div class="row"><b>关键转变：</b>${esc(c.shift)}</div>
              <div class="row"><b>为何易错：</b>${esc(c.why)}</div>
              <div class="row"><b>现实应用：</b>${esc(c.use)}</div>
              <button class="btn" data-fav="${i}" style="margin-top:6px;padding:4px 10px;font-size:11px">收藏这张卡</button>
            </div>
          </div>
        </div>`
      ).join('');
      return `<div class="section" id="sec-breakthrough">
        <div class="section-head"><h2>认知突破卡片</h2><span class="tag">点击翻面</span></div>
        <div class="card-grid">${cards}</div>
        <div class="challenge">
          <h3>⚔ 你可能一直想错了：${esc(bt.challenge.question)}</h3>
          <div class="ans">${esc(bt.challenge.answer)}</div>
        </div>
      </div>`;
    },

    bindCards(root, bt, chapterId) {
      if (!bt) return;
      root.querySelectorAll('[data-card]').forEach(card => {
        card.addEventListener('click', e => {
          if (e.target.closest('[data-fav]')) return;
          card.classList.toggle('flipped');
        });
      });
      root.querySelectorAll('[data-fav]').forEach(btn => {
        const i = Number(btn.getAttribute('data-fav'));
        const fid = chapterId + '-card-' + i;
        const favs = window.CMAStore.getFavorites();
        if (favs.includes(fid)) btn.textContent = '已收藏 ✓';
        btn.addEventListener('click', () => {
          const on = window.CMAStore.toggleFavorite(fid);
          btn.textContent = on ? '已收藏 ✓' : '收藏这张卡';
          window.CMA.toast(on ? '已收藏' : '已取消收藏');
        });
      });
    }
  };

  window.CMAExercises = Exercises;
})();
