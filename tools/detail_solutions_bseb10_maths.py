#!/usr/bin/env python3
"""Detail-solution framework for Class 10 Maths (12 Dec 2026, भाग B).

Practice master-DB (450 Q): every existing verified solution is re-framed —
विधि/Method (existing method sentence) → चरण/Step lines (one equation per
line, semicolon chains split) → सत्यापन/Verification (only where the final
computed value deterministically matches the correct option) → अंतिम
उत्तर/Final answer (correct option from the answer key) → याद रखो/Remember
(chapter-level generic rule). No number or answer is invented or changed:
the script asserts every original solution segment survives verbatim, and
question count / answer key / question / options are untouched.
BSEB10-MAT-CH03-P004 carries the hand-written full detail (6 चरण + option
check table) and is skipped by the auto framework.

L1 book (495 solution pages): semicolon equation chains inside step <li>
split into separate steps, and the chapter याद रखो note is inserted before
the answer box. PAGES count, question/solution counts and the data-ans
sequence are asserted unchanged.

Idempotent: re-running changes nothing.
"""
from __future__ import annotations

import json
import re
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "content" / "master-db" / "bseb10"
L1 = ROOT / "library" / "railway-maths" / "bseb10-l1-maths-v1.0.html"

# Chapter-level generic rules (standard Class 10 results, no question data).
RULES = {
    1: ("दो धनात्मक पूर्णांकों के लिए HCF × LCM = दोनों संख्याओं का गुणनफल; √n अपरिमेय होता है जब n पूर्ण वर्ग न हो।",
        "For two positive integers, HCF × LCM = product of the two numbers; √n is irrational when n is not a perfect square."),
    2: ("ax² + bx + c के शून्यकों का योग = −b/a और गुणनफल = c/a होता है।",
        "For ax² + bx + c, sum of zeroes = −b/a and product of zeroes = c/a."),
    3: ("विलोपन विधि में गुणांक बराबर करके जोड़/घटाव से एक चर समाप्त किया जाता है; हल को दोनों समीकरणों में रखकर जाँचो।",
        "In elimination, equalise a coefficient and add/subtract to remove one variable; check the solution in both equations."),
    4: ("x = [−b ± √(b² − 4ac)]/(2a); विविक्तकर D = b² − 4ac मूलों की प्रकृति बताता है।",
        "x = [−b ± √(b² − 4ac)]/(2a); the discriminant D = b² − 4ac tells the nature of the roots."),
    5: ("aₙ = a + (n − 1)d और Sₙ = n/2[2a + (n − 1)d]।",
        "aₙ = a + (n − 1)d and Sₙ = n/2[2a + (n − 1)d]."),
    6: ("समरूप त्रिभुजों में संगत भुजाएँ समानुपाती और संगत कोण बराबर होते हैं; क्षेत्रफलों का अनुपात संगत भुजाओं के वर्गों का अनुपात होता है।",
        "In similar triangles corresponding sides are proportional and corresponding angles equal; areas are in the ratio of squares of corresponding sides."),
    7: ("दूरी = √[(x₂ − x₁)² + (y₂ − y₁)²]; मध्य-बिंदु = ((x₁ + x₂)/2, (y₁ + y₂)/2)।",
        "Distance = √[(x₂ − x₁)² + (y₂ − y₁)²]; midpoint = ((x₁ + x₂)/2, (y₁ + y₂)/2)."),
    8: ("sin²θ + cos²θ = 1 और tanθ = sinθ/cosθ।",
        "sin²θ + cos²θ = 1 and tanθ = sinθ/cosθ."),
    9: ("ऊँचाई-दूरी में समकोण त्रिभुज बनाओ: tan(उन्नयन कोण) = लंब/आधार।",
        "For heights and distances draw the right triangle: tan(angle of elevation) = perpendicular/base."),
    10: ("स्पर्शरेखा स्पर्श-बिंदु पर त्रिज्या के लंबवत होती है; बाह्य बिंदु से खींची दो स्पर्शरेखाएँ बराबर होती हैं।",
         "The tangent is perpendicular to the radius at the point of contact; two tangents from an external point are equal."),
    11: ("माप गुणक k > 1 हो तो समरूप त्रिभुज बड़ा, k < 1 हो तो छोटा बनता है; संगत कोण बराबर रहते हैं।",
         "Scale factor k > 1 gives a larger similar triangle, k < 1 a smaller one; corresponding angles stay equal."),
    12: ("वृत्त का क्षेत्रफल = πr², परिधि = 2πr; त्रिज्यखंड का क्षेत्रफल = (θ/360°) × πr²।",
         "Area of circle = πr², circumference = 2πr; sector area = (θ/360°) × πr²."),
    13: ("बेलन का आयतन = πr²h, शंकु का = (1/3)πr²h, गोले का = (4/3)πr³ — इकाई (वर्ग/घन) सही रखो।",
         "Cylinder volume = πr²h, cone = (1/3)πr²h, sphere = (4/3)πr³ — keep square/cubic units right."),
    14: ("माध्य = Σfᵢxᵢ/Σfᵢ; बहुलक वर्ग सबसे अधिक बारंबारता वाला वर्ग होता है।",
         "Mean = Σfᵢxᵢ/Σfᵢ; the modal class is the class with the highest frequency."),
    15: ("P(E) = अनुकूल परिणाम/कुल परिणाम; 0 ≤ P(E) ≤ 1 और P(E) + P(Ē) = 1।",
         "P(E) = favourable outcomes/total outcomes; 0 ≤ P(E) ≤ 1 and P(E) + P(Ē) = 1."),
}

