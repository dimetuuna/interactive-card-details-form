/* ==========================================================
   Interactive card details form
   Four jobs: preview in real time, format while typing,
   validate on blur and on submit, reset on Continue.
   ========================================================== */

const el = {
  form: document.getElementById("card-form"),
  complete: document.getElementById("complete"),
  continueBtn: document.getElementById("continue"),

  name: document.getElementById("name"),
  number: document.getElementById("number"),
  month: document.getElementById("month"),
  year: document.getElementById("year"),
  cvc: document.getElementById("cvc"),

  preview: {
    number: document.querySelector('[data-preview="number"]'),
    name: document.querySelector('[data-preview="name"]'),
    expiry: document.querySelector('[data-preview="expiry"]'),
    cvc: document.querySelector('[data-preview="cvc"]')
  }
};

// One entry per logical field. The expiry date is a single field
// made of two inputs, so they share one error message.
const fields = {
  name:   { inputs: [el.name],          error: document.getElementById("error-name") },
  number: { inputs: [el.number],        error: document.getElementById("error-number") },
  exp:    { inputs: [el.month, el.year], error: document.getElementById("error-exp") },
  cvc:    { inputs: [el.cvc],           error: document.getElementById("error-cvc") }
};

// Reverse lookup: which field does this input belong to?
const fieldOf = new Map();
for (const key in fields) {
  for (const input of fields[key].inputs) fieldOf.set(input, key);
}

const DEFAULTS = {
  number: "0000 0000 0000 0000",
  name: "JANE APPLESEED",
  expiry: "00/00",
  cvc: "000"
};

/* ---------- formatting ---------- */

const onlyDigits = (raw, max) => raw.replace(/\D/g, "").slice(0, max);

// A card number is 16 digits, shown in blocks of four.
const groupByFour = (raw) =>
  raw.replace(/\s+/g, "").slice(0, 16).replace(/(.{4})(?=.)/g, "$1 ");

const formatters = new Map([
  [el.number, groupByFour],
  [el.month, (v) => onlyDigits(v, 2)],
  [el.year, (v) => onlyDigits(v, 2)],
  [el.cvc, (v) => onlyDigits(v, 3)]
]);

// Where the caret sits after `count` characters, ignoring the spaces we add.
function caretAfterChars(value, count) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < value.length; i++) {
    if (!/\s/.test(value[i]) && ++seen === count) return i + 1;
  }
  return value.length;
}

function applyFormat(input, format) {
  const caret = input.selectionStart;
  const charsBefore = (input.value.slice(0, caret).match(/\S/g) || []).length;
  const next = format(input.value);
  if (next === input.value) return;

  input.value = next;

  // Re-inserting the value moves the caret to the end, so put it back.
  const position = caretAfterChars(next, charsBefore);
  input.setSelectionRange(position, position);
}

/* ---------- live preview ---------- */

function updatePreview() {
  el.preview.number.textContent = el.number.value || DEFAULTS.number;
  el.preview.name.textContent = (el.name.value.trim() || DEFAULTS.name).toUpperCase();
  el.preview.expiry.textContent = (el.month.value || "00") + "/" + (el.year.value || "00");
  el.preview.cvc.textContent = el.cvc.value || DEFAULTS.cvc;
}

function resetPreview() {
  el.preview.number.textContent = DEFAULTS.number;
  el.preview.name.textContent = DEFAULTS.name;
  el.preview.expiry.textContent = DEFAULTS.expiry;
  el.preview.cvc.textContent = DEFAULTS.cvc;
}

/* ---------- validation ---------- */

// Each validator returns null when the field is fine, otherwise
// { tag: what is missing, hint: how to fix it, bad: the inputs at fault }.
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

