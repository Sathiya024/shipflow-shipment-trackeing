
from rest_framework import serializers
from app.shipments.models import Shipment, TrackingEvent


class TrackingEventSerializer(serializers.ModelSerializer):

    occurred_at = serializers.DateTimeField(required=False)

    class Meta:
        model = TrackingEvent
        fields = [
            "id",
            "status",
            "latitude",
            "longitude",
            "location_description",
            "occurred_at",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class ShipmentSerializer(serializers.ModelSerializer):

    tracking_history = TrackingEventSerializer(
        source="tracking_events",
        many=True,
        read_only=True
    )

    class Meta:
        model = Shipment
        fields = [
            "id",
            "tracking_number",
            "customer",
            "status",
            "origin",
            "destination",
            "created_at",
            "updated_at",
            "tracking_history",
        ]

        read_only_fields = [
            "id",
            "tracking_number",
            "customer",
            "status",
            "created_at",
            "updated_at",
        ]