# Hand-written full detail for Ch3 Q4 (numbers recomputed and verified).
P004_HI = "\n".join([
    "दिया है: 3 पेंसिल व 2 पेन ₹40 के हैं; 2 पेंसिल व 3 पेन ₹35 के हैं।",
    "चरण 1 — अज्ञात मानना",
    "माना एक पेंसिल की कीमत ₹x और एक पेन की कीमत ₹y है।",
    "चरण 2 — समीकरण बनाना",
    "3x + 2y = 40 …(1)",
    "2x + 3y = 35 …(2)",
    "चरण 3 — y के गुणांक बराबर करना",
    "समीकरण (1) को 3 से और समीकरण (2) को 2 से गुणा करने पर:",
    "9x + 6y = 120 …(3)",
    "4x + 6y = 70 …(4)",
    "चरण 4 — विलोपन से x निकालना",
    "समीकरण (3) में से (4) घटाने पर y समाप्त हो जाता है:",
    "5x = 50",
    "x = 50/5",
    "【x = 10】",
    "चरण 5 — पेन की कीमत निकालना",
    "x = 10 समीकरण (1) में रखने पर:",
    "3(10) + 2y = 40",
    "30 + 2y = 40 ⇒ 2y = 10 ⇒ y = 5",
    "【y = 5】",
    "चरण 6 — सत्यापन",
    "पहली शर्त: 3 × 10 + 2 × 5 = 30 + 10 = 40 ✓",
    "दूसरी शर्त: 2 × 10 + 3 × 5 = 20 + 15 = 35 ✓",
    "सभी विकल्पों की जाँच:",
    "विकल्प | पेंसिल (₹) | पेन (₹) | 2 पेंसिल + 3 पेन (₹) | परिणाम",
    "(a) | 5 | 12.50 | 47.50 | ✗ (35 नहीं)",
    "(b) | 10 | 5 | 35 | ✓",
    "(c) | 11 | 3.50 | 32.50 | ✗ (35 नहीं)",
    "(d) | 9 | 6.50 | 37.50 | ✗ (35 नहीं)",
    "अंतिम उत्तर: विकल्प (b) — पेंसिल ₹10, पेन ₹5",
    "याद रखो: विलोपन विधि में गुणांक बराबर करके जोड़/घटाव से चर समाप्त किया जाता है; हल को दोनों शर्तों में रखकर जाँचो।",
])
P004_EN = "\n".join([
    "Given: 3 pencils and 2 pens cost ₹40; 2 pencils and 3 pens cost ₹35.",
    "Step 1 — Assume the unknowns",
    "Let one pencil cost ₹x and one pen cost ₹y.",
    "Step 2 — Form the equations",
    "3x + 2y = 40 …(1)",
    "2x + 3y = 35 …(2)",
    "Step 3 — Equalise the coefficients of y",
    "Multiply equation (1) by 3 and equation (2) by 2:",
    "9x + 6y = 120 …(3)",
    "4x + 6y = 70 …(4)",
    "Step 4 — Eliminate y to find x",
    "Subtracting (4) from (3) removes y:",
    "5x = 50",
    "x = 50/5",
    "【x = 10】",
    "Step 5 — Find the price of a pen",
    "Putting x = 10 in equation (1):",
    "3(10) + 2y = 40",
    "30 + 2y = 40 ⇒ 2y = 10 ⇒ y = 5",
    "【y = 5】",
    "Step 6 — Verification",
    "First condition: 3 × 10 + 2 × 5 = 30 + 10 = 40 ✓",
    "Second condition: 2 × 10 + 3 × 5 = 20 + 15 = 35 ✓",
    "Checking all options:",
    "Option | Pencil (₹) | Pen (₹) | 2 pencils + 3 pens (₹) | Result",
    "(a) | 5 | 12.50 | 47.50 | ✗ (not 35)",
    "(b) | 10 | 5 | 35 | ✓",
    "(c) | 11 | 3.50 | 32.50 | ✗ (not 35)",
    "(d) | 9 | 6.50 | 37.50 | ✗ (not 35)",
    "Final answer: option (b) — pencil ₹10, pen ₹5",
    "Remember: in elimination, equalise a coefficient and add/subtract to remove a variable; check the solution in both conditions.",
])


