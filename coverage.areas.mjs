// The coverage AREAS: which files the unit-test coverage report measures, and
// what floor and ceiling each group of them carries. Three consumers:
// `vitest.config.ts` measures and enforces the RATIO floors;
// `scripts/check-coverage-files.mjs` proves the measurement reached every file
// named here; `scripts/check-coverage-ratchet.mjs` enforces the uncovered-count
// CEILINGS and reds a pin that has gone stale.
//
// Declared once, in plain ESM, because two copies would drift — and a drifted
// copy is worse than no check at all: it would report "stable" while the floors
// moved underneath it.

// ---------------------------------------------------------------------------
// Which files
// ---------------------------------------------------------------------------
// EXTENSIONS ARE NAMED, and that is load-bearing (issue #974). Vitest 4 dropped
// `coverage.extension` and defaults `coverage.exclude` to `[]`, so a bare
// `src/**` sweeps up every file that happens to live under a `src/` — not just
// the code. In this repo that was 18 `.webp` weather icons, three `.css` files
// and a `README.md`, none of which can carry a line of coverage:
//
//   - the images and stylesheets carry no executable line at all, so they moved
//     no percentage — they merely sat in the file set as measured "source" that
//     could never be covered, inflating every per-area count and the HTML report
//     with 21 rows of nothing. Harmless to the floors, fatal to being able to
//     state what the floors are computed over;
//   - `apps/web-pwa/src/lib/weather-icons/README.md` is the one that was not
//     harmless: markdown handed to a JavaScript parser fails, and a file that
//     fails to parse is dropped from the report entirely (see the guard
//     script's header for what "dropped" costs).
//
// `.ts` and `.svelte` are the only two extensions any measured area contains.
// Add one here when a third appears — do not widen back to a bare `src/**`.
export const coverageInclude = [
  'packages/*/src/**/*.{ts,svelte}',
  'packages/adapters/*/src/**/*.{ts,svelte}',
  'apps/*/src/**/*.{ts,svelte}',
];

// `apps/storybook` is the one `apps/*/src` tree with NO vitest project, and
// that is what makes it unmeasurable rather than merely untested (issue #974).
// Coverage transforms an untested file through the vite server of whichever
// project owns it; with no project of its own, storybook falls through to the
// ROOT project, whose vite config carries no `@sveltejs/vite-plugin-svelte`. So
// all 36 `stories/_wrappers/*.svelte` were read as raw Svelte, handed to a
// JavaScript parser, and dropped — 36 of the 37 parse failures on every run.
//
// Excluding them is narrow and costs nothing measurable: Storybook is dev-only
// (CLAUDE.md's layer map — typecheck + check in CI, no build, no e2e), nothing
// unit-tests it, and it matches none of the area globs below, so no floor moves.
// The alternative — giving storybook a vitest project purely so its demo
// wrappers could be reported at 0% — would add a project with no tests in it.
// `**/__boundary_tests__/**` are ESLint fixtures: each one is a deliberate
// architecture violation that `pnpm boundary:test` lints and asserts errors on.
// They are never imported and never executed, so every line in them is
// uncovered by construction — and because they live under a measured `src/`,
// that permanently-uncovered count was charged against the ratchet ceiling of
// whichever area owns them. Adding a fifth stage internal to
// `no-stage-internals.ts` is what turned `apps/cloud-functions/src/**` red in
// #971 while nothing about the app's testing changed; the ceiling had been
// partly budgeting for how Prettier chose to wrap an import list.
//
// Excluding them is the same narrow move as storybook above and rests on the
// same test (issue #974): a file that cannot carry a covered line is not
// untested code, so it is not code the ratchet has anything to say about.
//
// Four pinned areas own a fixture directory and measure slightly differently
// from this line onward — `packages/domain/src`, `packages/ui-components/src`,
// `packages/adapters/firebase-sync/src` and `apps/cloud-functions/src`.
// `apps/web-pwa`'s and `packages/shared-types`'s fixtures sit outside every
// pinned glob and move nothing.
//
// Three uncovered-LINE ceilings are tightened to the measured truth in the same
// commit (25→23, 54→53, 380→378, noted at each). Every ratio floor is left
// alone: the ratios rose because the basis changed, not because anything became
// better tested, and raising a floor stays the deliberate separate act the
// header describes. The ceilings are the opposite case — a ceiling carrying
// slack that no file can ever reclaim is a ceiling a later PR can spend, which
// is the erosion this whole file exists to stop.
export const coverageExclude = ['apps/storybook/src/**', '**/__boundary_tests__/**'];

