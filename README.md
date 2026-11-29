# 认知武学典籍 · 三大心法修炼系统

一套图文并茂的 HTML 交互式学习系统，将三部思想作品转化为适合中文学习者的课程：

1. **Rationality: From AI to Zombies**（Eliezer Yudkowsky）—— 破除错误信念
2. **Zen and the Art of Motorcycle Maintenance**（Robert M. Pirsig）—— 重构世界观（目录已建，章节待制作）
3. **The Codex**（Scott Alexander）—— 复杂现实推理（目录已建，章节待制作）

> **当前进度：阶段二样章**。已完成《理性》第 1、2 章样章，其余章节目录已列出但标注「待制作」。

## 直接打开

双击 `index.html` 即可在 Windows 桌面浏览器中离线运行，无需服务器、无需联网。

- 首页展示三条修炼路径、推荐顺序与学习进度
- 点击典籍卡片进入目录，再点击章节进入学习
- 当前可学习：第 1 章「地图不等于领土」、第 2 章「信念究竟从哪里来？」

## 文件夹结构

```
cognitive-martial-arts/
├── index.html                 # 入口
├── build.py                   # 内容打包脚本（新增章节后运行）
├── css/main.css               # 全局样式与三模块主题
├── js/
│   ├── content-data.js        # 由 build.py 自动生成，勿手改
│   ├── store.js               # localStorage 存档、导入导出
│   ├── exercises.js           # 互动与测验引擎
│   └── app.js                 # 路由与页面渲染
├── content/                   # ★ 可编辑课程内容源
│   ├── rationality/
│   │   ├── course.json
│   │   └── chapters/r01.json r02.json
│   ├── zen-motorcycle/
│   └── codex/
├── assets/illustrations/      # SVG 教学图示 + AI 概念插画（PNG）
├── visual/                    # 插画生成工作区（占位页、提示词、日志与回检结果）
│   ├── concept-illustrations.html  # tutorial-visual-router 占位页（已回填）
│   ├── prompts/                # 提示词与生成日志
│   └── assets/                 # 生成产物原件
├── docs/课程设计方案.md        # 阶段一设计文档
├── references/sources.md      # 资料来源清单
└── tests/                     # 冒烟测试
```

## 如何新增或修改章节

1. 编辑 `content/<典籍>/course.json` 中的章节列表（新增一条目录项）。
2. 在 `content/<典籍>/chapters/` 下新建 `chNN.json`，结构参照现有 `r01.json`（8 段式教学、3 案例、2 互动、7 测验、3 突破卡片、来源）。
3. 运行 `python build.py` 重新打包内容。
4. 刷新浏览器即可看到新章节。**不需要修改任何程序代码。**

## 学习数据与备份

- 进度、测验成绩、笔记、认知档案、收藏卡片保存在浏览器 localStorage 中。
- 顶栏「工具」按钮可导出：
  - **JSON 全量备份**（可重新导入恢复）
  - **Markdown 档案**（笔记 + 认知突破记录 + 学习进度）
- 顶栏「认知档案」按钮可记录「以前的观点 → 现在的观点 → 为什么改变 → 仍存疑问」。

## 教学结构

每章统一 8 段式：认知冲击 → 学习目标 → 概念拆解 → 机制分析 → 三个案例 → 反例与边界 → 动手推演 → 迁移到现实 → 修炼测试 → 突破卡片 → 资料来源。

测验按需求设置：3 道基础理解题、2 道情境应用题、1 道反例分析题、1 道开放式思考题。互动后给出详细解释，不只判对错。

## 视觉素材

- 机制图、关系图全部为手绘 SVG（离线可靠、图中文字准确）。
- 两章各追加 1 张 AI 概念插画，由 `tutorial-visual-router2.0` 路由到 `mscope` 生成，1248×832，已通过产物回检与人工看图核对；图中不含文字，图注由 HTML 提供。
- 插画源页在 `visual/concept-illustrations.html`，可查看占位符契约、提示词与回填结果；重新生成时修改 `visual/prompts/` 下的 UTF-8 提示词文件。

## 准确性说明

- 所有作者观点、隐喻与可验证事实分栏呈现，不把哲学探索包装成科学结论。
- 电动三轮车案例为需求文档提供的原创教学案例，非原书内容。
- 来源详见 `references/sources.md`；标为「待核对」的来源未写入正式课程内容。
- 贝叶斯案例数值已独立验证：一次阳性 50%，两次阳性 99%。

## 测试

`tests/smoke.html` 是浏览器内冒烟测试，覆盖内容加载、渲染、互动判分、测验计分、进度保存、卡片翻转收藏、JSON/Markdown 导出。用 Chrome 打开并等待 3 秒，页面标题显示 TEST PASS 即全部通过。
