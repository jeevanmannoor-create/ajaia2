from django.conf import settings
from django.db import models

class Document(models.Model):
    title = models.CharField(max_length=200, default="Untitled document")
    # TipTap JSON is stored as structured data so formatting survives reloads.
    content = models.JSONField(default=dict, blank=True)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="owned_documents"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title


class DocumentShare(models.Model):
    VIEWER = "viewer"
    EDITOR = "editor"
    PERMISSIONS = [(VIEWER, "Viewer"), (EDITOR, "Editor")]

    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name="shares")
    shared_with = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="document_shares"
    )
    permission = models.CharField(max_length=10, choices=PERMISSIONS, default=VIEWER)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["document", "shared_with"], name="unique_document_share")
        ]

    def __str__(self):
        return f"{self.document_id} -> {self.shared_with_id} ({self.permission})"
