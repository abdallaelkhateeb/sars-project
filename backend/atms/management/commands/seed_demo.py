import random
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from accounts.models import Admin
from atms.models import ATM, HeartbeatLog, Service
from atms.places import describe_place
from notifications.models import Notification

SERVICES = [
    ("svc_withdrawal", "WITHDRAWAL"),
    ("svc_deposit", "DEPOSIT"),
    ("svc_fx", "CURRENCY_EXCHANGE"),
]
W, D, FX = "WITHDRAWAL", "DEPOSIT", "CURRENCY_EXCHANGE"

# الـ 8 ماكينات الأساسية (تتضمن الـ 5 ماكينات المخصصة لتجربة السيناريوهات)
# id, branch, lat, lng, status, cash_status, balance, services
BASE_ATMS = [
    ("ATM-001", "فرع المهندسين", 30.0561, 31.2000, "ONLINE", "AVAILABLE", 250000, [W, D, FX]),
    ("ATM-002", "فرع الزمالك", 30.0626, 31.2197, "ONLINE", "LOW", 1500, [W]),
    ("ATM-003", "فرع المعادي", 29.9602, 31.2569, "OFFLINE", "EMPTY", 0, [W, D]),
    ("ATM-004", "فرع مدينة نصر", 30.0561, 31.3301, "ONLINE", "AVAILABLE", 180000, [W, D, FX]),
    ("ATM-005", "فرع مصر الجديدة", 30.0866, 31.3225, "MAINTENANCE", "AVAILABLE", 90000, [W, D]),
    ("ATM-006", "فرع الدقي", 30.0381, 31.2112, "ONLINE", "AVAILABLE", 120000, [W, D]),
    ("ATM-007", "فرع وسط البلد", 30.0444, 31.2357, "ONLINE", "AVAILABLE", 300000, [W, D, FX]),
    ("ATM-008", "فرع العجوزة", 30.0580, 31.2100, "ONLINE", "EMPTY", 0, [W, D]),
]

# توزيع 192 ماكينة إضافية على محافظات الجمهورية (المجموع = 200 ماكينة)
# (اسم المحافظة/المدينة، خط العرض، خط الطول، نطاق التوزيع، عدد الماكينات، أسماء مناطق)
GOVERNORATES = [
    (
        "القاهرة", 30.0444, 31.2357, 0.09, 32,
        [
            "التجمع الخامس", "الشروق", "الرحاب", "شبرا",
            "العباسية", "حلوان", "المقطم", "المرج",
            "عين شمس", "الزيتون", "جاردن سيتي", "المنيل",
            "دار السلام", "مدينتي", "التجمع الأول", "القطامية",
        ],
    ),
    (
        "الجيزة", 30.0131, 31.2089, 0.08, 24,
        [
            "الشيخ زايد", "6 أكتوبر", "الهرم", "فيصل",
            "حدائق الأهرام", "إمبابة", "الوراق", "بولاق الدكرور",
            "العمرانية", "المريوطية", "الحوامدية", "البدرشين",
        ],
    ),
    (
        "الإسكندرية", 31.2001, 29.9187, 0.06, 22,
        [
            "محطة الرمل", "سموحة", "سيدي جابر", "ستانلي",
            "ميامي", "المنتزه", "العجمي", "لوران",
            "جليم", "الإبراهيمية", "محرم بك",
        ],
    ),
    (
        "الدقهلية", 31.0409, 31.3785, 0.05, 12,
        [
            "المنصورة - المشاية", "المنصورة - الجامعة", "طلخا", "ميت غمر",
            "السنبلاوين", "دكرنس",
        ],
    ),
    ("الشرقية", 30.5877, 31.5020, 0.06, 10, ["الزقازيق - القومية", "العاشر من رمضان", "بلبيس", "فاقوس", "منيا القمح"]),
    ("القليوبية", 30.4660, 31.1848, 0.06, 10, ["بنها", "شبرا الخيمة", "العبور", "قليوب", "طوخ"]),
    ("الغربية", 30.7865, 31.0004, 0.05, 10, ["طنطا - البحر", "المحلة الكبرى", "كفر الزيات", "زفتى", "السنطة"]),
    ("البحيرة", 31.0341, 30.4682, 0.06, 8, ["دمنهور", "كفر الدوار", "إيتاي البارود", "رشيد"]),
    ("المنوفية", 30.5526, 31.0101, 0.05, 8, ["شبين الكوم", "السادات", "منوف", "أشمون"]),
    ("كفر الشيخ", 31.1107, 30.9388, 0.04, 5, ["كفر الشيخ", "دسوق", "سيدي سالم"]),
    ("دمياط", 31.4175, 31.8144, 0.04, 5, ["دمياط", "دمياط الجديدة", "رأس البر"]),
    ("بورسعيد", 31.2653, 32.3019, 0.03, 5, ["حي الشرق", "بورفؤاد", "الزهور"]),
    ("الإسماعيلية", 30.5965, 32.2715, 0.04, 5, ["السلطان حسين", "الشيخ زايد", "فايد"]),
    ("السويس", 29.9668, 32.5498, 0.03, 4, ["الأربعين", "بورتوفيق", "فيصل"]),
    ("الفيوم", 29.3084, 30.8428, 0.04, 4, ["الفيوم - المسلة", "سنورس", "إطسا"]),
    ("بني سويف", 29.0661, 31.0994, 0.04, 4, ["بني سويف", "بني سويف الجديدة", "الواسطى"]),
    ("المنيا", 28.0871, 30.7618, 0.05, 5, ["المنيا", "المنيا الجديدة", "ملوي", "سمالوط"]),
    ("أسيوط", 27.1809, 31.1837, 0.04, 4, ["أسيوط - الجمهورية", "أسيوط الجديدة", "ديروط"]),
    ("سوهاج", 26.5569, 31.6948, 0.04, 3, ["سوهاج", "جرجا", "أخميم"]),
    ("قنا", 26.1551, 32.7160, 0.03, 2, ["قنا", "نجع حمادي"]),
    ("الأقصر", 25.6872, 32.6396, 0.03, 2, ["الأقصر - الكورنيش", "إسنا"]),
    ("أسوان", 24.0889, 32.8998, 0.03, 2, ["أسوان - الكورنيش", "كوم أمبو"]),
    ("البحر الأحمر", 27.2579, 33.8116, 0.04, 2, ["الغردقة - شيراتون", "الجونة"]),
    ("جنوب سيناء", 27.9158, 34.3299, 0.04, 2, ["شرم الشيخ - خليج نعمة", "دهب"]),
    ("مطروح", 31.3543, 27.2373, 0.03, 2, ["مرسى مطروح", "العلمين الجديدة"]),
]

