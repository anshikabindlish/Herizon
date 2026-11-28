/**
 * Owner: Ishika. HerCircle companions.
 * REAL companions come from consented conversations/answers and are shown first.
 * SAMPLE companions are fictional (isSample): no story, no quotes. Their thumbnails are flat
 * illustrations (assets/madeline|nova|claire.png), never photos of real people.
 */
import type { ImageSourcePropType } from 'react-native';

import type { GapStatus } from '@/state/types';

export interface Companion {
  id: string;
  name: string;
  /** Used in "From <firstName>'s story". */
  firstName: string;
  subtitle: string;
  tag: 'From a consented conversation' | 'Sample persona';
  isSample: boolean;
  featured?: boolean;
  /** Small/orbit photo and the larger chat-header photo (real companions only). */
  face?: ImageSourcePropType;
  photo?: ImageSourcePropType;
  /** Accent for the illustrated initials avatar. */
  accent: string;
  /** Where her story comes from, shown in the source sheet. */
  sourceLabel?: string;
  /** Suggested first question; `prefill` puts it in the input box. */
  starter: (gapStatus: GapStatus | null) => { text: string; prefill: boolean };
}

const SAMPLE_STARTER = (g: GapStatus | null) => ({
  text: g === 'onBreak' ? 'How do I stay ready without feeling pressured?' : 'How do I explain my career break in an interview?',
  prefill: false,
});

export const COMPANIONS: Companion[] = [
  {
    id: 'neha',
    name: 'Dr. Neha Vashisht',
    firstName: 'Neha',
    subtitle: 'PhD in Nanotechnology · came back after a 3-year break',
    tag: 'From a consented conversation',
    isSample: false,
    featured: true,
    face: require('./assets/neha-face.png'),
    photo: require('./assets/neha.png'),
    accent: '#E8C9A0',
    sourceLabel: 'From a consented conversation with Dr. Neha',
    starter: (g) =>
      g === 'onBreak'
        ? { text: "How do I keep my skills from going stale while I'm still at home?", prefill: true }
        : { text: "I'm scared my skills are outdated and I'll look stupid in interviews.", prefill: true },
  },
  {
    id: 'priya',
    name: 'Priya Bhatnagar',
    firstName: 'Priya',
    subtitle: 'From corporate professional to wellness entrepreneur',
    tag: 'From a consented conversation',
    isSample: false,
    face: require('./assets/priya-face.png'),
    photo: require('./assets/priya.png'),
    accent: '#F3A7BF',
    sourceLabel: "From Priya's written answers, shared with consent",
    starter: () => ({
      text: "I've spent years looking after my family. I've discovered something I'm passionate about, but I have no professional background in it. I don't know if I can turn it into a career, and I feel guilty spending so much time on myself.",
      prefill: true,
    }),
  },
  { id: 'madeline', name: 'Madeline', face: require('./assets/madeline.png'), photo: require('./assets/madeline.png'), firstName: 'Madeline', subtitle: 'Returning engineer', tag: 'Sample persona', isSample: true, accent: '#8A7AEE', starter: SAMPLE_STARTER },
  { id: 'nova', name: 'Nova', face: require('./assets/nova.png'), photo: require('./assets/nova.png'), firstName: 'Nova', subtitle: 'Career switcher', tag: 'Sample persona', isSample: true, accent: '#6FB7A6', starter: SAMPLE_STARTER },
  { id: 'claire', name: 'Claire', face: require('./assets/claire.png'), photo: require('./assets/claire.png'), firstName: 'Claire', subtitle: 'Part-time returner', tag: 'Sample persona', isSample: true, accent: '#E39B4F', starter: SAMPLE_STARTER },
];

export const getCompanion = (id: string | undefined) => COMPANIONS.find((c) => c.id === id);

/** "the-fear-in-her-words" -> "The fear" */
export const sectionLabel = (chunkId: string) => {
  const s = chunkId.replace(/-in-her-words$/, '').replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
