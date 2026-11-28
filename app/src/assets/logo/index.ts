import logoLight from './logo-light.png';
import logoDark from './logo-dark.png';
import logoIconLight from './logo-icon-light.png';
import logoIconDark from './logo-icon-dark.png';
import logoFullLight from './logo-full-light.png';
import logoFullDark from './logo-full-dark.png';

export type BrandTheme = 'light' | 'dark';
export type BrandLogoVariant = 'icon' | 'full';

export const brandLogos = {
  light: logoLight,
  dark: logoDark,
  iconLight: logoIconLight,
  iconDark: logoIconDark,
  fullLight: logoFullLight,
  fullDark: logoFullDark,
} as const;

export function getBrandLogo(theme: BrandTheme, variant: BrandLogoVariant = 'icon'): string {
  if (variant === 'full') {
    return theme === 'light' ? brandLogos.fullLight : brandLogos.fullDark;
  }
  return theme === 'light' ? brandLogos.iconLight : brandLogos.iconDark;
}

export { logoLight, logoDark, logoIconLight, logoIconDark, logoFullLight, logoFullDark };