# إحداثيات حقيقية لمناطق القاهرة والجيزة لمنع تداخل المسافات في التوجيه
AREA_COORDS = {
    # القاهرة
    "التجمع الخامس": (30.0074, 31.4913),
    "التجمع الأول": (30.0490, 31.4390),
    "الرحاب": (30.0609, 31.4945),
    "مدينتي": (30.0965, 31.6400),
    "الشروق": (30.1419, 31.6290),
    "القطامية": (29.9920, 31.4120),
    "شبرا": (30.0980, 31.2460),
    "العباسية": (30.0725, 31.2845),
    "حلوان": (29.8414, 31.3342),
    "المقطم": (30.0156, 31.2980),
    "المرج": (30.1536, 31.3370),
    "عين شمس": (30.1311, 31.3190),
    "الزيتون": (30.1042, 31.3095),
    "جاردن سيتي": (30.0365, 31.2315),
    "المنيل": (30.0215, 31.2275),
    "دار السلام": (29.9850, 31.2440),
    # الجيزة
    "الشيخ زايد": (30.0440, 30.9820),
    "6 أكتوبر": (29.9723, 30.9420),
    "الهرم": (29.9950, 31.1590),
    "فيصل": (30.0065, 31.1750),
    "حدائق الأهرام": (29.9750, 31.1020),
    "إمبابة": (30.0760, 31.2060),
    "الوراق": (30.1020, 31.2150),
    "بولاق الدكرور": (30.0330, 31.1860),
    "العمرانية": (30.0030, 31.2000),
    "المريوطية": (29.9840, 31.1480),
    "الحوامدية": (29.8980, 31.2580),
    "البدرشين": (29.8520, 31.2690),
}


