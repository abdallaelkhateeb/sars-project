import random
import time

from django.core.management.base import BaseCommand
from django.utils import timezone

from atms.models import ATM, HeartbeatLog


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
            help="Also modify ATM-001 (excluded by default to keep Kiosk demo predictable)",
        )

    def handle(self, *args, **options):
        interval = options["interval"]
        include_demo = options["include_demo"]

        self.stdout.write(
            self.style.SUCCESS(
                f"Live ATM simulator started (every {interval}s). Press Ctrl+C to stop."
            )
        )

        try:
            while True:
                qs = ATM.objects.all()
                if not include_demo:
                    qs = qs.exclude(atm_id="ATM-001")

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