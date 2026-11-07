from django.shortcuts import get_object_or_404, render
from app.shipments.models import Shipment, TrackingEvent
from app.shipments.serializers import ShipmentSerializer, TrackingEventSerializer
from rest_framework.decorators import api_view  
from rest_framework.response import Response
from app.shipments.services import record_tracking_event

# Create your views here.
@api_view(['GET'])
def shipment_list(request):
    shipments = Shipment.objects.all()
    serializer = ShipmentSerializer(shipments, many=True)
    return Response(serializer.data)

@api_view(['POST'])
def create_traking_event(request, shipment_id):

    Shipment= get_object_or_404(Shipment, id=shipment_id)

    serializer = TrackingEventSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    event = record_tracking_event(
        shipment=Shipment,
        status=serializer.validated_data["status"],
        location_description=serializer.validated_data.get("location_description", ""),
        latitude=serializer.validated_data.get("latitude"),
        longitude=serializer.validated_data.get("longitude"),
        occurred_at=serializer.validated_data.get("occurred_at"),
    )
    return Response(TrackingEventSerializer(event).data, status=201)