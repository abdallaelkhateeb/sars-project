# backend/notifications/sms.py
"""
SMS providers. Pick one with settings.SMS_PROVIDER:
  "auto"      -> (default) Twilio if TWILIO_* are set, else SMSGate if SMSGATE_* are set, else console
  "smsgate"   -> free: your Android phone sends the SMS (sms-gate.app)
  "twilio"    -> real SMS via Twilio
  "console"   -> dev/tests: logs a masked number + message, sends nothing
  "bank_http" -> the bank's HTTP gateway (payload below is a PLACEHOLDER,
                 adjust once the bank shares its API spec)

Rule: nothing in this file may log or raise anything containing the full
phone number.
"""
import json
import logging
import base64
import urllib.error
import urllib.parse
import urllib.request

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

logger = logging.getLogger(__name__)


class SmsDeliveryError(Exception):
    """`code` is a short fixed string that is safe to store in the DB."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code


def mask_phone(phone):
    if len(phone) <= 5:
        return "*" * len(phone)
    return phone[:3] + "*" * (len(phone) - 5) + phone[-2:]


# Service names as they should read on the customer's phone.
SERVICE_AR = {
    "WITHDRAWAL": "سحب",
    "DEPOSIT": "إيداع",
    "CURRENCY_EXCHANGE": "صرف عملات",
    "CHECK_DEPOSIT": "إيداع شيكات",
}

# Short maps URL: same place as the old link, 9 characters shorter.
MAPS_URL = "https://maps.google.com/?q={lat},{lng}"


def build_message(notification):
    """
    The SMS carries the map link AND the place in words, so a customer with no
    internet can still find the machine. The place line is skipped when the ATM
    has no address and no landmark filled in.
    """
    atm = notification.atm
    service = SERVICE_AR.get(notification.requested_service) or (
        notification.get_requested_service_display()
    )
    maps_link = MAPS_URL.format(lat=atm.latitude, lng=atm.longitude)
    where = atm.location_description()
    message = (
        f"SARS: أقرب ماكينة لخدمة {service}: "
        f"{atm.branch_name} ({atm.atm_id})."
    )
    if where:
        message += f" المكان: {where}."
    return f"{message} الخريطة: {maps_link}"


class ConsoleSmsProvider:
    def send(self, phone_number, message):
        logger.info("[SMS:console] to=%s message=%s", mask_phone(phone_number), message)
        logger.warning("[SMS:console] to=%s message=%s", mask_phone(phone_number), message)


def to_e164(phone, default_cc="20"):
    """01012345678 -> +201012345678; 201012345678 -> +201012345678; +... unchanged."""
    if phone.startswith("+"):
        return phone
    if phone.startswith("00"):
        return "+" + phone[2:]
    if phone.startswith("0"):
        return "+" + default_cc + phone[1:]
    return "+" + phone


def twilio_configured():
    return all(
        getattr(settings, k, "")
        for k in ("TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM_NUMBER")
    )


class TwilioSmsProvider:
    """Real SMS through Twilio's REST API (no extra dependency).

    Errors are reduced to short fixed codes. Twilio's error text is never stored
    or logged because it can echo the phone number back.
    """

    API = "https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"

    def send(self, phone_number, message):
        sid = settings.TWILIO_ACCOUNT_SID
        token = settings.TWILIO_AUTH_TOKEN
        if not (sid and token and settings.TWILIO_FROM_NUMBER):
            raise SmsDeliveryError("NOT_CONFIGURED")

        body = urllib.parse.urlencode(
            {
                "To": to_e164(phone_number, getattr(settings, "TWILIO_DEFAULT_COUNTRY_CODE", "20")),
                "From": settings.TWILIO_FROM_NUMBER,
                "Body": message,
            }
        ).encode("utf-8")
        auth = base64.b64encode(f"{sid}:{token}".encode()).decode()
        request = urllib.request.Request(
            self.API.format(sid=sid),
            data=body,
            method="POST",
            headers={
                "Authorization": f"Basic {auth}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=getattr(settings, "SMS_GATEWAY_TIMEOUT", 10)) as response:
                if not 200 <= response.status < 300:
                    raise SmsDeliveryError("GATEWAY_REJECTED")
        except urllib.error.HTTPError as exc:
            # 401 = bad credentials, 400/403 = bad/unverified number or trial limit
            raise SmsDeliveryError("AUTH_FAILED" if exc.code == 401 else "GATEWAY_REJECTED") from None
        except (urllib.error.URLError, TimeoutError, OSError):
            raise SmsDeliveryError("GATEWAY_UNREACHABLE") from None
        logger.info("[SMS:twilio] sent to=%s", mask_phone(phone_number))


def smsgate_configured():
    return all(getattr(settings, k, "") for k in ("SMSGATE_URL", "SMSGATE_USERNAME", "SMSGATE_PASSWORD"))


def smsgate_endpoint(base):
    """Cloud:  https://api.sms-gate.app/3rdparty/v1  -> .../3rdparty/v1/messages
    Local:  http://192.168.1.20:8080               -> .../message
    A full URL ending in /message or /messages is used as given."""
    base = base.strip().rstrip("/")
    if base.endswith("/message") or base.endswith("/messages"):
        return base
    if "sms-gate.app" in base:
        if "/3rdparty/" not in base:
            base += "/3rdparty/v1"
        return base + "/messages"
    if "://" not in base:
        base = "http://" + base
    return base + "/message"


class SmsGateProvider:
    """Real SMS through the free Android "SMS Gateway" app (sms-gate.app):
    the phone's own SIM sends the text. Works in cloud and local mode.

    Errors are reduced to short fixed codes (never the gateway's own text).
    """

    def send(self, phone_number, message):
        if not smsgate_configured():
            raise SmsDeliveryError("NOT_CONFIGURED")
        url = smsgate_endpoint(settings.SMSGATE_URL)
        auth = base64.b64encode(
            f"{settings.SMSGATE_USERNAME}:{settings.SMSGATE_PASSWORD}".encode()
        ).decode()
        payload = json.dumps(
            {
                "textMessage": {"text": message},
                "phoneNumbers": [to_e164(phone_number, getattr(settings, "TWILIO_DEFAULT_COUNTRY_CODE", "20"))],
            }
        ).encode("utf-8")
        request = urllib.request.Request(
            url,
            data=payload,
            method="POST",
            headers={
                "Authorization": f"Basic {auth}",
                "Content-Type": "application/json",
                # api.sms-gate.app sits behind Cloudflare, which answers 403 (error 1010)
                # to the default "Python-urllib" User-Agent.
                "User-Agent": "SARS-Backend/1.0",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=getattr(settings, "SMS_GATEWAY_TIMEOUT", 10)) as response:
                if not 200 <= response.status < 300:
                    raise SmsDeliveryError("GATEWAY_REJECTED")
        except urllib.error.HTTPError as exc:
            # Never log the password: only the HTTP status, user and endpoint.
            logger.warning(
                "[SMS:smsgate] HTTP %s from %s (user=%s, password length=%s)",
                exc.code, url, settings.SMSGATE_USERNAME, len(settings.SMSGATE_PASSWORD),
            )
            raise SmsDeliveryError("AUTH_FAILED" if exc.code in (401, 403) else "GATEWAY_REJECTED") from None
        except (urllib.error.URLError, TimeoutError, OSError):
            raise SmsDeliveryError("GATEWAY_UNREACHABLE") from None
        logger.info("[SMS:smsgate] sent to=%s", mask_phone(phone_number))


class BankHttpSmsProvider:
    def send(self, phone_number, message):
        url = getattr(settings, "SMS_GATEWAY_URL", "")
        if not url:
            raise SmsDeliveryError("NOT_CONFIGURED")

        payload = json.dumps({"to": phone_number, "message": message}).encode("utf-8")
        request = urllib.request.Request(
            url,
            data=payload,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {getattr(settings, 'SMS_GATEWAY_API_KEY', '')}",
            },
        )
        timeout = getattr(settings, "SMS_GATEWAY_TIMEOUT", 10)
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                if not 200 <= response.status < 300:
                    raise SmsDeliveryError("GATEWAY_REJECTED")
        except urllib.error.HTTPError:
            raise SmsDeliveryError("GATEWAY_REJECTED") from None
        except (urllib.error.URLError, TimeoutError, OSError):
            raise SmsDeliveryError("GATEWAY_UNREACHABLE") from None


def get_provider():
    name = getattr(settings, "SMS_PROVIDER", "auto")
    if name == "auto":
        if twilio_configured():
            name = "twilio"
        elif smsgate_configured():
            name = "smsgate"
        else:
            name = "console"
    if name == "twilio":
        return TwilioSmsProvider()
    if name == "smsgate":
        return SmsGateProvider()
    if name == "console":
        return ConsoleSmsProvider()
    if name == "bank_http":
        return BankHttpSmsProvider()
    raise ImproperlyConfigured(f"Unknown SMS_PROVIDER: {name!r}")