#!/usr/bin/env python3
"""extract_terms.py — enrich APUSH content from the Give Me Liberty textbook
glossaries + the "APUSH Final Study Guide" term list.

Produces:
  src/data/terms.json       — every term with a definition (glossary + section)
  src/data/flashcards.json  — front/back cards (merged with the existing
                              curated set; target >=50 per period)
  src/data/periods.json     — each period's keyTerms expanded to include every
                              extracted term (everything else preserved)

Run AFTER build_data.py:
  python3 scripts/build_data.py
  python3 scripts/extract_terms.py

The textbook files live in ../resources/textbook_by_period/. Each chapter ends
with a "Glossary" block: a term line followed by its (multi-line) definition,
entries separated by blank lines, the block terminated by an ALL-CAPS section
header or the next "Glossary" marker.
"""
import json, os, re, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(HERE, "..")
DATA = os.path.join(WEB, "src", "data")
RESOURCES = os.path.join(WEB, "..", "resources")
TEXTBOOK_DIR = os.path.join(RESOURCES, "textbook_by_period")
STUDY_GUIDE = os.path.join(RESOURCES, "Copy of APUSH Final Study Guide Fall 25.docx")

PERIOD_FILES = {
    1: "Period_1_1491_to_1607.txt",
    2: "Period_2_1607_to_1754.txt",
    3: "Period_3_1754_to_1800.txt",
    4: "Period_4_1800_to_1848.txt",
    5: "Period_5_1844_to_1877.txt",
    6: "Period_6_1865_to_1898.txt",
    7: "Period_7_1890_to_1945.txt",
    8: "Period_8_1945_to_1980.txt",
    9: "Period_9_1980_to_Present.txt",
}
PERIOD_YEARS = {1:(1491,1607),2:(1607,1754),3:(1754,1800),4:(1800,1848),5:(1844,1877),6:(1865,1898),7:(1890,1945),8:(1945,1980),9:(1980,2030)}

def load_json(name, default=None):
    p = os.path.join(DATA, name)
    if not os.path.exists(p):
        return default
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def save_json(name, obj):
    with open(os.path.join(DATA, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s or "").lower()).strip("-")[:50] or "term"

# ---------------------------------------------------------------------------
# Header detection (ALL-CAPS section titles that terminate a glossary block)
# ---------------------------------------------------------------------------
def is_allcaps_header(line):
    s = line.strip()
    if len(s) < 5 or len(s) > 70:
        return False
    letters = [c for c in s if c.isalpha()]
    if len(letters) < 5:
        return False
    upper = sum(1 for c in letters if c.isupper())
    # Mostly capitals; allow small words (AND, OF, THE are already upper).
    return upper / len(letters) >= 0.8

# ---------------------------------------------------------------------------
# Glossary parser
# ---------------------------------------------------------------------------
def parse_glossary(path):
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")
    out = []
    i, N = 0, len(lines)
    while i < N:
        if lines[i].strip() == "Glossary":
            i += 1
            while i < N:
                while i < N and not lines[i].strip():
                    i += 1
                if i >= N:
                    break
                cur = lines[i].strip()
                if cur == "Glossary":
                    break
                if is_allcaps_header(cur):
                    i += 1
                    break
                term = cur
                i += 1
                deflines = []
                while i < N and lines[i].strip() and lines[i].strip() != "Glossary" and not is_allcaps_header(lines[i]):
                    deflines.append(lines[i].strip())
                    i += 1
                definition = re.sub(r"\s+", " ", " ".join(deflines)).strip()
                # quality filter: real term + non-empty definition
                if term and definition and "." not in term and "," not in term[:2] and len(term) <= 60:
                    out.append((term, definition))
        else:
            i += 1
    return out

# ---------------------------------------------------------------------------
# Section-header terms (ALL-CAPS chapter/section subtitles). Pair each with the
# first 1-2 sentences of the narrative that follows it.
# ---------------------------------------------------------------------------
SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+")

