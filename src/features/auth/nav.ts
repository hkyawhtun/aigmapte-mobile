import type { CodePurpose } from './api/auth.api';

export type AuthRoute =
  | { name: 'onboarding' }
  | { name: 'login'; email?: string }
  | { name: 'register' }
  | { name: 'forgot'; email?: string }
  | { name: 'otp'; email: string; purpose: CodePurpose; notice?: string }
  /** `code` is the emailed reset code; the backend checks it together with the new password. */
  | { name: 'newPassword'; email: string; code: string };

export type AuthNav = {
  push: (r: AuthRoute) => void;
  replace: (r: AuthRoute) => void;
  reset: (r: AuthRoute) => void;
  back: () => void;
  canGoBack: boolean;
};
