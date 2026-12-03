"""Checks the two things that would hurt most if they broke: the Backstore lock and saved content.
Run from this folder: python -m unittest test_app"""

import os
import tempfile
import unittest

os.environ["DATA_DIR"] = tempfile.mkdtemp()
os.environ["GROQ_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402

import app  # noqa: E402

client = TestClient(app.app)


class BackstoreLock(unittest.TestCase):
    def test_owner_pages_refuse_strangers(self):
        for method, path in [("get", "/cars/api/admin/bookings"), ("put", "/cars/api/admin/content"),
                             ("post", "/cars/api/admin/upload"), ("delete", "/cars/api/admin/bookings/x")]:
            for cookie in ({}, {app.COOKIE: "made-up"}):
                client.cookies.clear()
                client.cookies.update(cookie)
                answer = client.request(method, path, headers={"X-Backstore": "1"})
                self.assertEqual(answer.status_code, 401, f"{method} {path} with {cookie}")

    def test_changes_need_the_backstore_header(self):
        token = "test-token"
        app.sessions[app.hashlib.sha256(token.encode()).hexdigest()] = app.time.time() + 60
        client.cookies.clear()
        client.cookies.set(app.COOKIE, token)
        self.assertEqual(client.get("/cars/api/admin/check").status_code, 200)
        self.assertEqual(client.delete("/cars/api/admin/bookings/x").status_code, 403)


class SavedContent(unittest.TestCase):
    def test_old_edits_give_way_to_new_built_in_content(self):
        app.write("content.json", {**app.CONTENT, "tabs": ["Edited"], "version": "older"})
        self.assertEqual(client.get("/cars/api/content").json()["tabs"], app.CONTENT["tabs"])
        app.write("content.json", {**app.CONTENT, "tabs": ["Edited"], "version": app.SEED_VERSION})
        self.assertEqual(client.get("/cars/api/content").json()["tabs"], ["Edited"])


if __name__ == "__main__":
    unittest.main()
