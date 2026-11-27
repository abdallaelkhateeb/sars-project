from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Admin


class LoginTests(TestCase):
    def setUp(self):
        Admin.objects.create_user("ops", password="pw12345!", role=Admin.ADMIN)
        self.c = APIClient()

    def test_login_ok_returns_user_and_tokens(self):
        r = self.c.post("/api/v1/auth/login", {"username": "ops", "password": "pw12345!"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["user"]["role"], "ADMIN")
        self.assertIn("access", r.json())

    def test_login_bad_password(self):
        r = self.c.post("/api/v1/auth/login", {"username": "ops", "password": "x"}, format="json")
        self.assertEqual(r.status_code, 401)

    def test_refresh_and_protected_list(self):
        t = self.c.post("/api/v1/auth/login", {"username": "ops", "password": "pw12345!"}, format="json").json()
        r = self.c.post("/api/v1/auth/refresh", {"refresh": t["refresh"]}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.c.get("/api/v1/atms").status_code, 401)
        r = self.c.get("/api/v1/atms", HTTP_AUTHORIZATION=f"Bearer {r.json()['access']}")
        self.assertEqual(r.status_code, 200)