def segments(text: str) -> list[str]:
    """Original solution segments, one equation/statement per segment."""
    out: list[str] = []
    for line in text.split("\n"):
        line = line.strip()
        if not line:
            continue
        sent = re.split(r"(?<=।)\s+", line)
        if not (len(sent) > 1 and any("=" in s for s in sent)):
            sent = [line]
        for sentence in sent:
            parts = [p.strip() for p in sentence.split(";") if p.strip()]
            if len(parts) > 1 and all(re.search(r"[=0-9]", p) for p in parts):
                out.extend(parts)
            elif sentence.strip():
                out.append(sentence.strip())
    return out


def option_value(text: str) -> Fraction | None:
    """Single numeric option value (rupee/unit/degree/percent stripped)."""
    s = text.strip().replace("−", "-").replace(",", "")
    s = re.sub(r"^(₹|Rs\.?)\s*", "", s)
    s = re.sub(r"\s*(cm²|cm³|cm|m²|m³|m|km|°|%|units?|इकाई)$", "", s)
    m = re.fullmatch(r"(-?\d+)(?:/(\d+))?", s)
    if m:
        return Fraction(int(m.group(1)), int(m.group(2) or 1))
    if re.fullmatch(r"-?\d+\.\d+", s):
        return Fraction(s)
    return None


def verified_value(solution: str, opt_text: str) -> str | None:
    """Option text when the final computed value matches it, else None.

    Deterministic only: the correct option is a single number and the
    solution's last number equals it.
    """
    val = option_value(opt_text)
    if val is None:
        # Non-numeric option (e.g. a polynomial or root form) stated
        # verbatim in the final computed segment.
        opt = opt_text.strip()
        last = segments(solution)[-1] if segments(solution) else ""
        if len(opt) >= 3 and re.search(r"[0-9√]", opt) and opt in last:
            return opt
        return None
    # Exponent answer: '28 = 2^2×7' with correct option 2.
    exp = re.findall(r"=\s*\d+\^(\d+)[×x]", solution)
    if exp and Fraction(int(exp[-1])) == val:
        return opt_text.strip()
    nums = re.findall(r"-?\d+(?:\.\d+)?(?:/\d+)?",
                      solution.replace("−", "-").replace(",", ""))
    if not nums:
        return None
    tok = nums[-1]
    try:
        got = Fraction(int(tok.split("/")[0]), int(tok.split("/")[1])) \
            if "/" in tok else Fraction(tok)
    except (ValueError, ZeroDivisionError):
        return None
    return opt_text.strip() if got == val else None


def frame(text: str, lang: str, answer: str, opt_text: str,
          rule: str) -> tuple[str, bool]:
    segs = segments(text)
    labels = {
        "hi": ("विधि", "चरण", "सत्यापन", "अंतिम उत्तर", "याद रखो"),
        "en": ("Method", "Step", "Verification", "Final answer", "Remember"),
    }[lang]
    lines: list[str] = []
    rest = segs
    if segs and "=" not in segs[0]:
        lines.append(f"{labels[0]}: {segs[0]}")
        rest = segs[1:]
    for i, seg in enumerate(rest, 1):
        lines.append(f"{labels[1]} {i}: {seg}")
    check = verified_value(text, opt_text)
    if check is not None:
        if lang == "hi":
            lines.append(f"{labels[2]}: गणना का अंतिम मान {check} "
                         f"सही विकल्प ({answer.lower()}) से मिलता है।")
        else:
            lines.append(f"{labels[2]}: the final computed value {check} "
                         f"matches the correct option ({answer.lower()}).")
    lines.append(f"{labels[3]}: ({answer.lower()}) {opt_text.strip()}")
    lines.append(f"{labels[4]}: {rule}")
    new = "\n".join(lines)
    for seg in segs:  # nothing of the verified solution is lost or altered
        assert seg in new, f"segment lost: {seg!r}"
    return new, check is not None


