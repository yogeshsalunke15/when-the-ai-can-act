/** @file Joins CSS class names, skipping empty, undefined and false entries (CSS module lookups can be undefined). */

export function joinClassNames(...classNames: readonly (string | undefined | false)[]): string {
  return classNames.filter((className) => typeof className === 'string' && className !== '').join(' ');
}
