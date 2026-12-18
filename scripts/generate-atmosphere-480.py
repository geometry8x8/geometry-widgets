"""Generate the 480 × 1200 entry and lab from the shared Atmosphere markup."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WIDGETS = ROOT / "widgets"
SOURCE = WIDGETS / "448x1344" / "atmosphere"
TARGET = WIDGETS / "480x1200" / "atmosphere"
WIDTH, HEIGHT, CABINETS = 480, 1200, 5
BRAND_HEIGHT = HEIGHT // CABINETS
MAIN_HEIGHT = HEIGHT - BRAND_HEIGHT
SHARED_LAB = "../../448x1344/atmosphere/"
LABS = ("weather", "visual", "fireworks", "weather-icon", "clock")


def replace_once(page, old, new):
    if page.count(old) != 1:
        raise ValueError(f"Expected one occurrence in the source markup: {old}")
    return page.replace(old, new, 1)


def entry(version):
    page = (SOURCE / "index.html").read_text(encoding="utf-8")
    page = replace_once(page, "DCE Atmosphere · Logo+", "DCE Atmosphere · Logo+ 480 × 1200")
    page = replace_once(page, "</head>", f'<link rel="stylesheet" href="layout.css?v={version}"></head>')
    geometry = (f"--stage-width:{WIDTH}px;--stage-height:{HEIGHT}px;"
                f"--brand-height:{BRAND_HEIGHT}px;--main-height:{MAIN_HEIGHT}px")
    page = replace_once(page, '<div id="stage">', f'<div id="stage" style="{geometry}">')
    return replace_once(page, 'id="sky" width="448" height="1152"',
                        f'id="sky" width="{WIDTH}" height="{MAIN_HEIGHT}"')


def laboratory(version):
    page = (SOURCE / "test-lab.html").read_text(encoding="utf-8")
    page = replace_once(page, "<body>", f'<body data-format="{WIDTH}x{HEIGHT}">')
    page = replace_once(page, "448 × 1344", f"{WIDTH} × {HEIGHT}")
    page = replace_once(page, "ПРЕДПРОСМОТР · 1:3", "ПРЕДПРОСМОТР · 2:5")
    page = replace_once(page, "aspect-ratio:1/3", f"aspect-ratio:{WIDTH}/{HEIGHT}")
    page = replace_once(page, "minmax(300px,448px)", f"minmax(300px,{WIDTH}px)")
    page = replace_once(page, "max-width:448px", f"max-width:{WIDTH}px")
    page = replace_once(page, f'src="test-lab.js?v={version}"',
                        f'src="{SHARED_LAB}test-lab.js?v={version}"')
    for lab in LABS:
        page = replace_once(page, f'href="{lab}-lab.html"', f'href="{SHARED_LAB}{lab}-lab.html"')
    return page


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check generated files without writing")
    args = parser.parse_args()
    version = json.loads((ROOT / "config" / "atmosphere.json").read_text(encoding="utf-8"))["version"]
    pages = {"index.html": entry(version), "test-lab.html": laboratory(version)}
    for name, page in pages.items():
        path = TARGET / name
        if args.check:
            if not path.is_file() or path.read_text(encoding="utf-8") != page:
                parser.exit(1, f"{path.relative_to(ROOT)} is out of date. Run {Path(__file__).name}.\n")
        else:
            TARGET.mkdir(parents=True, exist_ok=True)
            path.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    main()
