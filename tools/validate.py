#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
内容自动校验：结构 / 数量 / 质量扫描。
用法：python tools/validate.py            # 校验全部
      python tools/validate.py r03 r04     # 只校验指定章节
      python tools/validate.py --batch B1  # 校验某批次
"""
import json, sys, re
from pathlib import Path

ROOT = Path(__file__).parent.parent
CONTENT = ROOT / "content"

BATCH = {
    "B1": ["r03", "r04", "r05", "r06"],
    "B2": ["r07", "r08", "r09", "r10"],
    "B3": ["r11", "r12", "z01", "z02"],
    "B4": ["z03", "z04", "z05", "z06"],
    "B5": ["z07", "z08", "z09", "z10"],
    "B6": ["c01", "c02", "c03", "c04"],
    "B7": ["c05", "c06", "c07", "c08"],
    "B8": ["c09", "c10", "c11", "c12"],
}

def load_chapters():
    out = {}
    for f in sorted(CONTENT.glob("*/chapters/*.json")):
        try:
            out[f.stem] = json.loads(f.read_text(encoding="utf-8"))
        except Exception as e:
            out[f.stem] = {"__error__": str(e)}
    return out

def check(ch, cid):
    errs, warns = [], []
    if "__error__" in ch:
        return [f"JSON 解析失败: {ch['__error__']}"], []
    def need(cond, msg):
        if not cond: errs.append(msg)
    # 基本信息
    for k in ["id", "book", "index", "title", "subtitle", "estimatedMinutes",
              "learningObjectives", "sourceNote", "sections", "breakthrough",
              "visuals", "sources", "drill"]:
        need(k in ch, f"缺顶层字段 {k}")
    need(ch.get("id") == cid, f"id 不匹配: {ch.get('id')} != {cid}")
    need(3 <= len(ch.get("learningObjectives", [])) <= 5, "学习目标应 3-5 条")
    s = ch.get("sections", {})
    for k in ["hook", "concepts", "mechanism", "cases", "boundaries", "interactive", "transfer", "quiz"]:
        need(k in s, f"缺 sections.{k}")
    # hook
    h = s.get("hook", {})
    for k in ["story", "question", "options", "answer", "feedback", "reveal"]:
        need(k in h, f"缺 hook.{k}")
    need(len(h.get("options", [])) >= 3, "hook 选项至少 3 个")
    need(isinstance(h.get("answer"), int) and 0 <= h["answer"] < len(h.get("options", [])), "hook.answer 越界")
    for k in ["correct", "wrong"]:
        need(bool(h.get("feedback", {}).get(k)), f"缺 hook.feedback.{k}")
    # concepts
    cs = s.get("concepts", [])
    need(len(cs) >= 3, f"概念卡仅 {len(cs)} 个，至少 3")
    for i, c in enumerate(cs):
        for k in ["name", "definition", "solves", "why", "limit", "misunderstanding"]:
            need(bool(c.get(k)), f"概念卡[{i}] 缺/空 {k}")
    # mechanism
    m = s.get("mechanism", {})
    need(bool(m.get("intro")), "mechanism.intro 空")
    need(len(m.get("steps", [])) >= 4, "mechanism.steps 至少 4 步")
    for i, st in enumerate(m.get("steps", [])):
        need(bool(st.get("name")) and bool(st.get("detail")), f"机制步骤[{i}] 缺 name/detail")
    # cases
    cases = s.get("cases", [])
    need(len(cases) >= 3, f"案例仅 {len(cases)} 个，至少 3")
    kinds = set(c.get("kind") for c in cases)
    need(len(kinds) >= 2, f"案例类型过于单一: {kinds}")
    for i, c in enumerate(cases):
        for k in ["label", "title", "body", "analysis"]:
            need(bool(c.get(k)), f"案例[{i}] 缺/空 {k}")
    # boundaries
    b = s.get("boundaries", {})
    for k in ["support", "counter", "limit", "misuse"]:
        need(bool(b.get(k)), f"boundaries 缺/空 {k}")
    # interactive
    its = s.get("interactive", [])
    need(len(its) >= 2, f"互动仅 {len(its)} 个，至少 2")
    types = set(i.get("type") for i in its)
    need("writing" in types or "compare" in types or len(its) >= 3,
         "至少一个互动需生成理由/证据（writing 或 compare 或 ≥3 个）")
    for i, it in enumerate(its):
        need(it.get("id"), f"互动[{i}] 缺 id")
        need(it.get("type") in ("classify", "choice", "writing", "compare"), f"互动[{i}] 类型非法: {it.get('type')}")
        need(bool(it.get("title")) and bool(it.get("instruction")), f"互动[{i}] 缺 title/instruction")
        if it["type"] == "classify":
            need(len(it.get("items", [])) >= 3, f"互动[{i}] classify 条目至少 3")
            for x in it.get("items", []):
                need(x.get("answer") in ("fact", "interpretation", "hypothesis") and bool(x.get("why")),
                     f"互动[{i}] classify 条目缺 answer/why")
        if it["type"] == "choice":
            need(isinstance(it.get("answer"), int), f"互动[{i}] choice 缺 answer")
            need(bool(it.get("feedback", {}).get("correct")) and bool(it.get("feedback", {}).get("wrong")),
                 f"互动[{i}] choice 缺反馈")
        if it["type"] == "compare":
            need(len(it.get("samples", [])) >= 2 and len(it.get("dimensions", [])) >= 2, f"互动[{i}] compare 结构不足")
            need(bool(it.get("reveal")), f"互动[{i}] compare 缺 reveal")
    # transfer
    tr = s.get("transfer", [])
    need(len(tr) >= 3, f"迁移场景仅 {len(tr)} 个，至少 3")
    for i, t in enumerate(tr):
        need(bool(t.get("domain")) and bool(t.get("question")) and bool(t.get("hint")), f"迁移[{i}] 缺字段")
    # quiz
    qz = s.get("quiz", [])
    need(len(qz) == 7, f"测验 {len(qz)} 题，应为 7")
    qt = [q.get("type") for q in qz]
    need(qt.count("basic") == 3 and qt.count("scenario") == 2 and qt.count("counter") == 1 and qt.count("open") == 1,
         f"测验题型分布错误: {qt}")
    for i, q in enumerate(qz):
        need(bool(q.get("prompt")), f"测验[{i}] 缺 prompt")
        if q["type"] == "open":
            need(bool(q.get("hint")), f"测验[{i}] open 缺 hint")
        else:
            need(len(q.get("options", [])) >= 3, f"测验[{i}] 选项不足")
            need(isinstance(q.get("answer"), int), f"测验[{i}] 缺 answer")
            need(bool(q.get("feedback")), f"测验[{i}] 缺 feedback")
    # breakthrough
    bt = ch.get("breakthrough", {})
    need(len(bt.get("cards", [])) >= 3, f"突破卡仅 {len(bt.get('cards',[]))} 张，至少 3")
    for i, c in enumerate(bt.get("cards", [])):
        for k in ["old", "new", "shift", "why", "use"]:
            need(bool(c.get(k)), f"突破卡[{i}] 缺/空 {k}")
    need(bool(bt.get("challenge", {}).get("question")) and bool(bt.get("challenge", {}).get("answer")),
         "缺错误认知挑战")
    # drill
    d = ch.get("drill", {})
    need(bool(d.get("title")) and bool(d.get("intro")), "drill 缺 title/intro")
    need(5 <= len(d.get("steps", [])) <= 7, f"drill 步数 {len(d.get('steps',[]))}，应 5-7")
    allkeys = set()
    for i, st in enumerate(d.get("steps", [])):
        need(bool(st.get("id")) and bool(st.get("label")), f"drill 步骤[{i}] 缺 id/label")
        need(len(st.get("fields", [])) >= 1, f"drill 步骤[{i}] 无字段")
        for f in st.get("fields", []):
            need(bool(f.get("key")) and bool(f.get("label")), f"drill 步骤[{i}] 字段缺 key/label")
            need(f.get("type") in ("textarea", "range", "checkboxes"), f"drill 字段类型非法: {f.get('type')}")
            if f.get("type") == "range":
                need(f.get("min") is not None and f.get("max") is not None, f"drill 区间[{i}] 缺 min/max")
            allkeys.add(f.get("key"))
    need(len(allkeys) >= 6, f"drill 字段 key 总数仅 {len(allkeys)}，可能重复")
    # visuals
    vs = ch.get("visuals", [])
    need(len(vs) >= 2, f"视觉仅 {len(vs)} 项，至少 2")
    for i, v in enumerate(vs):
        need(bool(v.get("id")) and bool(v.get("file")) and bool(v.get("caption")) and bool(v.get("purpose")),
             f"视觉[{i}] 缺字段")
        fp = ROOT / v.get("file", "")
        need(fp.exists(), f"视觉[{i}] 文件不存在: {v.get('file')}")
    # sources
    srcs = ch.get("sources", [])
    need(len(srcs) >= 3, f"来源仅 {len(srcs)} 条，至少 3")
    for i, src in enumerate(srcs):
        need(bool(src.get("label")) and bool(src.get("url")) and bool(src.get("note")), f"来源[{i}] 缺字段")
        need(src.get("url", "").startswith("http"), f"来源[{i}] URL 非法")
    # 质量扫描：占位符 / 绝对化
    raw = json.dumps(ch, ensure_ascii=False)
    for pat in ["TODO", "TBD", "占位", "待补充", "lorem ipsum", "{{", "XXX"]:
        if pat.lower() in raw.lower(): warns.append(f"疑似占位符: {pat}")
    abs_words = ["必然", "永远", "所有情况下都", "百分之百证明"]
    for w in abs_words:
        if w in raw: warns.append(f"绝对化用词需人工确认: {w}")
    return errs, warns

def main():
    args = sys.argv[1:]
    chapters = load_chapters()
    if args and args[0] == "--batch":
        ids = BATCH.get(args[1], [])
        if not ids: print("未知批次:", args[1]); sys.exit(1)
    elif args:
        ids = args
    else:
        ids = sorted(chapters.keys())
    total_e = total_w = 0
    for cid in ids:
        if cid not in chapters:
            print(f"[FAIL] {cid}: 文件不存在"); total_e += 1; continue
        errs, warns = check(chapters[cid], cid)
        status = "PASS" if not errs else "FAIL"
        print(f"[{status}] {cid}: {len(errs)} 错误 / {len(warns)} 警告")
        for e in errs: print("   ✗", e)
        for w in warns: print("   !", w)
        total_e += len(errs); total_w += len(warns)
    print(f"\n合计: {len(ids)} 章, {total_e} 错误, {total_w} 警告")
    sys.exit(1 if total_e else 0)

if __name__ == "__main__":
    main()
