
import uuid

from django.db import models
from django.utils import timezone


class Shipment(models.Model):

    class Status(models.TextChoices):
        CREATED = "created", "Created"
        PICKED_UP = "picked_up", "Picked Up"
        IN_TRANSIT = "in_transit", "In Transit"
        OUT_FOR_DELIVERY = "out_for_delivery", "Out for Delivery"
        DELIVERED = "delivered", "Delivered"
        FAILED = "failed", "Delivery Failed"

    tracking_number = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )

    # Customer using the custom ShipFlow User model
    customer = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="shipments",
    )

    # Delivery staff assigned by admin
    assigned_to = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_shipments",
    )

    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.CREATED,
        db_index=True,
    )

    origin = models.CharField(max_length=255)
    destination = models.CharField(max_length=255)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return str(self.tracking_number)


class TrackingEvent(models.Model):

    shipment = models.ForeignKey(
        Shipment,
        on_delete=models.CASCADE,
        related_name="tracking_events",
    )

    status = models.CharField(
        max_length=30,
        choices=Shipment.Status.choices,
    )

    # Optional GPS coordinates
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )

    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )

    location_description = models.CharField(
        max_length=255,
        blank=True,
    )

    # User who updated the shipment
    created_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_tracking_events",
    )

    occurred_at = models.DateTimeField(
        default=timezone.now,
        db_index=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["occurred_at"]
        indexes = [
            models.Index(
                fields=["shipment", "occurred_at"],
                name="track_ship_time_idx",
            ),
        ]

    def __str__(self):
        return f"{self.shipment.tracking_number} - {self.status}"
