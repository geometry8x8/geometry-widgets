"""Read-only tree verification + staging artifact generation. Never pushes refs."""
import argparse
import base64
import hashlib
import json
import re
import subprocess
from pathlib import Path

# Current first-class release scope. Shared runtime is included; expand only
# after testing all consumers of any shared changes. Legacy widgets stay put.
PREFIXES = ("assets/", "brands/", "components/", "config/", "core/",
            "events/", "services/", "licenses/", "widgets/448x1344/atmosphere/",
            "widgets/480x1200/atmosphere/", "widgets/480x1440/atmosphere/")
CONSOLE_FILES = {"dashboard/index.html", "dashboard/lab-native.js"}
# Optional exact console-only host; isolated Staging and eligible 1.2+ director only.
CONSOLE_STAGE_HOST = "dashboard/native-host.js"
# Operator-authorized one-time Staging-only 24h New Year trial (2026-12-28).
# Pin every changed artifact blob against the last accepted Staging profile.
# No new production or director permission is granted by this exception.
NY24_BASE_SOURCE = "4b011a7be2c077d7f6c2702a566330ffcb7ae5b5"
NY24_TRIAL_BLOBS = {
    "components/atmosphere/effects.js": "47d9b38abbb620c745081df3c081483dc08de665",
    "config/atmosphere.json": "bc507397205ef2265289374e421d03c97c62ecd0",
    "config/test-scenarios.json": "d30e8592103dc6cc3827895c3112a1024a429767",
    "core/atmosphere-player.js": "80e45a1213bfe60247813e1ccd050ba738fd8156",
    "core/native-host.js": "a8afb2ad438f6fe0736837f72698f1e69aeba598",
    "dashboard/index.html": "bde22527a666c676413e876bb3fa80502adf2062",
    "dashboard/lab-native.js": "4b2300bc725754173eee116a4453701323e8d5f7",
    "dashboard/native-host.js": "adef2d901f9483be2c91670bdffec34fa0ae7e90",
    "events/registry.json": "1166e79e46a5645307603d9b549f6909df50c11d",
    "services/diagnostics/test-model.js": "6a6f15458e82cb84d97d378198277fb1df980872",
    "widgets/1344x448/atmosphere/README.md": "de09a738df50060897fb0e591d527d375a33680c",
    "widgets/1344x448/atmosphere/index.html": "100ee760c88693852a3e43b867f45ecfa8fbd012",
    "widgets/448x1344/atmosphere/clock-lab.html": "60101c0cbdd27683042b46b9d18ca49a822d35df",
    "widgets/448x1344/atmosphere/fireworks-lab.html": "13d72494aa738989d9920229e771ccbaf4415a43",
    "widgets/448x1344/atmosphere/index.html": "9bd8afcf78d5b20e6a7a87e4786d72d6eacecfeb",
    "widgets/448x1344/atmosphere/test-lab.html": "d7823ff752d9efd5cb5900274a2a2690681398f5",
    "widgets/448x1344/atmosphere/test-lab.js": "d400182245b15f8fe277f2bd9dd2830099754a3f",
    "widgets/448x1344/atmosphere/visual-lab.html": "edc36890f7cc127ae89bad9e8d28a30d6203b8f6",
    "widgets/448x1344/atmosphere/weather-icon-lab.html": "daaaf82311e56f1bc5af8b28cc9294ed6beaa66f",
    "widgets/448x1344/atmosphere/weather-lab.html": "82d530adcb577c8f82e83e99803562ea847d7038",
    "widgets/480x1200/atmosphere/index.html": "9e2d48cd061b982c194e962767895354d846df9c",
    "widgets/480x1200/atmosphere/test-lab.html": "05c21dfa197cde92407db14f2ed8546c84e05721",
    "widgets/480x1440/atmosphere/index.html": "b411fec6560e5eab924738e16c88589fb144866d",
    "widgets/480x1440/atmosphere/test-lab.html": "2d0fecc6b9444dd73591d04e6030bc895fde7c60",
    "widgets/720x360/atmosphere/README.md": "a336d3958b6148b81de5622f6f53c655d09ed18a",
    "widgets/720x360/atmosphere/index.html": "723c770e72d0927607008325814edcc92197f4dd"
}

# 720x360 has an isolated staged/production scope; legacy root remains immutable.
PREVIEW_PREFIX = "widgets/720x360/atmosphere/"
# 1344x448 is staged directly and promoted only via its separate exact
# production manifest. Do not extend legacy or director scopes.
WIDE_PREVIEW_PREFIX = "widgets/1344x448/atmosphere/"
WIDE_PREVIEW_FILES = {WIDE_PREVIEW_PREFIX + name for name in (
    "index.html", "layout.css", "profile.js", "logo-white.svg", "logo-dark.svg", "README.md")}

# Operator-approved independent Full HD Staging only. No production or console
# scope is extended. Reuse byte-identical approved horizontal dependencies.
FULLHD_STAGE_PREFIX = "staging/fullhd/"
FULLHD_STAGE_MANIFEST = FULLHD_STAGE_PREFIX + "release.json"
FULLHD_PROFILE_PREFIX = "widgets/1920x1080/atmosphere/"
FULLHD_PROFILE_META = FULLHD_PROFILE_PREFIX + "profile-release.json"
FULLHD_PROFILE_FILES = {FULLHD_PROFILE_PREFIX + name for name in (
    "index.html", "layout.css", "profile.js", "logo-white.svg", "logo-dark.svg", "README.md",
    "profile-release.json")}
