#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
教学 SVG 图示生成器：从 tools/visuals.json 的定义生成风格统一的 SVG。
每个图示类型对应一种教学结构：flow(流程) / compare(对比) / tree(树/频数) /
loop(反馈环) / layers(层级) / matrix(矩阵) / timeline(时间线) / network(因果网)。
生成的文件放到 assets/illustrations/，被章节 JSON 的 visuals 引用。
用法：python tools/gen_svg.py
"""
import json
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).parent.parent
DEF_DIR = ROOT / "tools" / "visuals"
OUT = ROOT / "assets" / "illustrations"

BG = "#0E1824"
PANEL = "#152234"
STROKE = "#2A3F5A"
TEXT = "#E8EDF5"
DIM = "#8FA3BF"
ACCENT = "#C9A227"   # 理性 金
CYAN = "#22D3EE"
GREEN = "#4ADE80"
RED = "#F87171"

def hx(s): return escape(str(s))

def wrap(title, body, w=860, h=460):
    return f'''<svg viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{hx(title)}">
  <defs>
    <marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="{CYAN}"/>
    </marker>
    <marker id="arwg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="{DIM}"/>
    </marker>
  </defs>
  <rect width="{w}" height="{h}" fill="{BG}"/>
  <text x="{w/2}" y="34" fill="{ACCENT}" font-family="system-ui,sans-serif" font-size="17" font-weight="600" text-anchor="middle">{hx(title)}</text>
{body}
</svg>
'''

def box(x, y, w, h, label, sub="", accent=False, fill=PANEL):
    c = ACCENT if accent else CYAN
    r = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{c}" stroke-width="1.6"/>'
    ty = y + h/2 + ( -6 if sub else 5)
    r += f'<text x="{x+w/2}" y="{ty}" fill="{TEXT}" font-family="system-ui,sans-serif" font-size="14" font-weight="600" text-anchor="middle">{hx(label)}</text>'
    if sub:
        r += f'<text x="{x+w/2}" y="{y+h/2+14}" fill="{DIM}" font-family="system-ui,sans-serif" font-size="11" text-anchor="middle">{hx(sub)}</text>'
    return r

def arrow(x1, y1, x2, y2, color="cyan", label=""):
    m = "arw" if color == "cyan" else "arwg"
    c = CYAN if color == "cyan" else DIM
    s = f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="2" marker-end="url(#{m})"/>'
    if label:
        s += f'<text x="{(x1+x2)/2}" y="{(y1+y2)/2-8}" fill="{DIM}" font-family="system-ui,sans-serif" font-size="11" text-anchor="middle">{hx(label)}</text>'
    return s

def gen_flow(d):
    nodes = d["nodes"]; n = len(nodes)
    w = 860; h = max(300, 90 + n*76)
    gap = (w - 120) // max(n-1, 1)
    bw = min(150, gap - 14)
    x0 = 60
    parts = []
    for i, nd in enumerate(nodes):
        x = x0 + i*gap
        parts.append(box(x, 90, bw, 64, nd["label"], nd.get("sub",""), accent=(i==0 or i==n-1)))
        if i < n-1:
            parts.append(arrow(x+bw, 122, x+gap, 122))
    if d.get("note"):
        parts.append(f'<text x="{w/2}" y="{h-40}" fill="{DIM}" font-family="system-ui,sans-serif" font-size="12" text-anchor="middle">{hx(d["note"])}</text>')
    return wrap(d["title"], "\n".join(parts), w, h)

def gen_compare(d):
    cols = d["columns"]; rows = d.get("rows", [])
    w = 860; n = len(cols)
    colw = (w - 100) // n
    h = 150 + len(rows)*64
    parts = []
    for j, c in enumerate(cols):
        parts.append(box(50 + j*colw, 80, colw-12, 50, c, "", accent=(j==0)))
    for i, row in enumerate(rows):
        y = 150 + i*64
        parts.append(f'<text x="46" y="{y+34}" fill="{DIM}" font-family="system-ui,sans-serif" font-size="12" text-anchor="end">{hx(row["label"])}</text>')
        for j, val in enumerate(row["values"]):
            parts.append(box(50 + j*colw, y, colw-12, 52, val, "", accent=(j==0 and i==0)))
    parts.append(f'<text x="{w/2}" y="{h-26}" fill="{DIM}" font-family="system-ui,sans-serif" font-size="12" text-anchor="middle">{hx(d.get("note",""))}</text>')
    return wrap(d["title"], "\n".join(parts), w, h)

def gen_tree(d):
    root = d["root"]; branches = d["branches"]
    w = 860; n = len(branches)
    bw = min(170, (w-80)//n - 12)
    gap = (w - 80 - bw) // max(n-1, 1)
    parts = [box(w/2-100, 80, 200, 60, root["label"], root.get("sub",""), accent=True)]
    for i, br in enumerate(branches):
        x = 40 + i*gap
        parts.append(arrow(w/2, 140, x+bw/2, 200, "cyan", br.get("prob","")))
        parts.append(box(x, 200, bw, 78, br["label"], br.get("sub",""), accent=br.get("good",False)))
    parts.append(f'<text x="{w/2}" y="360" fill="{DIM}" font-family="system-ui,sans-serif" font-size="12" text-anchor="middle">{hx(d.get("note",""))}</text>')
    return wrap(d["title"], "\n".join(parts), w, 400)

def gen_loop(d):
    stages = d["stages"]; n = len(stages)
    w = 860; h = 420; cx, cy, rx, ry = w/2, 215, 300, 130
    import math
    parts = []
    for i, st in enumerate(stages):
        ang = -math.pi/2 + i*2*math.pi/n
        x = cx + rx*math.cos(ang) - 70
        y = cy + ry*math.sin(ang) - 28
        parts.append(box(x, y, 140, 56, st["label"], st.get("sub",""), accent=(i==0)))
        ang2 = -math.pi/2 + (i+1)*2*math.pi/n
        x2 = cx + rx*math.cos(ang2) - 70
        y2 = cy + ry*math.sin(ang2) - 28
        parts.append(arrow(x+70+55*math.cos(ang), y+28+55*math.sin(ang), x2+70-55*math.cos(ang2), y2+28-55*math.sin(ang2)))
    parts.append(f'<text x="{cx}" y="{cy-6}" fill="{ACCENT}" font-size="15" font-weight="600" text-anchor="middle">{hx(d.get("center",""))}</text>')
    parts.append(f'<text x="{cx}" y="{cy+18}" fill="{DIM}" font-size="12" text-anchor="middle">{hx(d.get("note",""))}</text>')
    return wrap(d["title"], "\n".join(parts), w, h)

def gen_layers(d):
    layers = d["layers"]
    w = 860; h = 120 + len(layers)*62
    parts = []
    for i, ly in enumerate(layers):
        y = 80 + i*62
        indent = i*26
        parts.append(box(60+indent, y, w-120-indent*2, 50, ly["label"], ly.get("sub",""), accent=(i==len(layers)-1)))
        if i < len(layers)-1:
            parts.append(arrow(w/2, y+50, w/2, y+62, "gray"))
    parts.append(f'<text x="{w/2}" y="{h-24}" fill="{DIM}" font-size="12" text-anchor="middle">{hx(d.get("note",""))}</text>')
    return wrap(d["title"], "\n".join(parts), w, h)

def gen_matrix(d):
    cols = d["columns"]; rows = d["rows"]; cells = d["cells"]
    w = 860; n = len(cols); m = len(rows)
    cw = (w-160)//n; rh = 60
    h = 130 + m*rh + 40
    parts = []
    for j,c in enumerate(cols):
        parts.append(f'<text x="{160+j*cw+cw/2}" y="96" fill="{ACCENT}" font-size="13" font-weight="600" text-anchor="middle">{hx(c)}</text>')
    for i,r in enumerate(rows):
        y = 110+i*rh
        parts.append(f'<text x="146" y="{y+rh/2+4}" fill="{DIM}" font-size="12" text-anchor="end">{hx(r)}</text>')
        for j in range(n):
            txt = cells[i][j] if i < len(cells) and j < len(cells[i]) else ""
            parts.append(f'<rect x="{160+j*cw}" y="{y}" width="{cw-6}" height="{rh-6}" rx="6" fill="{PANEL}" stroke="{STROKE}"/>')
            parts.append(f'<text x="{160+j*cw+cw/2}" y="{y+rh/2+4}" fill="{TEXT}" font-size="11" text-anchor="middle">{hx(txt)}</text>')
    parts.append(f'<text x="{w/2}" y="{h-20}" fill="{DIM}" font-size="12" text-anchor="middle">{hx(d.get("note",""))}</text>')
    return wrap(d["title"], "\n".join(parts), w, h)

def gen_timeline(d):
    pts = d["points"]; n = len(pts)
    w = 860; h = 300
    y = 170; x0 = 70; gap = (w-140)//max(n-1,1)
    parts = [f'<line x1="{x0}" y1="{y}" x2="{x0+(n-1)*gap}" y2="{y}" stroke="{CYAN}" stroke-width="3"/>']
    for i,p in enumerate(pts):
        x = x0+i*gap
        parts.append(f'<circle cx="{x}" cy="{y}" r="8" fill="{ACCENT if i in (0,n-1) else CYAN}"/>')
        up = (i%2==0)
        ty = y-30 if up else y+40
        parts.append(f'<text x="{x}" y="{ty}" fill="{TEXT}" font-size="13" font-weight="600" text-anchor="middle">{hx(p["label"])}</text>')
        sy = ty+18 if up else ty+18
        parts.append(f'<text x="{x}" y="{sy}" fill="{DIM}" font-size="11" text-anchor="middle">{hx(p.get("sub",""))}</text>')
    parts.append(f'<text x="{w/2}" y="{h-24}" fill="{DIM}" font-size="12" text-anchor="middle">{hx(d.get("note",""))}</text>')
    return wrap(d["title"], "\n".join(parts), w, h)

def gen_network(d):
    nodes = d["nodes"]; edges = d["edges"]
    w = 860; h = 440
    import math
    cx, cy = w/2, 230
    n = len(nodes)
    pos = {}
    for i,nd in enumerate(nodes):
        ang = -math.pi/2 + i*2*math.pi/n
        rad = 150 if i else 0
        x = cx+rad*math.cos(ang); y = cy+rad*math.sin(ang)
        pos[nd["id"]] = (x,y)
    parts = []
    for e in edges:
        a = pos.get(e["from"]); b = pos.get(e["to"])
        if a and b:
            parts.append(arrow(a[0],a[1],b[0],b[1], "gray", e.get("label","")))
    for nd in nodes:
        x,y = pos[nd["id"]]
        parts.append(f'<circle cx="{x}" cy="{y}" r="26" fill="{PANEL}" stroke="{ACCENT if nd.get("outcome") else CYAN}" stroke-width="2"/>')
        parts.append(f'<text x="{x}" y="{y+4}" fill="{TEXT}" font-size="11" text-anchor="middle">{hx(nd["label"])}</text>')
    parts.append(f'<text x="{w/2}" y="{h-24}" fill="{DIM}" font-size="12" text-anchor="middle">{hx(d.get("note",""))}</text>')
    return wrap(d["title"], "\n".join(parts), w, h)

GENS = {"flow":gen_flow,"compare":gen_compare,"tree":gen_tree,"loop":gen_loop,
        "layers":gen_layers,"matrix":gen_matrix,"timeline":gen_timeline,"network":gen_network}

def main():
    defs = []
    for f in sorted(DEF_DIR.glob("*.json")):
        defs.extend(json.loads(f.read_text(encoding="utf-8")))
    OUT.mkdir(parents=True, exist_ok=True)
    count = 0
    for item in defs:
        t = item["type"]
        if t not in GENS:
            print("未知类型:", t, item.get("file")); continue
        svg = GENS[t](item)
        (OUT/item["file"]).write_text(svg, encoding="utf-8")
        count += 1
    print(f"已生成 {count} 张 SVG 到 {OUT.relative_to(ROOT)}")

if __name__ == "__main__":
    main()