const validators = {
  // A full name: first name + two surnames.
  name: (f) => {
    const input = f.inputs[0];
    const parts = input.value.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      return { tag: "Falta el nombre", hint: "Ej: Felicia Leire Blanco", bad: [input] };
    }
    if (parts.length < 3) {
      return {
        tag: "Faltan los 2 apellidos",
        hint: "Ej: Felicia Leire Blanco",
        bad: [input]
      };
    }
    return null;
  },

  // Exactly 16 digits, nothing else.
  number: (f) => {
    const input = f.inputs[0];
    const compact = input.value.replace(/\s/g, "");
    if (!compact) {
      return { tag: "Falta el número", hint: "Ej: 9591 6489 6389 1010", bad: [input] };
    }
    if (/\D/.test(compact)) {
      return { tag: "Solo números", hint: "Ej: 9591 6489 6389 1010", bad: [input] };
    }
    if (compact.length < 16) {
      return {
        tag: "Faltan " + plural(16 - compact.length, "dígito", "dígitos"),
        hint: "Ej: 9591 6489 6389 1010",
        bad: [input]
      };
    }
    return null;
  },

  // Month + year, validated together.
  exp: (f) => {
    const [month, year] = f.inputs;
    const m = month.value;
    const y = year.value;

    if (!m && !y) return { tag: "Falta la fecha", hint: "Ej: 09/29", bad: [month, year] };
    if (!m) return { tag: "Falta el mes", hint: "Ej: 09", bad: [month] };
    if (!y) return { tag: "Falta el año", hint: "Ej: 29", bad: [year] };
    if (!/^(0[1-9]|1[0-2])$/.test(m)) {
      return { tag: "Mes inválido", hint: "Entre 01 y 12. Ej: 09", bad: [month] };
    }
    if (!/^\d{2}$/.test(y)) {
      return { tag: "Año inválido", hint: "2 dígitos. Ej: 29", bad: [year] };
    }
    if (isExpired(m, y)) {
      return { tag: "Tarjeta caducada", hint: "Usa una fecha futura", bad: [month, year] };
    }
    return null;
  },

  // 3 digits.
  cvc: (f) => {
    const input = f.inputs[0];
    const v = input.value;
    if (!v) return { tag: "Falta el CVC", hint: "Ej: 123", bad: [input] };
    if (!/^\d{3}$/.test(v)) {
      return {
        tag: "Faltan " + plural(3 - v.length, "dígito", "dígitos"),
        hint: "Ej: 123",
        bad: [input]
      };
    }
    return null;
  }
};

function isExpired(month, year) {
  const now = new Date();
  const current = now.getFullYear() * 12 + now.getMonth();
  const given = (2000 + Number(year)) * 12 + (Number(month) - 1);
  return given < current;
}

function setError(field, message) {
  const [tag, hint] = field.error.children;
  tag.textContent = message ? message.tag : "";
  hint.textContent = message ? message.hint : "";
  field.error.hidden = !message;

  const bad = message ? message.bad || field.inputs : [];
  for (const input of field.inputs) {
    input.setAttribute("aria-invalid", bad.includes(input) ? "true" : "false");
  }
}

function validateField(key) {
  const field = fields[key];
  const message = validators[key](field);
  setError(field, message);
  return message;
}

/* ---------- events ---------- */

for (const [input, format] of formatters) {
  input.addEventListener("input", () => applyFormat(input, format));
}

for (const input of fieldOf.keys()) {
  input.addEventListener("input", () => {
    updatePreview();
    const key = fieldOf.get(input);
    // Clear the error as soon as the value becomes valid.
    if (!fields[key].error.hidden) validateField(key);
  });

  input.addEventListener("blur", () => {
    const key = fieldOf.get(input);
    const touched = input.value.trim() !== "" || input.getAttribute("aria-invalid") === "true";
    // Don't shout at an empty field the user has not touched yet.
    if (touched) validateField(key);
  });
}

el.form.addEventListener("submit", (event) => {
  event.preventDefault();

  let firstInvalid = null;
  for (const key in fields) {
    const message = validateField(key);
    if (message && !firstInvalid) {
      firstInvalid = fields[key].inputs.find((i) => i.getAttribute("aria-invalid") === "true")
        || fields[key].inputs[0];
    }
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  el.form.hidden = true;
  el.complete.hidden = false;
  el.continueBtn.focus();
});

el.continueBtn.addEventListener("click", () => {
  el.form.reset();
  for (const key in fields) setError(fields[key], null);
  resetPreview();

  el.complete.hidden = true;
  el.form.hidden = false;
  el.name.focus();
});

updatePreview();
