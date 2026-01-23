# accounts/models.py
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    ERD: User
    - username, password는 AbstractUser가 이미 포함
    - name, phone 추가
    """
    name = models.CharField(max_length=50)
    phone = models.CharField(max_length=20, unique=True)

    def __str__(self):
        return f"{self.name}"
