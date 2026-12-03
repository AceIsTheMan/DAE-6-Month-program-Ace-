import re

from django import template
from django.utils.safestring import mark_safe

from forum.sanitize import embed_image_links, has_image_link, linkify_mentions

register = template.Library()

_WORD_RE = re.compile(r'\S+')


def _redact_html(html_text):
    """Word-shaped blackout bars in place of real text, whitespace/<br>
    breaks preserved - "spaces where words are supposed to be" (see
    Conversation.is_admin_only's docstring). Message bodies are already-
    sanitized plain text with only <br> tags in them (see forum.sanitize.
    sanitize_post_html), so a plain split on <br> is enough - there's
    nothing else to walk around."""
    if not html_text:
        return ''
    parts = html_text.split('<br>')
    return '<br>'.join(_WORD_RE.sub(lambda m: '█' * len(m.group(0)), part) for part in parts)


@register.filter
def render_body(message, viewer):
    """The message body actually safe to render for `viewer` - real
    content (with @mentions linkified and any bare GIF/image link turned
    into an inline preview - see forum.sanitize.embed_image_links) if
    this isn't confidential Director<->Admin mail or `viewer` is
    authorized to see it (see accounts.models.CustomUser.is_moderator), a
    word-shaped blackout otherwise. Redaction happens BEFORE any
    linkifying/embedding could apply, not after, so there's no risk of a
    mention link's or embed's own markup getting chewed up by the
    blackout substitution - and a redacted message never leaks an image
    preview either."""
    if message.is_admin_only and not (viewer.is_authenticated and viewer.is_moderator):
        return mark_safe(_redact_html(message.body))
    return mark_safe(embed_image_links(linkify_mentions(message.body)))


register.filter('has_image_link', has_image_link)


@register.filter
def ne(a, b):
    """`a != b` as a filter - {% include %}'s `with` clause only accepts
    variables/filter expressions, not inline comparisons, so this (and
    `eq` below) is how a boolean built from a comparison gets passed
    through an include, e.g. show_friend=message.sender_id|ne:user.id."""
    return a != b


@register.filter
def eq(a, b):
    """See `ne` above - the same need, the other direction."""
    return a == b


@register.filter
def warn_sender_display(message, viewer):
    """The sender name to show for this message - masked to "Moderation
    Team" when it's the undeletable Directive delivering a Report-flow
    Warning (see mail.models.Warning, source=REPORT) and `viewer` isn't
    the Director. The real sender is still stored in the DB either way -
    only the Director can trace who actually sent it (see the Dashboard's
    Admin Logs panel)."""
    warning = getattr(message, 'warning', None)
    if warning and warning.source == 'report' and not (viewer.is_authenticated and viewer.is_director):
        return 'Moderation Team'
    return message.sender.username


@register.filter
def can_delete_message(message, viewer):
    """Whether `viewer` may soft-delete this message - see
    mail.views.mail_message_delete. Never true for a DIRECTIVE (no
    delete route exists for that category anywhere, on purpose)."""
    if not viewer.is_authenticated or message.conversation.category == 'directive':
        return False
    return message.sender_id == viewer.pk or viewer.is_moderator


@register.filter
def admin_only_media_blocked(message, viewer):
    """Whether `viewer` must see a solid blackout box instead of this
    message's real image/video - see mail.views.mail_message_media for
    why the underlying file is ALSO gated at the serving layer, not just
    hidden here (a template-only block is cosmetic; the raw MEDIA_URL
    would still work if guessed)."""
    return bool(message.is_admin_only and not (viewer.is_authenticated and viewer.is_moderator))


def _dm_partner_membership(conversation, viewer):
    """The other participant's membership row in a 1:1 DM, or None.

    Deliberately reads `conversation.memberships.all()` and filters in
    Python instead of `.exclude(user=viewer)` - calling `.exclude()` on
    the manager builds a fresh queryset and bypasses the
    `prefetch_related('memberships__user')` cache the sidebar list views
    (mail.views.mail_social / mail_social_thread) rely on, which used to
    mean one extra query per conversation rendered in the sidebar. `.all()`
    is the one manager call Django's prefetch cache actually serves."""
    for membership in conversation.memberships.all():
        if membership.user_id != viewer.id:
            return membership
    return None


@register.filter
def conversation_display_name(conversation, viewer):
    """What to show as a Social conversation's name/title.

    A real group (see mail.models.Conversation.is_group) shows its title,
    or "Group Chat" if none was set. A 1:1 DM has no host/title concept
    at all - it just shows the other participant's username, not a
    generic "Direct Message" label, since a DM between two individuals
    isn't a group of one host + one member."""
    if conversation.is_group:
        return conversation.title or 'Group Chat'
    membership = _dm_partner_membership(conversation, viewer)
    return membership.user.username if membership else 'Direct Message'


@register.filter
def dm_partner(conversation, viewer):
    """The other account in a 1:1 DM (for showing their profile picture
    next to their name in the conversation header) - None for a group,
    where there's no single "other person" to show."""
    if conversation.is_group:
        return None
    membership = _dm_partner_membership(conversation, viewer)
    return membership.user if membership else None


# ── Dots-menu toggle state ───────────────────────────────────────────
# The Save/Friend/Mute/Block buttons in _dots_menu.html are toggles, so
# their label has to match the real state - otherwise a "Mute" click on
# someone already muted would actually unmute them. These look the state
# up per row so every page that includes the menu shows the right label.

@register.filter
def saved_by(message, user):
    """True if `user` has this message in their Saved tab."""
    from mail.models import SavedMessage
    if not getattr(user, 'is_authenticated', False):
        return False
    return SavedMessage.objects.filter(user=user, message=message).exists()


def _has_relationship(viewer, target, kind):
    from mail.models import UserRelationship
    if not getattr(viewer, 'is_authenticated', False) or viewer == target:
        return False
    return UserRelationship.objects.filter(from_user=viewer, to_user=target, kind=kind).exists()


@register.filter
def muted_by(target, viewer):
    """True if `viewer` has muted `target`."""
    from mail.models import UserRelationship
    return _has_relationship(viewer, target, UserRelationship.MUTE)


@register.filter
def blocked_by(target, viewer):
    """True if `viewer` has blocked `target`."""
    from mail.models import UserRelationship
    return _has_relationship(viewer, target, UserRelationship.BLOCK)


@register.filter
def friend_state_for(target, viewer):
    """`viewer`'s friend state toward `target` - see FriendRequest.state_between."""
    from mail.models import FriendRequest
    if not getattr(viewer, 'is_authenticated', False) or viewer == target:
        return 'none'
    return FriendRequest.state_between(viewer, target)


@register.filter
def pending_request_to(target, viewer):
    """The pending FriendRequest `target` sent `viewer`, if any - needed
    for the dots-menu's Accept/Decline buttons."""
    from mail.models import FriendRequest
    if not getattr(viewer, 'is_authenticated', False) or viewer == target:
        return None
    return FriendRequest.objects.filter(from_user=target, to_user=viewer, status=FriendRequest.PENDING).first()
