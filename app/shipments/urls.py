from django.urls import path
from app.shipments import views

urlpatterns = [
    path("", views.shipment_list, name="shipment-list"),

    path(
        "track/<uuid:tracking_number>/",
        views.track_shipment,
        name="track-shipment"
    ),

    path(
        "<int:shipment_id>/events/",
        views.create_tracking_event,
        name="create-tracking-event"
    ),
    path(
        "create/",
        views.create_shipment,
        name="create-shipment"
    ),
    path(
    "<int:shipment_id>/assign/",
    views.assign_shipment,
    name="assign-shipment"
    ),
    path(
    "assigned/",
    views.assigned_shipments,
    name="assigned-shipments"
    ),

    path(
    "<int:shipment_id>/update-status/",
    views.update_shipment_status,
    name="update-shipment-status"
    ),
    path("admin/", views.admin_shipments, name="admin-shipments"),
    path(
    "<int:shipment_id>/assign/",
    views.assign_shipment,
    name="assign-shipment"
    ),
    path(
    "track/<uuid:tracking_number>/",
    views.track_shipment_history,
    name="track-shipment-history"
    ),
]