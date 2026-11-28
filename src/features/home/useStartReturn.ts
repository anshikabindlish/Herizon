import { router, useSitemap, type SitemapType } from 'expo-router';
import { useCallback } from 'react';

import { useActions } from '@/state/store';

const GOALS = '/onboarding/goals';

function hasRoute(node: SitemapType | null, href: string): boolean {
  if (!node) return false;
  if (typeof node.href === 'string' && node.href.split('?')[0] === href) return true;
  return node.children.some((c) => hasRoute(c, href));
}

/**
 * onBreak -> returning: keeps every logged break skill and keep-warm session (switchToReturning),
 * then asks the Goals timeline question (Reva's /onboarding/goals?mode=return), which returns to Home.
 * Until that route exists, she simply lands on Home in returning mode.
 */
export function useStartReturn() {
  const { switchToReturning } = useActions();
  const sitemap = useSitemap();
  return useCallback(() => {
    switchToReturning();
    if (hasRoute(sitemap, GOALS)) {
      router.push({ pathname: GOALS as never, params: { mode: 'return' } });
    } else {
      router.replace('/home');
    }
  }, [switchToReturning, sitemap]);
}
