from django.shortcuts import render
from .models import User
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json
from rest_framework.response import Response
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from .authentication import CustomJWTAuthentication
from django.contrib.auth.hashers import check_password
from rest_framework_simplejwt.tokens import RefreshToken



# Create your views here.
@csrf_exempt
def register(request):
    if request.method != "POST":
        return JsonResponse({"error":"Only Post Method Allowed"},status=405)

    try: 
        data = json.loads(request.body)

        username=data.get("username")
        email=data.get("email")
        password=data.get("password")
        phone_number=data.get("phone_number", "")


        if not username or not email or not password:
            return JsonResponse(
                {"error": "Username,email and password are required"},
                status=400
            )

        if len(password) < 8:
            return JsonResponse(
                {"error": "Password must contain at least 8 characters"},
                status=400
            )

        
        if User.objects.filter(username=username).exists():
            return JsonResponse(
                {"error": "Username already exists"},
                status=400
            )

        user = User(
            username=username,
            email=email,
            phone_number=phone_number
        )

        user.set_password(password)
        user.save()

        return JsonResponse(
            {
                "message": "Registration successful",
                "user_id": user.id,
                "username": user.username,
                "email": user.email
            },
            status=201
        )
    except json.JSONDecodeError:
        return JsonResponse(
            {"error": "Invalid JSON data"},
           status=400
        )





@csrf_exempt
def login(request):

    if request.method != "POST":
        return JsonResponse(
            {"error": "Only POST method allowed"},
            status=405
        )

    try:
        data = json.loads(request.body)

        username = data.get("username", "").strip()
        password = data.get("password", "")

        if not username or not password:
            return JsonResponse(
                {"error": "Username and password required"},
                status=400
            )

        user = User.objects.filter(
            username=username
        ).first()

        if user is None:
            return JsonResponse(
                {"error": "Invalid username or password"},
                status=401
            )

        # Verify password using custom User model
        if not user.check_password(password):
            return JsonResponse(
                {"error": "Invalid username or password"},
                status=401
            )

        if not user.is_active:
            return JsonResponse(
                {"error": "Account is inactive"},
                status=403
            )

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)

        return JsonResponse(
            {
                "message": "Login successful",
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role
                },
                "access": str(refresh.access_token),
                "refresh": str(refresh)
            },
            status=200
        )

    except json.JSONDecodeError:
        return JsonResponse(
            {"error": "Invalid JSON"},
            status=400
        )

    except Exception as e:
        print("LOGIN ERROR:", str(e))

        return JsonResponse(
            {"error": "An internal login error occurred"},
            status=500
        )



    
@api_view(["GET", "PUT", "PATCH"])
@authentication_classes([CustomJWTAuthentication])
@permission_classes([IsAuthenticated])
def user_profile(request):

    user = request.user

    # GET PROFILE
    if request.method == "GET":

        profile_data = {
            "id": user.id,
            "username": user.username,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "email": user.email,
            "phone_number": user.phone_number,
            "address": user.address,
            "role": user.role,
            "created_at": user.created_at,
        }

        return Response(profile_data, status=status.HTTP_200_OK)

    # UPDATE PROFILE
    if request.method in ["PUT", "PATCH"]:

        data = request.data

        allowed_fields = [
            "username",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "address",
        ]

        for field in allowed_fields:

            if field in data:
                value = data[field]

                if value is None:
                    value = ""

                setattr(user, field, str(value).strip())

        # Validate required fields
        if not user.username or not user.email:
            return Response(
                {"error": "Username and email are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check duplicate username
        if User.objects.exclude(id=user.id).filter(
            username=user.username
        ).exists():

            return Response(
                {"error": "Username already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check duplicate email
        if User.objects.exclude(id=user.id).filter(
            email=user.email
        ).exists():

            return Response(
                {"error": "Email already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.save()

        return Response(
            {
                "message": "Profile updated successfully.",
                "profile": {
                    "id": user.id,
                    "username": user.username,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "email": user.email,
                    "phone_number": user.phone_number,
                    "address": user.address,
                    "role": user.role,
                }
            },
            status=status.HTTP_200_OK
        )

#delivery_staff
@api_view(["GET"])
@authentication_classes([CustomJWTAuthentication])
@permission_classes([IsAuthenticated])
def delivery_staff_list(request):

    if request.user.role != "admin":
        return Response(
            {"error": "Only administrators can view delivery staff."},
            status=status.HTTP_403_FORBIDDEN
        )

    staff = User.objects.filter(
        role=User.Role.DELIVERY_STAFF,
        is_active=True
    )

    data = [
        {
            "id": user.id,
            "username": user.username,
            "email": user.email,
        }
        for user in staff
    ]

    return Response(data)