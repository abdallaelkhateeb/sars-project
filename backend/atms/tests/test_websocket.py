import pytest
from channels.db import database_sync_to_async
from channels.testing import WebsocketCommunicator
from django.test import override_settings
from rest_framework_simplejwt.tokens import AccessToken

from accounts.models import Admin
from atms.events import broadcast
from sars_core.asgi import application

pytestmark = pytest.mark.django_db(transaction=True)


@pytest.mark.asyncio
@override_settings(CHANNEL_LAYERS={"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}})
async def test_dashboard_receives_broadcast():
    user = await database_sync_to_async(Admin.objects.create_user)("ws", password="x", role="ADMIN")
    token = str(AccessToken.for_user(user))
    comm = WebsocketCommunicator(application, f"/ws/dashboard?token={token}")
    ok, _ = await comm.connect()
    assert ok
    from asgiref.sync import sync_to_async
    await sync_to_async(broadcast)("atm.status.updated", {"atmId": "ATM-1"})
    msg = await comm.receive_json_from()
    assert msg["type"] == "atm.status.updated"
    await comm.disconnect()


@pytest.mark.asyncio
async def test_dashboard_rejects_bad_token():
    comm = WebsocketCommunicator(application, "/ws/dashboard?token=nope")
    ok, _ = await comm.connect()
    assert not ok
