import html
import re

from django import template
from django.utils.safestring import mark_safe

from forum.sanitize import linkify_mentions as _linkify_mentions

register = template.Library()


@register.filter
def linkify_mentions(html_text):
    """Template-filter wrapper around forum.sanitize.linkify_mentions -
    see that function for the actual @mention-linking logic (shared with
    mail.templatetags.mail_extras.render_body so there's exactly one
    implementation)."""
    return mark_safe(_linkify_mentions(html_text))


@register.filter
def eq(a, b):
    """`a == b` as a filter - {% include %}'s `with` clause only accepts
    variables/filter expressions, not inline comparisons/booleans, so
    this (and `or_` below) is how a boolean built from a comparison gets
    passed through an include - see forum/_comments_page.html's dots-menu
    include, which needs "is this my own comment, or am I the Director"
    as a single boolean."""
    return a == b


@register.filter
def ne(a, b):
    """`a != b` as a filter - see `eq` above."""
    return a != b


@register.filter
def or_(a, b):
    """See `eq` above - lets an include chain `x|eq:y|or_:z` instead of
    needing a view-computed boolean for every comment in the list."""
    return bool(a) or bool(b)


@register.filter
def dict_get(mapping, key):
    """Look up `key` in a dict from the template - Django's `.` lookup
    can't take a variable as the key, so `my_reactions|dict_get:post.id`
    stands in for `my_reactions[post.id]` (see forum/views.py, where
    my_reactions maps post id -> the current user's reaction value)."""
    if not mapping:
        return None
    return mapping.get(key)


# Matches an HTML tag or a character reference (&amp; &#39; etc.) - the
# two things a naive substring search must never reach into. Everything
# between them is plain post text, safe to search and wrap.
_SKIP_RE = re.compile(r'(<[^>]+>|&[a-zA-Z0-9#]+;)')


@register.filter
def highlight(html_text, query):
    """Wrap every case-insensitive occurrence of `query` in the visible
    text of `html_text` with <mark>, for the forum search bar (see
    forum.views.forum_index_view). `html_text` is assumed to already be
    sanitized, safe HTML (see forum.sanitize.sanitize_post_html) - this
    only ever inserts a fixed <mark> tag around existing text, so the
    result is still safe to render with `|safe`."""
    if not html_text or not query:
        return html_text
    query = query.strip()
    if not query:
        return html_text

    pattern = re.compile(re.escape(query), re.IGNORECASE)
    parts = _SKIP_RE.split(html_text)
    for i, part in enumerate(parts):
        if part.startswith('<') or part.startswith('&'):
            continue
        parts[i] = pattern.sub(
            lambda m: '<mark class="search-hit">' + m.group(0) + '</mark>', part
        )
    return mark_safe(''.join(parts))


# Matches exactly what forum.sanitize.sanitize_post_html emits for a
# ||redacted|| marker - safe to match non-greedily since the inner text
# was HTML-escaped going in, so it can never contain a literal </span>.
_REDACTED_SPAN_RE = re.compile(r'(<span class="redacted-text">)(.*?)(</span>)')


@register.filter
def redact_for_viewer(html_text, viewer):
    """Blank out the real text of every ||redacted|| span (see
    forum.sanitize) for everyone except the Director - an empty bar the
    same length, so there's nothing to read even by hovering, copying or
    viewing page source. The Director's own page load is left untouched:
    same markup, same hover-to-reveal behavior as always.

    `viewer` is either a bool (is the viewer the Director?) or the user
    itself - passing `user` is safe for logged-out visitors too."""
    if not isinstance(viewer, bool):
        viewer = getattr(viewer, 'is_director', False)
    if not html_text or viewer:
        return html_text
    return _REDACTED_SPAN_RE.sub(_blank_redaction, html_text)


def _blank_redaction(match):
    # Same length as the hidden text, but nothing in it: en spaces keep
    # the bar's width (and still wrap), with no word to hover, copy or
    # find in the page source.
    visible = html.unescape(re.sub(r'<[^>]+>', '', match.group(2)))
    return match.group(1) + '\u2002' * max(1, len(visible)) + match.group(3)
