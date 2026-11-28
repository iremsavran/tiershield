# TierShield Custom Logo Assets

Place or replace your custom theme-specific TierShield logo files in this directory:

- `logo-light.png` — Used automatically when **Light Mode** is active.
- `logo-dark.png` — Used automatically when **Dark Mode** is active.

Both files are imported via `src/assets/logo/index.ts` and rendered by `src/components/common/BrandLogo.tsx`. If either file is missing or fails to load at runtime, `<BrandLogo />` automatically falls back to an inline vector TierShield emblem.
