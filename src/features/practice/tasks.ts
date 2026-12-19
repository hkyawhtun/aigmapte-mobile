import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { Skill } from '../../data';

type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * Backend question categories (`posts.category`), grouped exactly as
 * aigma-backend `AdminController::studentStatus` groups them.
 */
export type TaskCode =
  | 'ra' | 'rs' | 'di' | 'rl' | 'asq' | 'rts' | 'sgd'
  | 'swt' | 'we' | 'wemail'
  | 'rwfib' | 'rmc' | 'rop' | 'rfib' | 'rsmc'
  | 'sst' | 'mc' | 'fib' | 'hcs' | 'smc' | 'smw' | 'hiw' | 'wfd';

export type TaskType = { code: TaskCode; title: string; detail: string; icon: IconName; tag?: 'Popular' | 'New' };

/** Question types per skill, in exam order. Counts come from the API (`usePracticeProgress`). */
export const TASKS: Record<Skill, TaskType[]> = {
  Speaking: [
    { code: 'ra', title: 'Read Aloud', detail: 'Pronunciation · Fluency', icon: 'volume-high-outline', tag: 'Popular' },
    { code: 'rs', title: 'Repeat Sentence', detail: 'Listening · Memory', icon: 'repeat-outline' },
    { code: 'di', title: 'Describe Image', detail: 'Content · Fluency', icon: 'image-outline' },
    { code: 'rl', title: 'Retell Lecture', detail: 'Content · Pronunciation', icon: 'school-outline' },
    { code: 'asq', title: 'Answer Short Question', detail: 'Vocabulary', icon: 'chatbubble-outline' },
    { code: 'sgd', title: 'Summarize Group Discussion', detail: 'Content · Fluency', icon: 'people-circle-outline', tag: 'New' },
    { code: 'rts', title: 'Respond to a Situation', detail: 'Appropriacy · Fluency', icon: 'people-outline', tag: 'New' },
  ],
  Writing: [
    { code: 'swt', title: 'Summarize Written Text', detail: 'Form · Grammar · Vocabulary', icon: 'document-text-outline' },
    { code: 'we', title: 'Write Essay', detail: 'Content · Development · Form', icon: 'reader-outline', tag: 'Popular' },
    { code: 'wemail', title: 'Write Email', detail: 'Content · Email conventions', icon: 'mail-outline' },
  ],
  Reading: [
    { code: 'rwfib', title: 'Reading & Writing: Fill Blanks', detail: 'Vocabulary · Grammar', icon: 'text-outline' },
    { code: 'rmc', title: 'Multiple Choice, Multiple Answers', detail: 'Comprehension', icon: 'checkbox-outline' },
    { code: 'rop', title: 'Reorder Paragraphs', detail: 'Coherence · Structure', icon: 'reorder-three-outline' },
    { code: 'rfib', title: 'Fill in the Blanks', detail: 'Vocabulary', icon: 'ellipsis-horizontal-circle-outline' },
    { code: 'rsmc', title: 'Multiple Choice, Single Answer', detail: 'Comprehension', icon: 'radio-button-on-outline' },
  ],
  Listening: [
    { code: 'sst', title: 'Summarize Spoken Text', detail: 'Content · Form · Grammar', icon: 'document-text-outline' },
    { code: 'mc', title: 'Multiple Choice, Multiple Answers', detail: 'Listening comprehension', icon: 'checkbox-outline' },
    { code: 'fib', title: 'Fill in the Blanks', detail: 'Listening · Spelling', icon: 'text-outline' },
    { code: 'hcs', title: 'Highlight Correct Summary', detail: 'Comprehension', icon: 'list-outline' },
    { code: 'smc', title: 'Multiple Choice, Single Answer', detail: 'Listening comprehension', icon: 'radio-button-on-outline' },
    { code: 'smw', title: 'Select Missing Word', detail: 'Meaning · Context', icon: 'help-circle-outline' },
    { code: 'hiw', title: 'Highlight Incorrect Words', detail: 'Listening · Reading', icon: 'color-wand-outline' },
    { code: 'wfd', title: 'Write from Dictation', detail: 'Listening · Spelling', icon: 'pencil-outline', tag: 'Popular' },
  ],
};

export const TASK_CODES = new Set<string>(Object.values(TASKS).flat().map(t => t.code));
