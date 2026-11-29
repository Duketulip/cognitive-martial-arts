#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
构建脚本：把 content/ 下的 JSON 打包成 js/content-data.js，
让 index.html 在 file:// 协议下双击即可运行（绕过 fetch 的 CORS 限制）。

用法：python build.py
新增章节后：只需添加 content/<book>/chapters/chNN.json，重新运行本脚本。
"""
import json
from pathlib import Path

ROOT = Path(__file__).parent
CONTENT = ROOT / "content"
OUT = ROOT / "js" / "content-data.js"

BOOKS = [
    ("rationality", "理性：从 AI 到僵尸"),
    ("zen-motorcycle", "禅与摩托车维修艺术"),
    ("codex", "The Codex"),
]

data = {"version": 1, "books": {}}

for book_id, _ in BOOKS:
    course_path = CONTENT / book_id / "course.json"
    if not course_path.exists():
        continue
    course = json.loads(course_path.read_text(encoding="utf-8"))
    chapters = {}
    for ch_file in sorted((CONTENT / book_id / "chapters").glob("*.json")):
        chapters[ch_file.stem] = json.loads(ch_file.read_text(encoding="utf-8"))
    course["chaptersData"] = chapters
    data["books"][book_id] = course

OUT.parent.mkdir(exist_ok=True)
OUT.write_text(
    "/* 自动生成：由 build.py 从 content/ 目录打包，请勿手动编辑 */\n"
    "window.CMA_CONTENT = "
    + json.dumps(data, ensure_ascii=False, indent=2)
    + ";\n",
    encoding="utf-8",
)

total = sum(len(b.get("chaptersData", {})) for b in data["books"].values())
print(f"已生成 {OUT.relative_to(ROOT)}：{len(data['books'])} 部典籍，{total} 章内容")
