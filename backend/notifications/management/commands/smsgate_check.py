"""Test the SMSGate login without sending an SMS.
Run:  docker compose exec backend python manage.py smsgate_check
Prints the user, URL and the HTTP status (never the password)."""
import base64
import urllib.error
import urllib.request

from django.conf import settings
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Check SMSGATE_USERNAME / SMSGATE_PASSWORD against the gateway"

    def handle(self, *args, **opts):
        base = settings.SMSGATE_URL.rstrip("/")
        user, pw = settings.SMSGATE_USERNAME, settings.SMSGATE_PASSWORD
        self.stdout.write(f"URL:      {base}")
        self.stdout.write(f"User:     [{user}] (length {len(user)})")
        self.stdout.write(f"Password: length {len(pw)}, ends with space: {pw != pw.strip()}")
        if not (base and user and pw):
            self.stdout.write(self.style.ERROR("One of SMSGATE_URL / USERNAME / PASSWORD is empty in the container."))
            return
        if "sms-gate.app" in base:
            if "/3rdparty/" not in base:
                base += "/3rdparty/v1"
            url = base.split("/messages")[0] + "/device"
        else:
            url = base.split("/message")[0] + "/device"
        auth = base64.b64encode(f"{user}:{pw}".encode()).decode()
        req = urllib.request.Request(url, headers={"Authorization": f"Basic {auth}", "User-Agent": "SARS-Backend/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                self.stdout.write(self.style.SUCCESS(f"HTTP {r.status}: login OK"))
        except urllib.error.HTTPError as e:
            reason = (
                "wrong user/password for this server" if e.code == 401 else "rejected"
            )
            self.stdout.write(self.style.ERROR(f"HTTP {e.code}: {reason}"))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"Could not reach the server: {type(e).__name__}"))
