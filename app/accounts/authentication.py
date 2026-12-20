from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.tokens import AccessToken

from app.accounts.models import User


class CustomJWTAuthentication(BaseAuthentication):

    def authenticate(self, request):
        authorization = request.headers.get("Authorization")

        if not authorization:
            return None

        parts = authorization.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise AuthenticationFailed("Invalid authorization header.")

        try:
            token = AccessToken(parts[1])
            user_id = token.get("user_id")

            if not user_id:
                raise AuthenticationFailed("User ID missing from token.")

            user = User.objects.get(
                id=user_id,
                is_active=True
            )

            return user, token

        except User.DoesNotExist:
            raise AuthenticationFailed("User does not exist.")

        except AuthenticationFailed:
            raise

        except Exception:
            raise AuthenticationFailed("Invalid or expired token.")

    def authenticate_header(self, request):
        return "Bearer"