def build_all_atms():
    rng = random.Random(42)
    atms = list(BASE_ATMS)
    idx = len(BASE_ATMS) + 1

    for gov, lat, lng, spread, count, areas in GOVERNORATES:
        for i in range(count):
            area = areas[i % len(areas)]
            suffix = f" #{(i // len(areas)) + 1}" if count > len(areas) else ""
            branch = f"فرع {gov} - {area}{suffix}"
            if area in AREA_COORDS:
                base_lat, base_lng = AREA_COORDS[area]
                a_lat = round(base_lat + rng.uniform(-0.008, 0.008), 5)
                a_lng = round(base_lng + rng.uniform(-0.008, 0.008), 5)
            else:
                a_lat = round(lat + rng.uniform(-spread, spread), 5)
                a_lng = round(lng + rng.uniform(-spread, spread), 5)

            roll = rng.random()
            if roll < 0.86:
                st, cash, bal = "ONLINE", "AVAILABLE", rng.choice([85000, 120000, 160000, 220000, 280000])
            elif roll < 0.93:
                st, cash, bal = "ONLINE", "LOW", rng.choice([1000, 1500, 2500])
            elif roll < 0.97:
                st, cash, bal = "MAINTENANCE", "AVAILABLE", 60000
            else:
                st, cash, bal = "OFFLINE", "EMPTY", 0

            svc_roll = rng.random()
            if svc_roll < 0.45:
                svcs = [W, D, FX]
            elif svc_roll < 0.80:
                svcs = [W, D]
            else:
                svcs = [W]

            atms.append((f"ATM-{idx:03d}", branch, a_lat, a_lng, st, cash, bal, svcs))
            idx += 1

    return atms


class Command(BaseCommand):
    help = "Create demo services, 200 nationwide ATMs, heartbeats, notifications and an admin user."

    def add_arguments(self, parser):
        parser.add_argument("--password", default="admin12345")

    def handle(self, *args, **opts):
        for sid, name in SERVICES:
            Service.objects.get_or_create(name=name, defaults={"service_id": sid})

        service_map = {s.name: s for s in Service.objects.all()}
        now = timezone.now()
        places_to_fill = []
        all_atms = build_all_atms()
        heartbeats_to_create = []

        for atm_id, branch, lat, lng, st, cash, bal, svcs in all_atms:
            atm, _ = ATM.objects.update_or_create(
                atm_id=atm_id,
                defaults=dict(
                    branch_name=branch,
                    latitude=lat,
                    longitude=lng,
                    status=st,
                    cash_status=cash,
                    current_cash_balance=bal,
                    last_heartbeat_at=now,
                ),
            )
            atm.services.set([service_map[s] for s in svcs if s in service_map])
            # Place description for the SMS. Only fills blanks, so an address
            # someone typed in is never overwritten by a re-run of the seed.
            if not atm.address:
                atm.address, landmark = describe_place(
                    atm.branch_name, atm.latitude, atm.longitude, atm.atm_id
                )
                if not atm.landmark:
                    atm.landmark = landmark
                places_to_fill.append(atm)
            if not atm.heartbeats.exists():
                for i in range(4):
                    heartbeats_to_create.append(
                        HeartbeatLog(
                            atm=atm,
                            status=st if i < 2 else "ONLINE",
                            cash_status=cash if i < 2 else "AVAILABLE",
                        )
                    )

        if places_to_fill:
            ATM.objects.bulk_update(places_to_fill, ["address", "landmark"], batch_size=200)

        if heartbeats_to_create:
            HeartbeatLog.objects.bulk_create(heartbeats_to_create, batch_size=500)

        if not Notification.objects.exists():
            for i, (aid, svc, reason, st) in enumerate([
                ("ATM-003", W, "OFFLINE", "PENDING"),
                ("ATM-002", W, "INSUFFICIENT_CASH", "SENT"),
                ("ATM-005", W, "MAINTENANCE", "FAILED"),
                ("ATM-006", FX, "SERVICE_UNAVAILABLE", "SENT"),
            ]):
                n = Notification.objects.create(
                    atm_id="ATM-001",
                    requested_service=svc,
                    reason=reason,
                    status=st,
                    failure_reason="GATEWAY_UNREACHABLE" if st == "FAILED" else "",
                )
                Notification.objects.filter(pk=n.pk).update(
                    created_at=now - timedelta(minutes=14 * (i + 1))
                )

        user, _ = Admin.objects.get_or_create(
            username="admin",
            defaults={"role": Admin.SUPER_ADMIN, "is_staff": True, "is_superuser": True},
        )
        user.role = Admin.SUPER_ADMIN
        user.set_password(opts["password"])
        user.save()
        self.stdout.write(
            self.style.SUCCESS(f"Seeded {len(all_atms)} ATMs nationwide. Admin login: admin / {opts['password']}")
        )