# One-time, separately operator-approved Production promotion of the tested
# 24h event. The legacy patch preserves its old approved engine and data config.
NY24_ACCEPTED_SOURCE = "d61f6a9d7ce4714e73cd1819ce02fd3a2efde95b"
NY24_ACCEPTED_STAGE = "3acdd92cc4d36b05ba0012b8309c7318a45945d0"
NY24_LEGACY_PREFIX = "staging/legacy-ny24/"
NY24_LEGACY_MANIFEST = NY24_LEGACY_PREFIX + "release.json"
NY24_LEGACY_BASE_DIGEST = "620815e683cc7090c6f613be181a7fcf1db2c03c2d36bd3c85a96200a9febe4a"
NY24_LEGACY_BLOBS = {
    "components/atmosphere/effects.js": "2d85af894e0591b20b5907fd7f8e214cc3e7ddc3",
    "config/atmosphere.json": "24c61ad133d9c3542dfa638a7ec6cc8ec309f7aa",
    "config/test-scenarios.json": "159a1d347fe9fbb4c23f7925402e5cfc42309a61",
    "core/atmosphere-player.js": "7fa16c713b4d5bf78afb666ede5f1c9e9466399f",
    "events/registry.json": "1166e79e46a5645307603d9b549f6909df50c11d",
    "services/diagnostics/test-model.js": "77ee9c6366e735502a1b21c4adc54bd957dd691b",
    "widgets/448x1344/atmosphere/clock-lab.html": "0a8f28b06e2128a1daaa702b0cf2de1d41af617d",
    "widgets/448x1344/atmosphere/fireworks-lab.html": "57e06f210e9461f0adf27df7c71244111819d171",
    "widgets/448x1344/atmosphere/index.html": "96fc1af55b21be6c7cbff8fb9c8b176f2009edce",
    "widgets/448x1344/atmosphere/test-lab.html": "9cd6018e2da32f2c006ad6f5a3deabe50a12c60a",
    "widgets/448x1344/atmosphere/test-lab.js": "5be46d175eb86f86a879971c2287b3f6847d41ea",
    "widgets/448x1344/atmosphere/visual-lab.html": "777e103248fa3b60de2b804e6e7c9bedc19166cc",
    "widgets/448x1344/atmosphere/weather-icon-lab.html": "e5cdbcc93e6c557111622e81a583fdc255349ead",
    "widgets/448x1344/atmosphere/weather-lab.html": "7553bc62828b25259d62bbc4fbcc03139199150c",
    "widgets/480x1200/atmosphere/index.html": "3591568381966e39ae4e923106c7687d80d2fa61",
    "widgets/480x1200/atmosphere/test-lab.html": "eddc27aa2d193c33d9333595264a18f0fd7dafaa",
    "widgets/480x1440/atmosphere/index.html": "80ee9e4261e6ed3767fa8cce8089e5e3fa861205",
    "widgets/480x1440/atmosphere/test-lab.html": "5c6ccbe5aae89f03e2346bf06eb3eed23eb69511"
}
NY24_HORIZONTAL_BASE_BLOB = "a3ebc280fd1e31e2ea96e363bc11b1391e153d37"
NY24_WIDE_BASE_BLOB = "d83c683d62546a28ea3ece5c87d25f2bedfece1a"
HORIZONTAL_PREFIX = "production/"
HORIZONTAL_MANIFEST = HORIZONTAL_PREFIX + "release.json"
WIDE_PRODUCTION_MANIFEST = HORIZONTAL_PREFIX + "1344x448-release.json"
WIDE_PRODUCTION_PATHS = {HORIZONTAL_PREFIX + p for p in WIDE_PREVIEW_FILES} | {WIDE_PRODUCTION_MANIFEST}
HORIZONTAL_SHARED_PREFIXES = ("assets/", "brands/", "components/", "config/", "core/",
                              "events/", "services/", "licenses/")
MANIFEST = "staging/release.json"
CONSOLE_PREFIX = "staging/console/"
CONSOLE_MANIFEST = CONSOLE_PREFIX + "release.json"
CONSOLE_METADATA = "dashboard/console-release.json"
DIRECTOR_PREFIX = "console/"
DIRECTOR_MANIFEST = DIRECTOR_PREFIX + "release.json"
DIRECTOR_METADATA = "dashboard/director-console-release.json"
DIRECTOR_REGISTRY = "dashboard/director-registry.enc.json"
APPROVAL = "release/approval.json"
ROLLBACK = "release/rollback.json"
# The pre-gate trial is documented in the 2026-12-17 operator approval.
# Restrict the legacy exception to these exact, already published snapshots.
LEGACY_TRIAL = "ada362e1ca6112e7fb37966c1feed6c87c9f0fe9"
LEGACY_BASELINE = "77c210317ca4eee3efa540abae52df5a8ebae255"

def require(condition, explanation):
    if not condition:
        raise ValueError(explanation)

def git(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args])

def commit(repo, ref):
    require(bool(re.fullmatch(r"[a-f0-9]{40}", ref or "")), "full commit SHA required")
    actual = git(repo, "rev-parse", "--verify", ref + "^{commit}").decode().strip()
    require(actual == ref, "not an exact commit")
    return ref

def tree(repo, ref):
    result = {}
    for entry in git(repo, "ls-tree", "-r", "-z", "--full-tree", commit(repo, ref)).split(b"\0"):
        if not entry:
            continue
        meta, path = entry.split(b"\t", 1)
        mode, kind, sha = meta.decode().split()
        result[path.decode()] = {"mode": mode, "type": kind, "sha": sha}
    return result

def blob(repo, item):
    require(item["type"] == "blob", "non-blob object")
    return git(repo, "cat-file", "blob", item["sha"])

def json_file(repo, files, path):
    require(path in files, f"missing {path}")
    value = json.loads(blob(repo, files[path]))
    require(isinstance(value, dict), f"invalid JSON object: {path}")
    return value

def allowed(path, console=False):
    return path.startswith(PREFIXES) or (console and path in CONSOLE_FILES)

def scope(files, console=False, preview=False, wide_preview=False):
    require(not preview or console, "preview requires console scope")
    require(not wide_preview or (console and preview), "wide preview requires isolated staging scope")
    if wide_preview and WIDE_PREVIEW_FILES & files.keys():
        require(WIDE_PREVIEW_FILES <= files.keys(), "incomplete wide preview profile")
    result = {p: e for p, e in files.items() if allowed(p, console)
              or (preview and p.startswith(PREVIEW_PREFIX))
              or (wide_preview and p in WIDE_PREVIEW_FILES | {CONSOLE_STAGE_HOST})}
    for p, e in result.items():
        require(e["mode"] in {"100644", "100755"} and e["type"] == "blob", f"unsafe artifact {p}")
        require(not any(x in {"", ".", ".."} for x in p.split("/")), f"unsafe path {p}")
    require("widgets/448x1344/atmosphere/index.html" in result, "missing entry")
    require("config/atmosphere.json" in result, "missing config")
    return result

def root(files):
    return {p: e for p, e in files.items() if not p.startswith("staging/")}

def digest(files):
    return hashlib.sha256(json.dumps(files, sort_keys=True, separators=(",", ":")).encode()).hexdigest()

def manifest(repo, source, baseline, console=False):
    src = tree(repo, source)
    b = tree(repo, baseline)
    if console:
        require(CONSOLE_FILES <= src.keys(), "incomplete console source")
    version = json_file(repo, src, "config/atmosphere.json")["version"]
    require(isinstance(version, str) and re.fullmatch(r"\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?", version), "bad version")
    return {"schemaVersion": 1, "environment": "staging", "version": version,
            "sourceCommit": source, "productionBaseline": baseline,
            "productionRootDigest": digest(root(b)),
            "approval": "not approved for broadcast", "files": scope(src, console)}

def stage_subset(files, console=False):
    return {p[len("staging/"):]: e for p, e in files.items()
            if p.startswith("staging/") and allowed(p[len("staging/"):], console)}

def remainder(files, staging, console=False):
    if staging:
        return {p: e for p, e in files.items() if p != MANIFEST and
                not (p.startswith("staging/") and allowed(p[len("staging/"):], console))}
    return {p: e for p, e in files.items() if p != APPROVAL and not allowed(p, console)}

