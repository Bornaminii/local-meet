from django.conf import settings
from django.db import models


class Contact(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="contacts",
    )
    contact = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="contacted_by",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["owner", "contact"], name="contacts_unique_owner_contact"),
            models.CheckConstraint(
                condition=~models.Q(owner=models.F("contact")),
                name="contacts_no_self_contact",
            ),
        ]
        ordering = ["contact__username"]

    def __str__(self) -> str:
        return f"{self.owner_id} -> {self.contact_id}"


class RecentInteraction(models.Model):
    class Activity(models.TextChoices):
        INVITED = "invited", "Invited"
        ACCEPTED = "accepted", "Accepted"
        JOINED = "joined", "Joined"
        ENDED = "ended", "Ended"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recent_interactions",
    )
    other_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recent_with",
    )
    last_meeting = models.ForeignKey(
        "meetings.Meeting",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recent_interactions",
    )
    last_activity = models.CharField(max_length=16, choices=Activity.choices)
    last_interacted_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["owner", "other_user"], name="contacts_unique_recent_pair"),
            models.CheckConstraint(
                condition=~models.Q(owner=models.F("other_user")),
                name="contacts_no_self_recent",
            ),
        ]
        ordering = ["-last_interacted_at"]

    def __str__(self) -> str:
        return f"{self.owner_id} recent {self.other_user_id}"
