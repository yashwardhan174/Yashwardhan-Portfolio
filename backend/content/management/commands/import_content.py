import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from content.models import SiteContent
from content.validation import validate_document

DEFAULT_PATH = Path(__file__).resolve().parents[4] / 'frontend' / 'src' / 'data' / 'content.json'


class Command(BaseCommand):
    help = 'Load content.json into the database. Run once to seed, or with --replace to overwrite.'

    def add_arguments(self, parser):
        parser.add_argument('path', nargs='?', default=str(DEFAULT_PATH))
        parser.add_argument('--replace', action='store_true', help='Overwrite the content already in the database.')

    def handle(self, *args, **options):
        doc = json.loads(Path(options['path']).read_text(encoding='utf-8'))
        errors = validate_document(doc)
        if errors:
            raise CommandError(' '.join(errors))

        row = SiteContent.current()
        if row and not options['replace']:
            raise CommandError('Content already exists. Use --replace to overwrite it.')
        if row:
            row.data = doc
            row.updated_by = 'import_content'
            row.save()
        else:
            SiteContent.objects.create(data=doc, updated_by='import_content')
        self.stdout.write(self.style.SUCCESS(f'Imported content from {options["path"]}'))