def practice() -> dict:
    stats = {"total": 0, "hand_detail": 0, "auto_detail_verified": 0,
             "auto_structured_no_verification": 0, "already_detail": 0}
    for path in sorted(SOURCE.glob("BSEB10-MAT-CH*.json")):
        chapter = int(re.search(r"CH(\d+)", path.name).group(1))
        data = json.loads(path.read_text(encoding="utf-8"))
        before = [(q["id"], q["answer"], q["q"], q["options"])
                  for q in data["questions"]]
        for q in data["questions"]:
            stats["total"] += 1
            if q["id"] == "BSEB10-MAT-CH03-P004":
                if q["solution"]["hi"] != P004_HI:
                    q["solution"] = {"hi": P004_HI, "en": P004_EN}
                stats["hand_detail"] += 1
                continue
            if "याद रखो:" in q["solution"]["hi"]:
                stats["already_detail"] += 1
                continue
            ai = "ABCD".index(q["answer"])
            hi, ok_hi = frame(q["solution"]["hi"], "hi", q["answer"],
                              q["options"][ai]["hi"], RULES[chapter][0])
            en, _ok_en = frame(q["solution"]["en"], "en", q["answer"],
                               q["options"][ai]["en"], RULES[chapter][1])
            q["solution"] = {"hi": hi, "en": en}
            key = "auto_detail_verified" if ok_hi else \
                "auto_structured_no_verification"
            stats[key] += 1
        after = [(q["id"], q["answer"], q["q"], q["options"])
                 for q in data["questions"]]
        assert before == after, f"answer/question changed in {path.name}"
        text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        if path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8")
    return stats


def l1() -> dict:
    text = L1.read_text(encoding="utf-8")
    i = text.index("var PAGES=")
    pages, end = json.JSONDecoder().raw_decode(text[i + len("var PAGES="):])
    assert json.dumps(pages, ensure_ascii=False, separators=(",", ":")) == \
        text[i + len("var PAGES="): i + len("var PAGES=") + end], \
        "PAGES round-trip"
    ans_before = re.findall(r'data-ans="(\w)"',
                            "".join(p["html"] for p in pages))
    stats = {"pages": len(pages), "sol_pages": 0, "li_split_pages": 0,
             "remember_added": 0, "already": 0}
    for page in pages:
        html = page["html"]
        if '<div class="ysol">' not in html:
            continue
        stats["sol_pages"] += 1
        if "याद रखो:" in html:
            stats["already"] += 1
            continue
        chapter = int(re.search(r"अध्याय (\d+)", html).group(1))
        split_done = []

        def split_li(m: re.Match) -> str:
            inner = m.group(1)
            if "<" in inner or ";" not in inner:
                return m.group(0)
            parts = [p.strip() for p in inner.split(";") if p.strip()]
            if len(parts) < 2 or not all(
                    re.search(r"[=0-9]", p) for p in parts):
                return m.group(0)
            split_done.append(1)
            return "".join(f"<li>{p}</li>" for p in parts)

        html = re.sub(r"<li>(.*?)</li>", split_li, html, flags=re.S)
        if split_done:
            stats["li_split_pages"] += 1
        note = ('<div class="note sremember"><span class="h">याद रखो: '
                f'{RULES[chapter][0]}</span><span class="e">Remember: '
                f'{RULES[chapter][1]}</span></div>')
        assert '<div class="yansbox">' in html
        html = html.replace('<div class="yansbox">',
                            note + '<div class="yansbox">', 1)
        stats["remember_added"] += 1
        page["html"] = html
    ans_after = re.findall(r'data-ans="(\w)"',
                           "".join(p["html"] for p in pages))
    assert ans_before == ans_after and len(pages) == stats["pages"]
    stats["questions"] = len(ans_after)
    new = (text[: i + len("var PAGES=")]
           + json.dumps(pages, ensure_ascii=False, separators=(",", ":"))
           + text[i + len("var PAGES=") + end:])
    if new != text:
        L1.write_text(new, encoding="utf-8")
    return stats


if __name__ == "__main__":
    print("practice", practice())
    print("l1", l1())
