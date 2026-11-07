from rest_framework import serializers
from app.shipments.models import Shipment, TrackingEvent

class ShipmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = "__all__"

class TrackingEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrackingEvent
        fields = [
            "status",
            "latitude",
            "longitude",
            "location_description",
            "occurred_at",
            ]