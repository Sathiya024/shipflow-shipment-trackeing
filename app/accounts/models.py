from django.db import models

# Create your models here.
class User(models.Model):
    class Role(models.TextChoices):
        CUSTOMER="customer","Customer"
        ADMIN = "admin","Admin"
        DELIVERY_STAFF = "delivery_staff","Delivery Staff"

    username=models.CharField(
        max_length=150,unique=True  
    )

    email=models.EmailField(max_length=254,unique=True)
    password = models.CharField(max_length=150,blank=True)
    phone_number=models.CharField(max_length=15,blank=True)
    first_name=models.CharField(max_length=30,blank=True)
    last_name=models.CharField(max_length=30,blank=True)
    address=models.TextField(blank=True)
    role=models.CharField(max_length=20,choices=Role.choices,default=Role.CUSTOMER)
    is_active=models.BooleanField(default=True)
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def is_authenticated(self):
        return True

    def set_password(self, raw_password):
        from django.contrib.auth.hashers import make_password
        self.password = make_password(raw_password)

    def check_password(self, raw_password):
        from django.contrib.auth.hashers import check_password
        return check_password(raw_password,self.password)
    

    def __str__(self):
        return self.username

    