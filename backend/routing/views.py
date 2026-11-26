from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from atms.models import ATM, Service
from common.api_key_auth import ApiKeyAuthentication

from .services import RoutingEngine


def _bad(message, field=None):
    return Response(
        {"error": {"code": "BAD_REQUEST", "message": message, "details": {field: message} if field else None}},
        status=status.HTTP_400_BAD_REQUEST,
    )


class RoutingAlternativesView(APIView):
    """
    POST /api/v1/routing/alternatives  (API key)

    Body: requestedService (required), requestedAmount (optional) and EITHER
    latitude/longitude (aliases lat/lng) OR originAtmId/atmId (coordinates are
    then taken from that ATM, which is also excluded from the results).
    """

    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data
        requested_service = data.get("requestedService")
        if requested_service not in {c[0] for c in Service.SERVICE_CHOICES}:
            return _bad("requestedService is required and must be a valid service.", "requestedService")

        origin_id = data.get("originAtmId") or data.get("atmId")
        latitude = data.get("latitude", data.get("lat"))
        longitude = data.get("longitude", data.get("lng"))
        requested_amount = data.get("requestedAmount")

        try:
            if requested_amount in ("", None):
                requested_amount = None
            else:
                requested_amount = float(requested_amount)
            if latitude is not None and longitude is not None:
                latitude, longitude = float(latitude), float(longitude)
        except (TypeError, ValueError):
            return _bad("Invalid numeric value.")

        engine = RoutingEngine()
        kwargs = dict(requested_service=requested_service, requested_amount=requested_amount)
        if origin_id:
            origin = ATM.objects.filter(atm_id=origin_id).first()
            if latitude is None or longitude is None:
                if origin is None:
                    return Response(
                        {"error": {"code": "NOT_FOUND", "message": "Origin ATM not found.", "details": None}},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                kwargs["origin_atm"] = origin
            else:
                kwargs.update(latitude=latitude, longitude=longitude, exclude_atm_id=origin_id)
        elif latitude is None or longitude is None:
            return _bad("latitude/longitude or originAtmId are required.")
        else:
            kwargs.update(latitude=latitude, longitude=longitude)

        return Response({"alternatives": engine.find_alternatives(**kwargs)}, status=status.HTTP_200_OK)
