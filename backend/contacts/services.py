from django.db.models import Q
from rest_framework.exceptions import NotFound, ValidationError

from accounts.models import User

from .models import Contact, RecentInteraction


def search_users(*, actor: User, query: str, limit: int = 20) -> list[dict]:
    query = query.strip().lower()
    if len(query) < 1:
        return []
    users = (
        User.objects.filter(is_active=True, username__icontains=query)
        .exclude(id=actor.id)
        .order_by("username")[:limit]
    )
    contact_ids = set(
        Contact.objects.filter(owner=actor, contact_id__in=[user.id for user in users]).values_list(
            "contact_id", flat=True
        )
    )
    results = []
    for user in users:
        results.append(
            {
                "id": user.id,
                "username": user.username,
                "display_name": user.display_name,
                "is_contact": user.id in contact_ids,
            }
        )
    return results


def list_contacts(*, owner: User, query: str = "") -> list[Contact]:
    qs = Contact.objects.filter(owner=owner).select_related("contact")
    query = query.strip().lower()
    if query:
        qs = qs.filter(Q(contact__username__icontains=query) | Q(contact__display_name__icontains=query))
    return list(qs)


def add_contact(*, owner: User, username: str) -> Contact:
    username = username.strip().lower()
    try:
        other = User.objects.get(username=username, is_active=True)
    except User.DoesNotExist as exc:
        raise NotFound("User not found.") from exc
    if other.id == owner.id:
        raise ValidationError("You cannot add yourself as a contact.")
    contact, _created = Contact.objects.get_or_create(owner=owner, contact=other)
    return contact


def remove_contact(*, owner: User, contact_id: int) -> None:
    deleted, _ = Contact.objects.filter(owner=owner, id=contact_id).delete()
    if not deleted:
        raise NotFound("Contact not found.")


def record_recent(*, owner: User, other_user: User, meeting, activity: str) -> None:
    if owner.id == other_user.id:
        return
    RecentInteraction.objects.update_or_create(
        owner=owner,
        other_user=other_user,
        defaults={"last_meeting": meeting, "last_activity": activity},
    )


def record_recent_pair(*, user_a: User, user_b: User, meeting, activity: str) -> None:
    record_recent(owner=user_a, other_user=user_b, meeting=meeting, activity=activity)
    record_recent(owner=user_b, other_user=user_a, meeting=meeting, activity=activity)


def list_recents(*, owner: User) -> list[RecentInteraction]:
    return list(
        RecentInteraction.objects.filter(owner=owner).select_related("other_user", "last_meeting")
    )
