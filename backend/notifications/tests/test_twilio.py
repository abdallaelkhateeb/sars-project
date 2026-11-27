import io
import urllib.error
from unittest.mock import patch

from django.test import SimpleTestCase, override_settings

from notifications.sms import (
    ConsoleSmsProvider, SmsDeliveryError, TwilioSmsProvider, get_provider, to_e164,
)

KEYS = dict(TWILIO_ACCOUNT_SID="ACtest", TWILIO_AUTH_TOKEN="tok", TWILIO_FROM_NUMBER="+15005550006")


class FakeResp(io.BytesIO):
    status = 201
    def __enter__(self): return self
    def __exit__(self, *a): return False


class TwilioTests(SimpleTestCase):
    def test_e164(self):
        self.assertEqual(to_e164("01012345678"), "+201012345678")
        self.assertEqual(to_e164("201012345678"), "+201012345678")
        self.assertEqual(to_e164("+14155550100"), "+14155550100")

    @override_settings(SMS_PROVIDER="auto", TWILIO_ACCOUNT_SID="", TWILIO_AUTH_TOKEN="", TWILIO_FROM_NUMBER="")
    def test_falls_back_to_console_without_keys(self):
        self.assertIsInstance(get_provider(), ConsoleSmsProvider)

    @override_settings(SMS_PROVIDER="auto", **KEYS)
    def test_auto_picks_twilio_with_keys(self):
        self.assertIsInstance(get_provider(), TwilioSmsProvider)

    @override_settings(**KEYS)
    def test_request_shape(self):
        with patch("urllib.request.urlopen", return_value=FakeResp(b"{}")) as m:
            TwilioSmsProvider().send("01012345678", "hello")
        req = m.call_args[0][0]
        self.assertIn("/Accounts/ACtest/Messages.json", req.full_url)
        self.assertIn(b"To=%2B201012345678", req.data)
        self.assertIn(b"From=%2B15005550006", req.data)
        self.assertTrue(req.headers["Authorization"].startswith("Basic "))

    @override_settings(**KEYS)
    def test_errors_become_codes_without_phone(self):
        err = urllib.error.HTTPError("u", 401, "x", {}, io.BytesIO(b"+201012345678"))
        with patch("urllib.request.urlopen", side_effect=err):
            with self.assertRaises(SmsDeliveryError) as c:
                TwilioSmsProvider().send("01012345678", "hi")
        self.assertEqual(c.exception.code, "AUTH_FAILED")
        self.assertNotIn("2010", str(c.exception))

    @override_settings(TWILIO_ACCOUNT_SID="", TWILIO_AUTH_TOKEN="", TWILIO_FROM_NUMBER="")
    def test_missing_keys_raise_not_configured(self):
        with self.assertRaises(SmsDeliveryError) as c:
            TwilioSmsProvider().send("01012345678", "hi")
        self.assertEqual(c.exception.code, "NOT_CONFIGURED")
