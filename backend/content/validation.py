import re

SLUG = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
REQUIRED_SECTIONS = ['profile', 'experience', 'projects', 'skills', 'certifications', 'resumes']


def validate_document(doc):
    """Returns a list of problems that would break the site. An empty list means the content is fine."""
    if not isinstance(doc, dict):
        return ['The content must be an object.']

    errors = [f'The "{key}" section is missing.' for key in REQUIRED_SECTIONS if key not in doc]
    resumes = doc.get('resumes')
    if not isinstance(resumes, list) or not resumes:
        errors.append('Keep at least one resume.')
        return errors

    seen = set()
    for i, resume in enumerate(resumes):
        label = (resume.get('label') or '').strip() or f'Resume {i + 1}'
        rid = resume.get('id') or ''
        if not SLUG.match(rid):
            errors.append(f'{label}: the id must use lowercase letters, numbers and hyphens.')
        if rid in seen:
            errors.append(f'{label}: the id "{rid}" is used by more than one resume.')
        seen.add(rid)
        if not (resume.get('label') or '').strip():
            errors.append(f'Resume {i + 1}: give it a name.')
        for key in ('experience', 'projects', 'skills', 'certifications'):
            if not isinstance(resume.get(key), list):
                errors.append(f'{label}: {key} must be a list.')

    if doc.get('profile', {}).get('default_resume_id') not in seen:
        errors.append('The default resume must be one of the resumes in the list.')
    return errors
