import copy
import json
from pathlib import Path

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import Client, TestCase

from .models import ContentRevision, SiteContent
from .validation import validate_document

SEED = Path(__file__).resolve().parents[2] / 'frontend' / 'src' / 'data' / 'content.json'


def seed_document():
    return json.loads(SEED.read_text(encoding='utf-8'))


class ValidationTests(TestCase):
    def test_seed_document_is_valid(self):
        self.assertEqual(validate_document(seed_document()), [])

    def test_missing_default_resume_is_reported(self):
        doc = seed_document()
        doc['profile']['default_resume_id'] = 'nope'
        self.assertTrue(any('default resume' in e for e in validate_document(doc)))

    def test_bad_and_duplicate_ids_are_reported(self):
        doc = seed_document()
        doc['resumes'][1]['id'] = 'Tech Roles'
        doc['resumes'][2]['id'] = 'tech'
        errors = validate_document(doc)
        self.assertTrue(any('lowercase' in e for e in errors))
        self.assertTrue(any('more than one' in e for e in errors))

    def test_no_resumes_is_reported(self):
        doc = seed_document()
        doc['resumes'] = []
        self.assertEqual(validate_document(doc), ['Keep at least one resume.'])


class ApiTests(TestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=False)
        self.staff = User.objects.create_user('admin', password='a-long-test-password', is_staff=True)
        self.guest = User.objects.create_user('guest', password='another-long-password')

    def test_public_content_is_404_until_seeded(self):
        self.assertEqual(self.client.get('/api/content/').status_code, 404)

    def test_public_content_returns_document(self):
        SiteContent.objects.create(data=seed_document())
        response = self.client.get('/api/content/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['profile']['name'], 'Yashwardhan Nigam')

    def test_admin_endpoints_require_staff(self):
        SiteContent.objects.create(data=seed_document())
        self.assertEqual(self.client.get('/api/admin/content/').status_code, 401)
        self.client.force_login(self.guest)
        self.assertEqual(self.client.get('/api/admin/content/').status_code, 401)

    def test_login_rejects_wrong_password_and_non_staff(self):
        self.assertEqual(self.client.post('/api/auth/login/', {'username': 'admin', 'password': 'x'}, content_type='application/json').status_code, 401)
        self.assertEqual(self.client.post('/api/auth/login/', {'username': 'guest', 'password': 'another-long-password'}, content_type='application/json').status_code, 401)

    def test_login_then_session_then_logout(self):
        response = self.client.post('/api/auth/login/', {'username': 'admin', 'password': 'a-long-test-password'}, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.client.get('/api/auth/session/').json()['authenticated'])
        self.client.post('/api/auth/logout/')
        self.assertFalse(self.client.get('/api/auth/session/').json()['authenticated'])

    def test_save_creates_revision_and_detects_conflicts(self):
        SiteContent.objects.create(data=seed_document(), updated_by='seed')
        self.client.force_login(self.staff)
        current = self.client.get('/api/admin/content/').json()

        doc = copy.deepcopy(current['data'])
        doc['profile']['headline'] = 'New headline'
        ok = self.client.put('/api/admin/content/', {'data': doc, 'updated_at': current['updated_at']}, content_type='application/json')
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(ContentRevision.objects.count(), 1)
        self.assertEqual(SiteContent.current().data['profile']['headline'], 'New headline')

        stale = self.client.put('/api/admin/content/', {'data': doc, 'updated_at': current['updated_at']}, content_type='application/json')
        self.assertEqual(stale.status_code, 409)

    def test_invalid_save_is_rejected_and_nothing_changes(self):
        SiteContent.objects.create(data=seed_document(), updated_by='seed')
        self.client.force_login(self.staff)
        current = self.client.get('/api/admin/content/').json()
        doc = copy.deepcopy(current['data'])
        doc['resumes'] = []
        response = self.client.put('/api/admin/content/', {'data': doc, 'updated_at': current['updated_at']}, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(ContentRevision.objects.count(), 0)

    def test_import_command_seeds_and_refuses_overwrite(self):
        call_command('import_content', str(SEED))
        self.assertEqual(SiteContent.objects.count(), 1)
        with self.assertRaises(Exception):
            call_command('import_content', str(SEED))
