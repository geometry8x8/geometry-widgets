"""Static checks for the source tree. No external provider calls."""
import ast
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
errors = []

def check(condition, message):
    if not condition:
        errors.append(message)

def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))

def require(path, owner):
    candidate = (ROOT / path).resolve()
    check(candidate.is_relative_to(ROOT) and candidate.is_file(),
          f"{owner}: missing/unsafe file {path}")

class Links(HTMLParser):
    def __init__(self, owner):
        super().__init__()
        self.owner = owner
    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name not in {"src", "href"} or not value:
                continue
            u = urlsplit(value)
            if u.scheme or u.netloc or not u.path or u.path.startswith("/"):
                continue
            target = (self.owner.parent / unquote(u.path)).resolve()
            if target.is_dir():
                target = target / "index.html"
            check(target.is_relative_to(ROOT) and target.is_file(),
                  f"{self.owner.relative_to(ROOT)}: missing local link {value}")

def walk(value, owner):
    if isinstance(value, dict):
        for v in value.values():
            walk(v, owner)
    elif isinstance(value, list):
        for v in value:
            walk(v, owner)
    elif isinstance(value, str) and re.fullmatch(
            r"(?:assets|brands|components|config|core|events|services|widgets)/[^?#]+\.(?:json|js|css|svg|webp|png|jpg|jpeg|html|md)", value):
        require(value, owner)

for p in sorted(ROOT.rglob("*")):
    if not p.is_file() or any(part in {".git", "node_modules", "__pycache__"} for part in p.relative_to(ROOT).parts):
        continue
    try:
        if p.suffix == ".json":
            value = json.loads(p.read_text(encoding="utf-8"))
            # Public URL/source links are not external requests.
            if p.parts[-2:] != ("docs", "widget-registry.json"):
                walk(value, p.relative_to(ROOT))
        elif p.suffix == ".py":
            ast.parse(p.read_text(encoding="utf-8"), filename=str(p))
        elif p.suffix in {".js", ".cjs"}:
            subprocess.run(["node", "--check", str(p)], check=True)
        elif p.suffix == ".html":
            Links(p).feed(p.read_text(encoding="utf-8"))
    except (OSError, ValueError, SyntaxError, subprocess.CalledProcessError) as exc:
        errors.append(f"{p.relative_to(ROOT)}: {exc}")

try:
    registry = load("docs/widget-registry.json")
    seen = set()
    for widget in registry["widgets"]:
        key = (widget["id"], widget["resolution"]["width"], widget["resolution"]["height"])
        check(key not in seen, f"duplicate registry key {key}")
        seen.add(key)
        check(key[1] > 0 and key[2] > 0, f"invalid resolution {key}")
        require(widget["entry"], "registry")
        for field in ("documentation", "versionSource"):
            if field in widget:
                require(widget[field].split("#")[0], "registry")
        for field in ("resources", "config", "tests"):
            for path in widget.get(field, []):
                require(path, "registry")
        lab = widget.get("laboratory", {})
        for field in ("entry", "controller", "scenarios", "diagnostics"):
            if field in lab:
                require(lab[field], "registry lab")
        for path in lab.get("specialized", []):
            require(path, "registry lab")
    version = load("config/atmosphere.json")["version"]
    check(bool(re.fullmatch(r"\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?", version)), "invalid release version")
    if (ROOT / "dashboard/console-release.json").is_file():
        console = load("dashboard/console-release.json")
        check(console["runtimeVersion"] == version, "console runtime pin mismatch")
        check(bool(re.fullmatch(r"\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?", console["version"])), "invalid console version")
        page = (ROOT / "dashboard/index.html").read_text()
        check(f'CONSOLE_VERSION="{console["version"]}"' in page and f'lab-native.js?v={console["version"]}' in page, "console version mismatch")
    files = {ROOT / p for p in ("core/atmosphere-player.js", "services/diagnostics/test-model.js",
                                "config/test-scenarios.json", "index.html")}
    for widget in registry["widgets"]:
        if widget["id"] != "atmosphere":
            continue
        files.update((ROOT / widget["entry"]).parent.glob("*.html"))
        controller = widget.get("laboratory", {}).get("controller")
        if controller:
            files.add(ROOT / controller)
    for p in sorted(files):
        s = p.read_text(encoding="utf-8")
        tokens = re.findall(r"\d+\.\d+\.\d+-(?:alpha|beta|rc)(?:\.\d+)?", s)
        # Files without an explicit release label do not need one.
        check(all(v == version for v in tokens), f"{p.relative_to(ROOT)}: version mismatch: {tokens}, expected {version}")
    check(version in (ROOT / "core/atmosphere-player.js").read_text(), "player version absent")
    subprocess.run([sys.executable, str(ROOT / "scripts/generate-atmosphere-480.py"), "--check"], check=True)
except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
    errors.append(str(exc))

if errors:
    print("\n".join(f"FAIL: {e}" for e in errors), file=sys.stderr)
    sys.exit(1)
print("PASS static source: syntax, JSON, registry, config resources, HTML links and Atmosphere version consistency")
