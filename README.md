# Interactive Card Details Form

[![Live site](https://img.shields.io/badge/live-demo-6c3ff0?style=flat-square&logo=vercel)](https://live-preview-panel.vercel.app)
[![Repo](https://img.shields.io/badge/code-github-181717?style=flat-square&logo=github)](https://github.com/dimetuuna/interactive-card-details-form)
[![HTML](https://img.shields.io/badge/html-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS](https://img.shields.io/badge/css-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/javascript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

A card details form with a **live preview**: everything you type is reflected on the card
as you type, and every field is validated with a tag that tells you what is missing and
how to fix it.

No frameworks, no build step — open `index.html` and it works.

This is a solution to the [Interactive card details form challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/interactive-card-details-form-XpS8cKZDWw).

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Screenshots](#screenshots)
  - [Links](#links)
- [My process](#my-process)
  - [Built with](#built-with)
  - [What I learned](#what-i-learned)
  - [Continued development](#continued-development)
  - [Useful resources](#useful-resources)
- [Author](#author)
- [Acknowledgments](#acknowledgments)

## Overview

### The challenge

Users should be able to:

- Fill in the form and see the card details update in real-time
- Receive error messages when the form is submitted if:
  - Any input field is empty
  - The card number, expiry date, or CVC fields are in the wrong format
- View the optimal layout depending on their device's screen size
- See hover, active, and focus states for interactive elements on the page

### Screenshots

**Desktop — empty state**

![Desktop empty state](./screenshots/desktop.png)

**Desktop — validation state**

![Desktop validation state](./screenshots/desktop-error-state.png)

**Desktop — completed state**

![Desktop completed state](./screenshots/desktop-complete-state.png)

**Mobile**

![Mobile](./screenshots/mobile.png)

### Links

- Live site: [https://live-preview-panel.vercel.app](https://live-preview-panel.vercel.app)
- Source code: [https://github.com/dimetuuna/interactive-card-details-form](https://github.com/dimetuuna/interactive-card-details-form)
- Frontend Mentor solution: [https://www.frontendmentor.io/solutions/live-preview-card-form-with-vanilla-js-validation-tags-and-a11y-ZaPCYbImEq](https://www.frontendmentor.io/solutions/live-preview-card-form-with-vanilla-js-validation-tags-and-a11y-ZaPCYbImEq)
- Part of my portfolio: [https://dimetuuna.github.io/portfolio/en/](https://dimetuuna.github.io/portfolio/en/)

## My process

### Built with

- Semantic HTML5 (`<form>`, `<label>`, `aria-invalid`, `aria-describedby`, `role="alert"`)
- CSS custom properties for every colour and size in the challenge style guide
- CSS Grid for the layout, Flexbox for the error messages
- Mobile-first workflow with a single breakpoint at `1024px`
- CSS container query units (`cqw`) so the card typography scales with the card
- Vanilla JavaScript — no dependencies, no build step
- Git and GitHub for version control, Vercel for deployment

### What I learned

**1. A gradient border with `border-image` breaks on rounded corners, but two backgrounds do not.**

The design asks for a violet-to-purple gradient on the focused input. `border-image` does
not respect `border-radius`, so the trick is to stack two background layers instead: a
solid one clipped to `padding-box` and the gradient clipped to `border-box`. The
gradient shows through the 1px border area and the solid layer covers the middle.

```css
.input:focus {
  outline: none;
  border-color: transparent;
  background-image:
    linear-gradient(var(--white), var(--white)),
    linear-gradient(90deg, var(--violet-400), var(--purple-300));
  background-origin: padding-box, border-box;
  background-clip: padding-box, border-box;
}
```

**2. Container query units make a component scale without a single media query.**

The card preview is a PNG background with text on top. The text has to scale with the
card, and the card changes size between the 375px and 1440px layouts. Declaring the card
as a container and sizing its children in `cqw` means the typography follows the card
instead of the viewport.

```css
.card {
  container-type: inline-size;
}

.card__number {
  font-size: 6.3cqw;   /* 6.3% of the card width */
}
```

**3. Reformatting an input while typing destroys the caret — unless you count characters.**

The card number is grouped in blocks of four as you type. Rewriting `input.value` sends
the caret to the end of the field, so editing the middle of a number was impossible.
The fix is to count how many characters were before the caret, then find the same
position in the reformatted string.

```js
function caretAfterChars(value, count) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < value.length; i++) {
    if (!/\s/.test(value[i]) && ++seen === count) return i + 1;
  }
  return value.length;
}
```

Counting *characters* instead of *digits* matters: the card number accepts letters on
purpose (the challenge design shows `9591 6489 6389 101E`), and a letter typed at the
end must leave the caret after the letter, not before it.

**4. One error per logical field, not per input.**

The expiry date is two inputs but one field, so they share a single message. A validator
returns what is missing, how to fix it, and which inputs are actually at fault, so only
the offending input gets `aria-invalid="true"`.

```js
const validators = {
  name: (f) => {
    const parts = f.inputs[0].value.trim().split(/\s+/).filter(Boolean);
    if (parts.length < 3) {
      return { tag: "Faltan los 2 apellidos", hint: "Ej: Felicia Leire Blanco", bad: f.inputs };
    }
    return null;
  },
};
```

**5. Validate on blur, but do not shout at fields the user has not touched yet.**

Tabbing through an empty form should not paint five red boxes. The blur handler only
complains when the field has content or was already flagged as invalid.

```js
input.addEventListener("blur", () => {
  const touched = input.value.trim() !== "" || input.getAttribute("aria-invalid") === "true";
  if (touched) validateField(key);
});
```

### Continued development

- Move the validation rules into pure functions (`validateCardNumber(value)`) so they can
  be unit tested without touching the DOM.
- Split the JavaScript into ES modules and add a small test suite for the formatters.
- Add a `prefers-reduced-motion` guard for the transitions.
- Persist the in-progress form in `sessionStorage` so a reload does not lose it.

### Useful resources

- [MDN — CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)
- [MDN — `background-clip` and multiple backgrounds](https://developer.mozilla.org/en-US/docs/Web/CSS/background-clip)
- [MDN — `InputEvent.selectionStart`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/selectionStart)
- [MDN — ARIA: `aria-invalid`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-invalid)
- [W3C WAI — Forms tutorial](https://www.w3.org/WAI/tutorials/forms/)
- [WebAIM — Contrast checker](https://webaim.org/resources/contrastchecker/)


## Related projects

More front-end work by [Pablo Bermejo](https://github.com/dimetuuna):

- [Portfolio](https://github.com/dimetuuna/portfolio) — the bilingual Next.js site that presents this and every other project.
- [Multi-step Form](https://github.com/dimetuuna/multi-step-form) — a four-step subscription flow built with Vite and TypeScript.
- [Blog Preview Card](https://github.com/dimetuuna/blog-preview-card) — a blog card with hover and focus states in plain HTML and CSS.


## Author

- Website — [Pablo Bermejo Pérez](https://dimetuuna.github.io/portfolio/en/)
- GitHub — [@dimetuuna](https://github.com/dimetuuna)
- Frontend Mentor — [challenge](https://www.frontendmentor.io/challenges/interactive-card-details-form-XpS8cKZDWw)

## Acknowledgments

Design and challenge by [Frontend Mentor](https://www.frontendmentor.io). The colour
palette, typography and layout come from the challenge `style-guide.md`.
