"""Aggregate pinned, public INSEE extracts. Run manually, never on a request."""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import hashlib
import json
import re
import sys
import duckdb

ROOT = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1])
hashes = {
    "naf_10.parquet": "62cd4b4b5c27291b9361459811ad680e2df9fd3297df3c468f15e402edc7a2e7",
    "naf_56.parquet": "f817a87c0c49fe4c7a269564023ce2fe498f0ddeaacaed15105998a4e6a54ba9",
    "naf_96.parquet": "2b94dc8ed14eaf7010e07dcd55de2106386be4b88286d3a167fc8e01873b7b58",
    "bpe2025_selected_commune.csv": "9d78c03724cefa9feb86cc6e8924bbc3d2ddb9818432bf78b2652e796bac6697",
    "bpe2025_totals.csv": "b3a69fb8559387ab7f49c4521ebcf74b492f93748fb45118a086b5f528a59d9f",
}
for fn, sha in hashes.items():
    if hashlib.sha256((src / fn).read_bytes()).hexdigest() != sha:
        raise ValueError(f"{fn} differs from pinned release")

dep_names = """Ain|Aisne|Allier|Alpes-de-Haute-Provence|Hautes-Alpes|Alpes-Maritimes|Ardèche|Ardennes|Ariège|Aube|Aude|Aveyron|Bouches-du-Rhône|Calvados|Cantal|Charente|Charente-Maritime|Cher|Corrèze|Corse-du-Sud|Haute-Corse|Côte-d’Or|Côtes-d’Armor|Creuse|Dordogne|Doubs|Drôme|Eure|Eure-et-Loir|Finistère|Gard|Haute-Garonne|Gers|Gironde|Hérault|Ille-et-Vilaine|Indre|Indre-et-Loire|Isère|Jura|Landes|Loir-et-Cher|Loire|Haute-Loire|Loire-Atlantique|Loiret|Lot|Lot-et-Garonne|Lozère|Maine-et-Loire|Manche|Marne|Haute-Marne|Mayenne|Meurthe-et-Moselle|Meuse|Morbihan|Moselle|Nièvre|Nord|Oise|Orne|Pas-de-Calais|Puy-de-Dôme|Pyrénées-Atlantiques|Hautes-Pyrénées|Pyrénées-Orientales|Bas-Rhin|Haut-Rhin|Rhône|Haute-Saône|Saône-et-Loire|Sarthe|Savoie|Haute-Savoie|Paris|Seine-Maritime|Seine-et-Marne|Yvelines|Deux-Sèvres|Somme|Tarn|Tarn-et-Garonne|Var|Vaucluse|Vendée|Vienne|Haute-Vienne|Vosges|Yonne|Territoire de Belfort|Essonne|Hauts-de-Seine|Seine-Saint-Denis|Val-de-Marne|Val-d’Oise|Guadeloupe|Martinique|Guyane|La Réunion""".split("|")
codes = [f"{i:02}" for i in range(1,96) if i != 20]+["2A","2B","971","972","973","974"]
codes.sort(key=lambda code: "20"+code if code.startswith("2") and code[1].isalpha() else code)
departments = dict(zip(codes,dep_names,strict=True))
naf = ["56.10A","56.10C","56.30Z","96.02A","96.02B","10.71C","10.71D"]
bpe = ["A501","A507","G102","F120","B302","B310"]
db = duckdb.connect()
db.execute("SET threads=2")
db.read_parquet([str(src/key) for key in hashes if key.endswith("parquet")]).create_view("stock")
db.execute("""CREATE TEMP TABLE active AS
    SELECT codeCommuneEtablissement AS geo, activitePrincipaleEtablissement AS activity,
        caractereEmployeurEtablissement = 'O' AS employer, siret,
        dateCreationEtablissement >= DATE '2025-05-01' AND dateCreationEtablissement < DATE '2026-05-01' AS recent
    FROM stock WHERE etatAdministratifEtablissement = 'A'
    AND dateCreationEtablissement <= DATE '2026-05-01'
    AND activitePrincipaleEtablissement IN (SELECT unnest(?))""",[naf])
