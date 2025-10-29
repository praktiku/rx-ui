# Copilot instructions for rx-ui

This repository is a small React + Vite UI used as a minimal prescription detail demo. The goal of these instructions is to help an AI coding agent be immediately productive and make safe, repository-consistent edits.

Key facts

- Project type: React (JSX) app bootstrapped for Vite. See `vite.config.js` and `package.json` for scripts and plugins.
- Entry point: `src/main.jsx` mounts `App` into `#root`.
- App composition: `src/App.jsx` renders `PrescriptionDetail` which contains the main UI and example data (hard-coded array in `src/PrescriptionDetail.jsx`).
- Styling: single global CSS at `src/index.css` (no CSS-in-JS or CSS modules present).
- Linting: ESLint is configured (see `eslint.config.js`) and a `lint` npm script exists.

Quick workflows (commands)

- Start dev server with HMR: `npm run dev` (Vite). Use this during iterative UI changes.
- Production build: `npm run build`.
- Preview build: `npm run preview`.
- Lint code: `npm run lint`.

Repository patterns and conventions

- File extensions: use `.jsx` for React components and follow the existing pattern (e.g., `App.jsx`, `PrescriptionDetail.jsx`).
- Small, focused components: the repo keeps components as single-file React components. Add new components to `src/` and import them in `App.jsx` or other components.
- Hard-coded sample data: `PrescriptionDetail.jsx` uses an in-file `meds` array to render the medication list. When adding real data flows, replace this with props or fetch logic; prefer small, clearly named props.
- No router/state library: there is no React Router nor global state library in the repo. If you add one, update `package.json` and keep changes minimal unless requested.

Examples of discoverable patterns (use these exact files as references)

- Medication list rendering: `src/PrescriptionDetail.jsx` maps `meds.map((m, i) => ... )` to render list items. Follow this approach for simple lists.
- Mounting: `src/main.jsx` uses `createRoot(...).render(<StrictMode><App/></StrictMode>)` — maintain StrictMode when adding features.

What to avoid/change carefully

- Do not introduce TypeScript or large frameworks without opening an issue — this repo is JS/JSX only and the tooling (eslint, vite) is set up for that.
- Avoid adding global CSS rules that conflict with `src/index.css` without a clear scope.

Integration points & external dependencies

- Dependencies are minimal: `react`, `react-dom`, `vite` and `@vitejs/plugin-react`. When adding dependencies, update `package.json` and mention why (build size, runtime impact).

Editing and PR guidance for an AI assistant

- Keep edits minimal and focused: change only files required by the task and preserve existing style/formatting.
- If adding new components, create them under `src/` using `.jsx` and import them in `App.jsx` or other logical parent components.
- Run `npm run lint` locally after edits. If lint errors are introduced that you can't resolve (config-related), document them in the PR description.
- If you change build or tooling (vite, eslint), include a short rationale and any manual verification steps in the PR description.

Where to look first when debugging or extending

- `package.json` — scripts and dependency versions.
- `vite.config.js` — dev/build plugin config.
- `src/main.jsx`, `src/App.jsx`, `src/PrescriptionDetail.jsx` — app flow and UI examples.
- `eslint.config.js` — linting rules to follow.

If anything above is unclear, ask the repo owner which direction they prefer (e.g., adding tests, TypeScript, router). After edits, request a quick manual review and run `npm run dev` to visually verify UI changes.

-- end of instructions --
