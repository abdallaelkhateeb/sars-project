from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


class LoginSerializer(TokenObtainPairSerializer):
    """POST /auth/login -> { access, refresh, user: { username, role } }"""

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = {"username": self.user.username, "role": self.user.role}
        return data