def parent(repo, sha):
    return git(repo, "rev-list", "--parents", "-n", "1", commit(repo, sha)).decode().strip().split()[1:]

def verify_staging(repo, source, baseline, staging):
    b, s = tree(repo, baseline), tree(repo, staging)
    record = json_file(repo, s, MANIFEST)
    console = "dashboard/index.html" in record.get("files", {})
    m = manifest(repo, source, baseline, console)
    require(parent(repo, staging) == [baseline], "staging candidate must be one commit on exact Pages baseline")
    require(root(b) == root(s), "staging altered production/root")
    require(remainder(b, True, console) == remainder(s, True, console), "staging changed unscoped files")
    require(stage_subset(s, console) == m["files"], "staging runtime differs from candidate manifest")
    require(json_file(repo, s, MANIFEST) == m, "staging manifest mismatch")
    return m

def console_manifest(repo, source, baseline):
    src, b = tree(repo, source), tree(repo, baseline)
    require(CONSOLE_FILES <= src.keys(), "incomplete console source")
    meta = json_file(repo, src, CONSOLE_METADATA)
    require(set(meta) == {"schemaVersion", "version", "runtimeVersion"} and
            meta["schemaVersion"] == 1, "invalid console release metadata")
    require(isinstance(meta["version"], str) and
            re.fullmatch(r"\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?", meta["version"]), "invalid console version")
    runtime = json_file(repo, src, "config/atmosphere.json")["version"]
    require(meta["runtimeVersion"] == runtime, "console runtime version mismatch")
    return {**meta, "environment": "staging-console", "sourceCommit": source,
            "publicationBaseline": baseline, "productionRootDigest": digest(root(b)),
            "approval": "not approved for broadcast", "files": scope(src, True, preview=True, wide_preview=True)}

def verify_ny24_trial(repo, baseline_files, manifest):
    previous = json_file(repo, baseline_files, CONSOLE_MANIFEST)
    require(previous.get("version") == "1.2.1-rc.2" and previous.get("sourceCommit") == NY24_BASE_SOURCE,
            "24h trial requires the exact previous accepted Staging source")
    old = previous["files"]
    require({p[len(CONSOLE_PREFIX):]: e for p, e in baseline_files.items()
             if p.startswith(CONSOLE_PREFIX) and p != CONSOLE_MANIFEST} == old,
            "24h trial previous Staging artifact mismatch")
    require_horizontal_dependency(repo, old, baseline_files)
    require_wide_dependency(repo, baseline_files)
    require(json_file(repo, baseline_files, WIDE_PRODUCTION_MANIFEST)["files"] ==
            {p: old[p] for p in WIDE_PREVIEW_FILES}, "24h trial previous wide profile differs from Production")
    expected = {p: dict(e) for p, e in old.items()}
    for path, sha in NY24_TRIAL_BLOBS.items():
        require(path in expected, "24h trial added an unapproved artifact")
        expected[path]["sha"] = sha
    require(manifest["files"] == expected, "24h trial differs from exact authorized asset blobs")

def verify_console_staging(repo, source, baseline, candidate):
    b, c = tree(repo, baseline), tree(repo, candidate)
    m = console_manifest(repo, source, baseline)
    require(parent(repo, candidate) == [baseline], "console candidate must be one commit on exact Pages baseline")
    outside = lambda files: {p: e for p, e in files.items() if not p.startswith(CONSOLE_PREFIX)}
    require(outside(b) == outside(c), "console changed files outside isolated staging scope")
    source_files = tree(repo, source)
    ny24_trial = m["version"] == "1.2.2-rc.1" and m["runtimeVersion"] == "0.13.1-alpha"
    if ny24_trial:
        verify_ny24_trial(repo, b, m)
    elif has_stable_horizontal(m, source_files) or CONSOLE_STAGE_HOST in m["files"]:
        require_horizontal_dependency(repo, source_files, b)
    if CONSOLE_STAGE_HOST in m["files"] and not ny24_trial:
        require(WIDE_PREVIEW_FILES <= m["files"].keys(), "wide console requires complete profile")
        require(WIDE_PRODUCTION_MANIFEST in b, "wide console requires approved production")
        require_wide_dependency(repo, b)
        deployed = json_file(repo, b, WIDE_PRODUCTION_MANIFEST)
        preview_profile = {p: source_files[p] for p in WIDE_PREVIEW_FILES}
        if deployed["files"] != preview_profile:
            # Explicitly authorized 192 x 448 brand-panel trial only. Keep the
            # approved on-air profile and shared dependencies unchanged.
            differences = {p for p in WIDE_PREVIEW_FILES if deployed["files"].get(p) != preview_profile[p]}
            allowed_trial = {WIDE_PREVIEW_PREFIX + name for name in ("index.html", "layout.css", "README.md")}
            require(re.fullmatch(r"1\.2\.1-rc\.[1-9]\d*", m["version"]) is not None and differences <= allowed_trial,
                    "wide production differs from console profile outside approved brand-panel trial")
    actual = {p[len(CONSOLE_PREFIX):]: e for p, e in c.items()
              if p.startswith(CONSOLE_PREFIX) and p != CONSOLE_MANIFEST}
    require(actual == m["files"], "console bundle differs from exact tested source")
    require(c[CONSOLE_MANIFEST]["mode"] == "100644", "invalid console manifest mode")
    require(json_file(repo, c, CONSOLE_MANIFEST) == m, "console manifest mismatch")
    return m

