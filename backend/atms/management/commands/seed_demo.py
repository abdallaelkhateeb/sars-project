import random

from django.core.management.base import BaseCommand
from django.utils import timezone

from atms.models import ATM, ATMService, HeartbeatLog, Service

HERO_ATMS = [
    (
        "ATM-001", "NBE Tahrir Square Main", 30.0444, 31.2357,
        ATM.ONLINE, ATM.LOW, 500.0,
        [Service.WITHDRAWAL, Service.DEPOSIT],
    ),
    (
        "ATM-002", "NBE Garden City Branch", 30.0365, 31.2315,
        ATM.ONLINE, ATM.AVAILABLE, 185000.0,
        [
            Service.WITHDRAWAL, Service.DEPOSIT,
            Service.CURRENCY_EXCHANGE, Service.CHECK_DEPOSIT,
        ],
    ),
    (
        "ATM-003", "NBE Kasr El Nil Branch", 30.0478, 31.2402,
        ATM.ONLINE, ATM.AVAILABLE, 140000.0,
        [Service.WITHDRAWAL, Service.DEPOSIT, Service.CURRENCY_EXCHANGE],
    ),
    (
        "ATM-004", "NBE Opera Square ATM", 30.0427, 31.2244,
        ATM.ONLINE, ATM.AVAILABLE, 95000.0,
        [Service.WITHDRAWAL, Service.DEPOSIT],
    ),
    (
        "ATM-005", "NBE Zamalek 26th July", 30.0609, 31.2197,
        ATM.ONLINE, ATM.AVAILABLE, 210000.0,
        [
            Service.WITHDRAWAL, Service.DEPOSIT,
            Service.CURRENCY_EXCHANGE, Service.CHECK_DEPOSIT,
        ],
    ),
    (
        "ATM-006", "NBE Ramses Square", 30.0626, 31.2462,
        ATM.OFFLINE, ATM.EMPTY, 0.0,
        [Service.WITHDRAWAL],
    ),
    (
        "ATM-007", "NBE Dokki Messaha Sq.", 30.0385, 31.2121,
        ATM.ONLINE, ATM.LOW, 1200.0,
        [Service.WITHDRAWAL, Service.DEPOSIT],
    ),
    (
        "ATM-008", "NBE Bab El Louk", 30.0419, 31.2391,
        ATM.MAINTENANCE, ATM.EMPTY, 0.0,
        [Service.WITHDRAWAL, Service.DEPOSIT],
    ),
]

CAIRO_ZONES = [
    ("Nasr City - Abbas El Akkad", 30.0561, 31.3372),
    ("Nasr City - Makram Ebeid", 30.0615, 31.3458),
    ("Heliopolis - Korba", 30.0911, 31.3248),
    ("Heliopolis - Roxy", 30.0928, 31.3156),
    ("Heliopolis - Merghany", 30.0852, 31.3335),
    ("Maadi - Road 9", 29.9602, 31.2569),
    ("Maadi - Degla", 29.9635, 31.2721),
    ("Maadi - Zahraa", 29.9742, 31.2980),
    ("Mohandessin - Gameat El Dewal", 30.0536, 31.2018),
    ("Mohandessin - Lebanon Sq.", 30.0642, 31.1965),
    ("Dokki - Tahrir St.", 30.0398, 31.2055),
    ("Agouza - Nile Corniche", 30.0545, 31.2128),
    ("New Cairo - 5th Settlement", 30.0170, 31.4300),
    ("New Cairo - Point 90", 30.0205, 31.4912),
    ("New Cairo - Rehab City", 30.0604, 31.4945),
    ("Shubra - Road El Farag", 30.0785, 31.2450),
    ("Abbasiya - Main Sq.", 30.0724, 31.2815),
    ("Haram - Main St.", 29.9970, 31.1680),
    ("6th of October - Hosary", 29.9725, 30.9438),
    ("Sheikh Zayed - Arkan", 30.0218, 31.0032),
]

SERVICE_PROFILES = [
    [Service.WITHDRAWAL],
    [Service.WITHDRAWAL, Service.DEPOSIT],
    [Service.WITHDRAWAL, Service.DEPOSIT, Service.CURRENCY_EXCHANGE],
    [
        Service.WITHDRAWAL, Service.DEPOSIT,
        Service.CURRENCY_EXCHANGE, Service.CHECK_DEPOSIT,
    ],
]


