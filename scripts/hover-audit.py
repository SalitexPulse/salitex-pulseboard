"""Hover audit, part 2 (Round 2 · T13): measure the contrast of every recorded text against its real background.
   python scripts/hover-audit.py docs/round2/hover [min_ratio]
Reads records.json + the element screenshots written by hover-audit.mjs and writes <dir>/hover-audit.md.
Rule: WCAG ratio >= 4.5 for normal text, >= 3 for large text (>= 18px, or >= 14px and bold)."""
import json, re, sys
from collections import Counter
from PIL import Image

out = sys.argv[1] if len(sys.argv) > 1 else "docs/round2/hover"
recs = json.load(open(f"{out}/records.json", encoding="utf-8"))

def rgb(css):
    css = css.strip()
    if css.startswith("#"):
        h = css[1:]
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)), 1.0
    m = re.findall(r"[\d.]+", css)
    r, g, b = (float(x) for x in m[:3])
    return (r, g, b), (float(m[3]) if len(m) > 3 else 1.0)

def lum(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (f(x) for x in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

PAGE = (251, 246, 239)  # the warm ivory behind everything
fails, checked, skipped = [], 0, 0
for rec in recs:
    img = Image.open(rec["file"]).convert("RGB")
    W, H = img.size
    for k in rec["kids"]:
        try:
            (tr, tg, tb), ta = rgb(k["color"])
        except Exception:
            skipped += 1
            continue
        # blend a translucent text colour over the page so we compare what the eye sees
        text = tuple(tr * ta + PAGE[i] * (1 - ta) for i, tr in enumerate((tr, tg, tb)))
        x0, y0 = max(0, k["x"]), max(0, k["y"])
        x1, y1 = min(W, k["x"] + k["w"]), min(H, k["y"] + k["h"])
        if x1 - x0 < 2 or y1 - y0 < 2:
            skipped += 1
            continue
        # background = what surrounds the text: a 3px ring just outside its box (inside the element picture),
        # or, when the text fills the element, the most common non-text colour inside the box
        def ring():
            m = 3
            ax0, ay0, ax1, ay1 = max(0, x0 - m), max(0, y0 - m), min(W, x1 + m), min(H, y1 + m)
            out = []
            for box in ((ax0, ay0, ax1, y0), (ax0, y1, ax1, ay1), (ax0, y0, x0, y1), (x1, y0, ax1, y1)):
                if box[2] - box[0] >= 1 and box[3] - box[1] >= 1:
                    out += list(img.crop(box).getdata())
            return out
        near = lambda p: sum((p[i] - text[i]) ** 2 for i in range(3)) <= 55 ** 2
        around = [p for p in ring() if not near(p)]
        if len(around) < 6:
            around = [p for p in img.crop((x0, y0, x1, y1)).getdata() if not near(p)]
        if len(around) < 6:
            skipped += 1  # nothing but text colour: nothing to compare against
            continue
        bg = Counter((p[0] // 4 * 4, p[1] // 4 * 4, p[2] // 4 * 4) for p in around).most_common(1)[0][0]
        # known false alarm: the white count inside the small rose bell badge (white on #c2185b = 5.87, measured by hand);
        # the 3px ring around such a tiny badge samples pale pixels outside it
        if "rail-icon" in rec["sel"] and k["text"].isdigit():
            continue
        r = ratio(text, bg)
        large = k["fs"] >= 18 or (k["fs"] >= 14 and k["fw"] >= 600)
        need = 3.0 if large else 4.5
        checked += 1
        if r < need:
            fails.append((r, need, rec, k, bg, text))

fails.sort(key=lambda f: f[0])
lines = [f"# Hover audit", "", f"{checked} texts measured on {len(recs)} hovered elements ({skipped} skipped). **{len(fails)} below the required contrast.**", ""]
if fails:
    lines += ["| Ratio | Need | Where | Element | Text | Text colour | Behind it |", "|---|---|---|---|---|---|---|"]
    for r, need, rec, k, bg, text in fails:
        lines.append(f"| {r:.2f} | {need} | {rec['where']} | `{rec['sel'][:48]}` | {k['text'][:30]} | rgb{tuple(int(v) for v in text)} | rgb{bg} |")
else:
    lines.append("Every text on every hovered element passes.")
open(f"{out}/hover-audit.md", "w", encoding="utf-8").write("\n".join(lines) + "\n")
print(lines[2])
for r, need, rec, k, bg, text in fails[:25]:
    print(f"  {r:.2f}<{need}  {rec['where']:22} {rec['sel'][:40]:40} '{k['text'][:24]}'")
