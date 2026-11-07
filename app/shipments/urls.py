
from django.urls import path

from app.shipments.views import shipment_list,create_tracking_event

urlpatterns = [
    path('shipments/', shipment_list, name='shipment-list'),
    path(
    "<int:shipment_id>/tracking/events/",
    create_tracking_event,
    name="create-tracking-event",
),
]
