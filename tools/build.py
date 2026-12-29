#!/usr/bin/env python3
"""Turns the lists in lists.py into the prompt files in questions/.

Run it with:  python3 tools/build.py
Each answer is scored by how often its Wikipedia page was read in recent sample hours:
the most-read answers to a prompt score 10 and the least-read score 100.
The OBVIOUS and FAMILIAR lists in lists.py take priority over page views."""
import gzip, json, math, multiprocessing, sys, tempfile, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from lists import *

ROOT = Path(__file__).resolve().parent.parent
TOPICS = {}

def parse(entry):
    entry, obvious = entry.strip(), False
    if entry.startswith("!"):
        entry, obvious = entry[1:], True
    names, _, title = entry.partition("@")
    names = [n.strip() for n in names.split("=")]
    return {"names": names, "title": title.strip(), "obvious": obvious}

def entries(text):
    return [parse(e) for e in text.split(";") if e.strip()]

def add(topic, prompt, items):
    assert len(items) >= 7, prompt
    TOPICS.setdefault(topic, []).append((prompt, items))

# ---- Countries
countries, landlocked, islands = {}, [], []
for continent, text in COUNTRIES.items():
    countries[continent] = []
    for raw in text.split(";"):
        item = parse(raw.replace("*", "").replace("+", ""))
        countries[continent].append(item)
        if "*" in raw: landlocked.append(item)
        if "+" in raw: islands.append(item)
every = [c for group in countries.values() for c in group]
named = lambda names: [c for c in every if c["names"][0] in names]

def starting(items, letter):
    """Keep only the names that start with the letter, so 'puma' isn't accepted for C."""
    out = []
    for i in items:
        names = [n for n in i["names"] if n.upper().startswith(letter)]
        if names:
            out.append({**i, "names": names, "title": i["title"] or i["names"][0]})
    return out

add("countries", "Name a country in Africa", countries["Africa"])
add("countries", "Name a country in Europe", countries["Europe"] + named(ALSO_EUROPE))
add("countries", "Name a country in Asia", countries["Asia"] + named(ALSO_ASIA))
add("countries", "Name a country in North America, Central America or the Caribbean", countries["North America"])
add("countries", "Name a country in South America", countries["South America"])
add("countries", "Name a landlocked country", landlocked)
add("countries", "Name an island country", islands)
add("countries", "Name a country that starts with M", starting(every, "M"))
add("countries", "Name a country that starts with S", starting(every, "S"))
add("countries", "Name a country with exactly four letters", [c for c in every if len(c["names"][0]) == 4])

# ---- US states
PAGES = {"Georgia": "Georgia (U.S. state)", "Washington": "Washington (state)", "New York": "New York (state)"}
states, capitals = [], []
for pair in STATES.split(";"):
    state, capital = pair.strip().split(":")
    states.append({"names": [state] + (["washington state"] if state == "Washington" else []), "title": PAGES.get(state, state), "obvious": False})
    capitals.append({"names": [capital] + (["st paul"] if capital == "Saint Paul" else []), "title": f"{capital}, {state}", "obvious": False})
add("states", "Name a US state that starts with M", starting(states, "M"))
add("states", "Name a US state that starts with N", starting(states, "N"))
add("states", "Name a US state that ends with the letter A", [s for s in states if s["names"][0].endswith("a")])
add("states", "Name a US state with two words in its name", [s for s in states if " " in s["names"][0]])
add("states", "Name a US state capital", capitals)
for prompt, text in STATE_SETS.items():
    wanted = [n.strip() for n in text.split(";")]
    found = [s for s in states if s["names"][0] in wanted]
    assert len(found) == len(wanted), prompt
    add("states", prompt, found)

# ---- Elements
elements = [{"names": [n] + ([ELEMENT_ALIASES[n]] if n in ELEMENT_ALIASES else []),
             "title": "Mercury (element)" if n == "Mercury" else n, "obvious": n in OBVIOUS_ELEMENTS, "z": z}
            for z, n in enumerate(ELEMENTS, 1)]
