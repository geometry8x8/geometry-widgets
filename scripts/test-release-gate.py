"""Offline synthetic Git histories exercising release gate allow/deny behavior."""
import importlib.util
import json
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path

spec = importlib.util.spec_from_file_location("gate", Path(__file__).with_name("release-gate.py"))
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

class Gates(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.repo = Path(self.temp.name) / "repo"
        self.repo.mkdir()
        self.git("init", "-q")
        self.git("config", "user.name", "Fixture")
        self.git("config", "user.email", "fixture@example.invalid")
        self.write("config/atmosphere.json", '{"version":"0.8.6-alpha"}')
        self.write("widgets/448x1344/atmosphere/index.html", "old")
        self.write("widgets/480x1200/clock/index.html", "keep")
        self.write("assets/old.webp", "old asset")
        self.write("staging/index.html", "keep lab entry")
        self.baseline = self.save("baseline")
        self.write("widgets/448x1344/atmosphere/index.html", "new")
        self.write("assets/new.webp", "new asset")
        (self.repo / "assets/old.webp").unlink()
        self.source = self.save("source")
        self.m = gate.prepare(self.repo, self.source, self.baseline, Path(self.temp.name) / "artifact")
        self.git("checkout", "-q", "--detach", self.baseline)
        for path, item in self.m["files"].items():
            self.write("staging/" + path, gate.blob(self.repo, item))
        self.write(gate.MANIFEST, json.dumps(self.m))
        self.staging = self.save("staging")

    def tearDown(self):
        self.temp.cleanup()

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.repo), *args],
                                       stderr=subprocess.PIPE).decode().strip()

    def write(self, path, value):
        p = self.repo / path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(value if isinstance(value, bytes) else value.encode())

    def save(self, message):
        self.git("add", "-A")
        self.git("commit", "-qm", message)
        return self.git("rev-parse", "HEAD")

    def promotion(self, good_approval=True):
        for path in gate.scope(gate.tree(self.repo, self.staging)):
            if path not in self.m["files"]:
                (self.repo / path).unlink()
        for path, item in self.m["files"].items():
            self.write(path, gate.blob(self.repo, item))
        if good_approval:
            self.write(gate.APPROVAL, json.dumps({
                "schemaVersion": 1, "version": self.m["version"],
                "sourceCommit": self.source, "stagingCommit": self.staging,
                "previousProductionCommit": self.baseline, "manifestDigest": gate.digest(self.m),
                "status": "approved", "approvedBy": "test-operator", "approvedAt": "2026-12-18T00:00:00Z",
                "gates": {g: "pass" for g in ("G1", "G2", "G3", "G4")},
                "evidence": ["synthetic test fixture"]}))
        return self.save("candidate")

    def test_horizontal_candidate_isolated_console_only(self):
        files = gate.tree(self.repo, self.source)
        item = files["config/atmosphere.json"]
        candidate = "widgets/720x360/atmosphere/index.html"
        unrelated = "widgets/720x360/clock/index.html"
        files[candidate] = files[unrelated] = item
        self.assertNotIn(candidate, gate.scope(files))
        self.assertNotIn(candidate, gate.scope(files, True))
        self.assertIn(candidate, gate.scope(files, True, preview=True))
        self.assertNotIn(unrelated, gate.scope(files, True, preview=True))
        with self.assertRaisesRegex(ValueError, "preview requires console"):
            gate.scope(files, preview=True)

    def test_wide_profile_staging_only(self):
        self.git("checkout", "-q", "--detach", self.source)
        self.write("dashboard/index.html", "console")
        self.write("dashboard/lab-native.js", "lab")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.1.1","runtimeVersion":"0.8.6-alpha"}')
        for path in gate.WIDE_PREVIEW_FILES:
            self.write(path, "wide candidate")
        self.write(gate.WIDE_PREVIEW_PREFIX + "unrelated.html", "not approved")
        source = self.save("wide preview source")
        files = gate.tree(self.repo, source)
        self.assertTrue(gate.WIDE_PREVIEW_FILES.isdisjoint(gate.scope(files)))
        self.assertTrue(gate.WIDE_PREVIEW_FILES.isdisjoint(gate.scope(files, True, preview=True)))
        self.assertTrue(gate.WIDE_PREVIEW_FILES <= gate.console_manifest(self.repo, source, self.staging)["files"].keys())
        self.assertNotIn(gate.WIDE_PREVIEW_PREFIX + "unrelated.html", gate.scope(files, True, preview=True, wide_preview=True))
        with self.assertRaisesRegex(ValueError, "isolated staging"):
            gate.scope(files, True, wide_preview=True)
        bad = dict(files)
        bad.pop(gate.WIDE_PREVIEW_PREFIX + "layout.css")
        with self.assertRaisesRegex(ValueError, "incomplete wide"):
            gate.scope(bad, True, preview=True, wide_preview=True)
        self.git("checkout", "-q", "--detach", self.staging)
        m = gate.console_manifest(self.repo, source, self.staging)
        for path, item in m["files"].items():
            self.write(gate.CONSOLE_PREFIX + path, gate.blob(self.repo, item))
        self.write(gate.CONSOLE_MANIFEST, json.dumps(m))
        candidate = self.save("wide staging candidate")
        self.assertEqual(gate.verify_pr(self.repo, self.staging, candidate)["kind"], "staging")
        self.write(gate.HORIZONTAL_PREFIX + gate.WIDE_PREVIEW_PREFIX + "index.html", "unauthorized")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "wide staging plus unauthorized production")
        candidate = self.git("rev-parse", "HEAD")
        with self.assertRaisesRegex(ValueError, "outside isolated staging"):
            gate.verify_pr(self.repo, self.staging, candidate)

    def horizontal_candidate(self):
        self.git("checkout", "-q", "--detach", self.source)
        self.write(gate.PREVIEW_PREFIX + "index.html", "accepted horizontal profile")
        self.write("dashboard/index.html", "console")
        self.write("dashboard/lab-native.js", "lab")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.1.0-rc.2","runtimeVersion":"0.8.6-alpha"}')
        self.write(gate.DIRECTOR_METADATA, '{"schemaVersion":1,"version":"1.1.0","runtimeVersion":"0.8.6-alpha"}')
        self.write(gate.DIRECTOR_REGISTRY, json.dumps({"schemaVersion":1,"algorithm":"AES-256-GCM","iv":"A"*16,"ciphertext":"B"*64}))
        source = self.save("horizontal accepted source")
        self.git("checkout", "-q", "--detach", self.staging)
        m = gate.console_manifest(self.repo, source, self.staging)
        for path, item in m["files"].items():
            self.write(gate.CONSOLE_PREFIX + path, gate.blob(self.repo, item))
        self.write(gate.CONSOLE_MANIFEST, json.dumps(m))
        landed = self.save("accepted isolated staging console")
        self.write("scripts/engineering.txt", "unchanged protected baseline")
        baseline = self.save("later exact publication baseline")
        manifest = gate.horizontal_manifest(self.repo, source, baseline, landed)
        approval = {"schemaVersion":1,"version":manifest["version"],"sourceCommit":source,
                    "stagingCommit":landed,"previousProductionCommit":baseline,
                    "manifestDigest":gate.digest(manifest),"status":"approved",
                    "approvedBy":"fixture","approvedAt":"2026-12-27T00:00:00Z",
                    "gates":{g:"pass" for g in ("G1","G2","G3","G4")},"evidence":["synthetic fixture"]}
        record = {**manifest,"approval":approval}
        for path,item in manifest["files"].items():
            self.write(gate.HORIZONTAL_PREFIX+path,gate.blob(self.repo,item))
        self.write(gate.HORIZONTAL_MANIFEST,json.dumps(record))
        production = self.save("isolated horizontal production")
        return source,landed,baseline,production,record

    def fullhd_candidate(self):
        narrow_source, _, _, base, _ = self.horizontal_candidate()
        self.git("checkout", "-q", "--detach", narrow_source)
        for path in gate.WIDE_PREVIEW_FILES:
            self.write(path, path.split("/")[-1])
        for path in gate.FULLHD_PROFILE_FILES - {gate.FULLHD_PROFILE_META}:
            self.write(path, path.split("/")[-1])
        self.write(gate.FULLHD_PROFILE_META, json.dumps({
            "schemaVersion": 1, "version": "1.3.0-rc.1", "runtimeVersion": "0.8.6-alpha"}))
        source = self.save("Full HD candidate source")
        self.git("checkout", "-q", "--detach", base)
        m = gate.fullhd_manifest(self.repo, source, base)
        for path, item in m["files"].items():
            self.write(gate.FULLHD_STAGE_PREFIX + path, gate.blob(self.repo, item))
        self.write(gate.FULLHD_STAGE_MANIFEST, json.dumps(m))
        candidate = self.save("Full HD stage candidate")
        return source, base, candidate, m

    def test_fullhd_exact_isolated_stage_only(self):
        source, base, candidate, m = self.fullhd_candidate()
        result = gate.verify_pr(self.repo, base, candidate)
        self.assertEqual(result["kind"], "staging")
        self.assertEqual(result["sourceCommit"], source)
        self.assertEqual(result["version"], "1.3.0-rc.1")
        src = gate.tree(self.repo, source)
        self.assertEqual(set(m["files"]), set(gate.shared_horizontal(src)) | gate.FULLHD_PROFILE_FILES)
        self.assertTrue(gate.FULLHD_PROFILE_FILES.isdisjoint(gate.scope(src, True, True, True)))
        self.assertTrue(gate.FULLHD_PROFILE_FILES.isdisjoint(gate.horizontal_scope(src)))

    def test_fullhd_stage_rejects_tampering_mixed_scope_and_stale_base(self):
        source, base, candidate, m = self.fullhd_candidate()
        for path in (gate.FULLHD_STAGE_PREFIX + gate.FULLHD_PROFILE_PREFIX + "index.html",
                     gate.FULLHD_STAGE_PREFIX + "config/atmosphere.json",
                     gate.FULLHD_STAGE_PREFIX + "dashboard/unapproved.html",
                     "production/" + gate.FULLHD_PROFILE_PREFIX + "index.html",
                     "console/dashboard/index.html", "staging/console/release.json",
                     "widgets/448x1344/atmosphere/index.html"):
            self.git("checkout", "-q", "--detach", base)
            self.git("checkout", candidate, "--", gate.FULLHD_STAGE_PREFIX)
            self.write(path, "tampered")
            bad = self.save("tampered Full HD")
            with self.subTest(path=path), self.assertRaises(ValueError):
                gate.verify_pr(self.repo, base, bad)
        with self.assertRaises(ValueError):
            gate.verify_pr(self.repo, self.staging, candidate)
        self.git("checkout", "-q", "--detach", candidate)
        self.write(gate.FULLHD_STAGE_PREFIX + "config/atmosphere.json", "tampered")
        bad = self.save("Full HD change without fresh manifest")
        with self.assertRaisesRegex(ValueError, "own release manifest"):
            gate.verify_pr(self.repo, candidate, bad)

    def test_fullhd_rejects_shared_source_change_and_incomplete_profile(self):
        source, base, _, _ = self.fullhd_candidate()
        self.git("checkout", "-q", "--detach", source)
        self.write("config/atmosphere.json", '{"version":"0.8.6-alpha","changed":true}')
        drift = self.save("shared config drift")
        with self.assertRaises(ValueError):
            gate.fullhd_manifest(self.repo, drift, base)
        self.git("checkout", "-q", "--detach", source)
        (self.repo / (gate.FULLHD_PROFILE_PREFIX + "layout.css")).unlink()
        incomplete = self.save("missing profile")
        with self.assertRaisesRegex(ValueError, "incomplete Full HD"):
            gate.fullhd_manifest(self.repo, incomplete, base)

    def test_horizontal_production_exact_rc_and_protected_root(self):
        source,landed,baseline,production,record=self.horizontal_candidate()
        result=gate.verify_pr(self.repo,baseline,production)
        self.assertEqual(result["kind"],"production")
        self.assertEqual(result["sourceCommit"],source)
        self.assertEqual(result["version"],"1.1.0")
        self.assertNotIn("widgets/448x1344/atmosphere/index.html",record["files"])
        self.assertNotIn(gate.DIRECTOR_REGISTRY,record["files"])
        self.assertEqual(gate.horizontal_scope(gate.tree(self.repo,source)),record["files"])
        # Stable console can use the format only once the precise production bundle exists.
        with self.assertRaises(ValueError): gate.director_manifest(self.repo,source,baseline)
        self.assertIn(gate.PREVIEW_PREFIX+"index.html",gate.director_manifest(self.repo,source,production)["files"])

    def test_horizontal_production_rejects_tampering_and_mixed_scope(self):
        source,landed,baseline,production,record=self.horizontal_candidate()
        for path in (gate.HORIZONTAL_PREFIX+gate.PREVIEW_PREFIX+"index.html",
                     "widgets/448x1344/atmosphere/index.html","staging/index.html",
                     "console/dashboard/director-registry.enc.json","scripts/engineering.txt",
                     gate.HORIZONTAL_PREFIX+"dashboard/private.json"):
            self.git("checkout","-q","--detach",baseline)
            self.git("checkout",production,"--",gate.HORIZONTAL_PREFIX)
            self.write(path,"tampered")
            bad=self.save("tamper")
            with self.assertRaises(ValueError): gate.verify_pr(self.repo,baseline,bad)

    def test_horizontal_production_rejects_bad_approval_and_stale_base(self):
        source,landed,baseline,production,record=self.horizontal_candidate()
        self.git("checkout","-q","--detach",baseline)
        self.git("checkout",production,"--",gate.HORIZONTAL_PREFIX)
        record["approval"]["manifestDigest"]="invalid"
        self.write(gate.HORIZONTAL_MANIFEST,json.dumps(record))
        bad=self.save("unauthorized manifest")
        with self.assertRaisesRegex(ValueError,"manifestDigest mismatch"):
            gate.verify_pr(self.repo,baseline,bad)
        with self.assertRaises(ValueError):gate.verify_pr(self.repo,landed,production)

    def wide_production_candidate(self):
        narrow_source, _, _, narrow_production, narrow_record = self.horizontal_candidate()
        self.git("checkout", "-q", "--detach", narrow_source)
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.1.1","runtimeVersion":"0.8.6-alpha"}')
        for path in gate.WIDE_PREVIEW_FILES:
            self.write(path, "accepted wide: " + path)
        source = self.save("wide accepted source")
        self.git("checkout", "-q", "--detach", narrow_production)
        m = gate.console_manifest(self.repo, source, narrow_production)
        for path, item in m["files"].items():
            self.write(gate.CONSOLE_PREFIX + path, gate.blob(self.repo, item))
        self.write(gate.CONSOLE_MANIFEST, json.dumps(m))
        staging = self.save("wide accepted staging")
        self.write("scripts/engineering.txt", "updated verifier only")
        base = self.save("wide publication baseline")
        manifest = gate.wide_production_manifest(self.repo, source, base, staging)
        approval = {"schemaVersion": 1, "version": manifest["version"], "sourceCommit": source,
                    "stagingCommit": staging, "previousProductionCommit": base,
                    "manifestDigest": gate.digest(manifest), "status": "approved",
                    "approvedBy": "fixture", "approvedAt": "2026-12-28T00:00:00Z",
                    "gates": {g: "pass" for g in ("G1", "G2", "G3", "G4")}, "evidence": ["synthetic fixture"]}
        record = {**manifest, "approval": approval}
        for path, item in manifest["files"].items():
            self.write(gate.HORIZONTAL_PREFIX + path, gate.blob(self.repo, item))
        self.write(gate.WIDE_PRODUCTION_MANIFEST, json.dumps(record))
        candidate = self.save("wide production candidate")
        return source, staging, base, candidate, record, narrow_record

    def test_wide_production_reuses_exact_shared_and_preserves_720(self):
        source, staging, base, candidate, record, narrow_record = self.wide_production_candidate()
        self.assertEqual(gate.verify_pr(self.repo, base, candidate)["kind"], "production")
        self.assertEqual(set(record["files"]), gate.WIDE_PREVIEW_FILES)
        self.assertEqual(gate.WIDE_PRODUCTION_PATHS, {p for p in gate.tree(self.repo, candidate)
            if gate.tree(self.repo, base).get(p) != gate.tree(self.repo, candidate).get(p)})
        c = gate.tree(self.repo, candidate)
        self.assertEqual(gate.json_file(self.repo, c, gate.HORIZONTAL_MANIFEST), narrow_record)
        self.assertEqual(gate.horizontal_actual(c), narrow_record["files"])
        gate.require_horizontal_dependency(self.repo, gate.tree(self.repo, source), c)
        self.assertTrue(gate.WIDE_PREVIEW_FILES.isdisjoint(gate.director_manifest(self.repo, source, candidate)["files"]))

    def test_wide_production_rejects_protected_changes_and_tampering(self):
        source, staging, base, candidate, record, _ = self.wide_production_candidate()
        for path in (gate.HORIZONTAL_PREFIX + gate.WIDE_PREVIEW_PREFIX + "index.html",
                     gate.HORIZONTAL_PREFIX + gate.WIDE_PREVIEW_PREFIX + "unexpected.html",
                     gate.HORIZONTAL_PREFIX + gate.PREVIEW_PREFIX + "index.html",
                     gate.HORIZONTAL_PREFIX + "config/atmosphere.json", gate.HORIZONTAL_MANIFEST,
                     "staging/index.html", "console/dashboard/director-registry.enc.json", "scripts/engineering.txt"):
            self.git("checkout", "-q", "--detach", base)
            self.git("checkout", candidate, "--", gate.HORIZONTAL_PREFIX)
            self.write(path, "tampered")
            bad = self.save("tampered wide promotion")
            with self.subTest(path=path), self.assertRaises((ValueError, KeyError)):
                gate.verify_pr(self.repo, base, bad)

    def test_wide_production_rejects_missing_profile_bad_approval_and_stale_base(self):
        source, staging, base, candidate, record, _ = self.wide_production_candidate()
        self.git("checkout", "-q", "--detach", base)
        self.git("checkout", candidate, "--", gate.HORIZONTAL_PREFIX)
        (self.repo / (gate.HORIZONTAL_PREFIX + gate.WIDE_PREVIEW_PREFIX + "layout.css")).unlink()
        bad = self.save("incomplete wide profile")
        with self.assertRaisesRegex(ValueError, "incomplete 1344x448"):
            gate.verify_pr(self.repo, base, bad)
        self.git("checkout", "-q", "--detach", base)
        self.git("checkout", candidate, "--", gate.HORIZONTAL_PREFIX)
        record["approval"]["manifestDigest"] = "invalid"
        self.write(gate.WIDE_PRODUCTION_MANIFEST, json.dumps(record))
        bad = self.save("wide approval mismatch")
        with self.assertRaisesRegex(ValueError, "manifestDigest mismatch"):
            gate.verify_pr(self.repo, base, bad)
        with self.assertRaises(ValueError): gate.verify_pr(self.repo, staging, candidate)

    def test_wide_release_locks_shared_runtime_for_later_promotion(self):
        source, _, _, candidate, _, _ = self.wide_production_candidate()
        files = gate.tree(self.repo, candidate)
        changed = dict(files)
        path = gate.HORIZONTAL_PREFIX + "config/atmosphere.json"
        changed[path] = files[gate.HORIZONTAL_PREFIX + gate.WIDE_PREVIEW_PREFIX + "index.html"]
        with self.assertRaisesRegex(ValueError, "wide production shared runtime"):
            gate.require_wide_dependency(self.repo, changed)
        changed = dict(files)
        changed.pop(gate.HORIZONTAL_PREFIX + gate.WIDE_PREVIEW_PREFIX + "profile.js")
        with self.assertRaisesRegex(ValueError, "incomplete 1344x448"):
            gate.require_horizontal_dependency(self.repo, gate.tree(self.repo, source), changed)

    def test_wide_console_host_requires_approved_production_and_staging_only(self):
        source, _, before, wide_production, _, _ = self.wide_production_candidate()
        self.git("checkout", "-q", "--detach", source)
        self.write(gate.CONSOLE_STAGE_HOST, "wide console-only native host")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.2.0-rc.1","runtimeVersion":"0.8.6-alpha"}')
        console_source = self.save("wide console source")
        f = gate.tree(self.repo, console_source)
        self.assertNotIn(gate.CONSOLE_STAGE_HOST, gate.scope(f, True))
        self.assertNotIn(gate.CONSOLE_STAGE_HOST, gate.scope(f, True, preview=True))
        self.assertIn(gate.CONSOLE_STAGE_HOST, gate.scope(f, True, preview=True, wide_preview=True))
        self.assertNotIn(gate.CONSOLE_STAGE_HOST, gate.director_manifest(self.repo, console_source, wide_production)["files"])
        for base, approved in ((before, False), (wide_production, True)):
            self.git("checkout", "-q", "--detach", base)
            m = gate.console_manifest(self.repo, console_source, base)
            for path,item in m["files"].items(): self.write(gate.CONSOLE_PREFIX+path,gate.blob(self.repo,item))
            self.write(gate.CONSOLE_MANIFEST,json.dumps(m))
            candidate = self.save("wide console candidate")
            if approved:
                self.assertEqual(gate.verify_pr(self.repo,base,candidate)["kind"],"staging")
            else:
                with self.assertRaisesRegex(ValueError,"requires approved production"):
                    gate.verify_pr(self.repo,base,candidate)

    def test_stable_wide_director_pins_published_staging_and_prod(self):
        source, _, _, production, _, _ = self.wide_production_candidate()
        self.git("checkout", "-q", "--detach", source)
        self.write(gate.CONSOLE_STAGE_HOST, "accepted native host")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.2.0-rc.1","runtimeVersion":"0.8.6-alpha"}')
        rc = self.save("wide console RC source")
        self.git("checkout", "-q", "--detach", production)
        stage_record = gate.console_manifest(self.repo, rc, production)
        for path,item in stage_record["files"].items(): self.write(gate.CONSOLE_PREFIX+path,gate.blob(self.repo,item))
        self.write(gate.CONSOLE_MANIFEST,json.dumps(stage_record))
        staging = self.save("published accepted wide console")
        self.git("checkout", "-q", "--detach", rc)
        self.write(gate.DIRECTOR_METADATA, '{"schemaVersion":1,"version":"1.2.0","runtimeVersion":"0.8.6-alpha"}')
        stable = self.save("wide stable director source")
        m = gate.director_manifest(self.repo, stable, staging)
        self.assertTrue(gate.WIDE_PREVIEW_FILES | {gate.CONSOLE_STAGE_HOST} <= m["files"].keys())
        self.assertEqual(m["files"][gate.DIRECTOR_REGISTRY],gate.tree(self.repo,rc)[gate.DIRECTOR_REGISTRY])
        with self.assertRaisesRegex(ValueError,"differs from published staging"):
            gate.director_manifest(self.repo, stable, production)
        self.write(gate.CONSOLE_STAGE_HOST, "unaccepted host")
        wrong = self.save("unaccepted director host")
        with self.assertRaisesRegex(ValueError,"differs from published staging"):
            gate.director_manifest(self.repo, wrong, staging)
        self.git("checkout", "-q", "--detach", staging)
        for path,item in m["files"].items(): self.write(gate.DIRECTOR_PREFIX+path,gate.blob(self.repo,item))
        self.write(gate.DIRECTOR_MANIFEST,json.dumps(m))
        candidate = self.save("wide director candidate")
        self.assertEqual(gate.verify_pr(self.repo,staging,candidate)["kind"],"director-console")

    def test_brand192_staging_trial_keeps_approved_production_and_rejects_other_changes(self):
        source, _, _, production, record, _ = self.wide_production_candidate()
        trial = gate.WIDE_PREVIEW_PREFIX + "index.html"
        self.git("checkout", "-q", "--detach", source)
        self.write(gate.CONSOLE_STAGE_HOST, "accepted host")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.2.1-rc.1","runtimeVersion":"0.8.6-alpha"}')
        self.write(trial, "192px brand trial")
        rc = self.save("brand192 trial source")
        self.write(gate.WIDE_PREVIEW_PREFIX + "logo-white.svg", "different logo")
        bad_logo = self.save("unapproved logo change")
        self.git("checkout", "-q", "--detach", rc)
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.2.0-rc.1","runtimeVersion":"0.8.6-alpha"}')
        bad_version = self.save("unapproved version")
        for src, allowed in ((rc,True),(bad_logo,False),(bad_version,False)):
            self.git("checkout", "-q", "--detach", production)
            m = gate.console_manifest(self.repo,src,production)
            for path,item in m["files"].items(): self.write(gate.CONSOLE_PREFIX+path,gate.blob(self.repo,item))
            self.write(gate.CONSOLE_MANIFEST,json.dumps(m))
            stage = self.save("brand trial candidate")
            if allowed:
                self.assertEqual(gate.verify_pr(self.repo,production,stage)["kind"],"staging")
                self.assertEqual(record["files"][trial],gate.tree(self.repo,stage)[gate.HORIZONTAL_PREFIX+trial])
            else:
                with self.assertRaisesRegex(ValueError,"outside approved brand-panel trial"):
                    gate.verify_pr(self.repo,production,stage)
        self.git("checkout", "-q", "--detach", rc)
        self.write(gate.DIRECTOR_METADATA, '{"schemaVersion":1,"version":"1.2.1","runtimeVersion":"0.8.6-alpha"}')
        stable = self.save("unapproved director before production")
        with self.assertRaisesRegex(ValueError,"differs from director profile"):
            gate.director_manifest(self.repo,stable,production)

    def test_exact_ny24_staging_trial_keeps_approved_production(self):
        old_source, _, _, production, _, _ = self.wide_production_candidate()
        self.git("checkout", "-q", "--detach", old_source)
        self.write(gate.CONSOLE_STAGE_HOST, "accepted native host")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.2.1-rc.2","runtimeVersion":"0.8.6-alpha"}')
        rc = self.save("previous accepted rc")
        def stage(src, base):
            self.git("checkout", "-q", "--detach", base)
            m = gate.console_manifest(self.repo, src, base)
            for path, item in m["files"].items():
                self.write(gate.CONSOLE_PREFIX + path, gate.blob(self.repo, item))
            self.write(gate.CONSOLE_MANIFEST, json.dumps(m))
            return self.save("staging trial")
        previous = stage(rc, production)
        self.assertEqual(gate.verify_pr(self.repo, production, previous)["kind"], "staging")
        self.git("checkout", "-q", "--detach", rc)
        self.write("config/atmosphere.json", '{"version":"0.13.1-alpha"}')
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.2.2-rc.1","runtimeVersion":"0.13.1-alpha"}')
        self.write("dashboard/index.html", "new year trial dashboard")
        trial = self.save("ny24 source")
        allowed = {p: e["sha"] for p,e in gate.tree(self.repo,trial).items()
                   if p in {"config/atmosphere.json","dashboard/index.html"}}
        self.write("dashboard/lab-native.js", "unapproved extra scope")
        bad = self.save("changed unapproved artifact")
        with patch.multiple(gate,NY24_BASE_SOURCE=rc,NY24_TRIAL_BLOBS=allowed):
            candidate = stage(trial, previous)
            self.assertEqual(gate.verify_pr(self.repo,previous,candidate)["kind"],"staging")
            with self.assertRaisesRegex(ValueError,"exact authorized asset blobs"):
                gate.verify_pr(self.repo,previous,stage(bad,previous))
            self.git("checkout","-q","--detach",previous)
            self.git("checkout",candidate,"--",gate.CONSOLE_PREFIX)
            self.write(gate.HORIZONTAL_PREFIX+"config/atmosphere.json","unauthorized Production")
            mixed=self.save("mixed scope")
            with self.assertRaisesRegex(ValueError,"outside isolated staging scope"):
                gate.verify_pr(self.repo,previous,mixed)
            with self.assertRaises(ValueError):
                gate.wide_production_manifest(self.repo,trial,candidate,candidate)
            with self.assertRaises(ValueError):
                gate.require_horizontal_dependency(self.repo,gate.tree(self.repo,trial),gate.tree(self.repo,candidate))
        with self.assertRaisesRegex(ValueError,"exact previous accepted Staging source"):
            gate.verify_pr(self.repo,previous,candidate)

    def test_ny24_joint_horizontal_production_requires_both_accepted_manifests(self):
        old_source, _, _, production, _, _ = self.wide_production_candidate()
        self.git("checkout","-q","--detach",old_source)
        self.write(gate.CONSOLE_STAGE_HOST,"accepted native host")
        self.write(gate.CONSOLE_METADATA,'{"schemaVersion":1,"version":"1.2.1-rc.2","runtimeVersion":"0.8.6-alpha"}')
        rc=self.save("previous accepted RC")
        def stage(src,base):
            self.git("checkout","-q","--detach",base)
            m=gate.console_manifest(self.repo,src,base)
            for p,e in m["files"].items():self.write(gate.CONSOLE_PREFIX+p,gate.blob(self.repo,e))
            self.write(gate.CONSOLE_MANIFEST,json.dumps(m))
            return self.save("stage")
        previous=stage(rc,production)
        self.git("checkout","-q","--detach",rc)
        self.write("config/atmosphere.json",'{"version":"0.13.1-alpha"}')
        self.write(gate.CONSOLE_METADATA,'{"schemaVersion":1,"version":"1.2.2-rc.1","runtimeVersion":"0.13.1-alpha"}')
        trial=self.save("24h source")
        allowed={"config/atmosphere.json":gate.tree(self.repo,trial)["config/atmosphere.json"]["sha"]}
        with patch.multiple(gate,NY24_BASE_SOURCE=rc,NY24_TRIAL_BLOBS=allowed):
            staged=stage(trial,previous)
            old=gate.tree(self.repo,staged)
            with patch.multiple(gate,NY24_ACCEPTED_SOURCE=trial,NY24_ACCEPTED_STAGE=staged,
                                NY24_HORIZONTAL_BASE_BLOB=old[gate.HORIZONTAL_MANIFEST]["sha"],NY24_WIDE_BASE_BLOB=old[gate.WIDE_PRODUCTION_MANIFEST]["sha"]):
                h,w=gate.ny24_horizontal_manifests(self.repo,trial,staged,staged)
                for m,mp in ((h,gate.HORIZONTAL_MANIFEST),(w,gate.WIDE_PRODUCTION_MANIFEST)):
                    for path,e in m["files"].items():self.write(gate.HORIZONTAL_PREFIX+path,gate.blob(self.repo,e))
                    approval={ "schemaVersion":1,"version":m["version"],"sourceCommit":trial,"stagingCommit":staged,
                              "previousProductionCommit":staged,"manifestDigest":gate.digest(m),"status":"approved",
                              "approvedBy":"fixture","approvedAt":"2026-12-28T00:00:00Z",
                              "gates":{g:"pass" for g in ("G1","G2","G3","G4")},"evidence":["synthetic"] }
                    self.write(mp,json.dumps({**m,"approval":approval}))
                candidate=self.save("joint production")
                self.assertEqual(gate.verify_pr(self.repo,staged,candidate)["kind"],"production")
                gate.require_wide_dependency(self.repo,gate.tree(self.repo,candidate))
                self.git("checkout","-q","--detach",staged)
                self.git("checkout",candidate,"--",gate.HORIZONTAL_PREFIX)
                self.write("config/atmosphere.json","unapproved root")
                with self.assertRaisesRegex(ValueError,"protected paths"):
                    gate.verify_pr(self.repo,staged,self.save("protected change"))
                self.git("checkout","-q","--detach",staged)
                self.git("checkout",candidate,"--",gate.HORIZONTAL_PREFIX)
                self.git("checkout",staged,"--",gate.WIDE_PRODUCTION_MANIFEST)
                with self.assertRaises(ValueError):gate.verify_pr(self.repo,staged,self.save("unapproved single manifest"))

    def test_ny24_legacy_staging_production_preserves_old_root_and_rolls_back(self):
        self.git("checkout","-q","--detach",self.staging)
        self.write(gate.APPROVAL,'{"version":"0.9.2-alpha"}')
        old=self.save("old root baseline")
        oldfiles=gate.scope(gate.root(gate.tree(self.repo,old)))
        self.write("config/atmosphere.json",'{"version":"0.9.3-alpha"}')
        src=self.save("legacy patch source")
        blobs={"config/atmosphere.json":gate.tree(self.repo,src)["config/atmosphere.json"]["sha"]}
        with patch.multiple(gate,NY24_LEGACY_BASE_DIGEST=gate.digest(oldfiles),NY24_LEGACY_BLOBS=blobs):
            self.git("checkout","-q","--detach",old)
            m=gate.ny24_legacy_manifest(self.repo,src,old)
            for p,e in m["files"].items():self.write(gate.NY24_LEGACY_PREFIX+p,gate.blob(self.repo,e))
            self.write(gate.NY24_LEGACY_MANIFEST,json.dumps(m))
            stage=self.save("isolated legacy stage")
            self.assertEqual(gate.verify_pr(self.repo,old,stage)["kind"],"staging")
            self.write("config/atmosphere.json",gate.blob(self.repo,m["files"]["config/atmosphere.json"]))
            approval={"schemaVersion":1,"version":m["version"],"sourceCommit":src,"stagingCommit":stage,
                      "previousProductionCommit":stage,"manifestDigest":gate.digest(m),"status":"approved",
                      "approvedBy":"fixture","approvedAt":"2026-12-28T00:00:00Z",
                      "gates":{g:"pass" for g in ("G1","G2","G3","G4")},"evidence":["synthetic"]}
            self.write(gate.APPROVAL,json.dumps(approval))
            candidate=self.save("legacy production")
            self.assertEqual(gate.verify_pr(self.repo,stage,candidate)["kind"],"production")
            self.assertEqual(gate.rollback_target(self.repo,candidate,gate.tree(self.repo,candidate)),stage)
            self.git("checkout","-q","--detach",stage)
            self.git("checkout",candidate,"--","config/atmosphere.json",gate.APPROVAL)
            self.write("assets/new.webp","unapproved")
            with self.assertRaisesRegex(ValueError,"protected paths"):
                gate.verify_pr(self.repo,stage,self.save("invalid additional change"))

    def test_console_scope_is_explicit_and_narrow(self):
        files = gate.tree(self.repo, self.source)
        item = files["config/atmosphere.json"]
        files["dashboard/index.html"] = item
        files["dashboard/lab-native.js"] = item
        files["dashboard/private.json"] = item
        self.assertNotIn("dashboard/index.html", gate.scope(files))
        self.assertIn("dashboard/index.html", gate.scope(files, True))
        self.assertIn("dashboard/lab-native.js", gate.scope(files, True))
        self.assertNotIn("dashboard/private.json", gate.scope(files, True))

    def console_candidate(self, extra=None, tamper=False):
        self.git("checkout", "-q", "--detach", self.source)
        self.write("dashboard/index.html", "console")
        self.write("dashboard/lab-native.js", "lab")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"0.14.0-alpha","runtimeVersion":"0.8.6-alpha"}')
        self.write("dashboard/private.json", "must not publish")
        source = self.save("console source")
        self.git("checkout", "-q", "--detach", self.staging)
        artifact = Path(self.temp.name) / "console"
        m = gate.prepare(self.repo, source, self.staging, artifact, isolated_console=True)
        for path in artifact.rglob("*"):
            if path.is_file():
                self.write(str(path.relative_to(artifact)), path.read_bytes())
        if extra:
            self.write(extra, "unexpected modification")
        if tamper:
            self.write(gate.CONSOLE_PREFIX + "dashboard/index.html", "wrong")
        return source, self.save("console candidate"), m

    def test_director_exact_scope_and_disable(self):
        self.git("checkout", "-q", "--detach", self.source)
        self.write("dashboard/index.html", "console")
        self.write("dashboard/lab-native.js", "lab")
        self.write(gate.DIRECTOR_METADATA, '{"schemaVersion":1,"version":"1.0.0","runtimeVersion":"0.8.6-alpha"}')
        self.write(gate.DIRECTOR_REGISTRY, json.dumps({"schemaVersion":1,"algorithm":"AES-256-GCM","iv":"A"*16,"ciphertext":"B"*64}))
        self.write("dashboard/private.json", "do not publish")
        source = self.save("director source")
        self.git("checkout", "-q", "--detach", self.staging)
        m = gate.director_manifest(self.repo, source, self.staging)
        self.assertNotIn("dashboard/private.json", m["files"])
        for path, item in m["files"].items():
            self.write(gate.DIRECTOR_PREFIX + path, gate.blob(self.repo, item))
        self.write(gate.DIRECTOR_MANIFEST, json.dumps(m))
        candidate = self.save("director candidate")
        self.assertEqual(gate.verify_pr(self.repo, self.staging, candidate)["kind"], "director-console")
        self.git("checkout", "-q", "--detach", self.staging)
        self.git("checkout", candidate, "--", gate.DIRECTOR_PREFIX)
        self.write("staging/index.html", "forbidden")
        bad = self.save("director with staging change")
        with self.assertRaises(ValueError): gate.verify_pr(self.repo, self.staging, bad)
        self.git("checkout", "-q", "--detach", candidate)
        self.git("rm", "-r", gate.DIRECTOR_PREFIX)
        self.write(gate.DIRECTOR_MANIFEST, json.dumps({"schemaVersion":1,"version":"1.0.0","environment":"director-console-disabled","sourceCommit":source,"publicationBaseline":candidate}))
        disabled = self.save("disable")
        self.assertEqual(gate.verify_pr(self.repo, candidate, disabled)["kind"], "director-console")

    def test_director_stable_upgrade_preserves_registry_and_rejects_rc(self):
        self.git("checkout", "-q", "--detach", self.source)
        self.write("dashboard/index.html", "console")
        self.write("dashboard/lab-native.js", "lab")
        encrypted = {"schemaVersion":1,"algorithm":"AES-256-GCM","iv":"A"*16,"ciphertext":"B"*64}
        self.write(gate.DIRECTOR_REGISTRY, json.dumps(encrypted))
        def source(version, runtime="0.8.6-alpha"):
            self.write(gate.DIRECTOR_METADATA, json.dumps({"schemaVersion":1,"version":version,"runtimeVersion":runtime}))
            return self.save("director metadata " + version)
        initial = source("1.0.0")
        self.git("checkout", "-q", "--detach", self.staging)
        def publish(src, base):
            m = gate.director_manifest(self.repo, src, base)
            for path, item in m["files"].items():
                self.write(gate.DIRECTOR_PREFIX + path, gate.blob(self.repo, item))
            self.write(gate.DIRECTOR_MANIFEST, json.dumps(m))
            candidate = self.save("director release " + m["version"])
            self.assertEqual(gate.verify_pr(self.repo, base, candidate)["version"], m["version"])
            return candidate
        previous = publish(initial, self.staging)
        self.git("checkout", "-q", "--detach", initial)
        stable = source("1.0.2")
        rc = source("1.0.3-rc.1")
        wrong_runtime = source("1.0.3", "0.0.0")
        self.write(gate.DIRECTOR_REGISTRY, json.dumps({**encrypted,"ciphertext":"C"*64}))
        different_registry = source("1.0.4")
        for invalid in (rc, wrong_runtime, different_registry):
            with self.assertRaises(ValueError):
                gate.director_manifest(self.repo, invalid, previous)
        self.git("checkout", "-q", "--detach", previous)
        current = publish(stable, previous)
        self.git("checkout", "-q", "--detach", current)
        publish(initial, current)  # safe rollback retains registry

    def test_isolated_console_exact_source_and_scope(self):
        source, candidate, m = self.console_candidate()
        self.assertEqual(gate.verify_console_staging(self.repo, source, self.staging, candidate), m)
        self.assertEqual(gate.verify_pr(self.repo, self.staging, candidate)["kind"], "staging")
        self.assertNotIn("dashboard/private.json", m["files"])
        self.assertEqual(m["version"], "0.14.0-alpha")
        self.assertEqual(m["runtimeVersion"], "0.8.6-alpha")

    def test_isolated_console_rollback_uses_fresh_baseline(self):
        previous, published, old_manifest = self.console_candidate()
        self.git("checkout", "-q", "--detach", previous)
        self.write("dashboard/index.html", "candidate rc")
        self.write(gate.CONSOLE_METADATA, '{"schemaVersion":1,"version":"1.0.0-rc.1","runtimeVersion":"0.8.6-alpha"}')
        rc = self.save("rc source")
        def publish(source, base, label):
            self.git("checkout", "-q", "--detach", base)
            out = Path(self.temp.name) / label
            m = gate.prepare(self.repo, source, base, out, isolated_console=True)
            for path in out.rglob("*"):
                if path.is_file():
                    self.write(str(path.relative_to(out)), path.read_bytes())
            head = self.save(label)
            self.assertEqual(gate.verify_pr(self.repo, base, head)["sourceCommit"], source)
            return head, m
        current, _ = publish(rc, published, "rc")
        restored, rollback = publish(previous, current, "rollback")
        self.assertEqual(rollback["files"], old_manifest["files"])
        self.assertEqual(rollback["publicationBaseline"], current)
        self.assertEqual(gate.root(gate.tree(self.repo, restored)), gate.root(gate.tree(self.repo, current)))
        self.assertNotEqual(rollback, old_manifest)

    def test_isolated_console_cannot_touch_existing_staging(self):
        source, candidate, _ = self.console_candidate("staging/widgets/448x1344/atmosphere/index.html")
        with self.assertRaises(ValueError):
            gate.verify_pr(self.repo, self.staging, candidate)

    def test_isolated_console_cannot_touch_production(self):
        source, candidate, _ = self.console_candidate("widgets/448x1344/atmosphere/index.html")
        with self.assertRaises(ValueError):
            gate.verify_pr(self.repo, self.staging, candidate)

    def test_isolated_console_rejects_tampering(self):
        source, candidate, _ = self.console_candidate(tamper=True)
        with self.assertRaises(ValueError):
            gate.verify_pr(self.repo, self.staging, candidate)

    def test_isolated_console_rejects_unscoped_file(self):
        source, candidate, _ = self.console_candidate(gate.CONSOLE_PREFIX + "dashboard/private.json")
        with self.assertRaises(ValueError):
            gate.verify_pr(self.repo, self.staging, candidate)

    def test_staging_and_exact_promotion_pass(self):
        self.assertEqual(gate.verify_staging(self.repo, self.source, self.baseline, self.staging), self.m)
        candidate = self.promotion()
        self.assertEqual(gate.verify_production(self.repo, self.source, self.baseline, self.staging, candidate), self.m)
    def test_stage_root_change_blocked(self):
        self.git("checkout", "-q", "--detach", self.staging)
        self.write("widgets/480x1200/clock/index.html", "damage")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "bad staging")
        with self.assertRaisesRegex(ValueError, "production/root"):
            gate.verify_staging(self.repo, self.source, self.baseline, self.git("rev-parse", "HEAD"))
    def test_stage_wrong_bytes_blocked(self):
        self.write("staging/widgets/448x1344/atmosphere/index.html", "untested")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "bad staging")
        with self.assertRaisesRegex(ValueError, "runtime differs"):
            gate.verify_staging(self.repo, self.source, self.baseline, self.git("rev-parse", "HEAD"))
    def test_unapproved_production_blocked(self):
        candidate = self.promotion(False)
        with self.assertRaisesRegex(ValueError, "missing release/approval.json"):
            gate.verify_production(self.repo, self.source, self.baseline, self.staging, candidate)
    def test_mutated_production_blocked(self):
        self.promotion()
        self.write("widgets/448x1344/atmosphere/index.html", "not staged")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "bad production")
        with self.assertRaisesRegex(ValueError, "differ from tested"):
            gate.verify_production(self.repo, self.source, self.baseline, self.staging, self.git("rev-parse", "HEAD"))
    def test_out_of_scope_deletion_blocked(self):
        self.promotion()
        (self.repo / "widgets/480x1200/clock/index.html").unlink()
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "bad production")
        with self.assertRaisesRegex(ValueError, "non-scope"):
            gate.verify_production(self.repo, self.source, self.baseline, self.staging, self.git("rev-parse", "HEAD"))
    def test_approval_wrong_manifest_blocked(self):
        self.promotion()
        a = json.loads((self.repo / gate.APPROVAL).read_text())
        a["manifestDigest"] = "incorrect"
        self.write(gate.APPROVAL, json.dumps(a))
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "wrong evidence")
        with self.assertRaisesRegex(ValueError, "manifestDigest mismatch"):
            gate.verify_production(self.repo, self.source, self.baseline, self.staging, self.git("rev-parse", "HEAD"))

    def test_pr_classifies_staging_and_production(self):
        s = gate.verify_pr(self.repo, self.baseline, self.staging)
        self.assertEqual(s["kind"], "staging")
        self.assertEqual(s["sourceCommit"], self.source)
        c = self.promotion()
        p = gate.verify_pr(self.repo, self.staging, c)
        self.assertEqual(p["kind"], "production")
        self.assertEqual(p["manifestDigest"], s["manifestDigest"])
        self.assertEqual(p["prHeadCommit"], c)

    def test_pr_stale_or_multiple_commits_blocked(self):
        c = self.promotion()
        with self.assertRaisesRegex(ValueError, "current Pages base"):
            gate.verify_pr(self.repo, self.baseline, c)

    def test_pr_mixed_staging_and_root_changes_blocked(self):
        self.promotion()
        self.write("staging/widgets/448x1344/atmosphere/index.html", "mixed")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "mixed publication")
        with self.assertRaisesRegex(ValueError, "non-scope"):
            gate.verify_pr(self.repo, self.staging, self.git("rev-parse", "HEAD"))

    def test_pr_no_approval_blocked(self):
        with self.assertRaisesRegex(ValueError, "missing release/approval.json"):
            gate.verify_pr(self.repo, self.staging, self.promotion(False))

    def test_pr_invalid_manifest_blocked(self):
        self.write(gate.MANIFEST, "[]")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "invalid manifest")
        with self.assertRaisesRegex(ValueError, "invalid JSON object"):
            gate.verify_pr(self.repo, self.baseline, self.git("rev-parse", "HEAD"))

    def test_pr_empty_commit_blocked(self):
        self.git("commit", "--allow-empty", "-qm", "empty")
        with self.assertRaisesRegex(ValueError, "empty publication PR"):
            gate.verify_pr(self.repo, self.staging, self.git("rev-parse", "HEAD"))

    def test_pr_staging_squash_sha_changes_only_identity(self):
        # GitHub squash generates a new SHA. Subsequent approval must bind to
        # the actual landed staging commit, not the old PR head.
        self.git("commit", "--amend", "-qm", "landed squash")
        landed = self.git("rev-parse", "HEAD")
        self.assertNotEqual(landed, self.staging)
        self.assertEqual(gate.verify_pr(self.repo, self.baseline, landed)["manifestDigest"], gate.digest(self.m))
        self.staging = landed
        c = self.promotion()
        self.assertEqual(gate.verify_pr(self.repo, landed, c)["kind"], "production")

    def rollback(self, base, target=None, record=True):
        target = target or self.baseline
        old = gate.scope(gate.root(gate.tree(self.repo, target)))
        for path in gate.scope(gate.root(gate.tree(self.repo, base))):
            if path not in old:
                (self.repo / path).unlink()
        for path, item in old.items():
            self.write(path, gate.blob(self.repo, item))
        if record:
            self.write(gate.ROLLBACK, json.dumps({
                "schemaVersion": 1, "status": "approved", "fromCommit": base,
                "restoreCommit": target, "approvedBy": "fixture-operator",
                "approvedAt": "2026-12-18T00:00:00Z", "reason": "synthetic regression",
                "evidence": ["test fixture only"]}))
        return self.save("rollback")

    def test_pr_rollback_exact_baseline(self):
        base = self.promotion()
        candidate = self.rollback(base)
        result = gate.verify_pr(self.repo, base, candidate)
        self.assertEqual(result["kind"], "rollback")
        self.assertEqual(result["restoreCommit"], self.baseline)
        self.assertEqual(gate.stage_subset(gate.tree(self.repo, base)), gate.stage_subset(gate.tree(self.repo, candidate)))

    def test_rollback_after_next_staging_preserves_it(self):
        base = self.promotion()
        # New unapproved staging may coexist with the last production approval.
        self.write("staging/release.json", '{"new":"candidate"}')
        self.write("staging/widgets/448x1344/atmosphere/index.html", "future")
        base = self.save("next staging")
        self.assertEqual(gate.verify_pr(self.repo, base, self.rollback(base))["kind"], "rollback")

    def test_rollback_unapproved_target_blocked(self):
        base = self.promotion()
        with self.assertRaisesRegex(ValueError, "approved previous baseline"):
            gate.verify_pr(self.repo, base, self.rollback(base, self.source))

    def test_rollback_mixed_staging_blocked(self):
        base = self.promotion()
        self.rollback(base)
        self.write("staging/index.html", "modified")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "mixed rollback")
        with self.assertRaisesRegex(ValueError, "non-scope"):
            gate.verify_pr(self.repo, base, self.git("rev-parse", "HEAD"))

    def test_rollback_modified_bytes_blocked(self):
        base = self.promotion()
        self.rollback(base)
        self.write("assets/old.webp", "not the old asset")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "modified rollback")
        with self.assertRaisesRegex(ValueError, "differs from previous baseline"):
            gate.verify_pr(self.repo, base, self.git("rev-parse", "HEAD"))

    def test_rollback_without_record_blocked(self):
        base = self.promotion()
        with self.assertRaises(ValueError):
            gate.verify_pr(self.repo, base, self.rollback(base, record=False))

    def test_rollback_repeated_or_stale_approval_blocked(self):
        base = self.promotion()
        landed = self.rollback(base)
        record = json.loads((self.repo / gate.ROLLBACK).read_text())
        record["fromCommit"] = landed
        self.write(gate.ROLLBACK, json.dumps(record))
        candidate = self.save("repeat rollback")
        with self.assertRaisesRegex(ValueError, "does not match its approval"):
            gate.verify_pr(self.repo, landed, candidate)

    def test_legacy_trial_rollback_only_exact_snapshot(self):
        # Historical trial predates the approval schema. Test the pinned
        # exception without replacing actual repository constants.
        from unittest.mock import patch
        base = self.promotion(False)
        candidate = self.rollback(base)
        with patch.object(gate, "LEGACY_TRIAL", base), patch.object(gate, "LEGACY_BASELINE", self.baseline):
            self.assertEqual(gate.verify_pr(self.repo, base, candidate)["restoreCommit"], self.baseline)

    def test_rollback_rejects_legacy_runtime_altered_after_trial(self):
        from unittest.mock import patch
        legacy = self.promotion(False)
        self.write("assets/new.webp", "unknown production")
        base = self.save("unapproved runtime")
        candidate = self.rollback(base)
        with patch.object(gate, "LEGACY_TRIAL", legacy), patch.object(gate, "LEGACY_BASELINE", self.baseline):
            with self.assertRaisesRegex(ValueError, "unknown legacy production runtime"):
                gate.verify_pr(self.repo, base, candidate)

    def test_retirement_accepts_only_tested_navigation_and_retired_formats(self):
        self.write("widgets/384x1152/diagnostics/index.html", "obsolete")
        base = self.save("baseline with both formats")
        for prefix in gate.RETIRED_FORMAT_PATHS:
            for path in (self.repo / prefix).rglob("*"):
                if path.is_file():
                    path.unlink()
        for path in gate.RETIREMENT_NAVIGATION:
            self.write(path, "updated navigation")
        source = self.save("tested cleanup")
        self.git("checkout", "-q", "--detach", base)
        self.git("read-tree", "--reset", "-u", source)
        self.write(gate.RETIREMENT_RECORD, json.dumps({"sourceCommit": source}))
        candidate = self.save("retirement candidate")
        self.assertEqual(gate.verify_pr(self.repo, base, candidate)["sourceCommit"], source)
        self.write("widgets/448x1344/atmosphere/index.html", "unexpected runtime")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "invalid retirement")
        with self.assertRaisesRegex(ValueError, "unrelated files"):
            gate.verify_pr(self.repo, base, self.git("rev-parse", "HEAD"))

    def test_staging_includes_new_atmosphere_format_and_excludes_retired_clock(self):
        self.git("checkout", "-q", "--detach", self.source)
        entries = [f"widgets/480x{height}/atmosphere/index.html" for height in (1200, 1440)]
        for entry in entries:
            self.write(entry, "480 atmosphere")
        source = self.save("additional Atmosphere formats")
        manifest = gate.manifest(self.repo, source, self.baseline)
        for entry in entries:
            self.assertIn(entry, manifest["files"])
        self.assertNotIn("widgets/480x1200/clock/index.html", manifest["files"])
        self.git("checkout", "-q", "--detach", self.baseline)
        for path, item in manifest["files"].items():
            self.write("staging/" + path, gate.blob(self.repo, item))
        self.write(gate.MANIFEST, json.dumps(manifest))
        staged = self.save("staging all formats")
        self.assertEqual(gate.verify_staging(self.repo, source, self.baseline, staged), manifest)
        for entry in entries:
            self.assertNotIn(entry, gate.root(gate.tree(self.repo, staged)))

    def test_incomplete_console_is_blocked(self):
        self.git("checkout", "-q", "--detach", self.source)
        self.write("dashboard/index.html", "console")
        partial = self.save("partial console")
        with self.assertRaisesRegex(ValueError, "incomplete console source"):
            gate.manifest(self.repo, partial, self.baseline, True)

    def test_console_staging_preserves_root_and_rejects_extra_files(self):
        self.git("checkout", "-q", "--detach", self.source)
        self.write("dashboard/index.html", "console")
        self.write("dashboard/lab-native.js", "runtime")
        source = self.save("console source")
        manifest = gate.manifest(self.repo, source, self.baseline, True)
        self.git("checkout", "-q", "--detach", self.baseline)
        for path, item in manifest["files"].items():
            self.write("staging/" + path, gate.blob(self.repo, item))
        self.write(gate.MANIFEST, json.dumps(manifest))
        staged = self.save("console staging")
        self.assertEqual(gate.verify_staging(self.repo, source, self.baseline, staged), manifest)
        self.write("staging/dashboard/private.json", "unexpected")
        self.git("add", "-A")
        self.git("commit", "--amend", "-qm", "unexpected console file")
        with self.assertRaisesRegex(ValueError, "unscoped files"):
            gate.verify_staging(self.repo, source, self.baseline, self.git("rev-parse", "HEAD"))

if __name__ == "__main__":
    unittest.main(verbosity=2)
