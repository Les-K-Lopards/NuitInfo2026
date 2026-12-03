import type { AxeMatchers } from 'vitest-axe/matchers';

declare module 'vitest' {
  interface Assertion<R, T> extends AxeMatchers {
    readonly __axeResult?: [R, T];
  }
}