def director_manifest(repo, source, baseline):
    src, b = tree(repo, source), tree(repo, baseline)
    require(CONSOLE_FILES | {DIRECTOR_METADATA, DIRECTOR_REGISTRY} <= src.keys(), "incomplete director source")
    meta = json_file(repo, src, DIRECTOR_METADATA)
    require(set(meta) == {"schemaVersion", "version", "runtimeVersion"} and
            meta["schemaVersion"] == 1 and isinstance(meta["version"], str) and
            re.fullmatch(r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)", meta["version"]) and
            meta["runtimeVersion"] == json_file(repo, src, "config/atmosphere.json")["version"], "invalid director metadata")
    # Stable version promotion must not silently rotate the active registry.
    # Same-version registry maintenance remains subject to the existing envelope/CI checks.
    if DIRECTOR_MANIFEST in b:
        previous = json_file(repo, b, DIRECTOR_MANIFEST)
        if previous.get("environment") == "director-console" and previous.get("version") != meta["version"]:
            require(src[DIRECTOR_REGISTRY] == b.get(DIRECTOR_PREFIX + DIRECTOR_REGISTRY),
                    "director version change must preserve encrypted registry bytes")
    encrypted = json_file(repo, src, DIRECTOR_REGISTRY)
    require(set(encrypted) == {"schemaVersion", "algorithm", "iv", "ciphertext"} and
            encrypted["schemaVersion"] == 1 and encrypted["algorithm"] == "AES-256-GCM", "invalid encrypted registry envelope")
    for k in ("iv", "ciphertext"):
        require(isinstance(encrypted[k], str) and re.fullmatch(r"[A-Za-z0-9_-]+", encrypted[k]) is not None, "invalid encrypted registry encoding")
    require(len(encrypted["iv"]) == 16 and 22 <= len(encrypted["ciphertext"]) <= 3000000,
            "invalid encrypted registry length")
    require(len(base64.urlsafe_b64decode(encrypted["iv"])) == 12, "invalid IV")
    horizontal = has_stable_horizontal(meta, src)
    if horizontal:
        require_horizontal_dependency(repo, src, b)
    wide = tuple(map(int, meta["version"].split("."))) >= (1, 2, 0)
    if wide:
        require(horizontal and CONSOLE_STAGE_HOST in src and WIDE_PREVIEW_FILES <= src.keys(),
                "wide director requires complete approved console profile")
        require(WIDE_PRODUCTION_MANIFEST in b, "wide director requires approved production")
        require_wide_dependency(repo, b)
        deployed = json_file(repo, b, WIDE_PRODUCTION_MANIFEST)
        require(deployed["files"] == {p: src[p] for p in WIDE_PREVIEW_FILES},
                "wide production differs from director profile")
        staged = json_file(repo, b, CONSOLE_MANIFEST)
        require(staged.get("environment") == "staging-console" and
                all(staged.get("files", {}).get(p) == src[p] and b.get(CONSOLE_PREFIX + p) == src[p]
                    for p in WIDE_PREVIEW_FILES | {CONSOLE_STAGE_HOST, "dashboard/lab-native.js"}),
                "wide director differs from published staging host or profile")
    files = scope(src, True, preview=horizontal, wide_preview=wide)
    files[DIRECTOR_REGISTRY] = src[DIRECTOR_REGISTRY]
    outside = {p: e for p, e in b.items() if not p.startswith(DIRECTOR_PREFIX)}
    return {**meta, "environment": "director-console", "sourceCommit": source,
            "publicationBaseline": baseline, "protectedTreeDigest": digest(outside),
            "approval": "not approved for broadcast", "files": files}

def verify_director(repo, source, baseline, candidate):
    b, c = tree(repo, baseline), tree(repo, candidate)
    m = director_manifest(repo, source, baseline)
    require(parent(repo, candidate) == [baseline], "director candidate must be one commit on exact Pages baseline")
    outside = lambda files: {p: e for p, e in files.items() if not p.startswith(DIRECTOR_PREFIX)}
    require(outside(b) == outside(c), "director changed protected paths")
    actual = {p[len(DIRECTOR_PREFIX):]: e for p, e in c.items()
              if p.startswith(DIRECTOR_PREFIX) and p != DIRECTOR_MANIFEST}
    require(actual == m["files"], "director bundle differs from tested source")
    require(c[DIRECTOR_MANIFEST]["mode"] == "100644" and json_file(repo, c, DIRECTOR_MANIFEST) == m,
            "director manifest mismatch")
    return m

def verify_approval(a, m, source, baseline, staging):
    require(a.get("schemaVersion") == 1 and a.get("version") == m["version"], "approval version mismatch")
    for key, expected in (("sourceCommit", source), ("stagingCommit", staging),
                          ("previousProductionCommit", baseline), ("manifestDigest", digest(m))):
        require(a.get(key) == expected, f"approval {key} mismatch")
    require(a.get("status") == "approved", "candidate not approved")
    require(isinstance(a.get("approvedBy"), str) and a["approvedBy"].strip(), "operator name required")
    require(isinstance(a.get("approvedAt"), str) and a["approvedAt"].strip(), "approval time required")
    require(a.get("gates") == {g: "pass" for g in ("G1", "G2", "G3", "G4")}, "all prepublication gates must pass")
    evidence = a.get("evidence")
    require(isinstance(evidence, list) and evidence and all(isinstance(x, str) and x.strip() for x in evidence),
            "evidence references required")

def horizontal_scope(files):
    """The exact shared assets plus the single accepted horizontal profile."""
    result = {p: e for p, e in files.items()
              if p.startswith(HORIZONTAL_SHARED_PREFIXES + (PREVIEW_PREFIX,))}
    for p, e in result.items():
        require(e["mode"] in {"100644", "100755"} and e["type"] == "blob", f"unsafe horizontal artifact {p}")
        require(not any(x in {"", ".", ".."} for x in p.split("/")), "unsafe horizontal path")
    require(PREVIEW_PREFIX + "index.html" in result and "config/atmosphere.json" in result,
            "incomplete horizontal artifact")
    return result

def has_stable_horizontal(meta, files):
    version = meta.get("version", "")
    return (re.fullmatch(r"\d+\.\d+\.\d+", version) is not None
            and tuple(map(int, version.split("."))) >= (1, 1, 0)
            and PREVIEW_PREFIX + "index.html" in files)

def require_horizontal_dependency(repo, source_files, base_files):
    """A stable console may emit horizontal working URLs only for deployed bytes."""
    deployed = json_file(repo, base_files, HORIZONTAL_MANIFEST)
    require(deployed.get("environment") == "production-horizontal", "horizontal production not approved")
    expected = horizontal_scope(source_files)
    require_wide_dependency(repo, base_files)
    actual = horizontal_actual(base_files)
    require(deployed.get("files") == expected == actual, "horizontal production differs from console runtime")
    require(isinstance(deployed.get("approval"), dict) and deployed["approval"].get("status") == "approved",
            "horizontal production approval missing")

def horizontal_manifest(repo, source, baseline, staging):
    """Pin the *landed*, accepted isolated-console stage and preserve every other path."""
    b, s = tree(repo, baseline), tree(repo, staging)
    require(ancestor(repo, staging, baseline), "accepted stage is not in current Pages history")
    stage_record = json_file(repo, s, CONSOLE_MANIFEST)
    require(stage_record.get("sourceCommit") == source, "horizontal stage source mismatch")
    tested = verify_console_staging(repo, source, stage_record["publicationBaseline"], staging)
    require(re.fullmatch(r"\d+\.\d+\.\d+-rc\.\d+", tested["version"]) is not None,
            "horizontal production requires an accepted RC")
    files = horizontal_scope(tested["files"])
    require(files == horizontal_scope(tree(repo, source)), "horizontal stage differs from exact source")
    outside = {p: e for p, e in b.items() if not p.startswith(HORIZONTAL_PREFIX)}
    return {"schemaVersion": 1, "version": tested["version"].split("-")[0],
            "runtimeVersion": tested["runtimeVersion"], "environment": "production-horizontal",
            "sourceCommit": source, "stagingCommit": staging, "previousProductionCommit": baseline,
            "protectedTreeDigest": digest(outside), "acceptedStageDigest": digest(tested), "files": files}

