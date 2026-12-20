from django.shortcuts import get_object_or_404, render
from app.shipments.models import Shipment, TrackingEvent
from app.shipments.serializers import ShipmentSerializer, TrackingEventSerializer
from rest_framework.decorators import api_view ,permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from django.db import transaction
from app.accounts.models import User
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.decorators import authentication_classes
from app.accounts.authentication import CustomJWTAuthentication
from app.shipments.services import record_tracking_event

# Create your views here.
@api_view(['GET'])
def shipment_list(request):
    shipments = Shipment.objects.all()
    serializer = ShipmentSerializer(shipments, many=True)
    return Response(serializer.data)

@api_view(['POST'])
def create_tracking_event(request, shipment_id):

    shipment= get_object_or_404(Shipment, id=shipment_id)

    serializer = TrackingEventSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    event = record_tracking_event(
        shipment=shipment,
        status=serializer.validated_data["status"],
        location_description=serializer.validated_data.get("location_description", ""),
        latitude=serializer.validated_data.get("latitude"),
        longitude=serializer.validated_data.get("longitude"),
        occurred_at=serializer.validated_data.get("occurred_at"),
    )
    return Response(TrackingEventSerializer(event).data, status=201)


@api_view(['GET'])
def track_shipment(request, tracking_number):

    shipment = get_object_or_404(
        Shipment.objects.prefetch_related("tracking_events"),
        tracking_number=tracking_number
    )

    shipment_serializer = ShipmentSerializer(shipment)

    events = shipment.tracking_events.all().order_by("-occurred_at")

    event_serializer = TrackingEventSerializer(
        events,
        many=True
    )

    data = shipment_serializer.data
    data["tracking_history"] = event_serializer.data

    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_shipment(request):

    serializer = ShipmentSerializer(data=request.data)

    if serializer.is_valid():
        shipment = serializer.save(customer=request.user)

        response_serializer = ShipmentSerializer(shipment)

        return Response(
            {
                "message": "Shipment created successfully",
                "shipment": response_serializer.data
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )

@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def assign_shipment(request,shipment_id):
     if request.user.role != "admin":
        return Response(
            {"error": "Only administrators can assign shipments."},
            status=status.HTTP_403_FORBIDDEN
        )
     staff_id = request.data.get("staff_id")
     
     if not staff_id:
        return Response(
            {"error": "Delivery staff ID is required."},
            status=status.HTTP_400_BAD_REQUEST
        )
     
     try:
        shipment = Shipment.objects.get(id=shipment_id)
        staff = User.objects.get(
            id=staff_id,
            role="delivery_staff",
            is_active=True
        )
     except Shipment.DoesNotExist:
        return Response(
            {"error": "Shipment not found."},
            status=status.HTTP_404_NOT_FOUND
        )
     except User.DoesNotExist:
        return Response(
            {"error": "Valid delivery staff not found."},
            status=status.HTTP_404_NOT_FOUND
        )

     shipment.assigned_to = staff
     shipment.save(update_fields=["assigned_to", "updated_at"])

     return Response({
        "message": "Shipment assigned successfully.",
        "shipment_id": shipment.id,
        "tracking_number": str(shipment.tracking_number),
        "assigned_to": staff.username
    })


@api_view(["GET"])
@authentication_classes([CustomJWTAuthentication])
@permission_classes([IsAuthenticated])
def assigned_shipments(request):

    if request.user.role != "delivery_staff":
        return Response(
            {"error": "Only delivery staff can access this page."},
            status=status.HTTP_403_FORBIDDEN
        )

    shipments = Shipment.objects.filter(
        assigned_to=request.user
    ).select_related(
        "customer",
        "assigned_to"
    ).order_by("-created_at")

    serializer = ShipmentSerializer(shipments, many=True)

    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(["POST"])
@authentication_classes([CustomJWTAuthentication])
@permission_classes([IsAuthenticated])
def update_shipment_status(request, shipment_id):

    user = request.user

    # Check user role
    if user.role not in ["admin", "delivery_staff"]:
        return Response(
            {"error": "You are not authorized to update shipment status."},
            status=status.HTTP_403_FORBIDDEN
        )

    new_status = request.data.get("status")
    location = request.data.get(
        "location_description", ""
    ).strip()

    latitude = request.data.get("latitude")
    longitude = request.data.get("longitude")

    valid_statuses = [
        "created",
        "picked_up",
        "in_transit",
        "out_for_delivery",
        "delivered",
        "failed",
    ]

    if new_status not in valid_statuses:
        return Response(
            {"error": "Invalid shipment status."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Validate GPS coordinates
    if (latitude is None) != (longitude is None):
        return Response(
            {"error": "Both latitude and longitude are required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if latitude is not None:
        try:
            latitude = Decimal(str(latitude))
            longitude = Decimal(str(longitude))

            if not latitude.is_finite() or not longitude.is_finite():
                raise ValueError("Coordinates must be finite.")

            if not (-90 <= latitude <= 90):
                raise ValueError("Invalid latitude.")

            if not (-180 <= longitude <= 180):
                raise ValueError("Invalid longitude.")

        except (InvalidOperation, TypeError, ValueError):
            return Response(
                {"error": "Invalid GPS coordinates."},
                status=status.HTTP_400_BAD_REQUEST
            )

    try:
        with transaction.atomic():

            shipment = Shipment.objects.select_for_update().get(
                id=shipment_id
            )

            # Delivery staff can update only assigned shipments
            if (
                user.role == "delivery_staff"
                and shipment.assigned_to_id != user.id
            ):
                return Response(
                    {"error": "This shipment is not assigned to you."},
                    status=status.HTTP_403_FORBIDDEN
                )

            old_status = shipment.status

            # Update shipment status only when changed
            if old_status != new_status:
                shipment.status = new_status
                shipment.save(
                    update_fields=["status", "updated_at"]
                )

            # Create tracking event for each submitted update
            tracking_event = TrackingEvent.objects.create(
                shipment=shipment,
                status=new_status,
                location_description=location,
                latitude=latitude,
                longitude=longitude,
                occurred_at=timezone.now(),
                created_by=user,
            )

        return Response(
            {
                "message": "Shipment updated successfully.",
                "shipment_id": shipment.id,
                "tracking_number": str(shipment.tracking_number),
                "previous_status": old_status,
                "current_status": shipment.status,
                "location_description": tracking_event.location_description,
                "latitude": tracking_event.latitude,
                "longitude": tracking_event.longitude,
                "updated_by": user.username,
                "updated_at": tracking_event.occurred_at,
            },
            status=status.HTTP_200_OK
        )

    except Shipment.DoesNotExist:
        return Response(
            {"error": "Shipment not found."},
            status=status.HTTP_404_NOT_FOUND
        )

#admin

@api_view(["GET"])
@authentication_classes([CustomJWTAuthentication])
@permission_classes([IsAuthenticated])
def admin_shipments(request):

    if request.user.role != "admin":
        return Response(
            {"error": "Only administrators can access this page."},
            status=status.HTTP_403_FORBIDDEN
        )

    shipments = Shipment.objects.select_related(
        "customer",
        "assigned_to"
    ).order_by("-created_at")

    data = []

    for shipment in shipments:
        data.append({
            "id": shipment.id,
            "tracking_number": str(shipment.tracking_number),
            "customer": shipment.customer.username,
            "origin": shipment.origin,
            "destination": shipment.destination,
            "status": shipment.status,
            "assigned_to": (
                shipment.assigned_to.username
                if shipment.assigned_to else None
            ),
            "assigned_to_id": shipment.assigned_to_id,
            "created_at": shipment.created_at.isoformat(),
        })

    return Response(data, status=status.HTTP_200_OK)

@api_view(["PATCH"])
@authentication_classes([CustomJWTAuthentication])
@permission_classes([IsAuthenticated])
def assign_shipment(request, shipment_id):
    if request.user.role != "admin":
        return Response(
            {"error": "Only administrators can assign shipments."},
            status=status.HTTP_403_FORBIDDEN
        )

    staff_id = request.data.get("staff_id")

    if not staff_id:
        return Response(
            {"error": "Delivery staff ID is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        shipment = Shipment.objects.get(id=shipment_id)

        staff = User.objects.get(
            id=staff_id,
            role="delivery_staff",
            is_active=True
        )

    except Shipment.DoesNotExist:
        return Response({"error": "Shipment not found."}, status=404)

    except User.DoesNotExist:
        return Response({"error": "Delivery staff not found."}, status=404)

    shipment.assigned_to = staff
    shipment.save(update_fields=["assigned_to", "updated_at"])

    return Response({
        "message": "Shipment assigned successfully.",
        "tracking_number": str(shipment.tracking_number),
        "assigned_to": staff.username
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def track_shipment_history(request, tracking_number):

    try:
        shipment = Shipment.objects.prefetch_related(
            "tracking_events"
        ).get(tracking_number=tracking_number)

    except Shipment.DoesNotExist:
        return Response(
            {"error": "Shipment not found. Please check your tracking number."},
            status=status.HTTP_404_NOT_FOUND
        )

    events = shipment.tracking_events.all()

    history = []

    for event in events:
        history.append({
            "id": event.id,
            "status": event.status,
            "status_display": event.get_status_display(),
            "location_description": event.location_description,
            "latitude": event.latitude,
            "longitude": event.longitude,
            "occurred_at": event.occurred_at.isoformat(),
        })

    return Response({
        "tracking_number": str(shipment.tracking_number),
        "current_status": shipment.status,
        "current_status_display": shipment.get_status_display(),
        "origin": shipment.origin,
        "destination": shipment.destination,
        "created_at": shipment.created_at.isoformat(),
        "updated_at": shipment.updated_at.isoformat(),
        "history": history,
    }, status=status.HTTP_200_OK)
