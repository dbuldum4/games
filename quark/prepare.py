"""Build the offline answer index before release. Python 3.10+, PyYAML, Node.
Run python quark/prepare.py, inspect the diff, then node quark/check.cjs.
Change upstream revisions in inputs.json, never in the deployed JavaScript.
"""
import argparse
import ast
import csv
import io
import json
import re
import subprocess
import unicodedata
import urllib.request
from collections import defaultdict
from pathlib import Path
import yaml

HERE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--offline", type=Path, help="Read an existing source snapshot")
parser.add_argument("--report", type=Path, help="Save source attribution for editorial review")
args = parser.parse_args()
sources = json.loads((HERE/"inputs.json").read_text())
def read(name):
    repo, revision, path = sources[name]
    encoding = "latin-1" if name=="volcanoes" else "utf-8"
    if args.offline:
        return (args.offline/name).read_bytes().decode(encoding)
    url = f"https://raw.githubusercontent.com/{repo}/{revision}/{path}"
    with urllib.request.urlopen(url, timeout=60) as response:
        return response.read().decode(encoding)

def records(name):
    return yaml.load(read(name), Loader=getattr(yaml, "CSafeLoader", yaml.SafeLoader))

page = HERE/"index.html"
html = page.read_text()
start, end = "// BEGIN prepared catalog", "// END prepared catalog"
base, rest = html.split(start)
_, after = rest.split(end)
# Use the game's dictionary, including all hand-picked aliases, as the authority on ties.
inspect = r"""
const fs=require('fs'),vm=require('vm')
const html=fs.readFileSync(0,'utf8')
for(const m of [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(1,4))vm.runInThisContext(m[1])
console.log(JSON.stringify(bank.map(q=>[q.title,Object.fromEntries(q.dict)])))
"""
questions = json.loads(subprocess.check_output(["node","-e",inspect],input=(base+"const preparedCatalog={}"+after).encode()))
pending = defaultdict(list)
def record(q, origin, name, *aliases, tier=None):
    def valid(s):
        return isinstance(s,str) and 0<len(s)<=68 and not re.search(r"[<>|~\n]",s)
    if not valid(name):
        return
    pending[q].append((name, [s for s in aliases if valid(s)], origin, tier))

# Traverse only "is a" links below a reviewed noun sense. Never follow
# "part of", names of individual ships, or other meanings of the same word.
senses = {}
children = defaultdict(set)
for path in sorted(sources):
    if path.startswith("noun."):
        senses.update(records(path))
for ident, obj in senses.items():
    for parent in obj.get("hypernym", []):
        children[parent].add(ident)

def branch(q, roots, exclude="", *, keep=lambda name: True, include_root=False, aliases=True):
    excluded = set(exclude.split("|"))
    seen = set()
    def visit(ident, root=False):
        if ident in seen:
            return
        seen.add(ident)
        names = senses[ident]["members"]
        if names[0] in excluded:
            return
        if (not root or include_root) and keep(names[0]):
            forms = [n for n in names if n not in excluded and len(n)>2]
            if forms:
                record(q, "Open English WordNet "+ident, forms[0], *(forms[1:] if aliases else []))
        for child in sorted(children[ident]):
            visit(child)
    for n in roots.split():
        visit(n+"-n", True)