by_z = lambda *zs: [e for e in elements if e["z"] in zs]
add("elements", "Name a chemical element", elements)
add("elements", "Name a chemical element that starts with C", starting(elements, "C"))
add("elements", "Name a chemical element that starts with T", starting(elements, "T"))
add("elements", "Name an element with a one-letter symbol", by_z(1, 5, 6, 7, 8, 9, 15, 16, 19, 23, 39, 53, 74, 92))
add("elements", "Name an element that is a gas at room temperature", by_z(1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86))
add("elements", "Name an element named after a person", by_z(62, 64, 96, 99, 100, 101, 102, 103, 104, 106, 107, 109, 111, 112, 114, 118))
add("elements", "Name an element whose name doesn't end in -ium", [e for e in elements if not all(n.endswith("ium") for n in e["names"])])
add("elements", "Name an element with no stable form (always radioactive)", by_z(43, 61, *range(83, 119)))
add("elements", "Name one of the first 20 elements on the periodic table", by_z(*range(1, 21)))
add("elements", "Name a transition metal", by_z(*range(21, 31), *range(39, 49), 57, *range(71, 81), 89, *range(103, 113)))

# ---- Animals
A = {k: entries(v) for k, v in ANIMALS.items()}
A["bird"] = [b for b in A["bird"] if b["names"][0] != "Budgerigar"]
for b in A["bird"]:
    if b["names"][0] == "Parakeet": b["names"] = ["Parakeet", "budgie", "budgerigar"]
sea = A["sea_mammal"] + A["sea_fish"] + A["sea_herp"] + A["sea_invertebrate"] + [b for b in A["bird"] if b["names"][0] in ("Penguin", "Emperor penguin")]
all_animals = [a for group in A.values() for a in group]
add("animals", "Name a mammal", A["mammal"] + A["sea_mammal"])
add("animals", "Name a bird", A["bird"])
add("animals", "Name a kind of fish (sharks and rays count)", A["sea_fish"] + A["fresh_fish"])
add("animals", "Name a reptile or amphibian", A["herp"] + A["sea_herp"])
add("animals", "Name an insect", A["insect"])
add("animals", "Name an animal that lives in the sea", sea)
add("animals", "Name an animal that starts with C", starting(all_animals, "C"))
add("animals", "Name an animal that starts with S", starting(all_animals, "S"))
add("animals", "Name a dog breed", entries(DOGS))
add("animals", "Name a dinosaur", entries(DINOSAURS))

# ---- Films. Commas in titles are fine because answers are written as separate strings.
for prompt, text in FILMS.items():
    items = entries(text)
    for i in items: i["film"] = True
    add("films", prompt, items)

# ---- Page titles and views from Wikipedia
AGENT = {"User-Agent": "trivia-list-builder/1.0"}
TMP = Path(tempfile.gettempdir()) / "farflung-build"  # downloads are kept here, so a repeated run is quick
TMP.mkdir(exist_ok=True)

def fetch(url):
    for attempt in range(8):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): raise
            wait = e.headers.get("Retry-After", "")
            time.sleep(min(60, int(wait) + 1 if wait.isdigit() else 5 * (attempt + 1)))
    sys.exit("Wikipedia is busy. Try again in a few minutes.")

def resolve(titles):
    """Returns {title asked for: page it leads to}, or None for missing and ambiguous pages."""
    q = json.loads(fetch("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "titles": "|".join(titles), "redirects": 1, "prop": "pageprops",
        "ppprop": "disambiguation", "format": "json", "formatversion": 2})))["query"]
    moves = {m["from"]: m["to"] for m in q.get("normalized", []) + q.get("redirects", [])}
    good = {p["title"] for p in q["pages"] if not p.get("missing") and "disambiguation" not in p.get("pageprops", {})}
    out = {}
    for t in titles:
        end = t
        for _ in range(4): end = moves.get(end, end)
        out[t] = end if end in good else None
    return out

def count_file(path, keys):
    hour = {}
    with gzip.open(path) as f:
        for line in f:
            if line.startswith((b"en ", b"en.m ")):  # desktop and mobile
                part = line.split(b" ")
                if part[1] in keys: hour[keys[part[1]]] = hour.get(keys[part[1]], 0) + int(part[2])
    return hour

