def is_admin(user):
    return user.is_authenticated and user.role == "admin"


def is_delivery_staff(user):
    return user.is_authenticated and user.role == "delivery_staff"