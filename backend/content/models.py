from django.db import models


class SiteContent(models.Model):
    """One row holding the whole site document, the same shape as frontend content.json."""

    data = models.JSONField()
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=150, blank=True)

    class Meta:
        verbose_name = 'site content'

    def __str__(self):
        return f'Site content (updated {self.updated_at:%Y-%m-%d %H:%M})'

    @classmethod
    def current(cls):
        return cls.objects.order_by('-id').first()


class ContentRevision(models.Model):
    """A copy of the content from before each save, so any change can be rolled back."""

    data = models.JSONField()
    saved_at = models.DateTimeField(auto_now_add=True)
    saved_by = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ['-saved_at']

    def __str__(self):
        return f'Revision from {self.saved_at:%Y-%m-%d %H:%M} by {self.saved_by or "unknown"}'