def count_views(pages):
    """Scores pages from public hourly files: one hour from each of eight recent days, spread around the clock.
    Adding up logarithms keeps one busy hour, such as a news story, from making a page look popular."""
    keys = {p.replace(" ", "_").encode(): p for p in pages}
    now, paths = datetime.now(timezone.utc), []
    for n in range(8):
        when = (now - timedelta(days=n + 2)).replace(hour=n * 3 + 1)
        name = when.strftime("pageviews-%Y%m%d-%H0000.gz")
        paths.append(TMP / name)
        if not paths[-1].exists():
            paths[-1].write_bytes(fetch(when.strftime("https://dumps.wikimedia.org/other/pageviews/%Y/%Y-%m/") + name))
            print(f"Downloaded {n + 1} of 8 view files", flush=True)
    with multiprocessing.get_context("fork").Pool(4) as pool:
        hours = pool.starmap(count_file, [(p, keys) for p in paths])
    return {p: sum(math.log1p(h.get(p, 0)) for h in hours) for p in pages}

wanted = set()
for prompts in TOPICS.values():
    for _, items in prompts:
        for i in items:
            i["try"] = [i["title"]] if i["title"] else [i["names"][0] + " (film)", i["names"][0]] if i.get("film") else [i["names"][0]]
            wanted.update(i["try"])
CACHE = TMP / "titles.json"
found = json.loads(CACHE.read_text()) if CACHE.exists() else {}
todo = sorted(t for t in wanted if t not in found)
for n in range(0, len(todo), 50):
    found.update(resolve(todo[n:n + 50]))
    CACHE.write_text(json.dumps(found))
    print(f"Titles: {n + len(todo[n:n + 50])} of {len(todo)}", flush=True)
    time.sleep(0.5)

problems = set()
for prompts in TOPICS.values():
    for _, items in prompts:
        for i in items:
            i["page"] = next((found[t] for t in i["try"] if found[t]), None)
            if not i["page"]: problems.add(i["names"][0])
if problems:
    sys.exit("No usable Wikipedia page for: " + ", ".join(sorted(problems)) + "\nAdd one after @ in lists.py.")
views = count_views({i["page"] for prompts in TOPICS.values() for _, items in prompts for i in items})
for prompts in TOPICS.values():
    for _, items in prompts:
        for i in items: i["views"] = views[i["page"]]
if "--pages" in sys.argv:
    for prompts in TOPICS.values():
        for _, items in prompts:
            for i in items:
                if i["page"].lower() not in [n.lower() for n in i["names"]]: print(i["names"][0], "->", i["page"])

# ---- Real names that no prompt uses, so the game won't read them as typos ("Australia" for "Austria")
used = {n for prompts in TOPICS.values() for _, items in prompts for i in items for n in i["names"]}
spare = sorted({n for i in every + states + all_animals + entries(LOOKALIKES) for n in i["names"]} - used)
(ROOT / "questions" / "other-names.js").write_text(
    "// Made by tools/build.py: real names that aren't an answer to any prompt.\n"
    f"window.OTHER_NAMES = {json.dumps(spare, ensure_ascii=False)};\n", encoding="utf-8")

# ---- Score and write
CUTS = [(.12, 10), (.30, 30), (.55, 60), (.78, 85), (1.01, 100)]
for topic, prompts in TOPICS.items():
    top, familiar = ({n.strip() for n in group.get(topic, "").split(";")} for group in (OBVIOUS, FAMILIAR))
    unknown = (top | familiar) - {i["names"][0] for _, items in prompts for i in items} - {""}
    assert not unknown, f"Not an answer in {topic}: {unknown}"
    out = ["// Made by tools/build.py. Edit tools/lists.py and run it again rather than changing this file.",
           "(window.QUESTIONS ||= []).push("]
    for prompt, items in prompts:
        tiers = {10: [], 30: [], 60: [], 85: [], 100: []}
        obvious = [i["obvious"] or i["names"][0] in top for i in items]
        ranked = sorted(zip(items, obvious), key=lambda p: (not p[1], p[0]["names"][0] not in familiar, -p[0]["views"]))
        for n, (i, is_obvious) in enumerate(ranked):
            share = (n + .5) / len(ranked)
            points = 10 if is_obvious else next(p for cut, p in CUTS if share < cut)
            if i["names"][0] in familiar: points = min(points, 30)
            tiers[points].append("=".join(i["names"]))
        out.append(f"  {{ topic: {json.dumps(topic)}, prompt: {json.dumps(prompt)}, answers: {{")
        out += [f"    {p}: {json.dumps(a, ensure_ascii=False)}," for p, a in tiers.items() if a]
        out.append("  } },")
    out.append(");")
    (ROOT / "questions" / f"{topic}.js").write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{topic}: {len(prompts)} prompts, {sum(len(i) for _, i in prompts)} answers")