class Command(BaseCommand):
    help = "Seed realistic Cairo/Giza NBE ATMs for demo and load testing."

    def add_arguments(self, parser):
        parser.add_argument(
            "--count",
            type=int,
            default=50,
            help="Total number of ATMs to create (default: 50).",
        )
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete existing ATMs before seeding.",
        )

    def handle(self, *args, **options):
        total = max(options["count"], len(HERO_ATMS))
        if options["reset"]:
            ATM.objects.all().delete()
            self.stdout.write("Cleared existing ATMs.")

        services = self._ensure_services()
        now = timezone.now()
        rng = random.Random(42)

        created_atms = []
        atm_service_links = []
        heartbeats = []

        for row in HERO_ATMS:
            atm_id, name, lat, lng, status, cash_st, balance, srvs = row
            atm, _ = ATM.objects.update_or_create(
                atm_id=atm_id,
                defaults={
                    "branch_name": name,
                    "latitude": lat,
                    "longitude": lng,
                    "status": status,
                    "cash_status": cash_st,
                    "current_cash_balance": balance,
                    "last_heartbeat_at": now,
                },
            )
            created_atms.append((atm, srvs))

        for i in range(len(HERO_ATMS) + 1, total + 1):
            zone_name, base_lat, base_lng = CAIRO_ZONES[
                (i - 1) % len(CAIRO_ZONES)
            ]
            lat = round(base_lat + rng.uniform(-0.012, 0.012), 6)
            lng = round(base_lng + rng.uniform(-0.012, 0.012), 6)
            status, cash_st, balance = self._pick_state(rng)
            srvs = rng.choice(SERVICE_PROFILES)

            atm_id = f"ATM-{i:03d}"
            branch = f"NBE {zone_name} #{(i // len(CAIRO_ZONES)) + 1}"
            atm, _ = ATM.objects.update_or_create(
                atm_id=atm_id,
                defaults={
                    "branch_name": branch,
                    "latitude": lat,
                    "longitude": lng,
                    "status": status,
                    "cash_status": cash_st,
                    "current_cash_balance": balance,
                    "last_heartbeat_at": now,
                },
            )
            created_atms.append((atm, srvs))

        ATMService.objects.filter(
            atm__in=[a for a, _ in created_atms]
        ).delete()

        for atm, srvs in created_atms:
            for srv_name in srvs:
                atm_service_links.append(
                    ATMService(atm=atm, service=services[srv_name])
                )
            for _ in range(8):
                hb_status = (
                    ATM.ONLINE if rng.random() < 0.9 else atm.status
                )
                hb_cash = (
                    ATM.AVAILABLE
                    if hb_status == ATM.ONLINE
                    else atm.cash_status
                )
                heartbeats.append(
                    HeartbeatLog(
                        atm=atm,
                        status=hb_status,
                        cash_status=hb_cash,
                    )
                )
            heartbeats.append(
                HeartbeatLog(
                    atm=atm,
                    status=atm.status,
                    cash_status=atm.cash_status,
                )
            )

        ATMService.objects.bulk_create(atm_service_links)
        HeartbeatLog.objects.bulk_create(heartbeats)

        online = ATM.objects.filter(
            status=ATM.ONLINE, cash_status=ATM.AVAILABLE
        ).count()
        low = ATM.objects.filter(
            status=ATM.ONLINE, cash_status=ATM.LOW
        ).count()
        offline = ATM.objects.exclude(status=ATM.ONLINE).count()

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(created_atms)} ATMs "
                f"(Online: {online}, Low Cash: {low}, "
                f"Offline/Maint: {offline})."
            )
        )

    def _ensure_services(self):
        defs = [
            ("SRV-WD", Service.WITHDRAWAL),
            ("SRV-DP", Service.DEPOSIT),
            ("SRV-FX", Service.CURRENCY_EXCHANGE),
            ("SRV-CH", Service.CHECK_DEPOSIT),
        ]
        result = {}
        for sid, name in defs:
            obj, _ = Service.objects.get_or_create(
                name=name,
                defaults={"service_id": sid},
            )
            result[name] = obj
        return result

    def _pick_state(self, rng):
        roll = rng.random()
        if roll < 0.70:
            balance = float(rng.randrange(25000, 250000, 5000))
            return ATM.ONLINE, ATM.AVAILABLE, balance
        if roll < 0.85:
            balance = float(rng.randrange(500, 4500, 500))
            return ATM.ONLINE, ATM.LOW, balance
        if roll < 0.95:
            return ATM.OFFLINE, ATM.EMPTY, 0.0
        return ATM.MAINTENANCE, ATM.EMPTY, 0.0