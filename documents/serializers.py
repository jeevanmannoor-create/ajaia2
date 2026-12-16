from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import Document, DocumentShare

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
    def validate_password(self, value):
        validate_password(value)
        return value
    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class UserSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email"]


class DocumentSerializer(serializers.ModelSerializer):
    owner = UserSummarySerializer(read_only=True)
    access = serializers.SerializerMethodField()
    class Meta:
        model = Document
        fields = ["id", "title", "content", "owner", "access", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "access", "created_at", "updated_at"]

    def get_access(self, obj):
        user = self.context["request"].user
        if obj.owner_id == user.id:
            return "owner"
        share = DocumentShare.objects.filter(document=obj, shared_with=user).first()
        return share.permission if share else None


class ShareSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    permission = serializers.ChoiceField(choices=DocumentShare.PERMISSIONS, default="viewer")

    def validate_username(self, value):
        try:
            self.user_to_share = User.objects.get(username=value)
        except User.DoesNotExist:
            raise serializers.ValidationError("No user exists with this username.")
        if self.user_to_share.id == self.context["request"].user.id:
            raise serializers.ValidationError("You cannot share a document with yourself.")
        return value

    def save(self, **kwargs):
        document = self.context["document"]
        share, _ = DocumentShare.objects.update_or_create(
            document=document,
            shared_with=self.user_to_share,
            defaults={"permission": self.validated_data["permission"]},
        )
        return share


class DocumentShareSerializer(serializers.ModelSerializer):
    user = UserSummarySerializer(source="shared_with", read_only=True)
    class Meta:
        model = DocumentShare
        fields = ["id", "user", "permission", "created_at"]
