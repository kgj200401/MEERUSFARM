from django.contrib import admin
from .models import Robot,RobotRoute,RobotLog,Schedule,RobotSetting

admin.site.register(Robot)
admin.site.register(RobotRoute)
admin.site.register(RobotLog)
admin.site.register(Schedule)
admin.site.register(RobotSetting)