from celery import shared_task

from .services import expire_pending_invitations as expire_pending_invitations_service


@shared_task(name="invitations.tasks.expire_pending_invitations")
def expire_pending_invitations() -> int:
    return expire_pending_invitations_service()
