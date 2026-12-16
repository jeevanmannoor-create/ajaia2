from pathlib import Path
from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import generics, status, viewsets
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view, permission_classes, authentication_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from .models import Document, DocumentShare
from .permissions import CanAccessDocument
from .serializers import (
    RegisterSerializer, DocumentSerializer, ShareSerializer, DocumentShareSerializer
)

User = get_user_model()

@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        "user": {"id": user.id, "username": user.username, "email": user.email},
        "token": token.key,
    }, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    from django.contrib.auth import authenticate
    user = authenticate(
        username=request.data.get("username"),
        password=request.data.get("password"),
    )
    if not user:
        return Response({"detail": "Invalid username or password."}, status=400)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        "user": {"id": user.id, "username": user.username, "email": user.email},
        "token": token.key,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response({
        "id": request.user.id,
        "username": request.user.username,
        "email": request.user.email,
    })


class DocumentViewSet(viewsets.ModelViewSet):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated, CanAccessDocument]

    def get_queryset(self):
        user = self.request.user
        return Document.objects.filter(
            Q(owner=user) | Q(shares__shared_with=user)
        ).select_related("owner").distinct()

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["get", "post"], url_path="shares")
    def shares(self, request, pk=None):
        document = self.get_object()
        if request.method == "GET":
            if document.owner_id != request.user.id:
                return Response({"detail": "Only the owner can view the share list."}, status=403)
            return Response(DocumentShareSerializer(
                document.shares.select_related("shared_with"), many=True
            ).data)

        if document.owner_id != request.user.id:
            return Response({"detail": "Only the owner can manage sharing."}, status=403)
        serializer = ShareSerializer(
            data=request.data, context={"request": request, "document": document}
        )
        serializer.is_valid(raise_exception=True)
        share = serializer.save()
        return Response(DocumentShareSerializer(share).data, status=201)

    @shares.mapping.delete
    def remove_share(self, request, pk=None):
        document = self.get_object()
        if document.owner_id != request.user.id:
            return Response({"detail": "Only the owner can manage sharing."}, status=403)
        username = request.query_params.get("username")
        if not username:
            return Response({"detail": "Provide ?username=..."},
                            status=400)
        deleted, _ = DocumentShare.objects.filter(
            document=document, shared_with__username=username
        ).delete()
        if not deleted:
            return Response({"detail": "Share not found."}, status=404)
        return Response(status=204)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@authentication_classes([TokenAuthentication])
def import_file(request):
    uploaded = request.FILES.get("file")
    if not uploaded:
        return Response({"detail": "Choose a .txt or .md file."}, status=400)
    suffix = Path(uploaded.name).suffix.lower()
    if suffix not in {".txt", ".md"}:
        return Response({"detail": "Only .txt and .md files are supported."}, status=400)
    if uploaded.size > 2 * 1024 * 1024:
        return Response({"detail": "File must be 2 MB or smaller."}, status=400)
    try:
        text = uploaded.read().decode("utf-8-sig")
    except UnicodeDecodeError:
        return Response({"detail": "File must use UTF-8 encoding."}, status=400)

    # Import as plain paragraph text. Markdown source is retained as text for now.
    content = {
        "type": "doc",
        "content": [
            {"type": "paragraph", "content": [{"type": "text", "text": line}]}
            if line else {"type": "paragraph"}
            for line in text.splitlines()
        ] or [{"type": "paragraph"}],
    }
    doc = Document.objects.create(
        owner=request.user,
        title=Path(uploaded.name).stem[:200] or "Imported document",
        content=content,
    )
    return Response(DocumentSerializer(doc, context={"request": request}).data, status=201)
