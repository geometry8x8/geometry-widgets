"""Generate the 480 px Atmosphere entries and labs from the shared markup."""
import argparse
import json
from math import gcd
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WIDGETS = ROOT / "widgets"
SOURCE = WIDGETS / "448x1344" / "atmosphere"
WIDTH, CABINET_HEIGHT = 480, 240
CABINET_COUNTS = (5, 6)
SHARED_LAB = "../../448x1344/atmosphere/"
LABS = ("weather", "visual", "fireworks", "weather-icon", "clock")


def replace_once(page, old, new):
    if page.count(old) != 1:
        raise ValueError(f"Expected one occurrence in the source markup: {old}")
    return page.replace(old, new, 1)


def entry(version, height, stylesheet):
    page = (SOURCE / "index.html").read_text(encoding="utf-8")
    page = replace_once(page, "DCE Atmosphere · Logo+", f"DCE Atmosphere · LED {WIDTH} × {height}")
    page = replace_once(page, "</head>", f'<link rel="stylesheet" href="{stylesheet}?v={version}"></head>')
    main_height = height - CABINET_HEIGHT
    geometry = (f"--stage-width:{WIDTH}px;--stage-height:{height}px;"
                f"--brand-height:{CABINET_HEIGHT}px;--main-height:{main_height}px")
    page = replace_once(page, '<div id="stage">', f'<div id="stage" style="{geometry}">')
    return replace_once(page, 'id="sky" width="448" height="1152"',
                        f'id="sky" width="{WIDTH}" height="{main_height}"')


def laboratory(version, height):
    page = (SOURCE / "test-lab.html").read_text(encoding="utf-8")
    page = replace_once(page, "<body>", f'<body data-format="{WIDTH}x{height}">')
    page = replace_once(page, "448 × 1344", f"{WIDTH} × {height}")
    divisor = gcd(WIDTH, height)
    page = replace_once(page, "ПРЕДПРОСМОТР · 1:3",
                        f"ПРЕДПРОСМОТР · {WIDTH // divisor}:{height // divisor}")
    page = replace_once(page, "aspect-ratio:1/3", f"aspect-ratio:{WIDTH}/{height}")
    page = replace_once(page, "minmax(300px,448px)", f"minmax(300px,{WIDTH}px)")
    page = replace_once(page, "max-width:448px", f"max-width:{WIDTH}px")
    page = replace_once(page, f'src="test-lab.js?v={version}"',
                        f'src="{SHARED_LAB}test-lab.js?v={version}"')
    for lab in LABS:
        page = replace_once(page, f'href="{lab}-lab.html"', f'href="{SHARED_LAB}{lab}-lab.html"')
    return page.replace("Logo+", "LED")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check generated files without writing")
    args = parser.parse_args()
    version = json.loads((ROOT / "config" / "atmosphere.json").read_text(encoding="utf-8"))["version"]
    for cabinets in CABINET_COUNTS:
        height = CABINET_HEIGHT * cabinets
        target = WIDGETS / f"{WIDTH}x{height}" / "atmosphere"
        stylesheet = "layout.css" if cabinets == 5 else "../../480x1200/atmosphere/layout.css"
        pages = {"index.html": entry(version, height, stylesheet), "test-lab.html": laboratory(version, height)}
        for name, page in pages.items():
            path = target / name
            if args.check:
                if not path.is_file() or path.read_text(encoding="utf-8") != page:
                    parser.exit(1, f"{path.relative_to(ROOT)} is out of date. Run {Path(__file__).name}.\n")
            else:
                target.mkdir(parents=True, exist_ok=True)
                path.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    main()