def verify_horizontal_production(repo, base, candidate):
    b, c = tree(repo, base), tree(repo, candidate)
    require(parent(repo, candidate) == [base], "horizontal candidate must have exact current Pages parent")
    record = json_file(repo, c, HORIZONTAL_MANIFEST)
    source, staging = record["sourceCommit"], record["stagingCommit"]
    m = horizontal_manifest(repo, source, base, staging)
    require(set(record) == set(m) | {"approval"} and {k: record[k] for k in m} == m,
            "horizontal manifest mismatch")
    outside = lambda files: {p: e for p, e in files.items() if not p.startswith(HORIZONTAL_PREFIX)}
    require(outside(b) == outside(c), "horizontal production changed protected paths")
    require({p: b.get(p) for p in WIDE_PRODUCTION_PATHS} == {p: c.get(p) for p in WIDE_PRODUCTION_PATHS},
            "720x360 promotion changed the separate 1344x448 release")
    require_wide_dependency(repo, c)
    actual = horizontal_actual(c)
    require(actual == m["files"], "horizontal production differs from accepted stage")
    require(c[HORIZONTAL_MANIFEST]["mode"] == "100644", "invalid horizontal manifest mode")
    verify_approval(record["approval"], m, source, base, staging)
    return m

def horizontal_actual(files):
    """Keep the accepted 720x360 manifest exact; only the separately verified seven wide paths are excluded."""
    return {p[len(HORIZONTAL_PREFIX):]: e for p, e in files.items()
            if p.startswith(HORIZONTAL_PREFIX) and p != HORIZONTAL_MANIFEST
            and p not in WIDE_PRODUCTION_PATHS}


def shared_horizontal(files):
    return {p: e for p, e in files.items() if p.startswith(HORIZONTAL_SHARED_PREFIXES)}


def require_wide_dependency(repo, files):
    """A later horizontal or console promotion may not alter the accepted wide bytes or shared dependency."""
    present = WIDE_PRODUCTION_PATHS & files.keys()
    if not present:
        return
    require(present == WIDE_PRODUCTION_PATHS, "incomplete 1344x448 production release")
    require(files[WIDE_PRODUCTION_MANIFEST]["mode"] == "100644", "invalid wide manifest mode")
    record = json_file(repo, files, WIDE_PRODUCTION_MANIFEST)
    require(record.get("environment") == "production-wide-1344x448", "invalid wide environment")
    require(record.get("schemaVersion") == 1 and set(record) == {
        "schemaVersion", "version", "runtimeVersion", "environment", "sourceCommit", "stagingCommit",
        "previousProductionCommit", "protectedTreeDigest", "acceptedStageDigest", "files", "sharedFiles", "approval"},
        "invalid wide manifest")
    actual = {p[len(HORIZONTAL_PREFIX):]: files[p] for p in WIDE_PRODUCTION_PATHS - {WIDE_PRODUCTION_MANIFEST}}
    require(record["files"] == actual, "wide production differs from approved profile")
    require(record["sharedFiles"] == shared_horizontal(horizontal_actual(files)),
            "wide production shared runtime differs from approved dependency")
    m = {k: v for k, v in record.items() if k != "approval"}
    verify_approval(record["approval"], m, m["sourceCommit"], m["previousProductionCommit"], m["stagingCommit"])


def wide_production_manifest(repo, source, baseline, staging):
    """Pin the exact accepted 1344x448 stage while reusing byte-identical deployed shared runtime."""
    b, s = tree(repo, baseline), tree(repo, staging)
    require(ancestor(repo, staging, baseline), "accepted wide stage is not in current Pages history")
    stage_record = json_file(repo, s, CONSOLE_MANIFEST)
    require(stage_record.get("sourceCommit") == source, "wide stage source mismatch")
    tested = verify_console_staging(repo, source, stage_record["publicationBaseline"], staging)
    require(re.fullmatch(r"\d+\.\d+\.\d+(?:-rc\.\d+)?", tested["version"]) is not None,
            "wide production requires an accepted release candidate")
    require(WIDE_PREVIEW_FILES <= tested["files"].keys(), "incomplete accepted wide profile")
    src = tree(repo, source)
    profile = {p: tested["files"][p] for p in WIDE_PREVIEW_FILES}
    require(all(profile[p] == src.get(p) for p in profile), "wide profile differs from exact source")
    shared = shared_horizontal(tested["files"])
    require(shared == shared_horizontal(src), "wide shared dependency differs from exact source")
    require_horizontal_dependency(repo, src, b)
    require(shared == shared_horizontal(horizontal_actual(b)), "wide shared dependency differs from deployed runtime")
    outside = {p: e for p, e in b.items() if p not in WIDE_PRODUCTION_PATHS}
    return {"schemaVersion": 1, "version": tested["version"].split("-")[0],
            "runtimeVersion": tested["runtimeVersion"], "environment": "production-wide-1344x448",
            "sourceCommit": source, "stagingCommit": staging, "previousProductionCommit": baseline,
            "protectedTreeDigest": digest(outside), "acceptedStageDigest": digest(tested),
            "files": profile, "sharedFiles": shared}


def verify_wide_production(repo, base, candidate):
    b, c = tree(repo, base), tree(repo, candidate)
    require(parent(repo, candidate) == [base], "wide candidate must have exact current Pages parent")
    record = json_file(repo, c, WIDE_PRODUCTION_MANIFEST)
    source, staging = record["sourceCommit"], record["stagingCommit"]
    m = wide_production_manifest(repo, source, base, staging)
    require(set(record) == set(m) | {"approval"} and {k: record[k] for k in m} == m, "wide manifest mismatch")
    outside = lambda files: {p: e for p, e in files.items() if p not in WIDE_PRODUCTION_PATHS}
    require(outside(b) == outside(c), "wide production changed protected paths")
    require_wide_dependency(repo, c)
    return m


def fullhd_manifest(repo, source, baseline):
    """Build a Stage-only artifact from the exact tested profile and approved shared bytes."""
    src, b = tree(repo, source), tree(repo, baseline)
    require(FULLHD_PROFILE_FILES <= src.keys(), "incomplete Full HD profile")
    require_horizontal_dependency(repo, src, b)
    shared = shared_horizontal(src)
    require(shared == shared_horizontal(horizontal_actual(b)), "Full HD shared runtime differs from Production")
    # The original logo and profile selector are reused byte-for-byte.
    for name in ("logo-white.svg", "logo-dark.svg", "profile.js"):
        require(src[FULLHD_PROFILE_PREFIX + name] == src.get(WIDE_PREVIEW_PREFIX + name),
                "Full HD brand/profile differs from approved wide source")
    meta = json_file(repo, src, FULLHD_PROFILE_META)
    require(set(meta) == {"schemaVersion", "version", "runtimeVersion"} and meta["schemaVersion"] == 1
            and re.fullmatch(r"1\.3\.0-rc\.[1-9]\d*", meta["version"]) is not None,
            "invalid Full HD Staging metadata")
    require(meta["runtimeVersion"] == json_file(repo, src, "config/atmosphere.json")["version"],
            "Full HD runtime version mismatch")
    files = {**shared, **{p: src[p] for p in FULLHD_PROFILE_FILES}}
    for p, e in files.items():
        require(e["mode"] == "100644" and e["type"] == "blob", f"unsafe Full HD artifact {p}")
        require(not any(x in {"", ".", ".."} for x in p.split("/")), "unsafe Full HD path")
    outside = {p: e for p, e in b.items() if not p.startswith(FULLHD_STAGE_PREFIX)}
    return {**meta, "environment": "staging-fullhd", "sourceCommit": source,
            "publicationBaseline": baseline, "protectedTreeDigest": digest(outside),
            "approval": "not approved for broadcast", "files": files}


