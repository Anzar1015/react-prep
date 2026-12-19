/** Plain default styles so learner markup looks tidy in both themes. */
export const sandboxStyles = `
:root {
  color-scheme: light;
  --bg: #ffffff; --fg: #131a2b; --muted: #4a5570; --line: #d5dceb; --accent: #2b4bd6; --on-accent: #ffffff; --field: #ffffff;
}
:root[data-theme='dark'] {
  color-scheme: dark;
  --bg: #141b2d; --fg: #e9edf8; --muted: #a9b4ce; --line: #43527a; --accent: #8aa6ff; --on-accent: #0d1220; --field: #0d1220;
}
*, ::before, ::after { box-sizing: border-box; }
html { background: var(--bg); color: var(--fg); }
body { margin: 0; padding: 20px; font: 16px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; }
h1, h2, h3 { line-height: 1.2; margin: 0 0 0.5em; }
p { margin: 0 0 0.75em; }
ul, ol { margin: 0 0 0.75em; padding-left: 1.4em; }
button {
  font: inherit; font-weight: 600; margin: 0 6px 6px 0; padding: 6px 14px; cursor: pointer;
  border: 1px solid var(--accent); border-radius: 8px; background: var(--accent); color: var(--on-accent);
}
button:disabled { opacity: 0.5; cursor: default; }
input, select, textarea {
  font: inherit; color: inherit; background: var(--field); margin: 0 6px 6px 0; padding: 6px 10px;
  border: 1px solid var(--line); border-radius: 8px;
}
input[type='checkbox'], input[type='radio'] { accent-color: var(--accent); margin: 0 6px 0 0; padding: 0; }
label { display: inline-block; margin-bottom: 6px; }
a { color: var(--accent); }
code { font-family: ui-monospace, monospace; }
`;
