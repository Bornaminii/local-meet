from django.contrib import admin

from .models import Contact, RecentInteraction

admin.site.register(Contact)
admin.site.register(RecentInteraction)
