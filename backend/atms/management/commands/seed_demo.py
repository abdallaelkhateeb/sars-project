import random
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from accounts.models import Admin
from atms.models import ATM, HeartbeatLog, Service
from notifications.models import Notification

SERVICES = [
    ("svc_withdrawal", "WITHDRAWAL"),
    ("svc_deposit", "DEPOSIT"),
    ("svc_fx", "CURRENCY_EXCHANGE"),
    ("svc_check", "CHECK_DEPOSIT"),
]
W, D, FX, C = "WITHDRAWAL", "DEPOSIT", "CURRENCY_EXCHANGE", "CHECK_DEPOSIT"

# id, branch, lat, lng, status, cash_status, balance, services
ATMS = [
    ("ATM-001", "فرع المهندسين", 30.0561, 31.2000, "ONLINE", "AVAILABLE", 5000, [W, D, FX]),
    ("ATM-002", "فرع الزمالك", 30.0626, 31.2197, "ONLINE", "LOW", 1500, [W]),
    ("ATM-003", "فرع المعادي", 29.9602, 31.2569, "OFFLINE", "EMPTY", 0, [W, D]),
    ("ATM-004", "فرع مدينة نصر", 30.0561, 31.3301, "ONLINE", "AVAILABLE", 180000, [W, D, FX, C]),
    ("ATM-005", "فرع مصر الجديدة", 30.0866, 31.3225, "MAINTENANCE", "AVAILABLE", 90000, [W]),
    ("ATM-006", "فرع الدقي", 30.0381, 31.2112, "ONLINE", "AVAILABLE", 120000, [W, D]),
    ("ATM-007", "فرع وسط البلد", 30.0444, 31.2357, "ONLINE", "AVAILABLE", 300000, [W, D, FX]),
    ("ATM-008", "فرع العجوزة", 30.0580, 31.2100, "ONLINE", "AVAILABLE", 60000, [W, C]),
]


class Command(BaseCommand):
    help = "Create demo services, ATMs, heartbeats, notifications and an admin user."

    def add_arguments(self, parser):
        parser.add_argument("--password", default="admin12345")

    def handle(self, *args, **opts):
        for sid, name in SERVICES:
            Service.objects.get_or_create(service_id=sid, defaults={"name": name})

        now = timezone.now()
        for atm_id, branch, lat, lng, st, cash, bal, svcs in ATMS:
            atm, _ = ATM.objects.update_or_create(
                atm_id=atm_id,
                defaults=dict(branch_name=branch, latitude=lat, longitude=lng, status=st,
                              cash_status=cash, current_cash_balance=bal, last_heartbeat_at=now),
            )
            atm.services.set(Service.objects.filter(name__in=svcs))
            if not atm.heartbeats.exists():
                for i in range(12):
                    log = HeartbeatLog.objects.create(
                        atm=atm,
                        status=st if i < 3 else random.choice(["ONLINE", "ONLINE", "ONLINE", st]),
                        cash_status=cash if i < 3 else "AVAILABLE",
                    )
                    HeartbeatLog.objects.filter(pk=log.pk).update(received_at=now - timedelta(minutes=5 * i))

        if not Notification.objects.exists():
            for i, (aid, svc, reason, st) in enumerate([
                ("ATM-003", W, "OFFLINE", "PENDING"),
                ("ATM-002", W, "INSUFFICIENT_CASH", "SENT"),
                ("ATM-005", W, "MAINTENANCE", "FAILED"),
                ("ATM-003", D, "OFFLINE", "SENT"),
            ]):
                n = Notification.objects.create(atm_id="ATM-004", requested_service=svc, reason=reason, status=st,
                                                failure_reason="GATEWAY_UNREACHABLE" if st == "FAILED" else "")
                Notification.objects.filter(pk=n.pk).update(created_at=now - timedelta(minutes=14 * (i + 1)))

        user, created = Admin.objects.get_or_create(username="admin", defaults={"role": Admin.SUPER_ADMIN, "is_staff": True, "is_superuser": True})
        user.role = Admin.SUPER_ADMIN
        user.set_password(opts["password"])
        user.save()
        self.stdout.write(self.style.SUCCESS(
            f"Seeded {len(ATMS)} ATMs. Admin login: admin / {opts['password']}"))
