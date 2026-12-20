

from django.urls import path
from .views import register, login , user_profile, delivery_staff_list

urlpatterns = [
    path("register/", register, name="register"),
    path("login/", login, name="login"),
    path("profile/", user_profile, name="profile"),
    path(
    "delivery-staff/",
    delivery_staff_list,
    name="delivery-staff-list"
),
]