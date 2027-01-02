# Rumosol for the web: backlog

UI/UX work that is not done. IDs are stable: never renumber. Move a finished item to a **Done** section at the end, with its pull request.

## UI/UX audit (2027-01-02)

Measured against the UI rules in this repo's agent files (`97bc791` on `main`). Code was read and public pages and stored screenshots were looked at; nothing was run on a phone. Order: what blocks use or access first, then what people see, then tokens. Where a rule and `docs/architecture/design-system.md` disagreed, the rule won and `docs/architecture/design-system.md` was changed, so until an item here is done the code is behind the document.

| Rule                        | Web    |
| --------------------------- | ------ |
| Tokens only                 | partly |
| No starter-kit look         | pass   |
| Stop boxing everything      | partly |
| Cut badge and icon noise    | pass   |
| Typography discipline       | pass   |
| Tight, specific copy        | partly |
| No gratuitous gamification  | pass   |
| Contrast                    | pass   |
| Customize primitives        | partly |
| Layout and responsive range | partly |
| Full state coverage         | partly |
| Semantics and accessibility | partly |
| Task-first navigation       | pass   |

**Not verified visually:**

- Every signed-in page under /app (no sign-in was allowed): dashboards, chat, crews, settings, forms
- Light theme: the site stayed dark under an emulated light preference, so only dark was seen
- 200% zoom was approximated by a 640 px viewport, not by browser zoom
- Long strings and 500+ item lists in signed-in views
- Nested bordered boxes inside cards in signed-in views
- Focus order and focus rings in a real browser (read in code only)

### UIX-101 · Guard enhanced forms against double submit · M

Forms that use a bare use:enhance, or only the withInvalidFocus wrapper, keep their submit button active while the request runs, so a double click can post twice (start two chats, send two removals). Rule: Full state coverage. Severity: visible.

**Evidence:** `src/lib/features/coach/StartForm.svelte:18`, `src/lib/features/crews/ChallengePane.svelte:79`, `src/lib/components/ui/field-message/focus.ts:54`. 53 matches: `git grep -nP 'use:enhance(?!=)' -- 'src/**/*.svelte'`.

**Done when:** Every enhanced form disables its submit control (or ignores a second submit) until the action returns, through one shared enhance helper; a Playwright test double-clicks Start and sees one chat.

### UIX-102 · Show a loading state while a page navigation is in flight · S

Pages load their data on the server, and only the knowledge search reads the navigating state, so on a slow connection a clicked link shows nothing until the next page arrives. Rule: Full state coverage. Severity: visible.

**Evidence:** `src/routes/(app)/app/knowledge/search/+page.svelte:22`, `src/app.html:38`. 2 matches: `git grep -nP '\bnavigating\b' -- src`.

**Done when:** The app shell shows a progress indicator (or skeleton) whenever navigating is set for longer than about 300 ms, announced to screen readers.

### UIX-103 · Replace "Continue" and "Next" with the action they perform · S

The overview card button says Continue and the check-in wizard button says Next; neither says what happens. Rule: Tight, specific copy. Severity: visible.

**Evidence:** `src/lib/i18n/catalogs/en.json:885`, `src/lib/features/overview/OverviewPanels.svelte:183`, `src/lib/i18n/catalogs/en.json:591`, `src/lib/features/checkins/CheckInWizard.svelte:104`.

**Done when:** Both labels name the action (for example "Open chat", "Next: energy") in en, es, pt-PT and pt-BR.

### UIX-104 · Move arbitrary text sizes onto the type scale · M

Sizes such as text-[10px], text-[11px], text-[13px] and text-[15px] are written inline in 62 places, so small labels drift from the scale and 10 px text is hard to read. Rule: Tokens only. Severity: tokens and consistency.

**Evidence:** `src/lib/features/checkins/ScalePicker.svelte:52`, `src/lib/features/day/BodyPanel.svelte:81`, `src/lib/features/coach/classes.ts:26`, `src/lib/features/fitness/ActivitySessions.svelte:59`. 62 matches: `git grep -nP 'text-\[\d+(px|rem)\]' -- src`.

