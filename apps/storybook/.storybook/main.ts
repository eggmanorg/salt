import type { StorybookConfig } from '@storybook/svelte-vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';

// Dev-only Storybook for @salt/ui-components. Renders components from unbuilt
// TS/Svelte source (workspace resolution → packages/ui-components/src) through
// the Tailwind v4 CSS-first pipeline (@tailwindcss/vite; configured entirely in
// .storybook/preview.css — no postcss.config/tailwind.config). Layer map:
// storybook → ui-components.
//
// Stories are authored as standard CSF3 (.stories.ts). Storybook 11 builds Svelte
// CSF (.stories.svelte) into @storybook/svelte-vite itself, so the glob accepts
// both. Never install @storybook/addon-svelte-csf: the 11 preset asserts it is
// absent and throws if it finds it.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(svelte|ts)'],
  addons: ['@storybook/addon-a11y'],
  framework: '@storybook/svelte-vite',
  async viteFinal(cfg) {
    // Register the Tailwind v4 plugin (@tailwindcss/vite) so the CSS-first
    // design-system entry (@salt/ui-components/styles.css, imported by
    // .storybook/preview.css) compiles for the Storybook canvas. Prepended so it
    // runs ahead of the Svelte transform; the svelte-injection guard below is
    // unaffected (it only looks for vite-plugin-svelte).
    cfg.plugins = [tailwindcss(), ...(cfg.plugins ?? [])];

    // Register @sveltejs/vite-plugin-svelte ourselves. Contrary to a common
    // assumption, @storybook/svelte-vite (checked at 11.0.5) does NOT inject
    // vite-plugin-svelte — its framework preset expects the Svelte compiler plugin to come from a project vite.config, which
    // this app intentionally doesn't have. Without the plugin nothing compiles
    // `.svelte`, so under Vite 8 the Rolldown/Oxc parser reads raw Svelte markup
    // as JS and every `.svelte` (app-local wrappers AND resolved @salt/ui-components
    // source) fails with `HTML comments are not allowed in modules` /
    // `JSX syntax is disabled` — breaking both `storybook build` and `storybook dev`.
    // Adding the plugin here fixes both. It auto-loads svelte.config.js
    // (vitePreprocess) so `<script lang="ts">` wrappers transpile correctly.
    const alreadyPresent = (cfg.plugins ?? [])
      .flat(Infinity as number)
      .some(
        (p): p is { name: string } =>
          !!p &&
          typeof p === 'object' &&
          'name' in p &&
          String(p.name).startsWith('vite-plugin-svelte'),
      );
    if (!alreadyPresent) {
      cfg.plugins = [...(cfg.plugins ?? []), svelte()];
    }
    return cfg;
  },
};

export default config;
