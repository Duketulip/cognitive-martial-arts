/* 本地存档：localStorage 封装 + 导入导出 */
(function () {
  const NS = 'cma:v1:';
  const KEYS = {
    progress: 'progress',
    notes: 'notes',
    breakthroughs: 'breakthroughs',
    models: 'models',
    profile: 'profile',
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
