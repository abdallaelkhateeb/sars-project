from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .consumers import DASHBOARD_GROUP


def broadcast(event_type, data):
    """Push an event to every connected dashboard. Never breaks the request."""
    try:
        layer = get_channel_layer()
        if layer is None:
            return
        async_to_sync(layer.group_send)(
            DASHBOARD_GROUP,
            {"type": "dashboard.event", "payload": {"type": event_type, "data": data}},
        )
    except Exception:  # pragma: no cover - realtime is best effort
        pass


def atm_payload(atm):
    return {
        "atmId": atm.atm_id,
        "branchName": atm.branch_name,
        "status": atm.status,
        "cashStatus": atm.cash_status,
        "services": atm.get_supported_services(),
        "latitude": atm.latitude,
        "longitude": atm.longitude,
        "lastHeartbeatAt": atm.last_heartbeat_at.isoformat() if atm.last_heartbeat_at else None,
    }