branch(100,"04537861","shipwreck|wreck|abandoned ship|small ship|small boat|sister ship|tin can|bottom|scooter|jolly|nautilus|packet|ship’s boat|birch bark|birchbark|pirate flag",keep=lambda n:n not in {"boat","ship","sea boat","surface ship","hulk","pirate"})
branch(14,"02901994","cattle guard|gangplank")
branch(16,"14610949","heavy metal|type slug|metal|cast iron pipe")
branch(19,"03435461")
branch(69,"01484971")
branch(70,"01702472","non-avian dinosaur|ground-shaker")
branch(71,"14686753 14723913","asphalt|ader wax|rock|ore|bauxite|amphibole group|coal|stone|glass")
branch(72,"05277400","furcula|splint bone|pastern|cannon bone|fishbone|bare bone|cartilage bone|centrum|dentine|long bone|ramus|membrane bone|tooth|round bone|short bone|gladiolus|manubrium|xiphoid process|bone tissue|os|funny bone",include_root=False)
branch(73,"05296796","antagonistic muscle|mid-calf|tensor|pupil|extensor muscle|muscle tissue",keep=lambda n: n.startswith("musculus ") or len(n.split())==1)
branch(74,"11445694","air pocket|greenhouse effect|meteor shower|sunrise|sunset|elements|weather forecast|fair weather|cold weather|hot weather",aliases=False)
branch(75,"09310874","hole|folium|lakefront|ice mass|spring|bed|landfill|tar pit|relict|vein|aquifer|mouth|pothole|quicksand|garden|slope|collector|crater lake|oceanfront|lunar crater|land|trash heap",aliases=False)
branch(80,"01606971","Accipitriformes")
branch(96,"03486255 03973308 04161626 04613932 04147147",include_root=True)
branch(98,"14810638","hardware|fastener|toilet|sandpaper|shingle nail",aliases=False)
branch(101,"03739416","system|survey|measuring system")
branch(102,"03328648","knot|link|bellyband|clothespin|buckle|lashing|lock|button|clip-on|lock of hair",aliases=False)
branch(105,"13888765","spherical polygon|box|delta")
branch(106,"13906542","tesseract|quadrate",include_root=True)
branch(114,"13624548","miler|yarder|footer|half-miler|three-footer|four-footer|five-footer|six-footer|seven-footer",aliases=False)
branch(125,"04410773")
branch(129,"09270316")
branch(143,"03795479","generator|booster|retrorocket|put-put|windmill|rocket|starter",keep=lambda n:bool(re.search(r'engine|motor|turbine|jet|diesel',n)))
branch(147,"04003842")
branch(153,"13621647","section|em|agate line|column inch",aliases=False)
branch(155,"13622065","liquid unit|fifth|quarter|bucket|basket|glass",aliases=False)

# The 1000+ Theorems index contains subject headings too. Extract names,
# not Lean declarations or unproved statements, and collapse disambiguators.
for ident,obj in records("1000.yaml").items():
    title = obj["title"]
    if not re.search(r"\btheorem\b",title,re.I) or re.search(r"disambiguation|physics|relativity|thermodynamics|mechanics|^list |^proof |particle|no-go theorem|^theorem$|no.hair|supersymmetry|gravitational|quantum field",title,re.I):
        continue
    name = re.sub(r" \(.*?\)$","",title).replace("'", "’")
    record(116, "1000+ "+ident, name, title, name.replace("’s "," "))
for name,meta in records("dic").items():
    if meta["type"] in ("programming","markup"):
        if meta["type"]=="programming":
            record(7,"GitHub Linguist",name,*meta.get("aliases",[]))
        for ext in meta.get("extensions",[]):
            record(138,"GitHub Linguist",ext.lstrip("."))
for mime,meta in json.loads(read("mime")).items():
    q = {"audio":46,"image":10}.get(mime.split("/")[0])
    if q:
        for ext in meta.get("extensions",[]):
            record(q,"mime-db "+mime,ext)
for obj in json.loads(read("stars")).values():
    if obj.get("name") and not re.search(r"[/;]",obj["name"]):
        record(78,"D3 Celestial",obj["name"],obj.get("hip",""),obj.get("hd",""))
for row in csv.DictReader(io.StringIO(read("volcanoes"))):
    name = row["Volcano Name"].strip()
    if name and not re.search("unnamed|unknown|unidentified|un-named|^[-0-9]|^no name|[?]",name,re.I):
        name = re.sub(r", (Mount|Mt\.?)$","",name)
        record(79,"Volcano DB "+row["Number"],name,"Mount "+name,"Mt "+name)

# Treat upstream Python as text. Only parse the literal EIA fuel code table.
table = read("eia").split('"core_eia__codes_energy_sources":',1)[1]
data = re.search(r"data=(\[.*?\n +\]),",table,re.S)
for code,label,*_ in ast.literal_eval(data[1].replace('pd.NA', 'None').replace('np.nan', 'None')):
    if label.startswith("other") or label in {"electricity_storage","municipal_solid_nonbiogenic","purchased_steam"}:
        continue
    record(144,"EIA "+code,label.replace("_"," "))


