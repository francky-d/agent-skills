// Set element content as inline-HTML when it contains tags, plain text otherwise.
// Authors write `<code>`, `<em>`, `<strong>`, `<a>` etc. inside narrative fields;
// `textContent` would render those as literal characters.
export function setInline(el, value) {
  if (value == null) return;
  const s = String(value);
  // An HTML entity alone (`&lt; 1 $`) also needs parsing, or it shows as literal text.
  if (s.includes('<') || /&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i.test(s)) el.innerHTML = s;
  else el.textContent = s;
}