n, unique = db.sql("select count(*), count(distinct siret) from active").fetchall()[0]
assert n == unique
stock = defaultdict(dict)
for geo,key,count,employers,recent in db.sql("""
    SELECT geo,activity,count(*),count(*) filter(where employer),count(*) filter(where recent)
    FROM active GROUP BY 1,2
""").fetchall():
    stock[geo][key] = (count,employers,recent)
db.close()

def rows(fn):
    with (src/fn).open(encoding="utf-8-sig") as f:
        yield from csv.DictReader(f)

def pretty(name):
    name = name.title().replace("'", "’")
    return re.sub(r"(?<=-)(Du|Des|De|Sur|La|Le|Les|En|Aux|L|D|Sous|Au|Et|À|Ès|Lès)(?=[-’])",
                  lambda m: m[1].lower(), name)

def aggregate(items,code,label,dep):
    return dict(code=code, name=label, dep=dep,
        pop=sum(x['pop'] for x in items),
        bpe=[sum(x['bpe'][i] for x in items) for i in range(len(bpe))],
        stats=[[sum(x['stats'][i][j] for x in items) for j in range(3)] for i in range(len(naf))])

def town_key(code):
    for start,end,parent in [('75101','75120','75056'), ('69381','69389','69123'), ('13201','13216','13055')]:
        if start <= code <= end:
            return parent
    return code

totals = Counter()
towns = defaultdict(list)
seen = set()
for row in rows("bpe2025_selected_commune.csv"):
    code,dep = row["depcom"],row["DEP"]
    assert code not in seen
    seen.add(code)
    counts = [int(next(v for k,v in row.items() if k.startswith(key+"_"))) for key in bpe]
    totals.update(dict(zip(bpe,counts)))
    if not row["population_rp2023"]:
        assert dep == "976"
        continue
    assert dep in departments
    towns[town_key(code)].append(dict(code=code, dep=dep, name=pretty(row["LIBCOM"]),
        pop=int(float(row["population_rp2023"])),bpe=counts,
        stats=[list(stock[code].get(key,(0,0,0))) for key in naf]))
assert totals == {r["TYPEQU"]:int(r["n_equipements"]) for r in rows("bpe2025_totals.csv") if r["TYPEQU"] in bpe}
missing = Counter()
for code, counts in stock.items():
    if not code or code in seen:
        continue
    dep = code[:3] if code.startswith("97") else code[:2]
    if dep in departments:
        missing[dep]+=sum(r[0] for r in counts.values())

places = {}
for code,items in towns.items():
    if len(items)==1:
        places[code] = items[0]
    else:
        city,size = {"75056":("Paris",20),"13055":("Marseille",16),"69123":("Lyon",9)}[code]
        assert len(items)==size
        places[code]=aggregate(items,code,city,items[0]["dep"])

def population(x):
    return (-x["pop"],x["code"])

def total(x):
    return sum(s[0] for s in x["stats"])

depts, selected = [], set()
for code,label in departments.items():
    members = sorted([x for x in places.values() if x["dep"]==code],key=population)
    selected.add(members[0]["code"])
    dept = aggregate(members,code,label,code)
    local = members if code != '75' else towns['75056']
    leaders = sorted(local,key=lambda x:(-total(x),x["code"]))
    dept.update(unmatched=missing[code], count=len(local), covered=sum(total(x)>0 for x in local),
                leaders=[dict(name=(x['name'] if code!='75' else str(int(x['code'][-2:]))+("er" if x['code'].endswith("01") else "e")+" arrondissement"),
                    code=x['code'], pop=x['pop'], value=total(x)) for x in leaders[:5]])
    depts.append(dept)
for x in sorted(places.values(),key=population):
    if len(selected)==290:
        break
    selected.add(x['code'])
cities = sorted((places[key] for key in selected),key=population)
national = aggregate(depts,"FR","Périmètre étudié","")
national.update(unmatched=sum(missing.values()),count=len(places))
out = dict(naf=naf,bpe=bpe,national=national,depts=depts,cities=cities)
assert national["pop"]==68094280 and total(national)==651550
assert len(depts)==100 and len(cities)==290
(ROOT / "server/content/observatoire.json").write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+"\n",encoding="utf8")
print(national)
print([(d['dep'],d['name']) for d in depts if d['dep'] in ('2B','21','75','69','974')])
print(cities[0],cities[-1])
