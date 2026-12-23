from django.contrib import admin

from .models import ContentRevision, SiteContent


@admin.register(SiteContent)
class SiteContentAdmin(admin.ModelAdmin):
    list_display = ('__str__', 'updated_by')
    readonly_fields = ('updated_at', 'updated_by')


@admin.register(ContentRevision)
class ContentRevisionAdmin(admin.ModelAdmin):
    list_display = ('saved_at', 'saved_by')
    readonly_fields = ('saved_at', 'saved_by', 'data')