**Done when:** The count is 0: each size is a named step in the @theme block of app.css, and nothing renders below 11 px.

### UIX-105 · Give the carousel and calendar buttons a focus ring and token colors · S

The carousel buttons and the date-picker month arrows remove the focus outline with nothing in its place, and the carousel arrows use black and white literals; no file outside components/ui imports either today, so the fault appears the day one does. Rule: Semantics and accessibility. Severity: tokens and consistency.

**Evidence:** `src/lib/components/ui/carousel/carousel-next.svelte:23`, `src/lib/components/ui/carousel/carousel-previous.svelte:23`, `src/lib/components/ui/carousel/carousel-indicators.svelte:30`, `src/lib/components/ui/datepicker/calendar.svelte:124`. 4 matches: `git grep -nP 'focus:outline-none(?!.*focus:ring)' -- src/lib/components/ui/carousel src/lib/components/ui/datepicker`.

**Done when:** The count is 0, or each of the four lines also carries the focus-visible ring the other primitives use; the arrows use theme tokens.

### UIX-106 · Raise 16 px link and checkbox targets to 24 px · S

Measured on the live site at 320 px: the "Forgot password?" link and the Privacy, Terms and Home links under the legal pages are 16 px tall, and the landing-page checkboxes are 16 by 16 px (their text labels are clickable too). Rule: Semantics and accessibility. Severity: tokens and consistency.

**Evidence:** `src/routes/(public)/login/+page.svelte:65`, `src/lib/features/legal/LegalDocument.svelte:35`, `src/lib/features/legal/LegalDocument.svelte:36`, `src/lib/components/ui/checkbox/checkbox.svelte:26`.

**Done when:** At 320 px the forgot-password link, the legal footer links and the checkbox itself each have a hit box of at least 24 by 24 CSS px (padding or a pseudo-element may supply it).

### UIX-107 · Drop the border on code blocks that sit inside cards · S

On the connections settings the copyable config blocks are bordered boxes inside a bordered card, a box in a box. Read in code; the page needs a sign-in and was not seen. Rule: Stop boxing everything. Severity: tokens and consistency.

**Evidence:** `src/lib/features/settings/CopyBlock.svelte:16`, `src/lib/features/settings/ConnectCard.svelte:35`, `src/lib/features/settings/ConnectCard.svelte:59`.

**Done when:** Inside a card, CopyBlock separates itself by fill alone (no border class), or the card loses its border; checked on /app/settings/connections in both themes.

### UIX-108 · Remove the stock ECharts palette from the heatmap option · S

heatmapOption ships the nine default ECharts series colors as hex values; the cells are colored by the token-based visualMap, so the list is either dead or a source of off-brand color. Rule: Customize primitives. Severity: tokens and consistency.

**Evidence:** `src/lib/features/viz/echarts.ts:63`.

**Done when:** echarts.ts holds no hex values; the three heatmaps (check-ins, mind, overview) look the same as before.

### UIX-109 · Make the thread-list scrim a real button · S

The dimmed backdrop behind the mobile thread list is a div with a click handler and two svelte-ignore comments; Escape closes the list, but the scrim itself has no role or name. Rule: Semantics and accessibility. Severity: tokens and consistency.

**Evidence:** `src/lib/features/coach/ThreadList.svelte:114`, `src/lib/features/coach/ThreadList.svelte:113`.

**Done when:** The scrim is a <button> with an accessible name (or the list uses the shared Sheet), and the svelte-ignore line is gone.

### UIX-110 · Make CI enforce the UI rules · M

The build and CI do not catch most of these rules yet, so they come back. Rule: self-check. Severity: tokens and consistency.

**Done when:** the default Tailwind palette is switched off (`--color-*: initial;` in the `@theme` block), and CI runs axe on the main pages in every theme the app has, with no contrast or target-size failure.
