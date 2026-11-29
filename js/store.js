/* 本地存档：localStorage 封装 + 导入导出 */
(function () {
  const NS = 'cma:v1:';
  const KEYS = {
    progress: 'progress',
    notes: 'notes',
    breakthroughs: 'breakthroughs',
    models: 'models',
    profile: 'profile',
    drills: 'drills',
    settings: 'settings'
  };

  const Store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(NS + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        console.warn('读取存档失败', key, e);
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(NS + key, JSON.stringify(value));
        return true;
      } catch (e) {
        console.warn('保存失败', key, e);
        return false;
      }
    },
    // 进度
    getProgress() { return this.get(KEYS.progress, {}); },
    isDone(chapterId) { return !!this.getProgress()[chapterId]; },
    markDone(chapterId, quizScore) {
      const p = this.getProgress();
      p[chapterId] = { done: true, at: Date.now(), quiz: quizScore };
      this.set(KEYS.progress, p);
    },
    unmarkDone(chapterId) {
      const p = this.getProgress();
      delete p[chapterId];
      this.set(KEYS.progress, p);
    },
    getQuiz(chapterId) {
      const p = this.getProgress();
      return p[chapterId] && p[chapterId].quiz;
    },
    // 笔记
    getNotes() { return this.get(KEYS.notes, []); },
    addNote(note) {
      const notes = this.getNotes();
      notes.unshift(Object.assign({ id: 'n' + Date.now(), at: Date.now() }, note));
      this.set(KEYS.notes, notes);
      return notes;
    },
    removeNote(id) {
      this.set(KEYS.notes, this.getNotes().filter(n => n.id !== id));
    },
    // 收藏的突破卡片 / 模型
    getFavorites() { return this.get(KEYS.breakthroughs, []); },
    toggleFavorite(id) {
      const f = this.getFavorites();
      const i = f.indexOf(id);
      if (i >= 0) f.splice(i, 1); else f.push(id);
      this.set(KEYS.breakthroughs, f);
      return f.includes(id);
    },
    // 认知档案
    getProfile() { return this.get(KEYS.profile, []); },
    addProfile(entry) {
      const p = this.getProfile();
      p.unshift(Object.assign({ id: 'p' + Date.now(), at: Date.now() }, entry));
      this.set(KEYS.profile, p);
    },
    /* ---------- 真实情境实战修炼 ----------
       记录结构：{ [chapterId]: [ { id, at, updatedAt, values } ] }
       values: { [stepId]: { [fieldKey]: string | number | string[] } }
       所有数据只保存在本机 localStorage。写入失败时返回 ok:false，由界面给出明确反馈。 */
    getDrills(chapterId) {
      const all = this.get(KEYS.drills, {});
      if (!chapterId) return all;
      return Array.isArray(all[chapterId]) ? all[chapterId] : [];
    },
    saveDrill(chapterId, values, editId) {
      const all = this.get(KEYS.drills, {});
      if (!Array.isArray(all[chapterId])) all[chapterId] = [];
      const now = Date.now();
      let id = editId || null;
      let isNew = false;
      if (editId) {
        const idx = all[chapterId].findIndex(r => r.id === editId);
        if (idx < 0) return { ok: false, reason: '找不到要修改的记录，请刷新后重试' };
        all[chapterId][idx] = Object.assign({}, all[chapterId][idx], { values, updatedAt: now });
      } else {
        id = 'd' + now + Math.random().toString(36).slice(2, 6);
        all[chapterId].unshift({ id, chapterId, at: now, updatedAt: now, values });
        isNew = true;
      }
      if (!this.set(KEYS.drills, all)) {
        return { ok: false, reason: '本机存储写入失败（空间已满、隐私模式或被浏览器禁用）' };
      }
      return { ok: true, id, isNew };
    },
    removeDrill(chapterId, id) {
      const all = this.get(KEYS.drills, {});
      if (!Array.isArray(all[chapterId])) return false;
      all[chapterId] = all[chapterId].filter(r => r.id !== id);
      return this.set(KEYS.drills, all);
    },
    // 全量备份
    exportJSON() {
      const data = { app: 'cognitive-martial-arts', version: 1, exportedAt: Date.now() };
      Object.keys(KEYS).forEach(k => { data[k] = this.get(KEYS[k], null); });
      return JSON.stringify(data, null, 2);
    },
    importJSON(text) {
      const data = JSON.parse(text);
      if (!data || data.app !== 'cognitive-martial-arts') throw new Error('不是本系统导出的备份文件');
      Object.keys(KEYS).forEach(k => {
        if (data[k] !== null && data[k] !== undefined) this.set(KEYS[k], data[k]);
      });
      return true;
    },
    clearAll() {
      Object.keys(KEYS).forEach(k => localStorage.removeItem(NS + KEYS[k]));
    },
    // Markdown 导出
    exportMarkdown(content) {
      const books = window.CMA_CONTENT ? window.CMA_CONTENT.books : {};
      const progress = this.getProgress();
      const notes = this.getNotes();
      const profile = this.getProfile();
      const favs = this.getFavorites();
      const lines = ['# 我的认知修炼档案', '', `> 导出时间：${new Date().toLocaleString('zh-CN')}`, ''];

      lines.push('## 学习进度', '');
      Object.keys(books).forEach(bid => {
        const book = books[bid];
        const chs = book.chapters || [];
        const done = chs.filter(c => progress[c.id]);
        lines.push(`### ${book.title}`, '', `- 已完成 ${done.length} / ${chs.length} 章`);
        done.forEach(c => lines.push(`- [x] ${c.index}. ${c.title}`));
        lines.push('');
      });

      lines.push('## 认知突破记录', '');
      if (profile.length === 0) lines.push('（暂无记录）', '');
      profile.forEach(p => {
        lines.push(`### ${new Date(p.at).toLocaleString('zh-CN')}`, '');
        if (p.bookTitle) lines.push(`- 典籍：${p.bookTitle}`);
        if (p.chapterTitle) lines.push(`- 章节：${p.chapterTitle}`);
        lines.push(`- 以前的观点：${p.oldView || '—'}`);
        lines.push(`- 现在的观点：${p.newView || '—'}`);
        lines.push(`- 为什么改变：${p.why || '—'}`);
        lines.push(`- 促成改变的证据：${p.evidence || '—'}`);
        lines.push(`- 仍然存在的疑问：${p.questions || '—'}`);
        lines.push('');
      });

      lines.push('## 实战修炼记录', '');
      const drills = this.getDrills();
      const bookList = window.CMA_CONTENT ? window.CMA_CONTENT.books : {};
      const findDrill = cid => {
        let found = null;
        Object.keys(bookList).forEach(bid => {
          const ch = bookList[bid].chaptersData && bookList[bid].chaptersData[cid];
          if (ch && ch.drill) found = { drill: ch.drill, title: `${bookList[bid].title} · ${ch.title}` };
        });
        return found;
      };
      let drillTotal = 0;
      Object.keys(drills).forEach(cid => {
        const list = Array.isArray(drills[cid]) ? drills[cid] : [];
        if (!list.length) return;
        const meta = findDrill(cid);
        list.forEach(r => {
          drillTotal++;
          lines.push(`### ${meta ? meta.title : cid} · ${new Date(r.at).toLocaleString('zh-CN')}`, '');
          (meta && meta.drill.steps ? meta.drill.steps : []).forEach(st => {
            const stepVal = (r.values || {})[st.id] || {};
            lines.push(`**${st.label}**`);
            (st.fields || []).forEach(f => {
              const v = stepVal[f.key];
              const shown = Array.isArray(v) ? v.join('、') : (v == null || v === '' ? '—' : String(v));
              lines.push(`- ${f.label}：${shown}`);
            });
            lines.push('');
          });
        });
      });
      if (!drillTotal) lines.push('（暂无记录）', '');

      lines.push('## 我的笔记', '');
      if (notes.length === 0) lines.push('（暂无笔记）', '');
      notes.forEach(n => {
        lines.push(`### ${n.chapterTitle || '笔记'} · ${new Date(n.at).toLocaleString('zh-CN')}`, '');
        lines.push(n.text || '', '');
      });

      lines.push('## 收藏的突破卡片', '');
      if (favs.length === 0) lines.push('（暂无收藏）', '');
      favs.forEach(f => lines.push(`- ${f}`, ''));

      return lines.join('\n');
    }
  };

  window.CMAStore = Store;
})();
