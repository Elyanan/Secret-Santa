"""blender -b --factory-startup -P run.py -- OUT_DIR [--pct 100] [--samples 48] [--threads 4] name...

Names are product slugs (products.py) or scene names (scenes.py).
"""
import os
import sys
import time
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
import products  # noqa: E402
import scenes  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :]
out, opts, names = args[0], {"pct": 100, "samples": 48, "threads": 4}, []
i = 1
while i < len(args):
    if args[i].startswith("--"):
        opts[args[i][2:]] = int(args[i + 1])
        i += 2
    else:
        names.append(args[i])
        i += 1

for name in names:
    t = time.time()
    try:
        kit.reset()
        target = os.path.join(out, name + ".png")
        if name in products.PRODUCTS:
            kit.studio()
            products.PRODUCTS[name]()
            kit.camera(loc=(0, -11, 3.7), target=(0, 0, 1.02), lens=97)
            kit.render(target, 800, 1000, **opts)
        else:
            build, w, h, cam, o = scenes.SCENES[name]
            see_through = o.get("transparent", False)
            kit.studio(o.get("backdrop", "#f8eedd"), not see_through, o.get("strength", 1.0), o.get("world", 0.55))
            build()
            kit.camera(**cam)
            kit.render(target, w, h, transparent=see_through, **opts)
        print(f"DONE {name} {time.time() - t:.1f}s", flush=True)
    except Exception:
        print(f"FAIL {name}", flush=True)
        traceback.print_exc()
