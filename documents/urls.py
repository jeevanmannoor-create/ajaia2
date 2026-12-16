from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DocumentViewSet, register, login, me, import_file

router = DefaultRouter()
router.register("documents", DocumentViewSet, basename="document")

urlpatterns = [
    path("auth/register/", register),
    path("auth/login/", login),
    path("auth/me/", me),
    path("import/", import_file),
    path("", include(router.urls)),
]