def verify_fullhd_staging(repo, source, baseline, candidate):
    b, c = tree(repo, baseline), tree(repo, candidate)
    require(parent(repo, candidate) == [baseline], "Full HD candidate must have exact current Pages parent")
    outside = lambda files: {p: e for p, e in files.items() if not p.startswith(FULLHD_STAGE_PREFIX)}
    require(outside(b) == outside(c), "Full HD Staging changed protected paths")
    m = fullhd_manifest(repo, source, baseline)
    actual = {p[len(FULLHD_STAGE_PREFIX):]: e for p, e in c.items()
              if p.startswith(FULLHD_STAGE_PREFIX) and p != FULLHD_STAGE_MANIFEST}
    require(actual == m["files"], "Full HD Staging differs from tested source")
    require(c[FULLHD_STAGE_MANIFEST]["mode"] == "100644", "invalid Full HD manifest mode")
    require(json_file(repo, c, FULLHD_STAGE_MANIFEST) == m, "Full HD manifest mismatch")
    return m


def ny24_horizontal_manifests(repo, source, baseline, staging):
    """Atomic shared dependency update for both already-approved horizontal profiles."""
    require(source == NY24_ACCEPTED_SOURCE and staging == NY24_ACCEPTED_STAGE,
            "NY24 requires exact accepted console Staging")
    b, st = tree(repo, baseline), tree(repo, staging)
    require(b[HORIZONTAL_MANIFEST]["sha"] == NY24_HORIZONTAL_BASE_BLOB and
            b[WIDE_PRODUCTION_MANIFEST]["sha"] == NY24_WIDE_BASE_BLOB,
            "NY24 horizontal Production baseline changed")
    old = json_file(repo, b, HORIZONTAL_MANIFEST)
    require(old["files"] == horizontal_actual(b), "720x360 Production baseline differs")
    require_wide_dependency(repo,b)
    h = horizontal_manifest(repo,source,baseline,staging)
    accepted = json_file(repo,st,CONSOLE_MANIFEST)
    require(h["version"] == "1.2.2" and h["runtimeVersion"] == "0.13.1-alpha",
            "invalid NY24 horizontal version")
    require(set(h["files"]) == set(old["files"]), "NY24 added or removed horizontal files")
    wide = {p:accepted["files"][p] for p in WIDE_PREVIEW_FILES}
    shared = shared_horizontal(h["files"])
    require(shared == shared_horizontal(accepted["files"]), "NY24 horizontal shared dependency differs")
    outside = {p:e for p,e in b.items() if p not in WIDE_PRODUCTION_PATHS}
    w = {"schemaVersion":1,"version":h["version"],"runtimeVersion":h["runtimeVersion"],
         "environment":"production-wide-1344x448","sourceCommit":source,"stagingCommit":staging,
         "previousProductionCommit":baseline,"protectedTreeDigest":digest(outside),
         "acceptedStageDigest":digest(accepted),"files":wide,"sharedFiles":shared}
    return h,w

def verify_ny24_horizontal(repo, base, candidate):
    b,c=tree(repo,base),tree(repo,candidate)
    hr,wr=json_file(repo,c,HORIZONTAL_MANIFEST),json_file(repo,c,WIDE_PRODUCTION_MANIFEST)
    source,staging=hr["sourceCommit"],hr["stagingCommit"]
    h,w=ny24_horizontal_manifests(repo,source,base,staging)
    require({p:e for p,e in b.items() if not p.startswith(HORIZONTAL_PREFIX)} ==
            {p:e for p,e in c.items() if not p.startswith(HORIZONTAL_PREFIX)},
            "NY24 horizontal Production changed protected paths")
    for record,expected in ((hr,h),(wr,w)):
        require(set(record)==set(expected)|{"approval"} and
                {k:record[k] for k in expected}==expected,"NY24 horizontal manifest mismatch")
        verify_approval(record["approval"],expected,source,base,staging)
    require(horizontal_actual(c)==h["files"],"NY24 720x360 differs from accepted Stage")
    require(c[HORIZONTAL_MANIFEST]["mode"]=="100644","invalid horizontal manifest mode")
    require_wide_dependency(repo,c)
    return h

def ny24_legacy_manifest(repo, source, baseline):
    b,src=tree(repo,baseline),tree(repo,source)
    old=scope(root(b))
    require(digest(old)==NY24_LEGACY_BASE_DIGEST and
            json_file(repo,b,APPROVAL)["version"]=="0.9.2-alpha","NY24 legacy Production baseline changed")
    expected={p:dict(e) for p,e in old.items()}
    for path,sha in NY24_LEGACY_BLOBS.items():
        require(path in old and src.get(path,{}).get("sha")==sha and
                src[path]["mode"]==old[path]["mode"] and src[path]["type"]=="blob",
                "NY24 legacy patch blob mismatch: "+path)
        expected[path]=src[path]
    require(json_file(repo,src,"config/atmosphere.json")["version"]=="0.9.3-alpha",
            "invalid NY24 legacy version")
    return {"schemaVersion":1,"environment":"staging-legacy-ny24","version":"0.9.3-alpha",
            "sourceCommit":source,"publicationBaseline":baseline,
            "previousProductionRootDigest":digest(old),"approval":"not approved for broadcast","files":expected}

def verify_ny24_legacy_staging(repo, source, baseline, candidate):
    b,c=tree(repo,baseline),tree(repo,candidate)
    m=ny24_legacy_manifest(repo,source,baseline)
    require(parent(repo,candidate)==[baseline],"NY24 legacy Stage parent mismatch")
    require(not any(p.startswith(NY24_LEGACY_PREFIX) for p in b),"NY24 legacy trial already published")
    outside=lambda f:{p:e for p,e in f.items() if not p.startswith(NY24_LEGACY_PREFIX)}
    require(outside(b)==outside(c),"NY24 legacy Stage changed protected paths")
    actual={p[len(NY24_LEGACY_PREFIX):]:e for p,e in c.items() if p.startswith(NY24_LEGACY_PREFIX) and p!=NY24_LEGACY_MANIFEST}
    require(actual==m["files"] and c[NY24_LEGACY_MANIFEST]["mode"]=="100644" and
            json_file(repo,c,NY24_LEGACY_MANIFEST)==m,"NY24 legacy Stage artifact mismatch")
    return m

