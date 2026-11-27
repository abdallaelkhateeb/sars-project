from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework_simplejwt.tokens import AccessToken

DASHBOARD_GROUP = "dashboard"


@database_sync_to_async
def _user_for_token(raw):
    from accounts.models import Admin

    try:
        token = AccessToken(raw)
        return Admin.objects.get(pk=token["user_id"])
    except Exception:
        return None


class DashboardConsumer(AsyncJsonWebsocketConsumer):
    """/ws/dashboard?token=<JWT access>. Pushes atm.status.updated / atm.alert."""

    async def connect(self):
        qs = parse_qs(self.scope.get("query_string", b"").decode())
        raw = (qs.get("token") or [""])[0]
        user = await _user_for_token(raw) if raw else None
        if user is None:
            await self.close(code=4401)
            return
        await self.channel_layer.group_add(DASHBOARD_GROUP, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        await self.channel_layer.group_discard(DASHBOARD_GROUP, self.channel_name)

    async def dashboard_event(self, event):
        await self.send_json(event["payload"])