def parse_sections(path, max_per_file=40):
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")
    out = []
    i, N = 0, len(lines)
    while i < N:
        if is_allcaps_header(lines[i]):
            header = lines[i].strip()
            # coalesce a second ALL-CAPS continuation line (e.g. "AN URBAN AGE AND A" / "CONSUMER SOCIETY")
            j = i + 1
            if j < N and is_allcaps_header(lines[j]) and header.isupper() and len(header.split()) <= 4:
                header = f"{header} {lines[j].strip()}"
                j += 1
            i = j
            # collect following narrative until next header
            buf = []
            while i < N and not is_allcaps_header(lines[i]) and lines[i].strip() != "Glossary":
                buf.append(lines[i].strip())
                i += 1
                if len(buf) >= 8:
                    break
            text = re.sub(r"\s+", " ", " ".join(b for b in buf if b)).strip()
            if len(text) >= 40:
                sents = SENTENCE_SPLIT.split(text)
                definition = " ".join(sents[:2])[:300]
                out.append((header.title(), definition))
        else:
            i += 1
    return out[:max_per_file]

# ---------------------------------------------------------------------------
# Study guide (.docx -> text). A docx is a zip; parse word/document.xml.
# ---------------------------------------------------------------------------
def docx_text(path):
    if not os.path.exists(path):
        return ""
    try:
        z = zipfile.ZipFile(path)
        xml = z.read("word/document.xml").decode("utf-8", "ignore")
    except Exception:
        return ""
    # paragraphs separated by </w:p>; text runs inside <w:t ...>...</w:t>
    paras = re.split(r"</w:p>", xml)
    out = []
    for p in paras:
        texts = re.findall(r"<w:t[^>]*>(.*?)</w:t>", p, re.S)
        line = "".join(texts).strip()
        if line:
            out.append(line)
    return "\n".join(out)

def parse_study_guide(path):
    text = docx_text(path)
    terms = []
    in_section = False
    for line in text.split("\n"):
        s = line.strip()
        if "Terms & Documents to Review" in s or s.lower().startswith("terms to review"):
            in_section = True
            continue
        if not in_section:
            continue
        if not s:
            continue
        # stop at obvious non-term section headers / end
        if re.match(r"^(Essential Questions|FINAL DATES|Major APUSH Topics|Review Items)", s, re.I):
            continue
        # strip leading bullets
        s = re.sub(r"^[•\-\*\d\.\)\(]+", "", s).strip()
        if 2 <= len(s) <= 60 and not s.endswith(":"):
            terms.append(s)
    # dedupe preserving order
    seen = set(); uniq = []
    for t in terms:
        k = t.lower()
        if k not in seen:
            seen.add(k); uniq.append(t)
    return uniq

def find_period_for_term(term, period_files_text):
    """Locate a study-guide term in the period files to infer its period."""
    needle = term.lower()
    for pnum, txt in period_files_text.items():
        if needle in txt:
            return pnum
    return None

