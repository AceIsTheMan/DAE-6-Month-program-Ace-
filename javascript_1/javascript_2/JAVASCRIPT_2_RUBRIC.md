# JavaScript 2 – Where Each Requirement Is Met

Project: **The Far Lands** (`TheFarLands/`), a Django site.
All paths below are inside `TheFarLands/`. Line numbers are as of 12/01/2026.

The project's main JavaScript file is **`accounts/static/accounts/TFL.js`**.
Larger features (the tutorial, logout screen, chat widget) keep their
JavaScript inside their own template files, because they use Django
template tags (like `{% url %}` and `{{ user.username }}`) that only work
inside templates.

---

## ✅ Work with constants for reliability
**File:** `accounts/static/accounts/TFL.js`, lines 95 and 97
```js
const MEDIA_BASE = (typeof TFL_MEDIA_BASE !== 'undefined') ? TFL_MEDIA_BASE : '';
const mediaItems = [ ... ];
```

## ✅ Modify web pages for interaction
| Requirement | File | Line | Code |
|---|---|---|---|
| Find an element **by ID** | `accounts/static/accounts/TFL.js` | 11 | `document.getElementById('rules-checkbox')` |
| Find elements **by class name** | `accounts/static/accounts/TFL.js` | 80 | `document.querySelectorAll('.page')` |
| Find elements **by tag name** | `accounts/static/accounts/TFL.js` | 81 | `document.querySelectorAll('.nav-links a')` (every `<a>` tag in the nav) |
| **Add an attribute** to an element | `accounts/templates/_tutorial.html` | 557 | `dotsBtn.setAttribute('aria-expanded', 'true')` |
| **Change how an element looks** with CSS | `accounts/static/accounts/TFL.js` | 43 | `document.body.style.overflow = 'hidden'` |
| | `accounts/templates/_tutorial.html` | 389 | `spotlight.style.left = left + 'px'` |

## ✅ Direct code flow for logic (`else if`)
**File:** `accounts/static/accounts/TFL.js`, line 112
```js
if (!item.src) {
  ...
} else if (item.type === 'video') {
  ...
} else {
  ...
}
```

## ✅ React to user actions for engagement
| Event | File | Line | Code |
|---|---|---|---|
| `onclick` | `accounts/templates/home.html` | 1741 | `<a href="#" onclick="showPage('home', this)">HOME</a>` |
| `onload` | `accounts/templates/_profile_edit_panel.html` | 212 | `reader.onload = function (ev) { ... }` (profile picture preview) |
| `onload` | `accounts/templates/_profile_edit_panel.html` | 193 | `sourceImg.onload = function () { ... }` |
| `load` | `accounts/templates/_tutorial.html` | 588 | `window.addEventListener('load', function () { play(0); });` |

## ✅ Automate repetition for simplicity (loop)
**File:** `accounts/templates/_tutorial.html`, line 354
```js
for (var i = 0; i < selectors.length; i++) {
  var el = selectors[i] && document.querySelector(selectors[i]);
  ...
}
```
Also: `.forEach(...)` in `accounts/static/accounts/TFL.js`, lines 80–81.

## ✅ Organize data for efficiency (iterated array)
**File:** `accounts/templates/_tutorial.html`, lines 353–354
```js
var selectors = [].concat(step.target);         // the array
for (var i = 0; i < selectors.length; i++) {    // iterated
  var el = selectors[i] && document.querySelector(selectors[i]);  // elements accessed and used
```
Also: the tutorial's `STEPS` array: each step is read with `STEPS[stepIndex]`.

## ✅ Schedule tasks for interactive experiences
**`setInterval` + `clearInterval`, tutorial typing effect**
**File:** `accounts/templates/_tutorial.html`, lines 484 and 490
```js
var timer = setInterval(function () { ... }, TYPE_MS);   // types one letter per tick
...
clearInterval(timer);                                     // stops once the text is done
```
Also: the logout screen's "Loading." dots, `accounts/templates/_logout_screen.html`
lines 94 (`setInterval`) and 103 (`clearInterval`).

---

## ⚠️ Partially met / not met yet
| Requirement | Status |
|---|---|
| **Centralize JavaScript (at most 1 JS file with all JS)** | ⚠️ `TFL.js` is the only `.js` file, but other JavaScript lives in `<script>` blocks inside the Django templates (see note at top). |
| **`onmouseover` event** | ❌ Not used yet. |
| **Custom function with multiple arguments that returns a result** | ⚠️ `showPage(name, link)` in `TFL.js` (line 79) takes 2 arguments but only returns `false`. |
