# Audit T2 (Dec 14 2026): every test file in tests/ runs in `npm test` there (what CI runs), each on its own.
import glob, json, os, sys

here = os.path.dirname(os.path.abspath(__file__))
script = json.load(open(os.path.join(here, "package.json"), encoding="utf-8"))["scripts"]["test"]
runs = [r.strip() for r in script.split("&&")]
ran = {r.split()[-1] for r in runs}
files = sorted(os.path.basename(f) for f in glob.glob(os.path.join(here, "test_*.py")) + glob.glob(os.path.join(here, "*.test.ts")))
missing = [f for f in files if f not in ran]
joined = [r for r in runs if len(r.split()) != 2 and not (r.startswith("npx tsx ") and len(r.split()) == 3)]
if missing or joined:
    print("FAIL  test files that never run: %s; runs with more than one file: %s" % (missing, joined))
    sys.exit(1)
print("PASS  all %d test files run, each on its own" % len(files))
