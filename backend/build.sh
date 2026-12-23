#!/usr/bin/env bash
# Run on the host at each deploy: install, collect static files, update the database.
set -o errexit
pip install -r requirements.txt
python manage.py collectstatic --noinput
python manage.py migrate --noinput
# Loads the seed content once. Later deploys skip it, so edits made in /admin are kept.
python manage.py import_content || echo "Content already loaded; keeping the saved version."
# Creates the admin login from DJANGO_SUPERUSER_* variables once. Later deploys skip it.
if [ -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]; then
  python manage.py createsuperuser --noinput --username "${DJANGO_SUPERUSER_USERNAME:-owner}" --email "${DJANGO_SUPERUSER_EMAIL:-admin@example.com}" || echo "Admin user already exists."
fi