def accepted_ny24_legacy(repo, source, stage):
    files=tree(repo,stage)
    m=json_file(repo,files,NY24_LEGACY_MANIFEST)
    return verify_ny24_legacy_staging(repo,source,m["publicationBaseline"],stage)

def verify_ny24_legacy_production(repo, base, candidate):
    b,c=tree(repo,base),tree(repo,candidate)
    approval=json_file(repo,c,APPROVAL)
    source,stage=approval["sourceCommit"],approval["stagingCommit"]
    require(ancestor(repo,stage,base),"NY24 legacy Stage is not in current Pages history")
    m=accepted_ny24_legacy(repo,source,stage)
    require(digest(scope(root(b)))==m["previousProductionRootDigest"],"NY24 legacy Production baseline changed")
    outside=lambda f:{p:e for p,e in f.items() if p not in set(NY24_LEGACY_BLOBS)|{APPROVAL}}
    require(outside(b)==outside(c),"NY24 legacy Production changed protected paths")
    require(scope(root(c))==m["files"],"NY24 legacy Production differs from accepted Stage")
    require(c[APPROVAL]["mode"]=="100644","NY24 legacy approval mode")
    verify_approval(approval,m,source,base,stage)
    return m

def verify_production(repo, source, baseline, staging, candidate):
    m = verify_staging(repo, source, baseline, staging)
    s, c = tree(repo, staging), tree(repo, candidate)
    require(parent(repo, candidate) == [staging], "production candidate must be one commit on exact staging HEAD")
    console = "dashboard/index.html" in m["files"]
    require(remainder(s, False, console) == remainder(c, False, console), "production changed staging or non-scope paths")
    require(scope(root(c), console) == m["files"], "production bytes/modes differ from tested staging scope")
    verify_approval(json_file(repo, c, APPROVAL), m, source, baseline, staging)
    return m

def ancestor(repo, earlier, later):
    return subprocess.run(["git", "-C", str(repo), "merge-base", "--is-ancestor",
                           commit(repo, earlier), commit(repo, later)], check=False).returncode == 0

def rollback_target(repo, base, files):
    if APPROVAL not in files:
        require(ancestor(repo, LEGACY_TRIAL, base), "unknown legacy production lineage")
        require(scope(root(files)) == scope(root(tree(repo, LEGACY_TRIAL))), "unknown legacy production runtime")
        return LEGACY_BASELINE
    a = json_file(repo, files, APPROVAL)
    source, staging, baseline = (a[k] for k in ("sourceCommit", "stagingCommit", "previousProductionCommit"))
    require(ancestor(repo, staging, base), "approved staging is not in published history")
    m = accepted_ny24_legacy(repo,source,staging) if a.get("version")=="0.9.3-alpha" else verify_staging(repo, source, baseline, staging)
    verify_approval(a, m, source, baseline, staging)
    require(scope(root(files), "dashboard/index.html" in m["files"]) == m["files"], "current production does not match its approval")
    return baseline

def verify_rollback(repo, base, candidate):
    b, c = tree(repo, base), tree(repo, candidate)
    require(parent(repo, candidate) == [base], "rollback candidate must be one commit on exact Pages base")
    a = json_file(repo, c, ROLLBACK)
    require(a.get("schemaVersion") == 1 and a.get("status") == "approved", "rollback is not approved")
    require(a.get("fromCommit") == base, "rollback base mismatch")
    target = rollback_target(repo, base, b)
    require(a.get("restoreCommit") == target and ancestor(repo, target, base), "rollback target is not the approved previous baseline")
    for key in ("approvedBy", "approvedAt", "reason"):
        require(isinstance(a.get(key), str) and a[key].strip(), f"rollback {key} required")
    evidence = a.get("evidence")
    require(isinstance(evidence, list) and evidence and all(isinstance(x, str) and x.strip() for x in evidence),
            "rollback evidence references required")
    console = APPROVAL in b and "dashboard/index.html" in json_file(repo, tree(repo, json_file(repo, b, APPROVAL)["stagingCommit"]), MANIFEST).get("files", {})
    unchanged = lambda files: {p: e for p, e in files.items() if p != ROLLBACK and not allowed(p, console)}
    require(unchanged(b) == unchanged(c), "rollback changed staging or non-scope paths")
    t = tree(repo, target)
    restored = scope(root(t), console)
    require(scope(root(c), console) == restored, "rollback runtime differs from previous baseline")
    require(scope(root(b), console) != restored, "rollback does not change runtime")
    return {"kind": "rollback", "restoreCommit": target,
            "version": json_file(repo, t, "config/atmosphere.json")["version"],
            "prBaseCommit": base, "prHeadCommit": candidate, "restoredScopeDigest": digest(restored)}

RETIRED_FORMAT_PATHS = ("widgets/480x1200/", "widgets/384x1152/")
RETIREMENT_RECORD = "release/retired-formats.json"
RETIREMENT_NAVIGATION = {"index.html", "README.md", "docs/huidu-acceptance.md"}

def verify_format_retirement(repo, base_files, candidate_files):
    """Allow the one-time removal of both retired formats and their navigation."""
    for prefix in RETIRED_FORMAT_PATHS:
        require(any(p.startswith(prefix) for p in base_files), f"no files to retire: {prefix}")
        require(not any(p.startswith(prefix) for p in candidate_files), f"incomplete retirement: {prefix}")
    changed = {p for p in base_files.keys() | candidate_files.keys()
               if base_files.get(p) != candidate_files.get(p)}
    allowed_changes = RETIREMENT_NAVIGATION | {RETIREMENT_RECORD}
    require(all(p in allowed_changes or p.startswith(RETIRED_FORMAT_PATHS) for p in changed),
            "format retirement changed unrelated files")
    require(RETIREMENT_RECORD not in base_files, "format retirement already applied")
    require(candidate_files[RETIREMENT_RECORD]["mode"] == "100644", "invalid retirement record mode")
    record = json_file(repo, candidate_files, RETIREMENT_RECORD)
    require(set(record) == {"sourceCommit"}, "invalid retirement record")
    source = commit(repo, record["sourceCommit"])
    source_files = tree(repo, source)
    require(not any(p.startswith(RETIRED_FORMAT_PATHS) for p in source_files),
            "retired formats still exist in tested source")
    for path in RETIREMENT_NAVIGATION:
        require(path in candidate_files and candidate_files[path] == source_files.get(path),
                f"retirement navigation differs from tested source: {path}")
    return {"kind": "retire-formats", "sourceCommit": source}

