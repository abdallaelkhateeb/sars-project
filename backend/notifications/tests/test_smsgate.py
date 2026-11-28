import io
import json
import urllib.error
from unittest.mock import patch

from django.test import SimpleTestCase, override_settings

from notifications.sms import (
    ConsoleSmsProvider, SmsDeliveryError, SmsGateProvider, TwilioSmsProvider,
    get_provider, smsgate_endpoint,
)

GATE = dict(SMSGATE_URL="https://api.sms-gate.app/3rdparty/v1", SMSGATE_USERNAME="u", SMSGATE_PASSWORD="p")
NO_TWILIO = dict(TWILIO_ACCOUNT_SID="", TWILIO_AUTH_TOKEN="", TWILIO_FROM_NUMBER="")


class FakeResp(io.BytesIO):
    status = 202
    def __enter__(self): return self
    def __exit__(self, *a): return False


class SmsGateTests(SimpleTestCase):
    def test_endpoint_detection(self):
        self.assertEqual(
            smsgate_endpoint("https://api.sms-gate.app/3rdparty/v1"),
            "https://api.sms-gate.app/3rdparty/v1/messages",
        )
        self.assertEqual(smsgate_endpoint("https://api.sms-gate.app"), "https://api.sms-gate.app/3rdparty/v1/messages")
        self.assertEqual(smsgate_endpoint("http://192.168.1.20:8080/"), "http://192.168.1.20:8080/message")
        self.assertEqual(smsgate_endpoint("192.168.1.20:8080"), "http://192.168.1.20:8080/message")
        self.assertEqual(smsgate_endpoint("http://x:8080/message"), "http://x:8080/message")

    @override_settings(SMS_PROVIDER="auto", **GATE, **NO_TWILIO)
    def test_auto_picks_smsgate_without_twilio(self):
        self.assertIsInstance(get_provider(), SmsGateProvider)

    @override_settings(
        SMS_PROVIDER="auto",
        TWILIO_ACCOUNT_SID="a",
        TWILIO_AUTH_TOKEN="b",
        TWILIO_FROM_NUMBER="+1",
        **GATE,
    )
    def test_twilio_wins_in_auto(self):
        self.assertIsInstance(get_provider(), TwilioSmsProvider)

    @override_settings(SMS_PROVIDER="auto", SMSGATE_URL="", SMSGATE_USERNAME="", SMSGATE_PASSWORD="", **NO_TWILIO)
    def test_console_fallback(self):
        self.assertIsInstance(get_provider(), ConsoleSmsProvider)

    @override_settings(**GATE)
    def test_request_shape(self):
        with patch("urllib.request.urlopen", return_value=FakeResp(b"{}")) as m:
            SmsGateProvider().send("01012345678", "hello")
        req = m.call_args[0][0]
        self.assertEqual(req.full_url, "https://api.sms-gate.app/3rdparty/v1/messages")
        body = json.loads(req.data)
        self.assertEqual(body["phoneNumbers"], ["+201012345678"])
        self.assertEqual(body["textMessage"]["text"], "hello")
        self.assertTrue(req.headers["Authorization"].startswith("Basic "))

    @override_settings(**GATE)
    def test_errors_become_codes(self):
        for code, expected in ((401, "AUTH_FAILED"), (500, "GATEWAY_REJECTED")):
            err = urllib.error.HTTPError("u", code, "x", {}, io.BytesIO(b"+201012345678"))
            with patch("urllib.request.urlopen", side_effect=err):
                with self.assertRaises(SmsDeliveryError) as c:
                    SmsGateProvider().send("01012345678", "hi")
            self.assertEqual(c.exception.code, expected)
        with patch("urllib.request.urlopen", side_effect=urllib.error.URLError("down")):
            with self.assertRaises(SmsDeliveryError) as c:
                SmsGateProvider().send("01012345678", "hi")
        self.assertEqual(c.exception.code, "GATEWAY_UNREACHABLE")

    @override_settings(SMSGATE_URL="", SMSGATE_USERNAME="", SMSGATE_PASSWORD="")
    def test_not_configured(self):
        with self.assertRaises(SmsDeliveryError) as c:
            SmsGateProvider().send("01012345678", "hi")
        self.assertEqual(c.exception.code, "NOT_CONFIGURED")
