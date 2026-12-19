import React, { useCallback, useMemo, useState } from 'react';
import type { ToolNav, ToolRoute } from './nav';
import { HubScreen } from './screens/HubScreen';
import { MaterialsScreen } from './screens/MaterialsScreen';
import { MarkingScreen } from './screens/MarkingScreen';
import { BlogPostScreen, BlogScreen } from './screens/BlogScreens';
import { HelpScreen } from './screens/HelpScreen';
import { ResultsScreen } from './screens/ResultsScreen';

/**
 * Study tools flow with its own small stack (same pattern as AuthFlow).
 * Backing out of the first screen calls `onClose`. Each page handles Android back via StackPage.
 */
export function StudyTools({ initial, onClose, onOpenPlans }: { initial: ToolRoute; onClose: () => void; onOpenPlans: () => void }) {
  const [stack, setStack] = useState<ToolRoute[]>([initial]);
  const depth = stack.length;
  const back = useCallback(() => { if (depth > 1) setStack(s => s.slice(0, -1)); else onClose(); }, [depth, onClose]);
  const nav = useMemo<ToolNav>(() => ({ push: r => setStack(s => [...s, r]), back, openPlans: onOpenPlans }), [back, onOpenPlans]);

  const r = stack[stack.length - 1] ?? initial;
  const key = `${stack.length}-${r.name}`;
  switch (r.name) {
    case 'hub': return <HubScreen key={key} nav={nav} />;
    case 'materials': return <MaterialsScreen key={key} nav={nav} typeName={r.typeName} />;
    case 'marking': return <MarkingScreen key={key} nav={nav} />;
    case 'blog': return <BlogScreen key={key} nav={nav} />;
    case 'post': return <BlogPostScreen key={key} nav={nav} id={r.id} />;
    case 'help': return <HelpScreen key={key} nav={nav} />;
    case 'results': return <ResultsScreen key={key} nav={nav} />;
  }
}
