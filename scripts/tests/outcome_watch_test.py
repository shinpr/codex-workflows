"""Exercise the watcher process boundary with a local Codex stand-in."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import unittest


WATCH = Path(__file__).resolve().parents[2] / ".agents/skills/recipe-outcome-watch/scripts/watch.py"
FAKE = '''#!/usr/bin/env python3
import json, os, pathlib, subprocess, sys, time
request = pathlib.Path("request.json")
first = not request.exists()
payload = json.load(sys.stdin)
if first:
    request.write_text(json.dumps(payload))
mode = os.environ["WATCH_TEST_MODE"]
if mode == "hang":
    child = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"])
    pathlib.Path("child.pid").write_text(str(child.pid))
    time.sleep(60)
elif mode == "error":
    sys.exit(7)
else:
    messages = {"clear": "", "unknown": "missing evidence",
                "drift": "first finding" if first else "later finding"}
    out = pathlib.Path(sys.argv[sys.argv.index("--output-last-message") + 1])
    out.write_text(json.dumps({"status": mode, "message": messages[mode]}))
'''


class WatchTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        executable = self.root / "codex"
        executable.write_text(FAKE)
        executable.chmod(0o755)
        (self.root / "design.md").write_text("Preserve the requested outcome.")

    def start(self, mode, *extra, interval=10, duration=.6, basis=("--source", "design.md")):
        process = subprocess.Popen(
            [sys.executable, str(WATCH), "--cwd", str(self.root), *basis,
             "--interval", str(interval), "--duration", str(duration), *extra],
            env={**os.environ, "PATH": str(self.root) + os.pathsep + os.environ["PATH"],
                 "WATCH_TEST_MODE": mode}, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.addCleanup(self.finish, process)
        return process

    def finish(self, process):
        if process.poll() is None:
            process.terminate()
            try:
                process.communicate(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.communicate()

    def stop(self, handle):
        stopped = subprocess.run([sys.executable, str(WATCH), "--stop", handle],
                                 capture_output=True, text=True, timeout=5)
        self.assertEqual(stopped.returncode, 0, stopped.stderr)

    def test_clear_is_silent_and_source_is_passed_as_path(self):
        process = self.start("clear")
        out, err = process.communicate(timeout=5)
        self.assertEqual(process.returncode, 0, err)
        started, *notifications, stopped = out.splitlines()
        self.assertIn("stop_handle=", started)
        self.assertEqual(notifications, [])
        self.assertIn("duration reached", stopped)
        request = json.loads((self.root / "request.json").read_text())
        self.assertEqual(request["governing_documents"], [str((self.root / "design.md").resolve())])

    def test_repeated_reviews_deliver_distinct_findings_until_deadline(self):
        purpose = "Preserve  spacing and 日本語."
        process = self.start("drift", interval=.05, duration=1, basis=("--purpose", purpose))
        out, err = process.communicate(timeout=5)
        self.assertEqual(process.returncode, 0, err)
        request = json.loads((self.root / "request.json").read_text())
        self.assertEqual(request["user_confirmed_purpose"], purpose)
        self.assertIn("first finding", out)
        self.assertIn("later finding", out)
        self.assertIn("duration reached", out)

    def test_failure_and_unknown_end_the_watch_with_a_reason(self):
        for mode, reason in (("error", r"\b7\b"), ("unknown", "missing evidence")):
            with self.subTest(mode=mode):
                process = self.start(mode, duration=60)
                _, err = process.communicate(timeout=5)
                self.assertEqual(process.returncode, 1)
                self.assertRegex(err, reason)

    def test_stop_deadline_and_timeout_clean_up_active_review(self):
        for reason in ("stop", "deadline", "timeout"):
            with self.subTest(reason=reason):
                pidfile = self.root / "child.pid"
                pidfile.unlink(missing_ok=True)
                extra = ["--review-timeout", ".3"] if reason == "timeout" else []
                process = self.start("hang", *extra, duration=.6 if reason == "deadline" else 60)
                handle = process.stdout.readline().split("stop_handle=", 1)[1].strip()
                until = time.monotonic() + 3
                while not pidfile.exists() and time.monotonic() < until:
                    time.sleep(.01)
                self.assertTrue(pidfile.exists())
                if reason == "stop":
                    self.stop(handle)

                out, err = process.communicate(timeout=5)
                self.assertEqual(process.returncode, 1 if reason == "timeout" else 0, err)
                self.assertFalse(Path(handle).parent.exists())
                if reason == "stop":
                    self.assertIn("requested", out)
                    self.stop(handle)  # A repeated request must be harmless.
                elif reason == "timeout":
                    self.assertIn("timed out", err)
                else:
                    self.assertIn("duration reached", out)

                # An unreaped zombie cannot run or spend tokens either.
                state = subprocess.run(["ps", "-o", "stat=", "-p", pidfile.read_text()],
                                       capture_output=True, text=True)
                self.assertIn(state.returncode, (0, 1), state.stderr)
                self.assertFalse(state.stderr)
                self.assertTrue(not state.stdout or state.stdout.strip().startswith("Z"), state.stdout)


if __name__ == "__main__":
    unittest.main()
