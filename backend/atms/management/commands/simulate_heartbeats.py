import random
import time

import requests
from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from atms.models import ATM


class Command(BaseCommand):
    help = "Send random heartbeats for every ATM so the dashboard visibly updates live."

    def add_arguments(self, parser):
        parser.add_argument("--url", default="http://localhost:8000/api/v1")
        parser.add_argument("--interval", type=float, default=4)

    def handle(self, *args, **opts):
        headers = {"X-API-Key": settings.ATM_API_KEY}
        self.stdout.write("Simulating heartbeats. Ctrl+C to stop.")
        while True:
            atm = random.choice(list(ATM.objects.all()))
            status = random.choices(["ONLINE", "OFFLINE", "MAINTENANCE"], [8, 1, 1])[0]
            cash = random.choices(["AVAILABLE", "LOW", "EMPTY"], [7, 2, 1])[0]
            balance = {"AVAILABLE": random.randint(60000, 300000), "LOW": random.randint(500, 4000), "EMPTY": 0}[cash]
            body = {
                "status": status, "cashStatus": cash, "cashBalance": balance,
                "services": atm.get_supported_services(), "latitude": atm.latitude,
                "longitude": atm.longitude, "timestamp": timezone.now().isoformat(),
            }
            r = requests.post(f"{opts['url']}/atms/{atm.atm_id}/heartbeat", json=body, headers=headers, timeout=5)
            self.stdout.write(f"{atm.atm_id} -> {status}/{cash} ({r.status_code})")
            time.sleep(opts["interval"])
