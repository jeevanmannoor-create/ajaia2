from rest_framework.permissions import BasePermission, SAFE_METHODS
from .models import DocumentShare

class CanAccessDocument(BasePermission):
    """Owners and explicitly shared users can read; editors can also modify."""
    def has_object_permission(self, request, view, obj):
        if obj.owner_id == request.user.id:
            return True
        share = DocumentShare.objects.filter(
            document=obj, shared_with=request.user
        ).first()
        if not share:
            return False
        if request.method in SAFE_METHODS:
            return True
        # Shared editors may update content, but only owners may delete.
        if request.method == "DELETE":
            return False
        return share.permission == DocumentShare.EDITOR
