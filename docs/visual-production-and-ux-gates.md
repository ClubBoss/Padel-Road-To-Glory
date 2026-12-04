# Visual production and UX quality gates

Status: adopted process, first incremental implementation, not final art approval.

## Priority
1. Functional clarity: no dead-end CTA, no hidden required action; 44 CSS px touch targets for primary actions.
2. Responsive safety: 320/375/393/430 widths; normal and larger text; reduced-motion fallback.
3. Art cohesion: warm room palette, restrained dark chrome, consistent character silhouettes, original assets, clear foreground/background separation.
4. Game feel: short readable feedback, optional highlights, no forced repetitive clicks, no change to saved rewards during replay.
5. Human playtest: observe first 30 minutes; time to first meaningful choice, confusion, perceived progression and willingness to return. Do not claim retention lift from CI.

## Tools
- Existing Playwright 1.51.1: real UI journeys and screenshots. https://playwright.dev/docs/test-snapshots
- axe-core 4.10.3: isolated CI dependency, report-only WCAG A/AA baseline for seven actual screens. Accessibility JSON ships with screenshots; do not claim compliance. Known aria-prohibited-attr violations are gated across all seven scans. Other rules remain report-only pending triage; incomplete results require manual review. https://playwright.dev/docs/accessibility-testing
- Figma MCP: candidate for editable component specs, tokens and agent handoff. No connection configured or paid plan assumed. https://developers.figma.com/docs/figma-mcp-server/
- Aseprite: preferred candidate for original layered sprites and PNG+JSON export; maintain source art and provenance. https://aseprite.org/docs/cli/
- PixelOver: optional experiment for motion; no production dependency. https://pixelover.io/

## Visual evidence
Review screenshot pairs at same viewport/state before approving. Use deterministic fixtures for future image-diff baselines; do not compare random match outcomes pixel-for-pixel. Current screenshots are evidence, not an approved golden baseline. Keep asset sources, rights and export settings. No external art upload or paid purchase without owner consent.

## Deferred
Full sprite system, animation atlas, native device verification, actual user retention, knockout tournaments, broader story content. No additional runtime packages introduced.