# ---------------------------------------------------------------------------
# Curated supplements for periods whose textbook glossary is thin (Period 1 in
# particular covers a short, early era). Definitions are AP-aligned and concise.
# Extend this dict to enrich any period; it is merged after the glossary/section
# extraction so duplicates are skipped automatically.
# ---------------------------------------------------------------------------
EXTRA = {
    1: [
        ("Clovis culture", "Early Paleo-Indian toolmaking tradition (c. 13,000 years ago) known for distinctive fluted stone spearpoints; among the earliest widespread technologies in North America."),
        ("maize (corn)", "A Mesoamerican crop whose cultivation spread northward and underpinned the rise of dense, settled Native agricultural societies across North America."),
        ("Three Sisters farming", "Native agricultural system combining maize, beans, and squash, which together enriched the soil and provided a balanced diet."),
        ("Aztec Empire", "The Mexica empire centered at Tenochtitlan (modern Mexico City), whose wealth and organization stunned Spanish conquistadors before its fall in 1521."),
        ("Inca Empire", "The vast Andean empire (capital Cuzco), linked by an extensive road network, conquered by Francisco Pizarro in the 1530s."),
        ("Taino", "Arawak-speaking Caribbean people encountered by Columbus in 1492, among the first Native groups devastated by Spanish conquest and disease."),
        ("repartimiento", "A Spanish colonial labor system requiring Native peoples to work fixed periods for colonists, a regulated successor to the harsher encomienda."),
        ("viceroy", "The governor of a major division of the Spanish empire, such as New Spain, ruling on the crown's behalf."),
        ("cabildo", "A Spanish colonial town council that administered local government in settlements."),
        ("presidio", "A Spanish frontier military fort built to defend colonial holdings and shield the mission system."),
        ("Treaty of Tordesillas (1494)", "A Spanish-Portuguese agreement, brokered by the pope, dividing the non-Christian world between the two empires and giving Spain claim to most of the Americas."),
        ("mestizo", "A person of mixed Spanish and Native American ancestry, a growing population in Spain's American colonies."),
        ("Black Legend", "The critique, fostered by rival European powers, that Spanish conquest was uniquely cruel; rooted in real violence but exaggerated for political ends."),
        ("Casa de Contratacion", "Spain's 'House of Trade' (1503), which regulated commerce and navigation with the American colonies from Seville."),
        ("asiento", "A Spanish license granting a trader the right to import enslaved Africans into the American colonies."),
        ("Bartolome de Las Casas", "A Spanish Dominican friar who championed Native rights and condemned the brutality of conquest, most famously in A Short Account of the Destruction of the Indies."),
        ("virgin soil epidemics", "Outbreaks of Old World diseases such as smallpox and measles, against which Native peoples had no immunity, causing catastrophic population collapse after 1492."),
        ("Northwest Passage", "A sought-after water route through or around North America to Asia; its pursuit drove much early English, French, and Dutch exploration."),
        ("coureurs de bois", "French fur traders who lived among Native peoples and pioneered France's inland trade networks in North America."),
        ("A Short Account of the Destruction of the Indies", "Bartolome de Las Casas's 1542 expose of Spanish cruelty in the Americas, a key source of the Black Legend."),
        ("hunter-gatherer societies", "Mobile Native groups that subsisted by hunting, fishing, and foraging without farming; typical of the Great Basin and parts of California."),
        ("Paleo-Indians", "The first peoples of the Americas, who migrated from Siberia across Beringia and spread throughout the Western Hemisphere by around 12,000 years ago."),
        ("Beringia", "The land bridge between Siberia and Alaska exposed during the last Ice Age, the likely route of the first human migration into the Americas."),
        ("chiefdom", "A form of hierarchical social organization, as among the Mississippian peoples, in which inherited leaders controlled tribute and labor."),
    ],
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main():
    # pre-load period file texts for study-guide term -> period inference
    period_text = {}
    for pnum, fn in PERIOD_FILES.items():
        p = os.path.join(TEXTBOOK_DIR, fn)
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                period_text[pnum] = f.read().lower()

    glossary_by_period = {}   # pnum -> {term_lower: (term, definition)}
    section_by_period = {}    # pnum -> {term_lower: (term, definition)}
    for pnum, fn in PERIOD_FILES.items():
        p = os.path.join(TEXTBOOK_DIR, fn)
        if not os.path.exists(p):
            print(f"  ! missing {fn}", file=sys.stderr); continue
        g = {};
        for term, definition in parse_glossary(p):
            k = term.lower()
            if k not in g:
                g[k] = (term, definition)
        glossary_by_period[pnum] = g
        s = {}
        for term, definition in parse_sections(p):
            k = term.lower()
            if k not in s and k not in g:
                s[k] = (term, definition)
        section_by_period[pnum] = s

    # curated supplements (Period 1, etc.) — merged like glossary terms
    extra_by_period = {}
    for pnum, pairs in EXTRA.items():
        d = {}
        for term, definition in pairs:
            k = term.lower()
            if k not in d:
                d[k] = (term, definition)
        extra_by_period[pnum] = d

    # Headline key-term definitions (scripts/keyterm_defs.py) — these cover the
    # curated build_data.py keyTerms that aren't in the GML glossary. They go
    # into terms.json (so the periods page can show them) but NOT flashcards,
    # since many are compound/grouped strings.
    try:
        from keyterm_defs import KEYTERM_DEFS
    except Exception:
        KEYTERM_DEFS = {}
    headline_by_period = {}
    for pnum, pairs in KEYTERM_DEFS.items():
        d = {}
        for term, definition in pairs:
            k = term.lower()
            if k not in d:
                d[k] = (term, definition)
        headline_by_period[pnum] = d

    study_terms = parse_study_guide(STUDY_GUIDE)
    # attach study-guide-only terms to a period
    study_by_period = {p: [] for p in PERIOD_FILES}
    all_glossary_terms = {t for g in glossary_by_period.values() for t in g}
    for t in study_terms:
        if t.lower() in all_glossary_terms:
            continue  # already covered by a glossary term (with definition)
        pnum = find_period_for_term(t, period_text)
        if pnum:
            study_by_period[pnum].append(t)

    # ---- terms.json: glossary + section (those with definitions) -----------
    terms_records = []
    for pnum in sorted(PERIOD_FILES):
        for k, (term, definition) in glossary_by_period[pnum].items():
            terms_records.append(dict(id=f"p{pnum}-{slug(term)}", period=pnum, term=term,
                                      definition=definition, source="Give Me Liberty!, glossary"))
        for k, (term, definition) in extra_by_period.get(pnum, {}).items():
            terms_records.append(dict(id=f"p{pnum}-{slug(term)}", period=pnum, term=term,
                                      definition=definition, source="APUSH supplement"))
        for k, (term, definition) in headline_by_period.get(pnum, {}).items():
            terms_records.append(dict(id=f"p{pnum}-{slug(term)}", period=pnum, term=term,
                                      definition=definition, source="APUSH key term (curated)"))
        for k, (term, definition) in section_by_period[pnum].items():
            terms_records.append(dict(id=f"p{pnum}-{slug(term)}", period=pnum, term=term,
                                      definition=definition, source="Give Me Liberty!, section"))
    # dedupe terms.json by id
    seen_ids = set(); terms_dedup = []
    for r in terms_records:
        if r["id"] in seen_ids: continue
        seen_ids.add(r["id"]); terms_dedup.append(r)

    # ---- flashcards.json: curated (existing) + glossary; supplement with
    #      section terms to reach >=50 per period ----------------------------
    TARGET = 50
    existing = load_json("flashcards.json", [])
    cards = []
    existing_terms = set()  # (period, lowercased front)
    for c in existing:
        front = c.get("front", "").strip()
        if not front:
            continue
        key = (c.get("period"), front.lower())
        if key in existing_terms:
            continue
        existing_terms.add(key)
        cards.append(dict(id=c.get("id") or f"p{c['period']}-{slug(front)}",
                          period=c.get("period"), front=front, back=c.get("back", ""),
                          source=c.get("source") or "curated"))

    for pnum in sorted(PERIOD_FILES):
        # glossary terms first (highest quality)
        for k, (term, definition) in glossary_by_period[pnum].items():
            if (pnum, k) in existing_terms:
                continue
            cards.append(dict(id=f"p{pnum}-{slug(term)}", period=pnum, front=term,
                              back=definition, source="Give Me Liberty!, glossary"))
            existing_terms.add((pnum, k))
        # curated supplements (next best)
        for k, (term, definition) in extra_by_period.get(pnum, {}).items():
            if (pnum, k) in existing_terms:
                continue
            cards.append(dict(id=f"p{pnum}-{slug(term)}", period=pnum, front=term,
                              back=definition, source="APUSH supplement"))
            existing_terms.add((pnum, k))
        # section terms as top-up so every period reaches at least TARGET,
        # but never capped above it (more depth is always welcome)
        per_period = sum(1 for c in cards if c["period"] == pnum)
        section_items = list(section_by_period[pnum].items())
        for k, (term, definition) in section_items:
            if (pnum, k) in existing_terms:
                continue
            cards.append(dict(id=f"p{pnum}-{slug(term)}", period=pnum, front=term,
                              back=definition, source="Give Me Liberty!, section"))
            existing_terms.add((pnum, k))
            per_period += 1

    # ---- periods.json: extend keyTerms with every extracted term -----------
    periods_obj = load_json("periods.json")
    if periods_obj:
        for p in periods_obj.get("periods", []):
            pnum = p["num"]
            kt = set(t for t in p.get("keyTerms", []))
            for g in glossary_by_period.get(pnum, {}).values():
                kt.add(g[0])
            for e in extra_by_period.get(pnum, {}).values():
                kt.add(e[0])
            for s in section_by_period.get(pnum, {}).values():
                kt.add(s[0])
            for t in study_by_period.get(pnum, []):
                kt.add(t)
            p["keyTerms"] = sorted(kt, key=lambda x: x.lower())

    # ---- write --------------------------------------------------------------
    save_json("terms.json", terms_dedup)
    save_json("flashcards.json", cards)
    if periods_obj:
        save_json("periods.json", periods_obj)

    # ---- report -------------------------------------------------------------
    print("extract_terms complete:")
    for pnum in sorted(PERIOD_FILES):
        g = len(glossary_by_period.get(pnum, {}))
        s = len(section_by_period.get(pnum, {}))
        fc = sum(1 for c in cards if c["period"] == pnum)
        kt = len([t for t in (periods_obj["periods"][pnum-1]["keyTerms"] if periods_obj else [])])
        flag = " ✓" if fc >= TARGET else "  < 50"
        print(f"  P{pnum}: glossary={g:3d} section={s:3d} flashcards={fc:3d}{flag}  keyTerms={kt}")

if __name__ == "__main__":
    main()
