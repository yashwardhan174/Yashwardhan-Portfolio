import json

from django.contrib.auth import authenticate, login, logout
from django.db import transaction
from django.http import HttpResponseNotAllowed, JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.http import require_POST

from .models import ContentRevision, SiteContent
from .validation import validate_document


def _body(request):
    try:
        return json.loads(request.body or b'{}')
    except json.JSONDecodeError:
        return None


def _forbidden_for_guests(request):
    return JsonResponse({'error': 'Please sign in again.'}, status=401)


def _staff_only(view):
    def wrapper(request, *args, **kwargs):
        if not (request.user.is_authenticated and request.user.is_staff):
            return _forbidden_for_guests(request)
        return view(request, *args, **kwargs)
    wrapper.__name__ = view.__name__
    return wrapper


def public_content(request):
    """Public: the site content the React app reads."""
    if request.method != 'GET':
        return HttpResponseNotAllowed(['GET'])
    row = SiteContent.current()
    if row is None:
        return JsonResponse({'error': 'No content has been saved yet.'}, status=404)
    response = JsonResponse(row.data, safe=False)
    # Revalidate on every load so an edit shows up immediately
    response['Cache-Control'] = 'no-cache'
    return response


def csrf_token(request):
    """Returns a CSRF token for the browser to send back in X-CSRFToken on POST/PUT requests."""
    return JsonResponse({'csrfToken': get_token(request)})


def session_status(request):
    user = request.user
    signed_in = user.is_authenticated and user.is_staff
    return JsonResponse({'authenticated': signed_in, 'username': user.get_username() if signed_in else ''})


@require_POST
def login_view(request):
    body = _body(request)
    if body is None:
        return JsonResponse({'error': 'Send the username and password as JSON.'}, status=400)
    user = authenticate(request, username=body.get('username', ''), password=body.get('password', ''))
    if user is None or not user.is_staff:
        return JsonResponse({'error': 'Wrong username or password.'}, status=401)
    login(request, user)
    return JsonResponse({'authenticated': True, 'username': user.get_username()})


@require_POST
def logout_view(request):
    logout(request)
    return JsonResponse({'authenticated': False})


@_staff_only
def admin_content(request):
    """Staff only: read the content (GET) or replace it (PUT). PUT must send back the updated_at it read."""
    if request.method == 'GET':
        row = SiteContent.current()
        if row is None:
            return JsonResponse({'data': None, 'updated_at': None})
        return JsonResponse({'data': row.data, 'updated_at': row.updated_at.isoformat()})

    if request.method != 'PUT':
        return HttpResponseNotAllowed(['GET', 'PUT'])

    body = _body(request)
    if body is None or 'data' not in body:
        return JsonResponse({'error': 'Send the content as {"data": ..., "updated_at": ...}.'}, status=400)

    errors = validate_document(body['data'])
    if errors:
        return JsonResponse({'error': ' '.join(errors), 'errors': errors}, status=400)

    username = request.user.get_username()
    with transaction.atomic():
        row = SiteContent.objects.select_for_update().order_by('-id').first()
        if row is not None:
            if body.get('updated_at') != row.updated_at.isoformat():
                return JsonResponse({
                    'error': 'The content was changed somewhere else since you opened the editor. '
                             'Reload the page, then make your edits again.',
                }, status=409)
            ContentRevision.objects.create(data=row.data, saved_by=username)
            row.data = body['data']
            row.updated_by = username
            row.save()
        else:
            row = SiteContent.objects.create(data=body['data'], updated_by=username)
    return JsonResponse({'updated_at': row.updated_at.isoformat()})
