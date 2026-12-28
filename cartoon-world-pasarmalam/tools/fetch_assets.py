"""Download the models and textures you picked after find_assets.py, into the engine's public folder.

picks.json:
  {"models":   [{"key": "barrel", "source": "polyhaven", "id": "Barrel_01", "height_m": 0.9},
                {"key": "boat",   "source": "polypizza", "id": "SxdMzDMKpS", "height_m": 2.4}],
   "textures": [{"key": "sand", "id": "damp_sand", "res": "2k", "repeat": 8}]}

repeat    how many times the texture tiles across a mesh (the world code can still change it per mesh)
key       the name you use in the scene code: assets.models.barrel, assets.tex.sandDiff / sandNor / sandRough
height_m  the real height the model must have in the world. For Poly Haven it is filled from the real size when you
          leave it out. Every poly.pizza model needs it, because their scale is random.

usage: python fetch_assets.py hunt/picks.json --to engine/public/assets
writes: <to>/ph/<id>/..., <to>/pp/<key>.glb, <to>/tex/<id>_*.jpg, <to>/manifest.json (paths + heights for the
        engine), <to>/credits.json (source, author, licence of every file). Files already on disk are skipped.
"""
import argparse, json, os, re, subprocess, sys

UA = "Mozilla/5.0 (cartoon-world asset fetch)"


def curl(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return True
    os.makedirs(os.path.dirname(path), exist_ok=True)
    r = subprocess.run(["curl", "-sS", "-L", "--fail", "--retry", "8", "--retry-delay", "2", "--retry-all-errors",
                        "-A", UA, url, "-o", path])
    return r.returncode == 0


def text(url):
    r = subprocess.run(["curl", "-sS", "-L", "--retry", "6", "--retry-all-errors", "-A", UA, url], capture_output=True)
    return r.stdout.decode("utf8", "ignore")


def mb_of(path):
    if os.path.isfile(path):
        return os.path.getsize(path) / 1e6
    total = 0
    for d, _, fs in os.walk(path):
        total += sum(os.path.getsize(os.path.join(d, f)) for f in fs)
    return total / 1e6

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("picks")
    ap.add_argument("--to", default="public/assets")
    a = ap.parse_args()
    picks = json.load(open(a.picks, encoding="utf-8"))
    root = a.to
    man_p, cred_p = os.path.join(root, "manifest.json"), os.path.join(root, "credits.json")
    man = json.load(open(man_p, encoding="utf-8")) if os.path.exists(man_p) else {"models": {}, "tex": {}}
    cred = {c["file"]: c for c in (json.load(open(cred_p, encoding="utf-8")) if os.path.exists(cred_p) else [])}
    bad, big = [], []

    for m in picks.get("models", []):
        key, src, mid = m["key"], m["source"], m["id"]
        if src == "polyhaven":
            try:
                files = json.loads(text(f"https://api.polyhaven.com/files/{mid}"))
                files["gltf"]
            except Exception:
                print(f"SKIP {key}: Poly Haven has no model '{mid}' - the id is wrong (copy it from candidates.json)"); bad.append(key); continue
            info = json.loads(text(f"https://api.polyhaven.com/info/{mid}"))
            g = files["gltf"]["1k"]["gltf"]
            base = os.path.join(root, "ph", mid)
            name = g["url"].split("/")[-1]
            ok = curl(g["url"], os.path.join(base, name))
            for rel, f in g.get("include", {}).items():
                ok &= curl(f["url"], os.path.join(base, rel))
            h = m.get("height_m") or round(info.get("dimensions", [0, 0, 1000])[2] / 1000, 3)  # Poly Haven is Z-up: [x, y, height]
            rel = f"ph/{mid}/{name}"
            cred[rel] = {"file": rel, "source": f"https://polyhaven.com/a/{mid}",
                         "author": ", ".join(info.get("authors", {}).keys()), "license": "CC0"}
        elif src == "polypizza":
            page = text(f"https://poly.pizza/m/{mid}")
            if '"Licence"' not in page and "Public Domain" not in page:
                print(f"SKIP {key}: no model page at https://poly.pizza/m/{mid} - the id is wrong (copy it from candidates.json)"); bad.append(key); continue
            lic = re.search(r'"Licence":"([^"]+)"', page)
            lic = lic.group(1) if lic else ("CC0" if "Public Domain (CC0)" in page else "")
            if "CC0" not in lic:
                print(f"SKIP {key}: poly.pizza {mid} licence is '{lic}', only CC0 is allowed"); bad.append(key); continue
            glb = re.search(r"https://static\.poly\.pizza/[a-f0-9-]+\.glb", page)
            if not glb:
                print(f"SKIP {key}: no GLB link on https://poly.pizza/m/{mid}"); bad.append(key); continue
            rel = f"pp/{key}.glb"
            ok = curl(glb.group(0), os.path.join(root, rel))
            h = m.get("height_m")
            if not h:
                print(f"WARN {key}: no height_m, the model keeps its random native scale. Add the real height.")
            author = re.search(r'"Creator":\{"Username":"([^"]+)"', page)
            cred[rel] = {"file": rel, "source": f"https://poly.pizza/m/{mid}",
                         "author": author.group(1) if author else "", "license": "CC0"}
        else:
            print(f"SKIP {key}: unknown source {src}"); bad.append(key); continue
        man["models"][key] = {"path": "assets/" + rel, "height_m": h}
        on_disk = os.path.join(root, "ph", mid) if src == "polyhaven" else os.path.join(root, rel)
        mb = mb_of(on_disk)
        print(f"model {key:16s} {'ok' if ok else 'FAILED'}  height {h} m  {mb:.0f} MB")
        if mb > 150:
            big.append(f"{key} ({mb:.0f} MB)")
        if not ok: bad.append(key)

    for t in picks.get("textures", []):
        key, tid, res = t["key"], t["id"], t.get("res", "2k")
        files = json.loads(text(f"https://api.polyhaven.com/files/{tid}"))
        info = json.loads(text(f"https://api.polyhaven.com/info/{tid}"))
        maps = {}
        for kind in ("Diffuse", "nor_gl", "Rough", "AO"):
            if kind not in files: continue
            u = files[kind][res]["jpg"]["url"]
            rel = f"tex/{tid}_{kind}.jpg"
            ok = curl(u, os.path.join(root, rel))
            maps[{"Diffuse": "diff", "nor_gl": "nor", "Rough": "rough", "AO": "ao"}[kind]] = "assets/" + rel
            if not ok: bad.append(f"{key}:{kind}")
        size = info.get("dimensions", [2000, 2000])
        man["tex"][key] = {**maps, "tile_m": round(size[0] / 1000, 2), "repeat": t.get("repeat", 1)}
        cred[f"tex/{tid}_*.jpg"] = {"file": f"tex/{tid}_*.jpg", "source": f"https://polyhaven.com/a/{tid}",
                                    "author": ", ".join(info.get("authors", {}).keys()), "license": "CC0"}
        print(f"tex   {key:16s} {', '.join(maps)}  one tile = {man['tex'][key]['tile_m']} m")

    os.makedirs(root, exist_ok=True)
    json.dump(man, open(man_p, "w", encoding="utf-8"), indent=1)
    json.dump(list(cred.values()), open(cred_p, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("manifest:", man_p)
    if big:
        print("HEAVY (Remotion copies public/ before every render, so each of these slows every still and shot;"
              " drop it or pick a lighter model if you only use one small part):", ", ".join(big))
    if bad:
        print("PROBLEMS (everything else was downloaded; fix or drop these picks):", ", ".join(bad))


if __name__ == "__main__":
    sys.exit(main())
