from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import UserSetting

User = get_user_model()

class MeSerializer(serializers.ModelSerializer):
    # 비밀번호 변경용(선택)
    current_password = serializers.CharField(write_only=True, required=False)
    new_password = serializers.CharField(write_only=True, required=False)

    profile_image_url = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "date_joined",
            "first_name",
            "profile_image",
            "profile_image_url",
            "current_password",
            "new_password",
        ]
        extra_kwargs = {
            "email": {"read_only": True},  # 이메일 변경 막고 싶으면
        }

    def get_profile_image_url(self, obj):
        request = self.context.get("request")
        if obj.profile_image and hasattr(obj.profile_image, "url"):
            # 절대 URL로 내려주기
            return request.build_absolute_uri(obj.profile_image.url) if request else obj.profile_image.url
        return None

    def validate(self, attrs):
        cur = attrs.get("current_password")
        new = attrs.get("new_password")

        if (cur and not new) or (new and not cur):
            raise serializers.ValidationError("비밀번호 변경은 current_password와 new_password를 함께 보내야 합니다.")
        if new and len(new) < 8:
            raise serializers.ValidationError("새 비밀번호는 8자 이상이어야 합니다.")
        return attrs

    def update(self, instance, validated_data):
        cur = validated_data.pop("current_password", None)
        new = validated_data.pop("new_password", None)

        # 이름은 first_name에 저장(원하면 name 필드로 변경)
        # React에서 name 보내면 first_name으로 맵핑하려면 View에서 처리하거나 여기서 처리
        # 여기서는 first_name을 직접 받는다고 가정.
        for k, v in validated_data.items():
            setattr(instance, k, v)

        # 비밀번호 변경
        if cur and new:
            if not instance.check_password(cur):
                raise serializers.ValidationError({"current_password": "현재 비밀번호가 올바르지 않습니다."})
            instance.set_password(new)

        instance.save()
        return instance


class MeAlarmsSerializer(serializers.ModelSerializer):
    alarms = serializers.SerializerMethodField()

    class Meta:
        model = UserSetting
        fields = ["alarms", "updated_at"]

    def get_alarms(self, obj):
        return {
            "all": obj.all_alarm,
            "batteryIssue": obj.battery_issue_alarm,
            "obstacle": obj.obstacle_alarm,
            "temperatureRisk": obj.temperature_risk_alarm,
            "humidityRisk": obj.humidity_risk_alarm,
            "soilMoistureLow": obj.soil_moisture_low_alarm,
        }


class MeThresholdsSerializer(serializers.ModelSerializer):
    thresholds = serializers.SerializerMethodField()

    class Meta:
        model = UserSetting
        fields = ["thresholds", "updated_at"]

    def get_thresholds(self, obj):
        return {
            "temperature": obj.temperature_threshold,
            "humidity": obj.humidity_threshold,
            "soilMoisture": obj.soil_moisture_threshold,
            "ph": obj.ph_threshold,
            "npk": obj.npk_threshold,
            "illumination": obj.illumination_threshold,
        }
