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
        } else if (it.type === 'compare') {
          const samples = (it.samples || []).map(s =>
            `<div class="compare-sample">
              <div class="compare-sample-head">${esc(s.label)}${s.disclaimer ? `<span class="compare-disclaimer">${esc(s.disclaimer)}</span>` : ''}</div>
              <div class="compare-sample-text">${esc(s.text)}</div>
            </div>`
          ).join('');
          const dims = (it.dimensions || []).map(d =>
            `<div class="compare-dim" data-dim="${esc(d.id)}">
              <div class="compare-dim-label">${esc(d.label)}</div>
              <div class="compare-dim-btns">${(it.samples || []).map(s =>
                `<button class="chip" data-cmp="${esc(d.id)}" data-pick="${esc(s.id)}">${esc(s.label)}</button>`
              ).join('')}</div>
            </div>`
          ).join('');
          inner = `<div class="compare-samples">${samples}</div>
            <div class="compare-dims">${dims}</div>
            <div class="compare-feedback"></div>`;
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
        } else if (it.type === 'compare') {
          const picks = {};
          el.querySelectorAll('[data-cmp]').forEach(btn => {
            btn.addEventListener('click', () => {
              const dim = btn.getAttribute('data-cmp');
              picks[dim] = btn.getAttribute('data-pick');
              el.querySelectorAll(`[data-cmp="${dim}"]`).forEach(b => b.classList.remove('sel'));
              btn.classList.add('sel');
            });
          });
          const check = document.createElement('button');
          check.className = 'btn btn-primary';
          check.style.marginTop = '12px';
          check.textContent = '查看判断解析';
          el.appendChild(check);
          check.addEventListener('click', () => {
            const dims = it.dimensions || [];
            const missing = dims.filter(d => !picks[d.id]);
            if (missing.length) { window.CMA.toast('请先完成所有维度的判断'); return; }
            let ok = 0;
            dims.forEach(d => {
              if (picks[d.id] === d.answer) ok++;
              const row = el.querySelector(`[data-dim="${d.id}"]`);
              row.querySelectorAll('[data-cmp]').forEach(b => {
                const picked = b.getAttribute('data-pick') === picks[d.id];
                b.classList.toggle('sel', b.getAttribute('data-pick') === d.answer);
                b.classList.toggle('correct', b.getAttribute('data-pick') === d.answer);
                b.classList.toggle('wrong', picked && picks[d.id] !== d.answer);
              });
            });
            el.querySelector('.compare-feedback').innerHTML =
              `<div class="feedback ${ok === dims.length ? 'good' : 'bad'}">四维判断正确 <b>${ok}/${dims.length}</b>。${esc(it.reveal || '')}</div>`;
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

    /* ---------- 真实情境实战修炼：多步骤输入 + 本机存档 ---------- */
    renderDrill(drill) {
      if (!drill) return '';
      const steps = (drill.steps || []).map((st, i) => {
        const fields = (st.fields || []).map(f => {
          let input;
          if (f.type === 'range') {
            const min = f.min == null ? 0 : f.min;
            const max = f.max == null ? 100 : f.max;
            const step = f.step == null ? 5 : f.step;
            const def = f.default == null ? 50 : f.default;
            input = `<div class="drill-range">
              <input type="range" data-drill-field="${esc(f.key)}" min="${min}" max="${max}" step="${step}" value="${def}">
              <output data-drill-out="${esc(f.key)}">${def}%</output>
            </div>`;
          } else if (f.type === 'checkboxes') {
            input = `<div class="drill-checks">${(f.options || []).map(o =>
              `<label class="drill-check"><input type="checkbox" data-drill-field="${esc(f.key)}" value="${esc(o)}"><span>${esc(o)}</span></label>`
            ).join('')}</div>`;
          } else {
            input = `<textarea class="note-input drill-textarea" data-drill-field="${esc(f.key)}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}"></textarea>`;
          }
          return `<div class="drill-field">
            <label class="drill-field-label">${esc(f.label || '')}</label>
            ${f.hint ? `<div class="drill-field-hint">${esc(f.hint)}</div>` : ''}
            ${input}
          </div>`;
        }).join('');
        return `<div class="drill-step" data-step="${esc(st.id)}">
          <div class="drill-step-head">
            <span class="drill-step-n">${i + 1}</span>
            <div><div class="drill-step-title">${esc(st.label)}</div>
            ${st.hint ? `<div class="drill-step-hint">${esc(st.hint)}</div>` : ''}</div>
          </div>
          <div class="drill-step-body">${fields}</div>
        </div>`;
      }).join('');
      return `<div class="section drill-section" id="sec-drill">
        <div class="section-head"><h2>${esc(drill.title)}</h2><span class="tag">真实情境实战修炼</span></div>
        ${drill.intro ? `<p class="drill-intro">${esc(drill.intro)}</p>` : ''}
        <div class="drill-steps">${steps}</div>
        ${drill.reminder ? `<div class="drill-reminder"><b>提醒：</b>${esc(drill.reminder)}</div>` : ''}
        <div class="drill-actions">
          <button class="btn btn-primary" data-drill-save>保存本次修炼</button>
          <button class="btn" data-drill-reset>清空重填</button>
          <span class="drill-status" data-drill-status></span>
        </div>
        <div class="drill-history">
          <h3>我的实战记录（<span data-drill-count>0</span>）</h3>
          <div data-drill-list></div>
        </div>
      </div>`;
    },

    bindDrill(root, drill, ctx) {
      if (!drill || !ctx) return;
      const section = root.querySelector('#sec-drill');
      if (!section) return;
      const chapterId = ctx.chapterId;
      const steps = drill.steps || [];
      let editingId = null;

      section.querySelectorAll('input[type="range"][data-drill-field]').forEach(inp => {
        const key = inp.getAttribute('data-drill-field');
        const out = section.querySelector(`[data-drill-out="${key}"]`);
        const sync = () => { if (out) out.textContent = inp.value + '%'; };
        inp.addEventListener('input', sync);
        sync();
      });

      const collect = () => {
        const values = {};
        steps.forEach(st => {
          const vals = {};
          (st.fields || []).forEach(f => {
            const key = f.key;
            if (f.type === 'checkboxes') {
              vals[key] = Array.from(section.querySelectorAll(`input[type="checkbox"][data-drill-field="${key}"]:checked`)).map(x => x.value);
            } else if (f.type === 'range') {
              const el = section.querySelector(`input[type="range"][data-drill-field="${key}"]`);
              vals[key] = el ? Number(el.value) : null;
            } else {
              const el = section.querySelector(`textarea[data-drill-field="${key}"]`);
              vals[key] = el ? el.value.trim() : '';
            }
          });
          values[st.id] = vals;
        });
        return values;
      };

      const fill = values => {
        steps.forEach(st => {
          (st.fields || []).forEach(f => {
            const key = f.key;
            const v = values && values[st.id] ? values[st.id][key] : undefined;
            if (f.type === 'checkboxes') {
              section.querySelectorAll(`input[type="checkbox"][data-drill-field="${key}"]`).forEach(el => {
                el.checked = Array.isArray(v) && v.indexOf(el.value) >= 0;
              });
            } else if (f.type === 'range') {
              const el = section.querySelector(`input[type="range"][data-drill-field="${key}"]`);
              if (el && v != null) { el.value = v; el.dispatchEvent(new Event('input')); }
            } else {
              const el = section.querySelector(`textarea[data-drill-field="${key}"]`);
              if (el) el.value = v || '';
            }
          });
        });
      };

      const status = (msg, kind) => {
        const el = section.querySelector('[data-drill-status]');
        el.textContent = msg || '';
        el.className = 'drill-status' + (kind ? ' ' + kind : '');
      };

      const firstStep = steps[0];
      const firstField = firstStep && firstStep.fields && firstStep.fields[0];
      const previewOf = record => {
        if (!firstField) return '（无预览）';
        const v = record.values && record.values[firstStep.id] && record.values[firstStep.id][firstField.key];
        const text = Array.isArray(v) ? v.join('、') : String(v || '');
        return text.slice(0, 90) || '（未填写内容）';
      };

      const renderHistory = () => {
        const list = window.CMAStore.getDrills(chapterId);
        const box = section.querySelector('[data-drill-list]');
        section.querySelector('[data-drill-count]').textContent = list.length;
        if (!list.length) {
          box.innerHTML = '<div class="empty">还没有实战记录。完成上面的步骤后点「保存本次修炼」。</div>';
          return;
        }
        box.innerHTML = list.map(r =>
          `<div class="drill-record">
            <div class="drill-record-head">
              <b>${new Date(r.at).toLocaleString('zh-CN')}</b>
              ${r.updatedAt && r.updatedAt !== r.at ? '<span class="drill-edited">已修改</span>' : ''}
              <span class="drill-record-actions">
                <button class="btn drill-mini" data-drill-view="${r.id}">查看</button>
                <button class="btn drill-mini" data-drill-edit="${r.id}">修改</button>
                <button class="btn drill-mini" data-drill-del="${r.id}">删除</button>
              </span>
            </div>
            <div class="drill-record-preview">${esc(previewOf(r))}</div>
          </div>`
        ).join('');

        box.querySelectorAll('[data-drill-view]').forEach(btn => {
          btn.addEventListener('click', () => {
            const rec = list.find(r => r.id === btn.getAttribute('data-drill-view'));
            if (!rec) return;
            const html = `<h2>${esc(drill.title)}</h2>
              <p style="color:var(--text-dim);font-size:12px;margin-top:0">保存于 ${new Date(rec.at).toLocaleString('zh-CN')}</p>
              ${steps.map(st => {
                const sv = (rec.values && rec.values[st.id]) || {};
                return `<div class="drill-view-step"><b>${esc(st.label)}</b>${(st.fields || []).map(f => {
                  const v = sv[f.key];
                  const shown = Array.isArray(v) ? v.join('、') : (v == null || v === '' ? '—' : String(v));
                  return `<div class="drill-view-field"><span>${esc(f.label)}</span><div>${esc(shown)}</div></div>`;
                }).join('')}</div>`;
              }).join('')}
              <div class="modal-actions"><button class="btn" onclick="CMA.closeModal()">关闭</button></div>`;
            window.CMA.modal(html);
          });
        });
        box.querySelectorAll('[data-drill-edit]').forEach(btn => {
          btn.addEventListener('click', () => {
            const rec = list.find(r => r.id === btn.getAttribute('data-drill-edit'));
            if (!rec) return;
            editingId = rec.id;
            fill(rec.values);
            status('正在修改已保存的记录，改完点「保存本次修炼」', '');
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
            window.CMA.toast('已载入记录，可修改后保存');
          });
        });
        box.querySelectorAll('[data-drill-del]').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-drill-del');
            if (!window.confirm('确定删除这条实战记录吗？删除后无法恢复。')) return;
            if (!window.CMAStore.removeDrill(chapterId, id)) { window.CMA.toast('删除失败，请重试'); return; }
            if (editingId === id) { editingId = null; fill({}); }
            status('记录已删除', '');
            renderHistory();
            window.CMA.toast('已删除');
          });
        });
      };

      section.querySelector('[data-drill-save]').addEventListener('click', () => {
        const values = collect();
        const hasContent = steps.some(st =>
          Object.keys(values[st.id] || {}).some(k => {
            const v = values[st.id][k];
            return Array.isArray(v) ? v.length > 0 : String(v || '').trim().length > 0;
          })
        );
        if (!hasContent) { status('请先填写至少一项内容', 'bad'); window.CMA.toast('请先填写至少一项内容'); return; }
        const res = window.CMAStore.saveDrill(chapterId, values, editingId);
        if (!res.ok) { status('保存失败：' + res.reason, 'bad'); window.CMA.toast('保存失败：' + res.reason); return; }
        if (res.isNew && drill.profileMap) {
          const read = role => {
            const m = drill.profileMap[role];
            if (!m) return '';
            const v = values[m.step] && values[m.step][m.field];
            return Array.isArray(v) ? v.join('、') : String(v || '');
          };
          window.CMAStore.addProfile({
            kind: 'drill', drillId: res.id, drillTitle: drill.title,
            oldView: read('oldView'), newView: read('newView'), why: read('why'),
            bookTitle: ctx.bookTitle, chapterTitle: ctx.chapterTitle
          });
        }
        editingId = null;
        fill(values);
        status('已保存到本机，可在下方回顾或修改', 'good');
        renderHistory();
        window.CMA.toast(res.isNew ? '实战记录已保存' : '修改已保存');
      });

      section.querySelector('[data-drill-reset]').addEventListener('click', () => {
        if (!window.confirm('清空当前填写的内容？已保存的记录不会受影响。')) return;
        editingId = null;
        fill({});
        status('已清空', '');
      });

      renderHistory();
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
