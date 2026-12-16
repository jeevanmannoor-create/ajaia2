from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Document, DocumentShare

User = get_user_model()

class DocumentApiTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner", password="strong-pass-123")
        self.viewer = User.objects.create_user(username="viewer", password="strong-pass-123")
        self.editor = User.objects.create_user(username="editor", password="strong-pass-123")
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    def test_owner_can_create_and_reopen_document(self):
        response = self.client.post("/api/documents/", {
            "title": "Project notes",
            "content": {"type": "doc", "content": [{"type": "paragraph"}]},
        }, format="json")
        self.assertEqual(response.status_code, 201)
        document_id = response.data["id"]
        reopened = self.client.get(f"/api/documents/{document_id}/")
        self.assertEqual(reopened.status_code, 200)
        self.assertEqual(reopened.data["title"], "Project notes")
        self.assertEqual(reopened.data["content"]["type"], "doc")

    def test_viewer_can_read_but_cannot_edit(self):
        doc = Document.objects.create(owner=self.owner, title="Shared")
        DocumentShare.objects.create(document=doc, shared_with=self.viewer, permission="viewer")
        self.client.force_authenticate(self.viewer)
        self.assertEqual(self.client.get(f"/api/documents/{doc.id}/").status_code, 200)
        denied = self.client.patch(f"/api/documents/{doc.id}/", {"title": "Changed"}, format="json")
        self.assertEqual(denied.status_code, 403)

    def test_editor_can_update_shared_document(self):
        doc = Document.objects.create(owner=self.owner, title="Shared")
        DocumentShare.objects.create(document=doc, shared_with=self.editor, permission="editor")
        self.client.force_authenticate(self.editor)
        response = self.client.patch(f"/api/documents/{doc.id}/", {"title": "Updated"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["title"], "Updated")

    def test_unshared_user_cannot_access_document(self):
        doc = Document.objects.create(owner=self.owner, title="Private")
        outsider = User.objects.create_user(username="outsider", password="strong-pass-123")
        self.client.force_authenticate(outsider)
        self.assertEqual(self.client.get(f"/api/documents/{doc.id}/").status_code, 404)

    def test_shared_editor_cannot_delete_document(self):
        doc = Document.objects.create(owner=self.owner, title="Keep me")
        DocumentShare.objects.create(document=doc, shared_with=self.editor, permission="editor")
        self.client.force_authenticate(self.editor)
        response = self.client.delete(f"/api/documents/{doc.id}/")
        self.assertEqual(response.status_code, 403)
        self.assertTrue(Document.objects.filter(pk=doc.id).exists())

    def test_owner_can_grant_and_revoke_access(self):
        doc = Document.objects.create(owner=self.owner, title="Share flow")
        granted = self.client.post(
            f"/api/documents/{doc.id}/shares/",
            {"username": self.viewer.username, "permission": "viewer"},
            format="json",
        )
        self.assertEqual(granted.status_code, 201)
        self.assertEqual(granted.data["permission"], "viewer")
        revoked = self.client.delete(
            f"/api/documents/{doc.id}/shares/?username={self.viewer.username}"
        )
        self.assertEqual(revoked.status_code, 204)
        self.client.force_authenticate(self.viewer)
        self.assertEqual(self.client.get(f"/api/documents/{doc.id}/").status_code, 404)

    def test_txt_upload_creates_editable_document(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        upload = SimpleUploadedFile("meeting-notes.txt", b"First line\nSecond line", content_type="text/plain")
        response = self.client.post("/api/import/", {"file": upload}, format="multipart")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["title"], "meeting-notes")
        self.assertEqual(response.data["content"]["type"], "doc")
        first_text = response.data["content"]["content"][0]["content"][0]["text"]
        self.assertEqual(first_text, "First line")

    def test_upload_rejects_unsupported_extension(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        upload = SimpleUploadedFile("notes.pdf", b"not a pdf", content_type="application/pdf")
        response = self.client.post("/api/import/", {"file": upload}, format="multipart")
        self.assertEqual(response.status_code, 400)

    def test_only_owner_can_list_shares(self):
        doc = Document.objects.create(owner=self.owner, title="Private shares")
        DocumentShare.objects.create(document=doc, shared_with=self.viewer, permission="viewer")
        self.client.force_authenticate(self.viewer)
        response = self.client.get(f"/api/documents/{doc.id}/shares/")
        self.assertEqual(response.status_code, 403)
