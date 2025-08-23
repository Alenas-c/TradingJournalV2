from celery import Celery
from celery.schedules import crontab
from config import settings

# Create Celery instance
celery_app = Celery(
    "trading_journal",
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=["tasks"]
)

# Configure Celery
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    beat_schedule={
        # Sync all accounts daily at 6 AM UTC
        "sync-accounts-daily": {
            "task": "tasks.sync_all_accounts",
            "schedule": crontab(hour=6, minute=0),
        },
        # Sync trades every 4 hours
        "sync-trades-regularly": {
            "task": "tasks.sync_all_trades",
            "schedule": crontab(minute=0, hour="*/4"),
        },
        # Update performance snapshots daily at 7 AM UTC
        "update-performance-daily": {
            "task": "tasks.update_performance_snapshots",
            "schedule": crontab(hour=7, minute=0),
        },
    },
)
