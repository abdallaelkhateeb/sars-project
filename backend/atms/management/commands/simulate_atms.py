import random
import time

from django.core.management.base import BaseCommand
from django.utils import timezone

from atms.models import ATM, HeartbeatLog

PROTECTED_ATMS = {f"ATM-{i:03d}" for i in range(1, 9)}

# مطابق تماماً لـ BASE_ATMS في seed_demo.py:
# atm_id: (status, cash_status, current_cash_balance)
FIXED_ATM_STATES = {
    "ATM-001": (ATM.ONLINE, ATM.AVAILABLE, 250000.0),
    "ATM-002": (ATM.ONLINE, ATM.LOW, 1500.0),
    "ATM-003": (ATM.OFFLINE, ATM.EMPTY, 0.0),
    "ATM-004": (ATM.ONLINE, ATM.AVAILABLE, 180000.0),
    "ATM-005": (ATM.MAINTENANCE, ATM.AVAILABLE, 90000.0),
    "ATM-006": (ATM.ONLINE, ATM.AVAILABLE, 120000.0),
    "ATM-007": (ATM.ONLINE, ATM.AVAILABLE, 300000.0),
    "ATM-008": (ATM.ONLINE, ATM.EMPTY, 0.0),
}


class Command(BaseCommand):
    help = "Simulate live ATM cash balance, status changes, and heartbeats."

    def add_arguments(self, parser):
        parser.add_argument(
            "--interval",
            type=int,
            default=6,
            help="Seconds between simulation ticks (default: 6)",
        )
        parser.add_argument(
            "--include-demo",
            action="store_true",
            help="Also modify ATM-001..ATM-008 (excluded by default to keep Kiosk demo predictable)",
        )

    def _restore_protected_atms(self, now):
        for atm_id, (st, cash_st, bal) in FIXED_ATM_STATES.items():
            updated = ATM.objects.filter(atm_id=atm_id).update(
                status=st,
                cash_status=cash_st,
                current_cash_balance=bal,
                last_heartbeat_at=now,
            )
            if updated:
                HeartbeatLog.objects.create(
                    atm_id=atm_id,
                    status=st,
                    cash_status=cash_st,
                )

    def handle(self, *args, **options):
        interval = options["interval"]
        include_demo = options["include_demo"]

        self.stdout.write(
            self.style.SUCCESS(
                f"Live ATM simulator started (every {interval}s). Press Ctrl+C to stop."
            )
        )

        if not include_demo:
            self._restore_protected_atms(timezone.now())
            self.stdout.write(
                "Protected ATM-001..ATM-008 restored to fixed demo states and excluded from simulation."
            )

        try:
            while True:
                qs = ATM.objects.all()
                if not include_demo:
                    qs = qs.exclude(atm_id__in=PROTECTED_ATMS)

                atms = list(qs)
                if not atms:
                    self.stdout.write("No ATMs found to simulate.")
                    time.sleep(interval)
                    continue

                # Pick 1-2 random ATMs to update each tick
                chosen = random.sample(atms, k=min(len(atms), random.choice([1, 2])))
                now = timezone.now()

                for atm in chosen:
                    action = random.choices(
                        ["withdraw", "refill", "status_change"],
                        weights=[60, 20, 20],
                        k=1,
                    )[0]

                    if action == "withdraw" and atm.status == ATM.ONLINE:
                        delta = random.choice([500, 1000, 2000, 3500, 5000])
                        atm.current_cash_balance = max(0, atm.current_cash_balance - delta)
                    elif action == "refill":
                        atm.status = ATM.ONLINE
                        atm.current_cash_balance = random.choice([45000, 80000, 120000])
                    elif action == "status_change":
                        if atm.status == ATM.ONLINE:
                            atm.status = random.choice([ATM.OFFLINE, ATM.MAINTENANCE])
                        else:
                            atm.status = ATM.ONLINE

                    # Recalculate cash_status
                    if atm.current_cash_balance <= 0:
                        atm.cash_status = ATM.EMPTY
                    elif atm.current_cash_balance < 10000:
                        atm.cash_status = ATM.LOW
                    else:
                        atm.cash_status = ATM.AVAILABLE

                    atm.last_heartbeat_at = now
                    atm.save(
                        update_fields=[
                            "status",
                            "cash_status",
                            "current_cash_balance",
                            "last_heartbeat_at",
                            "updated_at",
                        ]
                    )

                    HeartbeatLog.objects.create(
                        atm=atm,
                        status=atm.status,
                        cash_status=atm.cash_status,
                    )

                    self.stdout.write(
                        f"[{now.strftime('%H:%M:%S')}] {atm.atm_id} -> "
                        f"{atm.status} | {atm.cash_status} ({int(atm.current_cash_balance):,} EGP)"
                    )

                time.sleep(interval)
        except KeyboardInterrupt:
            self.stdout.write(self.style.WARNING("\nSimulator stopped."))