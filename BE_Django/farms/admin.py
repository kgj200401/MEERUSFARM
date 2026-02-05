from django.contrib import admin
from .models import Farm,FarmSetting,Map,Sector,Plant,PlantPhoto,PhotoDetection,FarmLog

admin.site.register(Farm)
admin.site.register(FarmSetting)
admin.site.register(Map)
admin.site.register(Sector)
admin.site.register(Plant)
admin.site.register(PlantPhoto)
admin.site.register(PhotoDetection)
admin.site.register(FarmLog)