def key(s):
    s = unicodedata.normalize("NFD",re.sub("[‐‑‒–—−]", "-", s.lower().strip()))
    return re.sub(r"([a-z])-+(?=[a-z0-9])",r"\1",re.sub(r"[\u0300-\u036f\s_’.',()<>/]", "",re.sub("^the +","",s))).replace("–","").replace("—","")

# Keep existing tiers and the sole 100-point answer. Resolve alternate
# spellings before assigning points to a new name. A frequency rank is
# useful for ordinary words, not a measure of familiarity with acronyms.
common = {w:i for i,w in enumerate(read("freqlist").splitlines())}
def rank(name,q):
    if q not in (7,10,46,78,79,138) and len(name)>3 and name.lower() in common:
        return 2 if common[name.lower()]<3000 else 3
    return 4
edits = json.loads((HERE/"curation.json").read_text())
for q,groups in edits.items():
    for points,names in groups.items():
        for entry in names.split(","):
            name,*aliases = entry.split("~")
            record(int(q),"editorial",name,*aliases,tier=[10,15,30,60,85].index(int(points)))

denied = json.loads((HERE/"exclude.json").read_text())
catalog = {}
review = {}
for q,rows in sorted(pending.items()):
    title,orig = questions[q]
    blocked = {key(n) for n in denied.get(str(q),"").split("|")}
    index = orig.copy()
    updated = {}
    info = defaultdict(list)
    def register(form,hit):
        k = key(form)
        if not k or k in index or k in blocked:
            return
        index[k] = hit
        if hit[0]!=form:
            updated.setdefault(hit[0],[hit[1],[]])[1].append(form)

    # Explicit, reviewed entries take precedence over automatic imports.
    rows.sort(key=lambda r:(r[2]!="editorial",r[0].casefold(),r[2]))
    for name,aliases,source,tier in rows:
        if not key(name) or key(name) in blocked or '<' in name or key(name) in ('unnamed','unknown'):
            continue
        if q==116:
            name=name.replace("–","-")
        k=key(name)
        hit=index.get(k)
        if not hit and q==116:
            hit=index.get(k.removesuffix('theorem')) or index.get(k.replace('stheorem','theorem'))
        if not hit and q==100 and k.endswith('boat') and k[:-4] not in blocked:
            hit=index.get(k[:-4])
        if not hit and source.startswith("Open English WordNet"):
            targets = {orig[key(n)][0]:orig[key(n)] for n in aliases if key(n) in orig}
            if len(targets)==1:
                hit=next(iter(targets.values()))
        if not hit:
            display=name if q in (7,10,46,78,79,138) else name[0].upper()+name[1:]
            hit=[display,tier if tier is not None else rank(name,q)]
            updated[display]=[hit[1],[]]
        register(name,hit)
        info[hit[0]].append(source)
        if q==116 and name.lower().endswith(' theorem'):
            short=name[:-8]
            if len(short)>3:
                aliases=aliases+[short,short.removesuffix("’s")]
        if q==73 and name.startswith("musculus "):
            aliases=aliases+[name[9:]]
        for alias in aliases:
            if len(key(alias))>1 and (source=="editorial" or len(key(alias))>2):
                register(alias,hit)
    review[q]={n:dict(tier=v[0],aliases=v[1],sources=info[n]) for n,v in updated.items()}
    catalog[q]=[[n,v[0],*v[1]] for n,v in updated.items()]
    print(q,len([n for n in updated if key(n) not in orig]),title)
if args.report:
    args.report.write_text(json.dumps(review,ensure_ascii=False,indent=2)+"\n")
lines = ["const preparedCatalog={"]
for q,rows in catalog.items():
    lines.append(str(q)+":[")
    for i in range(0,len(rows),8):
        lines.append(" "+json.dumps(rows[i:i+8],ensure_ascii=False,separators=(',',':'))[1:-1]+",")
    lines.append("],")
lines.append("}")
result=base+start+"\n"+"\n".join(lines)+"\n"+end+after
if result.count("</script>")!=6:
    raise ValueError("Unexpected script tag")
page.write_text(result)

