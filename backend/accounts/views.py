from rest_framework import status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer

from .serializers import LoginSerializer


class LoginView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except AuthenticationFailed:
            return Response(
                {"error": {"code": "INVALID_CREDENTIALS", "message": "Invalid username or password.", "details": None}},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except TokenError as e:
            raise AuthenticationFailed(str(e))
        return Response(serializer.validated_data)


class RefreshView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        serializer = TokenRefreshSerializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError:
            return Response(
                {"error": {"code": "UNAUTHORIZED", "message": "Refresh token invalid or expired.", "details": None}},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response({"access": serializer.validated_data["access"]})