def verify_pr(repo, base, candidate):
    """Classify a proposed publication PR from exact Git trees, never its title.

    The caller must supply the actual current widgets base and PR head. The
    publication workflow must separately verify the source CI and approval.
    Engineering-only bootstrap is outside the runtime release protocol.
    """
    b, c = tree(repo, base), tree(repo, candidate)
    require(parent(repo, candidate) == [base], "PR must be one commit on current Pages base")
    require(b != c, "empty publication PR")
    # Classify Full HD first, so any mixed-scope change fails closed.
    if b.get(FULLHD_STAGE_MANIFEST) != c.get(FULLHD_STAGE_MANIFEST):
        record = json_file(repo, c, FULLHD_STAGE_MANIFEST)
        m = verify_fullhd_staging(repo, record["sourceCommit"], base, candidate)
        return {"kind": "staging", "sourceCommit": m["sourceCommit"], "version": m["version"],
                "prBaseCommit": base, "prHeadCommit": candidate, "manifestDigest": digest(m)}
    # Disallow changes without a fresh Full HD manifest in every other gate.
    require({p: e for p, e in b.items() if p.startswith(FULLHD_STAGE_PREFIX)} ==
            {p: e for p, e in c.items() if p.startswith(FULLHD_STAGE_PREFIX)},
            "Full HD Staging requires its own release manifest")
    if b.get(RETIREMENT_RECORD) != c.get(RETIREMENT_RECORD):
        return verify_format_retirement(repo, b, c)
    if b.get(ROLLBACK) != c.get(ROLLBACK):
        return verify_rollback(repo, base, candidate)
    if b.get(NY24_LEGACY_MANIFEST) != c.get(NY24_LEGACY_MANIFEST):
        record = json_file(repo,c,NY24_LEGACY_MANIFEST)
        m = verify_ny24_legacy_staging(repo,record["sourceCommit"],base,candidate)
        kind = "staging"
    elif b.get(APPROVAL)!=c.get(APPROVAL) and json_file(repo,c,APPROVAL).get("version")=="0.9.3-alpha":
        m = verify_ny24_legacy_production(repo,base,candidate)
        kind = "production"
    elif b.get(WIDE_PRODUCTION_MANIFEST)!=c.get(WIDE_PRODUCTION_MANIFEST) and b.get(HORIZONTAL_MANIFEST)!=c.get(HORIZONTAL_MANIFEST):
        m = verify_ny24_horizontal(repo,base,candidate)
        kind = "production"
    elif b.get(WIDE_PRODUCTION_MANIFEST) != c.get(WIDE_PRODUCTION_MANIFEST):
        m = verify_wide_production(repo, base, candidate)
        kind = "production"
    elif b.get(HORIZONTAL_MANIFEST) != c.get(HORIZONTAL_MANIFEST):
        m = verify_horizontal_production(repo, base, candidate)
        kind = "production"
    elif b.get(DIRECTOR_MANIFEST) != c.get(DIRECTOR_MANIFEST):
        record = json_file(repo, c, DIRECTOR_MANIFEST)
        if record.get("environment") == "director-console-disabled":
            previous = json_file(repo, b, DIRECTOR_MANIFEST)
            require(previous.get("environment") == "director-console", "no active director release")
            expected = {"schemaVersion": 1, "version": previous["version"], "environment": "director-console-disabled",
                        "sourceCommit": previous["sourceCommit"], "publicationBaseline": base}
            require(record == expected, "invalid director disable record")
            require({p: e for p, e in b.items() if not p.startswith(DIRECTOR_PREFIX)} ==
                    {p: e for p, e in c.items() if not p.startswith(DIRECTOR_PREFIX)}, "director disable changed protected paths")
            require({p for p in c if p.startswith(DIRECTOR_PREFIX)} == {DIRECTOR_MANIFEST}, "partial director disable")
            m = record
        else:
            m = verify_director(repo, record["sourceCommit"], base, candidate)
        kind = "director-console"
    elif b.get(CONSOLE_MANIFEST) != c.get(CONSOLE_MANIFEST):
        record = json_file(repo, c, CONSOLE_MANIFEST)
        m = verify_console_staging(repo, record["sourceCommit"], base, candidate)
        kind = "staging"
    elif root(b) == root(c):
        m = json_file(repo, c, MANIFEST)
        m = verify_staging(repo, m["sourceCommit"], base, candidate)
        kind = "staging"
    else:
        m = json_file(repo, b, MANIFEST)
        m = verify_production(repo, m["sourceCommit"], m["productionBaseline"], base, candidate)
        kind = "production"
    return {"kind": kind, "sourceCommit": m["sourceCommit"],
            "version": m["version"], "prBaseCommit": base,
            "prHeadCommit": candidate, "manifestDigest": digest(m)}

def prepare(repo, source, baseline, out, console=False, isolated_console=False):
    require(not (console and isolated_console), "choose one release scope")
    m = console_manifest(repo, source, baseline) if isolated_console else manifest(repo, source, baseline, console)
    prefix = CONSOLE_PREFIX if isolated_console else "staging/"
    out.mkdir(parents=True, exist_ok=False)
    for p, item in m["files"].items():
        dest = out / prefix / p
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(blob(repo, item))
        if item["mode"] == "100755":
            dest.chmod(0o755)
    dst = out / (CONSOLE_MANIFEST if isolated_console else MANIFEST)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(m, indent=2, ensure_ascii=False, sort_keys=True) + "\n", encoding="utf-8")
    return m

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("mode", choices=("prepare", "verify-staging", "verify-console-staging", "verify-production", "verify-pr"))
    p.add_argument("--repo", default=".", type=Path)
    p.add_argument("--source")
    p.add_argument("--baseline")
    p.add_argument("--base", help="current Pages base (verify-pr)")
    p.add_argument("--staging")
    p.add_argument("--candidate")
    p.add_argument("--out", type=Path)
    p.add_argument("--console", action="store_true", help="include the two approved console files in a new staging manifest")
    p.add_argument("--isolated-console", action="store_true", help="prepare an independent staging console bundle")
    args = p.parse_args()
    try:
        if args.mode == "verify-pr":
            require(args.base is not None and args.candidate is not None, "--base and --candidate required")
            require(args.source is None and args.baseline is None and args.staging is None and args.out is None,
                    "verify-pr derives source and manifest from Git trees")
            print(json.dumps(verify_pr(args.repo, args.base, args.candidate), sort_keys=True))
            return
        require(args.source is not None and args.baseline is not None, "--source and --baseline required")
        require(args.base is None, "--base is only for verify-pr")
        if args.mode == "prepare":
            require(args.out is not None, "--out required")
            m = prepare(args.repo, args.source, args.baseline, args.out, args.console, args.isolated_console)
        elif args.mode == "verify-console-staging":
            m = verify_console_staging(args.repo, args.source, args.baseline, args.candidate)
        elif args.mode == "verify-staging":
            m = verify_staging(args.repo, args.source, args.baseline, args.staging)
        else:
            m = verify_production(args.repo, args.source, args.baseline, args.staging, args.candidate)
        print(f"PASS {args.mode}: version={m['version']} files={len(m['files'])} manifestDigest={digest(m)}")
    except (ValueError, OSError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        p.exit(1, f"BLOCKED: {exc}\n")

if __name__ == "__main__":
    main()