// ---------------------------------------------------------------------------
// What floor each area carries
// ---------------------------------------------------------------------------
// Per-area coverage RATCHET (issue #943; the baseline it descends from is
// recorded in the #941 sub-epic, which measured the whole suite).
//
// These are floors meaning "do not go backwards", NOT targets. Nothing
// here says 57.82% is acceptable for firebase-sync — it says the refactor
// programme in #913 must not make it 57.81%. Raising a pin after coverage
// genuinely improves is a deliberate, separate act; never lower one to get
// a PR green.
//
// PER-AREA and not one global number, because a global number is the exact
// failure mode this guards against: `domain` at 98.74% over 291 files would
// comfortably absorb `firebase-sync` at 57.82% rotting further, and
// firebase-sync is where #928, #931 and #939 all land. Each area carries
// its own floor so a regression is attributed to the area that caused it —
// vitest names the matched glob in the failure message.
//
// Numbers are EXACT measurements. Repeat runs on one machine are
// byte-identical, and every area below measures identically on macOS and on
// CI's ubuntu-latest — same figure to the last decimal, both metrics. So
// they carry NO margin: a margin would only buy room for a real regression
// to hide in.
//
// THAT SENTENCE IS NOW CHECKED, and until #1333 it was not. It had been an
// unqualified absolute guaranteed by a comment for as long as the pins had
// existed (#943) — the CLAUDE.md Rule 12 shape — and it is the premise the
// no-margin rule is DERIVED from, so wherever it was quietly false the
// no-margin rule was unsafe too. `ci.yml`'s `coverage-platforms` job runs the
// suite on `macos-latest` alongside the `ubuntu-latest` run and compares the
// two `coverage-final.json` reports file by file on all four raw totals
// (`scripts/check-coverage-platforms.mjs`). It reds when they disagree.
//
// The ratchet could not have done this on any number of runners, which is why
// the job is not simply "run the ratchet on macOS too": the ratchet compares
// one measurement against a PIN, never two measurements against each other, so
// a platform reading anything from the pinned figure up to a full
// `staleAbovePoints` above it passes as quietly as one reading the pin exactly.
// That band is where a divergence hides, and it is the band #1328's reported
// 0.02 sat in. `scripts/tests/coveragePlatforms.test.mjs` pins that gap with a
// case the ratchet calls green on both platforms and the comparison calls red.
//
// WHAT THE CHECK DOES NOT COVER, stated because the sentence above is an
// absolute and this is its real boundary:
//   - TWO RUNNERS, `ubuntu-latest` and `macos-latest`. A developer's own
//     machine is not one of them and never will be: nothing in CI can measure
//     a laptop. What the job protects is the pair drifting apart, which is the
//     leading indicator — every mechanism that has ever split this repo's two
//     platforms (#967, #977) would split the runners the same way. The direct
//     evidence for the laptop is a one-off: #1333 measured this Mac against CI
//     at `74ecd144` and found no divergence, and the procedure for repeating
//     that is in `docs/unit-test-spec.md`.
//   - Node is pinned to major 22 and to no patch (`.nvmrc`, the workspace
//     action, `engines.node` — three independent pins, none patch-level), so
//     the two runners may sit on different patch releases and on different
//     architectures. That is deliberately left alone: agreement ACROSS a
//     difference is a stronger result than agreement enforced by removing it,
//     and #1333 measured exactly that — v22.23.2 on ubuntu x64 against v22.22.3
//     on arm64 macOS, 920 files, no divergence on any of the four totals. If
//     the pair ever does diverge, pinning the patch is one candidate fix and
//     the job is what will say whether it worked.
//   - It compares one run per platform. Nondeterminism WITHIN a platform is a
//     different failure, and the one #977 was; the check would catch it only on
//     the run where it happened to fall the other way.
//
// The two times this claim has actually broken, the fix was at the SOURCE and
// never a pin — #967's two host-timing tests, #977's in-flight `import()`. The
// check's failure message says so, because the tempting fix is the one #1328
// tried and discarded: bank whichever platform reads lower, which manufactures
// precisely the margin this paragraph forbids.
//
// `apps/web-pwa/src/lib/**` used to be the exception, pinned one line and
// one branch low because `deck.svelte.ts` and `savedTick.svelte.ts` landed
// differently under CI's scheduler — the whole cross-platform delta in the
// repo was those two files. Both were tests waiting on host timing rather
// than driving it, and #967 fixed them at the source: `savedTick`'s 1.5 s
// clear is now advanced with fake timers instead of outlived, and the
// planner's day sheet waits for bits-ui to take focus before anything is
// typed, so an Escape meant for the dialog can no longer be dispatched from
// the deck row underneath it. The headroom went with them.
//
// Re-pinning it at TODAY's measurement also banks the coverage that area has
// earned since #943 measured it (67.51/60.99 on 2026-08-24 → 71.44/63.91),
// which is a raise and therefore deliberate: leaving the pin at the older
// figure would hand back four points of hiding room to close a gap of four
// hundredths, which is the opposite of what the ratchet is for.
//
// Both web-pwa pins were then re-measured for #994, which moved well-covered
// code ACROSS the two globs — the cook lifecycle, the timers, the step deck
// and the ingredient rows left `src/routes/**` for `src/lib/**` — and lifted
// both (73.91/63.24 → 76.08/64.12 and 71.44/63.91 → 73.37/65.6). Measured
// once on the finished branch, deliberately not per phase: mid-refactor the
// two globs are in motion against each other, so a per-phase re-pin banks a
// number that the next phase invalidates.
//
// UNCHANGED by #974, which is the point of it. That issue narrowed the measured
// FILE SET — 21 assets out, 36 unparseable storybook wrappers out — without
// moving a single figure below: the assets carried no executable line, and the
// wrappers had never reached the report in the first place, having failed to
// parse. Measured both ways over the full suite, every area reports identically
// to the last decimal. A measurement repair that moved a floor would have been
// the bug, not the fix.
//
// BULK RE-PIN, 2026-08-31 (issue #1133): all eight areas, both metrics, moved
// to a measurement taken on that branch. Everything above this line is a single
// area re-measured for a single reason; this is the first time all sixteen
// numbers moved at once, and the reason is that they never had. The ratchet's
// regression half has been mechanical since #943 — vitest enforces it on every
// PR. Its RATCHETING half was remembered, and remembering had failed.
//
// `packages/adapters/firebase-sync/src` is where it failed worst. Pinned
// 57.82/63.02 the day #966 set it and untouched since, while #984 (the
// #928/#931/#939 sprint) and #1084 rewrote that suite to 92/85.65 — so a pull
// request could have deleted every test those two issues wrote and landed
// green, the area having to fall 34 line-points before the floor noticed. That
// is the area #941 singled out as the sharpest risk in the repo. Across all
// eight, ~50 line-points and ~32 branch-points of earned protection were
// sitting unbanked.
//
// Banked, NOT relaxed: no pin here moved down, and the header rule above is
// unchanged — these remain floors, not targets. Like every pin in this file
// they are exact measurements carrying no margin, and that was checked rather
// than assumed: each of the sixteen was first pinned one hundredth HIGHER, and
// vitest reported all sixteen red naming the value one hundredth below. So
// `pnpm test:coverage` is green at these numbers and red at any of them +0.01.
//
// Deriving a pin by hand: the figure is istanbul's `percent()`
// (`Math.floor(((1000 * 100 * covered) / total) / 10) / 100`), FLOORED to two
// decimals and not rounded. Six of these eight areas read a hundredth higher if
// you round, and a pin a hundredth high is a red build — so take the number
// vitest prints, never one you computed. The obvious-looking rewrite
// `Math.floor((covered / total) * 10000) / 100` is NOT this formula: it is a
// different float path that reads a hundredth low on thousands of
// `(covered, total)` pairs (`scripts/lib/coverageFileSet.mjs`'s
// `coveragePercent` learned this the hard way — see its docstring).
//
// ---------------------------------------------------------------------------
// The uncovered-count CEILINGS, and the staleness tolerance (issue #1133)
// ---------------------------------------------------------------------------
// Each entry carries FOUR numbers, not two. `lines` and `branches` are the
// ratio floors vitest enforces natively and everything above is about them.
// `uncoveredLines` and `uncoveredBranches` are ceilings — the most this area
// may leave untested — enforced by `scripts/check-coverage-ratchet.mjs`, which
// vitest ignores. (It reads only `lines`, `branches`, `functions` and
// `statements` off a per-glob entry and drops the rest, so the extra keys are
// safe on the same object; one declaration, as the top of this file requires.)
//
// BOTH, because neither subsumes the other. A ratio catches untested code
// added to a growing area, where the count would rise but so would the
// denominator. A count catches the one operation a ratio structurally cannot
// see — deleting a well-covered duplicate, which removes covered lines from the
// denominator and drags the percentage down without anything becoming less
// tested. That is the #929/#1113 case written up at the `ui-components` entry
// below, whose 217 uncovered branches were the invariant it turned on; the
// number is unchanged today and is now pinned rather than asserted, which is
// what CLAUDE.md Rule 12 asks for. `scripts/tests/coverageFileSet.test.mjs`
// reproduces that exact shape and the one-more-branch version that must fail.
//
// The counts are measurements on the same run as the ratios beside them, and
// they inherit the `.svelte` caveat below in full: v8 counts the compiled
// output, so an absolute count over a Svelte-bearing area is approximate in the
// same way its percentage is. The DELTA is exact, which is all a ceiling needs.
//
// STALENESS TOLERANCE — `staleAbovePoints` below, one coverage point. It
// reds an area sitting more than a point ABOVE its floor, so coverage that was
// earned can no longer go unbanked the way firebase-sync's 34 points did. Read
// it as what it is: this is NOT margin on the floor. The floors carry none,
// deliberately, and the paragraph above saying so is unchanged and still true.
// The two numbers point in opposite directions — the floor tolerates nothing
// below it, the tolerance permits a little above it — and conflating them turns
// a staleness allowance into exactly the hiding room the no-margin rule exists
// to deny. Zero tolerance was rejected because it reds every PR that improves
// coverage at all, which trains reflexive re-pinning and destroys the
// deliberateness "never lower a pin" depends on.
//
// Areas deliberately unfloored: `packages/shared-types/src` (4 covered
// lines in total — a pin there is noise, not a signal) and `apps/storybook`,
// which is excluded from measurement outright (see `coverageExclude`).
//
// NOTE for the two Svelte-bearing areas below (`apps/web-pwa/src/routes`,
// `apps/web-pwa/src/components`; `packages/ui-components/src` likewise):
// v8 measures the COMPILED output of a `.svelte` file, not its source, so
// the absolute percentage is approximate and should not be read as "how
// much of this component is tested". The DELTA is still exact and still a
// valid ratchet — the same compiler runs on both sides of a change.
export const coverageThresholds = {
  // Uncovered LINES tightened 25 → 23 in #1269, which is not a ratchet release
  // but the same measurement reaching fewer files: `**/__boundary_tests__/**`
  // left the measured set, and every line it took with it was uncovered by
  // construction. Ratios untouched — see the note beside `coverageExclude`.
  //
  // BANKED in #1285 (98.84 → 99.06 lines, 91.78 → 92.81 branches), because the
  // merge-queue run of that PR was the re-measurement. The branch coverage had
  // drifted 1.03 points above the floor — past the 1.00-point staleness
  // tolerance — and the ratchet stopped the merge, which is exactly its job:
  // coverage earned and never banked is coverage a later PR could delete and
  // still land green. The rise is #1285's own `setEquipmentEnvironment`,
  // `stageTemperature` and `diffProcess` tests compounding with what #1287 and
  // #1289 earned in the same area and likewise did not bank.
  //
  // BOTH UNCOVERED COUNTS ARE UNCHANGED at 23 and 143, which is what says this
  // is a denominator that grew under new tested code rather than anything
  // becoming less tested. Nothing moved down.
  'packages/domain/src/**': {
    lines: 99.33,
    branches: 94.92,
    uncoveredLines: 23,
    uncoveredBranches: 143,
  },
  // Branches CORRECTED DOWN 74.74 → 74.47 in #929, and like observability's
  // lines below this is NOT a ratchet release. #929 deleted duplicated code —
  // three byte-identical field-state headless modules became one, four Sheet
  // part components became Dialog's, and the two anchored listboxes stopped
  // carrying two copies of the portal and floating-ui blocks. Every branch it
  // removed was already COVERED, so the ratio fell while the testing did not:
  //
  //     before   649 / 866 branches   →   217 uncovered
  //     after    633 / 850 branches   →   217 uncovered
  //
  // **The uncovered count is the invariant, and it is unchanged.** Sixteen
  // fully-covered branches left the denominator, which drags a 74.7% pool down
  // by construction: restoring the two deleted field-module copies alone puts
  // the area back at 74.94%. Nothing became less tested — #929 added four test
  // files and edited none, and every file it introduced measures 100% or
  // carries no branch at all.
  //
  // This is the one operation that lowers a coverage RATIO without lowering
  // coverage: removing a duplicate that was better covered than its area's
  // average. The ratchet cannot see it, because a ratio over a shrinking file
  // set is not the quantity the ratchet means to protect. Re-measure once, on
  // the finished branch, exactly as #994 did when it moved well-covered code
  // across the two web-pwa globs — that raised both pins and this lowers one,
  // but the reason for re-measuring is identical: the refactor moved the basis.
  //
  // What this does NOT license: lowering a pin because a PR is red. The header
  // above says never, and it means it. The test that separates the two cases is
  // the uncovered count — if it had risen by even one branch, this would be a
  // regression wearing a dedup's clothes, and the fix would have been a test.
  // Lines were UNMOVED at 88.03: the same deletions left that metric above its
  // floor, and a pin that does not need to move does not move.
  //
  // The two figures on the line below are #1133's, not #929's — kept as history
  // because they are the worked example of the one operation the ratio cannot
  // see, and #1133's Phase 2 turns that worked example into a test.
  // Branches RE-PINNED 74.53 → 74.52 when the Combobox anchor mechanism was
  // rewritten to two slots (the fix for the effect_update_depth_exceeded loop
  // svelte 5.56.10 exposed). Same operation as #929's above, and it passes the
  // same test — this time with room, because the uncovered count did not merely
  // hold, it FELL:
  //
  //     before   635 / 852 branches   →   217 uncovered
  //     after    632 / 848 branches   →   216 uncovered
  //
  // Four branch-paths left the denominator because they were DEAD, not because
  // a duplicate went. `ComboboxInput` used to ask `if (ctx.anchorEl === null)`
  // before registering, and both it and `ComboboxField` guarded their teardown
  // with `if (ctx.anchorEl === <own el>)`. Reading the anchor to decide whether
  // you may write it is what made the effect depend on the state it assigns, so
  // deleting those reads IS the bug fix; a slot each, with the precedence
  // declared once in `Combobox.svelte`, cannot express the cycle. Two of the
  // deleted paths were covered only by the loop's own spurious re-runs —
  // coverage the defect was manufacturing — and the `fieldAnchorEl ??
  // inputAnchorEl` that replaced them is covered both ways.
  //
  // So the ratio fell by 0.01 while one more branch became covered. Per the
  // header's rule this is the deliberate act, not a red PR being papered over:
  // had the uncovered count risen by even one, the fix would have been a test.
  // Lines UNMOVED at 89.14 (measured 89.15) — a pin that does not need to move
  // does not move.
  // BANKED 89.14/74.52 → 89.59/75.73 in #1634 (svelte 5.57.0 → 5.57.1): the
  // compiler now emits 14 more branch-paths across `CanonIcon`, `Checkbox`,
  // `Markdown` and `ListPage`, every one already covered, so branches crossed
  // the staleness tolerance with the uncovered count unmoved at 216. Uncovered
  // lines fell 191 → 190. Nothing about the tests changed; the figures are the
  // ratchet's paste block over CI's report.
  // BANKED 89.59/75.73 → 89.93/76.82 in #1663: the new doc-block primitives
  // (cards, callout, stats, tone map) and the table styling arrive fully
  // covered, so both percentages rose with the uncovered counts unmoved at
  // 190/216. The figures are the ratchet's paste block over CI's report.
  // BANKED 89.93/76.82 → 90.59/78.74 in #1663 Phase 2: the temperature map's
  // primitives (`DocRangeMap`, `DocAxisRows`, `docScale.ts`) arrive fully
  // covered, uncovered counts unmoved at 190/216.
  // BANKED 90.59/78.74 → 90.99/79.6 in #1663 Phase 3: charts and timelines
  // (`DocChart`, `DocTimeline`, `barPercents`, `pieSlices`) arrive fully
  // covered, uncovered counts unmoved at 190/216. The ratchet's figures over
  // the committed tree.
  // BANKED 90.99/79.6 → 91.45/80.38 in #1663 Phase 4: flow charts, steps and
  // shapes (`DocFlowChart`, `DocSteps`, `DocShapes`, `docDiagram.ts`) arrive
  // fully covered, uncovered counts unmoved at 190/216.
  'packages/ui-components/src/**': {
    lines: 91.45,
    branches: 80.38,
    uncoveredLines: 190,
    uncoveredBranches: 216,
  },
  // Lines CORRECTED DOWN 83.56 → 82.58 in #977, and this is the one case
  // where that is not a ratchet release. 83.56 was never measured: it was
  // the output of a corrupted v8 merge. `browserTracer.ts` loads its OTel
  // implementation with a fire-and-forget `import()`, and seven tests left
  // that load in flight at worker teardown, so V8 reported
  // `browserTracerImpl.ts` a second time with every count at zero. Merging
  // that entry misaligned the statement maps and credited five lines that
  // CANNOT have run — including the `pagehide` registration, inside a guard
  // this project's `node` environment sends the other way. Whether the race
  // was lost decided whether the pin was met, hence cold-cache red / warm
  // green. Draining the load (observability's tests/setup.ts) makes the
  // measurement identical cold and warm; 82.58% is what it has always
  // honestly been. Branches gained the same way (77.78 → a true 78.59) and
  // the pin was left at 77.77 rather than swept up in the correction —
  // raising a pin stays a deliberate, separate act, and #1133 is that act.
  // The two figures below are #1133's; #977's correction is the reason the
  // lines pin can be read as honest at all.
  'packages/adapters/observability/src/**': {
    lines: 82.77,
    branches: 77.88,
    uncoveredLines: 87,
    uncoveredBranches: 90,
  },
  // Lines RE-PINNED 92 → 91.98 in #1056, and this is NOT a ratchet release —
  // it is the #929/#994 shape described at the head of this file, in its
  // smallest possible form. #1056 deleted exactly one line of source here: the
  // read-boundary cast `(template) => onTemplate(template as MealPlanTemplate |
  // null)`, which became a bare `onTemplate` once the entity stopped narrowing
  // the schema's partial weekday map into a total one. That line was COVERED.
  //
  //     before   621 / 675 lines   →   54 uncovered   →   92.00%
  //     after    620 / 674 lines   →   54 uncovered   →   91.98%
  //
  // **The uncovered count is the invariant, and it is unchanged** — 54 before,
  // 54 after, still exactly at the ceiling below. That is the test this file
  // names for separating a moved basis from a regression wearing its clothes,
  // and one covered line leaving a 92% pool drags the ratio by construction.
  // Nothing here became less tested: #1056 added no untested code to this
  // package and removed no test.
  //
  // What was rejected, explicitly: keeping an identity wrapper
  // `(template) => onTemplate(template)` so the line would still be counted —
  // dead code held solely to hold a number, which is the bodge CLAUDE.md
  // forbids; and buying the 0.02 back with an unrelated firebase-sync test,
  // which this file already says is the WRONG fix when the uncovered count has
  // not risen. Branches, uncovered lines and uncovered branches are all
  // unmoved, and a pin that does not need to move does not move.
  // Uncovered LINES tightened 54 → 53 in #1269, which is not a ratchet release
  // but the same measurement reaching fewer files: `**/__boundary_tests__/**`
  // left the measured set, and every line it took with it was uncovered by
  // construction. Ratios untouched — see the note beside `coverageExclude`.
  'packages/adapters/firebase-sync/src/**': {
    lines: 93.02,
    branches: 88.36,
    uncoveredLines: 51,
    uncoveredBranches: 32,
  },
  // Banked by #840: the chef's two tools arrived with the two suites that pin
  // their claims — `chefChat.findRecipes.test.ts` (the projected read, the
  // trimmed line, the skip-invalid and degrade paths) and
  // `chefChat.readRecipe.test.ts` (the shared renderer, the not-found mapping).
  // Ten lines and fifteen branches of `chefChat.ts` went from uncovered to
  // covered; banking stops a later PR deleting those tests and landing green.
  //
  // RE-PINNED in #1249, and it is the #1113/#1056 shape this file's header and
  // `scripts/check-coverage-ratchet.mjs` both name: BOTH RATIOS FELL while
  // nothing became less tested. #1249 retired the `categoriseRecipe` flow — a
  // job the app never ran, listed on the admin Fast-model card as if it did —
  // and `src/flows/categoriseRecipe.ts` was WELL covered by the flow test
  // deleted alongside it, so its covered lines left the denominator:
  // 86.49 → 86.43 and 79.11 → 79.07.
  //
  // The invariant this file names for telling a moved basis from a regression
  // wearing its clothes holds on both sides: uncovered lines are UNCHANGED at
  // 380, and uncovered branches FELL 353 → 352 (the deleted file carried one).
  // No test was removed from any surviving file and no untested code was added.
  // The branch ceiling is banked at the lower figure rather than left slack.
  // All four measured by `pnpm test:coverage` on this branch and pasted from
  // the ratchet's own block.
  // Uncovered LINES tightened 380 → 378 in #1269, which is not a ratchet release
  // but the same measurement reaching fewer files: `**/__boundary_tests__/**`
  // left the measured set, and every line it took with it was uncovered by
  // construction. Ratios untouched — see the note beside `coverageExclude`.
  // Banked by #1299: `chefChat`'s third tool and the flow's declaration reader
  // arrived with their own suite, and `ai/fakeModel.ts` — the e2e seam, which no
  // unit test reached at all before — gained one for the declaring turn it now
  // emits. All four numbers moved the right way; the seam is the bulk of it.
  // Re-derived by #1310, which reverted that tool: the RATIOS give back 0.10 and
  // 0.16 because the covered code went with it, while both uncovered COUNTS hold
  // exactly — nothing untested was added, and `ai/fakeModel.ts` keeps the three
  // stub-encoding tests that outlive the declaring turn. Measured by
  // `pnpm test:coverage` on this branch and pasted from the ratchet's own block.
  // Banked again by #1406: `maintenance/remindBatchReadings.ts`, the weekly "what is
  // drying" sweep, arrived with its own suite covering every line and every branch it
  // has — including the not-provisioned VAPID return and the skip-invalid paths. Both
  // RATIOS rise (lines +0.72, branches +1.06, the latter past the staleness tolerance,
  // which is what made the ratchet ask) and both uncovered COUNTS hold EXACTLY at 368
  // and 347: nothing untested was added. Measured by `pnpm test:coverage` on this
  // branch and pasted from the ratchet's own block.
  // Banked by #1480: the e2e fake-model seam (`ai/fakeModel.ts`) had never been
  // unit-tested at all — it runs only under `FUNCTIONS_AI_FAKE`, so an e2e spec
  // was the only thing that ever reached it — and the tool-call stub this issue
  // added there is a shape decision worth holding. `fakeModelToolStub.test.ts`
  // drives the runner directly, which covers the whole stub-reading body rather
  // than only the lines #1480 wrote, hence a move larger than the diff. Measured
  // on a full local run; the pre-existing CI figure was 88.37/81.81.
  // Banked by #1731: the MCP endpoint (`mcp/**`, `httpEntrypoint.ts` and
  // `adapters/firestoreShoppingListStore.ts`) arrived with every line and branch
  // covered. Both ratios rise, branches past the staleness tolerance, which is what made
  // the ratchet ask. Pasted from its own block after a full local run.
  'apps/cloud-functions/src/**': {
    lines: 90.58,
    branches: 84.7,
    uncoveredLines: 345,
    uncoveredBranches: 345,
  },
  // Banked by #935: `AppSettingsPage.svelte` had no test at all and now has one
  // (the role cards' job lists are generated from the registry, and that claim
  // needed a pin). Rendering the page covers most of it, so all four numbers
  // moved the right way at once — lines 77.46 → 79.34, branches 65.86 → 67.08,
  // uncovered lines 2080 → 1915, uncovered branches 1859 → 1799. Measured by
  // `pnpm test:coverage` on this branch and pasted from the ratchet's own block.
  // RE-PINNED in #1221, and every figure moved the GOOD way — this is banking
  // coverage that was earned, which is the staleness half of the ratchet doing
  // exactly its job. `RecipeEditPage.minuteBoxes.test.ts` put 21 cases through
  // three minute boxes in `RecipeEditPage.svelte`, one of which (the step timer's
  // duration) had no unit coverage at all before it, and the new
  // `MinutesField.svelte` arrives fully covered. Branches rose 1.02 points, past
  // the 1.00 tolerance, which is what tripped CI. (#1319 Phase 8 deleted that
  // suite with the page it mounted; the box's own contract is now pinned by
  // `apps/web-pwa/tests/MinutesField.test.ts`, which drives the component
  // directly.)
  // CEILING RAISED BY ONE in #1275, and only the branch ceiling. The skipped-stage
  // row on `BatchDetailPage.svelte` adds one text interpolation,
  // `Skipped {formatWhen(skip.at)}`, and Svelte's compiler emits an
  // instrumentation branch per interpolation of that shape that NO TEST CAN REACH.
  // The claim is checkable rather than asserted: lines 586, 590 and 608 in the same
  // file are the identical construction (`In progress since {formatWhen(startedAt)}`,
  // `Starts {formatWhen(stage.plannedStartAt)}`, `Ends {formatWhen(stage.plannedEndAt)}`),
  // all three report uncovered in the very run that raised this ceiling, and
  // `BatchDetailPage.test.ts` renders and asserts on every one of them. The two
  // reachable branches this issue added — the `{#if stage.skipped !== null}` row and
  // the note's `{#if skip.note !== ''}` — are both covered, and one dead branch was
  // REMOVED rather than pinned (`status === 'inProgress' && stage.actualStartAt !== null`
  // became a hoisted `{@const}`, since `stageStatus` already guarantees the second
  // operand). Both ratios ROSE in the same run — lines 80.28 → 80.49, branches
  // 68.1 → 68.61 — and the uncovered LINE count did not move, which is what says
  // this is a new uncoverable branch rather than lost coverage. The floors are
  // deliberately left where they are: the rise is real but the merge base was not
  // re-measured, and banking a floor on an unmeasured base is what the staleness
  // tolerance exists to prevent.
  //
  // Banked by #935: `AppSettingsPage.svelte` had no test at all and now has one, and
  // re-pinned in #1221 — both histories are above.
  //
  // BANKED in #1279, which is the merge the paragraph above anticipated. #1287 and
  // #1274 each earned coverage on `BatchDetailPage.svelte` and each declined to bank
  // it against a merge base it had not re-measured; merged, the two rises compound to
  // 1.12 points of branch coverage above the floor, past the 1.00-point staleness
  // tolerance, and the ratchet is right to stop it — unbanked coverage a later PR
  // could delete and still land green is exactly what it guards. This IS a
  // re-measurement of the merge, so the figures below are banked. Both ratios rose
  // and BOTH UNCOVERED COUNTS FELL (lines 1846 → 1833, branches 1760 → 1741), which
  // is what says this is coverage earned by new tests rather than a denominator that
  // shrank. Nothing moved down.
  //
  // BANKED AGAIN in #1324, and for the same reason in the same direction. Lifting
  // the identity card out of `RecipeViewPage.svelte` into its own component let
  // `RecipeIdentityCard.test.ts` drive that markup directly instead of only
  // through a 3,600-line page, so branches rose 1.02 points past the tolerance and
  // tripped the staleness half. EVERY FIGURE MOVED THE SAFE WAY and both uncovered
  // COUNTS FELL — lines 1832 → 1826, branches 1751 → 1748 — which is what
  // distinguishes earned coverage from a denominator that shrank, and it is why
  // this is a bank and not a ceiling being raised to admit untested code. No pin
  // here went down. Measured by `pnpm test:coverage` on this branch and pasted
  // from the ratchet's own block.
  // UNCOVERED COUNTS RAISED in #1327 — 1826 → 1856 lines, 1748 → 1813 branches —
  // and this is the "untested code added to a growing area" case the header names,
  // which is the one the count ceiling cannot absorb on its own. `BatchCookPage`
  // is a whole new full-viewport page, and a new page arrives with markup branches
  // (every `{#if}` in a template is one) that no unit test in jsdom will ever take:
  // the deck's peek, its fade and its collapse all depend on a browser having laid
  // something out, and this file's own note on v8 measuring COMPILED Svelte is
  // exactly why.
  //
  // THE MERGE BASE WAS MEASURED, by running the ratchet twice on this branch. The
  // ratchet drops files that are not committed, so the run before the phase commit
  // reports the area over MAIN's file set plus this branch's edits to files already
  // in it: 1827 uncovered lines and 1747 uncovered branches, against a pin of 1826
  // and 1748. Within one on both counts — which is what says the pin was not stale,
  // and that the whole of the delta below is the new page (+29 lines, +66 branches)
  // rather than anything already here becoming less tested.
  //
  // THE RATIO FLOORS ARE NOT TOUCHED, deliberately. Both ratios ROSE — 82.13 → 82.56
  // and 71.37 → 71.62, because the new page is better covered than the area average
  // — but by less than the staleness tolerance, so the ratchet cannot certify the
  // rise as growth rather than a loss it cannot see, and banking an uncertified rise
  // is the one irreversible move this file forbids. Left at their measured floors,
  // they still red on any regression.
  //
  // BANKED in #1329, and it is the rise the note above declined to certify, now
  // certifiable. The pin directly above was an exact measurement of MAIN one
  // commit ago (#1327 set it, and this file's floors carry no margin), so the
  // merge base needs no second run: main's tree is 1856 uncovered lines and 1813
  // uncovered branches by construction. This branch measures 1851 and 1812.
  // BOTH COUNTS FELL while both ratios rose (82.13 → 82.79, 71.37 → 71.88), which
  // is the test #1324 used and the one that separates earned coverage from a
  // denominator that shrank: nothing here became less tested, and the only file
  // this branch touches in the area is `FormulaPage.svelte`, whose declaration
  // card and restate seam gained `FormulaPage.yieldWins.test.ts`. Left unbanked,
  // that is coverage a later PR could delete and still land green. Every figure
  // below is pasted from the ratchet's own block on this branch.
  // RE-PINNED in #1319 Phase 8, and this is the OPPOSITE of the dedup shape the
  // header above warns about: all four numbers moved the good way at once —
  // lines 82.79 → 83.87, branches 71.88 → 72.96, uncovered lines 1851 → 1724,
  // uncovered branches 1812 → 1718. A dedup is a falling ratio with a flat
  // uncovered count; this is a rising ratio with the count falling by 127 and 94.
  //
  // Two separate causes, and the direction of each is argued rather than assumed:
  //
  //   DELETING `RecipeEditPage.svelte` (1,476 lines) took more UNCOVERED lines
  //   out of the denominator than covered ones. Its ten suites were thorough
  //   about the fields they drove and silent about the rest of the page — the
  //   save/toast/route plumbing, the kind and meal-return branches — so the file
  //   sat below the area average and removing it raises the average. That is an
  //   arithmetic fact about what was deleted, not coverage that was earned, and
  //   banking it is not a claim that anything got better tested.
  //
  //   THE TESTS THIS PR ADDS are the part that was earned, and they are on code
  //   that still runs: `handleRematch`'s write, its two failure toasts and the
  //   marker clearing (`RecipeViewPage.matchMarkers.test.ts`), and the
  //   `authorOptions` retention branches plus the placeholder tag hint
  //   (`RecipeIdentityCard.test.ts`). Those branches were uncovered before.
  //
  // Banked rather than left as slack because 1.08 points is over the staleness
  // tolerance, so the alternative is a window in which the new tests could be
  // deleted and CI stay green. `apps/web-pwa/src/lib/**` moved the same way by a
  // smaller amount (77.32 vs its 76.93 pin; uncovered lines 772 against a ceiling
  // of 773, branches 591 against 596) when `parseIngredients` and
  // `takeImportedDraft`'s optional-id arm went; that one was inside tolerance, so
  // the ratchet did not ask for it then. It has since been banked in its own
  // right — see the note on that area's pin below.
  // PINNED FROM CI, NOT FROM A LAPTOP (issue #1465, Phase 3). CI's two runners
  // agree with each other — `coverage-platforms` was green on the run that
  // produced these — and both read 85.36/75.10 (1707/1736) where this Mac reads
  // 85.28/75.08 (1704/1725). That is the boundary this file's own
  // cross-platform paragraph states in as many words: the check covers
  // `ubuntu-latest` against `macos-latest`, and "a developer's own machine is
  // not one of them and never will be". The gate enforces against CI, so CI's
  // figure is the one that goes here; a local `coverage:ratchet:check` reads
  // fractionally below this floor and that is expected, not a regression.
  //
  // RE-PINNED 85.36/75.10 → 86.22/76.14 for PR #1525 (#1458's review fixes,
  // d6213c90). onMakeTool's word-carrying matcher and the vocabulary-loaded
  // gate on the proposal `$effect` each added branches that
  // `KitchenToolsPage.proposal.test.ts` now drives directly, and the narrowed
  // alias-over-new guard removed an unreachable arm. The branch ratio rose
  // 1.04 points past the 1.00-point staleness tolerance, tripping the gate;
  // the rise was already present one commit earlier at bfce601b (76.12,
  // itself already over tolerance, run 35522454871) — 756d8076 introduced the
  // gain and never banked it. BOTH UNCOVERED COUNTS FELL (1707 → 1672 lines,
  // 1736 → 1735 branches), which is what says this is coverage earned rather
  // than a denominator that shrank. Pasted verbatim from CI's ubuntu-latest
  // run (35525912005, job 106117899010), not retyped and not re-measured on
  // this machine, per the note above.
  //
  // RE-PINNED 86.22/76.14 → 86.93/77.2 for PR #1650 (#1647's line-mark
  // query). The first bank wrote 1715 uncovered branches, one fewer than CI
  // measures, and tripped its own gate; corrected to CI's figure. Merge base
  // main 3b348ef7 measured 86.88/76.97 (1632/1723) on ubuntu-latest (run
  // 37145371497, job 111268086270); this branch measures 86.94/77.21
  // (1628/1716) on ubuntu-latest (run 37188647761, job 111395961846). Both
  // uncovered counts fell against the merge base, so the gain is earned.
  // BANKED in #1685, the ratchet's own paste block: both floors UP (lines
  // 86.93 → 87.72, branches 77.2 → 78.27 — the area's branch ratio rose more
  // than the 1.00-point tolerance) and uncovered lines DOWN 1628 → 1618. The
  // branch ceiling rises 1716 → 1726 for the new freezer UI (the shopping row's
  // freezer line, UseFromFreezerSheet, Kitchen's To do), which is tested
  // (ShoppingListPage.freezer, UseFromFreezerSheet, MinePage) but compiles to
  // more template branches than jsdom reaches.
  'apps/web-pwa/src/routes/**': {
    lines: 87.72,
    branches: 78.27,
    uncoveredLines: 1618,
    uncoveredBranches: 1726,
  },
  // RE-PINNED in #1233, and it is the dedup shape this file's header and
  // `scripts/check-coverage-ratchet.mjs` both name (the #1113 precedent): the
  // BRANCH RATIO FELL while nothing became less tested. `recipeAmend.ts` stopped
  // merging `prepTimeMinutes` / `cookTimeMinutes` / `totalTimeMinutes`, which
  // removed three fully-covered `??` branches from the denominator — so
  // 67.82 → 67.71 with the UNCOVERED BRANCH COUNT UNCHANGED AT 604, which is the
  // invariant that makes the lower ratio correct rather than a regression. The
  // line side moved the right way in the same edit and is banked: 75.95 → 76.06,
  // uncovered lines 798 → 795. All four measured by `pnpm test:coverage` on this
  // branch and pasted from the ratchet's own block.
  // RE-PINNED 76.93/68.82 → 77.66/69.84 in #1327 Phase 2. `kitchenTimerService`
  // gained the two commands both timer surfaces now share (start and dismiss) and
  // a suite that covers every branch of them — the clock, the push floor either
  // side of it, the chime priming, replace-by-id and the signed-out no-op — which
  // is where My Kitchen's page suite used to assert the composed document from
  // behind a mock. `batchTimers.svelte.ts` arrived alongside it, driven through
  // the real page in `BatchCookPage.test.ts`. Earned coverage, banked: it moved
  // more than the staleness tolerance, so the ratchet asked for the pin rather
  // than letting a later PR delete those tests and land green.
  // RE-PINNED 77.66/69.84 → 78.36/70.86 in #1383. Deleting `flattenLineBreaks`
  // took a covered function out of `libraryImport.ts` and the newline collapse
  // that replaced it is one expression, so the area lost lines faster than it
  // lost tests; the new cell suite then covered the rest. Every figure moves the
  // safe way — both ratios up, both uncovered counts down or level.
  // RE-PINNED 78.36/70.86 → 78.89/71.91 in #1402. The new `lib/boundViolation.ts`
  // is the whole of the move: it is small, fully covered by
  // `tests/boundViolation.test.ts`, and it is code MOVED here out of
  // `batchService.ts` — where the same branches were uncovered, because the two
  // private functions it came from were reachable only through a freeze failure no
  // unit test provoked. So the area both gained a well-covered file and lost the
  // uncovered copies, and the ratchet asked for the gain to be banked rather than
  // left as four points of hiding room. Measured by CI, pasted, not retyped.
  // BANKED 78.89/71.91 → 79.74/73.13 in #1470 (equipment-kit-links, #1465's
  // Phase 1). The branch ratio rose 1.22 points past the 1.00-point staleness
  // tolerance, which is what tripped the gate — earned coverage sitting unbanked
  // is exactly what a later PR could delete and still land green. Both uncovered
  // COUNTS fell too (759 → 736 lines, 576 → 562 branches), which is what says
  // this is coverage earned by new tests, not a denominator that shrank. All four
  // figures pasted verbatim from `coverage:ratchet:check`'s own block on CI's
  // `ubuntu-latest` run, not retyped and not re-measured on this machine — this
  // repo has a known macOS/Linux v8 branch-count divergence, and CI is the
  // platform the gate actually enforces against.
  // RE-PINNED again in #1474, and NONE OF IT WAS EARNED BY THAT PR — #1468 (the
  // chef flow writing the turn it streamed) and #1475 (the canon function
  // recording which ingredient matched what) landed between two CI runs of #1474,
  // adding five test files and widening three existing web-pwa suites. #1474 was
  // simply the first PR measured against the merged result. Banking is still
  // right: unbanked headroom is room for a later PR to delete those tests and
  // land green.
  // BANKED 79.84/73.43 → 80.45/74.7 in #1644 (#1643, counted ingredients). The
  // branch ratio rose 1.27 points past the staleness tolerance. Both uncovered
  // counts fell (736 → 732 lines, 561 → 553 branches): the new, fully-covered
  // `ingredientAmounts.ts` and tests for `buildRecipeAddPlan`'s count/weight
  // paths, plus whatever main gained since this was last banked. Pasted from
  // `coverage:ratchet:check`'s own block on a full `pnpm test:coverage` run on
  // Linux (the cloud session; CI's logs were unreachable from it), not retyped.
  'apps/web-pwa/src/lib/**': {
    lines: 81.2,
    branches: 75.93,
    uncoveredLines: 731,
    uncoveredBranches: 552,
  },
  // RE-PINNED 54.58/38.81 → 61.22/46.02 in #947. `EquipmentPhotoDialog.svelte`
  // landed with real tests from the start (`EquipmentPhotoDialog.test.ts`,
  // 8 cases covering capture, describe, the not-ready-yet crop, the busy
  // state and cancel) rather than joining `ImagePromptDialog`/`ImageUploadDialog`
  // as untested siblings — so the area's ratio rose by more than the
  // 1.00-point staleness tolerance can absorb, and the header rule says that
  // earned coverage gets banked, not left to rot as unpinned headroom.
  // Uncovered LINE count is unchanged at 114 (the new file's own lines are
  // all covered, so the ratio moved only because the denominator grew).
  // Uncovered BRANCH count rose 93 → 95: `handleFileChange`'s `|| busy` and
  // `handleDescribe`'s `|| busy` guards each have an early-return side that
  // cannot fire through the UI (the file input and the Describe button are
  // both absent/disabled exactly when `busy` is true) — the same
  // structurally-unreachable defensive shape `RecipeImportPhotoDialog.svelte`
  // already carries at its own `useCurrentPage` guard, kept for the same
  // reason: the type only proves the OTHER two disjuncts, `busy` still has to
  // be re-checked in case a click and the busy flip land in the same tick.
  // BANKED 77.89/58.52 → 78.96/61.05 in #1620 Phase 1: `KeepAwakeButton.svelte`
  // arrived with its own suite (`KeepAwakeButton.test.ts`), so both ratios rose
  // past the staleness tolerance. Uncovered lines held at 65; uncovered
  // branches rose 73 → 74, and that one is the `?? ''` Svelte emits for the
  // `class="… {glyphClass}"` interpolation — `glyphClass` is a `$derived`
  // string that is never nullish, so the fallback side cannot run. Located by
  // running that suite alone under v8 coverage; the four figures are CI's.
  // BANKED 78.96/61.05 → 80.19/63.68 in #1634 (svelte 5.57.0 → 5.57.1): the
  // new compiler maps one more source line in four components — the tail
  // statement of a function body, e.g. `ImagePromptDialog`'s `else failed =
  // true` — so the basis grew 309 → 313 lines and three of the four newly
  // counted lines were already-unexercised code, taking lines to 78.27 with
  // nothing about the tests changed. Answered by testing the most-used one
  // rather than lowering the floor: `LoginPage`'s magic-link send (the default
  // sign-in path off-standalone) had no case, and its `else void onSend()` arm
  // was one of the three. That covers six lines and five branches, so both
  // ratios cleared the staleness tolerance. Measured with the web-pwa project
  // alone over this glob, whose 313/190 basis matches CI's macOS report.
  'apps/web-pwa/src/components/**': {
    lines: 80.19,
    branches: 63.68,
    uncoveredLines: 62,
    uncoveredBranches: 69,
  },
};

/** The area globs, in the order the ratchet declares them. */
export const coverageAreas = Object.keys(coverageThresholds);

/**
 * How far above its floor an area may drift before `check-coverage-ratchet.mjs`
 * reds the build and prints the block to paste. Declared here, beside the
 * paragraph that explains it and the floors it is measured against, for the
 * reason at the top of this file — a second copy would drift, and this one
 * would drift silently, since nothing enforces it but the script that reads it.
 *
 * It is a STALENESS allowance, not margin on the floor. See above.
 */
export const staleAbovePoints = 1.0;
