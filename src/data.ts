import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IconName = ComponentProps<typeof Ionicons>['name'];

export type Skill = 'Speaking' | 'Writing' | 'Reading' | 'Listening';
export type SkillInfo = { name: Skill; icon: IconName; color: string; score: number; questions: number; subtitle: string };
export type TaskType = { title: string; detail: string; icon: IconName; count: number; tag?: string };

export const skills: SkillInfo[] = [
  { name: 'Speaking', icon: 'mic-outline', color: '#176BCE', score: 72, questions: 6, subtitle: 'Build fluency & pronunciation' },
  { name: 'Writing', icon: 'create-outline', color: '#7B61D1', score: 65, questions: 2, subtitle: 'Structure confident responses' },
  { name: 'Reading', icon: 'book-outline', color: '#12A274', score: 78, questions: 5, subtitle: 'Improve speed & accuracy' },
  { name: 'Listening', icon: 'headset-outline', color: '#E58B24', score: 69, questions: 4, subtitle: 'Train active listening' },
];

export const taskGroups: Record<Skill, TaskType[]> = {
  Speaking: [
    { title: 'Read Aloud', detail: 'Pronunciation · Fluency', icon: 'volume-high-outline', count: 428, tag: 'Popular' },
    { title: 'Repeat Sentence', detail: 'Listening · Memory', icon: 'repeat-outline', count: 612 },
    { title: 'Describe Image', detail: 'Content · Fluency', icon: 'image-outline', count: 235 },
    { title: 'Retell Lecture', detail: 'Content · Pronunciation', icon: 'school-outline', count: 164 },
    { title: 'Answer Short Question', detail: 'Vocabulary', icon: 'chatbubble-outline', count: 306 },
    { title: 'Respond to a Situation', detail: 'Appropriacy · Fluency', icon: 'people-outline', count: 92, tag: 'New' },
    { title: 'Summarize Group Discussion', detail: 'Content · Fluency', icon: 'chatbubbles-outline', count: 48, tag: 'New' },
  ],
  Writing: [
    { title: 'Summarize Written Text', detail: 'Form · Grammar · Vocabulary', icon: 'document-text-outline', count: 248 },
    { title: 'Write Essay', detail: 'Content · Development · Form', icon: 'reader-outline', count: 196, tag: 'Popular' },
  ],
  Reading: [
    { title: 'Reading & Writing: Fill Blanks', detail: 'Vocabulary · Grammar', icon: 'text-outline', count: 540 },
    { title: 'Multiple Choice, Multiple Answers', detail: 'Comprehension', icon: 'checkbox-outline', count: 174 },
    { title: 'Reorder Paragraphs', detail: 'Coherence · Structure', icon: 'reorder-three-outline', count: 265 },
    { title: 'Fill in the Blanks', detail: 'Vocabulary', icon: 'ellipsis-horizontal-circle-outline', count: 486 },
    { title: 'Multiple Choice, Single Answer', detail: 'Comprehension', icon: 'radio-button-on-outline', count: 182 },
  ],
  Listening: [
    { title: 'Summarize Spoken Text', detail: 'Content · Form · Grammar', icon: 'document-text-outline', count: 214 },
    { title: 'Multiple Choice, Multiple Answers', detail: 'Listening comprehension', icon: 'checkbox-outline', count: 165 },
    { title: 'Fill in the Blanks', detail: 'Listening · Spelling', icon: 'text-outline', count: 388 },
    { title: 'Highlight Correct Summary', detail: 'Comprehension', icon: 'list-outline', count: 204 },
    { title: 'Select Missing Word', detail: 'Meaning · Context', icon: 'help-circle-outline', count: 171 },
    { title: 'Write from Dictation', detail: 'Listening · Spelling', icon: 'pencil-outline', count: 732, tag: 'Popular' },
  ],
};

export const mockTests = [
  { id: 1, title: 'Full Mock Test 01', questions: 73, duration: '2h 15m', level: 'Exam simulation', locked: false, progress: 0 },
  { id: 2, title: 'Full Mock Test 02', questions: 76, duration: '2h 10m', level: 'Exam simulation', locked: false, progress: 38 },
  { id: 3, title: 'Full Mock Test 03', questions: 70, duration: '2h 05m', level: 'Exam simulation', locked: true, progress: 0 },
  { id: 4, title: 'Speaking Mini Mock', questions: 18, duration: '32m', level: 'Section test', locked: false, progress: 0 },
];

export const plans = [
  { name: 'Basic', days: 30, price: '11.60', color: '#176BCE', features: ['Unlimited practice', 'Unlimited scored mock tests', 'Daily study plan'] },
  { name: 'Standard', days: 60, price: '23.60', color: '#7B61D1', popular: true, features: ['Everything in Basic', 'Weekly prediction files', 'Priority score reports'] },
  { name: 'Premium', days: 90, price: '31.50', color: '#0A9D75', features: ['Everything in Standard', 'Training package access', 'Priority live support'] },
];

/*
 * ---- Demo content for the Concept 01 tab screens ----
 * Sample values shaped like the approved design (AIGMA_PTE_Mobile_Design_Concept_01_Premium.pdf).
 * Replace with API data when the matching endpoints are connected — not real student data.
 */

/** Questions practised per skill (shown against the question-bank total). */
export const practisedBySkill: Record<Skill, number> = { Speaking: 86, Writing: 31, Reading: 54, Listening: 43 };

/** Today's study plan (same values the previous Home screen showed). */
export const todayPlan = { title: 'Daily mixed practice', done: 1, total: 4, minutes: 32, progress: 0.25 };

/** The current plan as shown on Home and Profile (unchanged from the previous screens). */
export const currentPlan = { name: 'Trial plan', detail: '3 mock test credits remaining', creditsLeft: 3 };

export type Activity = { task: string; topic: string; when: string; score: number; skill: Skill };
export const recentActivity: Activity[] = [
  { task: 'Read Aloud', topic: 'Urban green spaces', when: '2h ago', score: 72, skill: 'Speaking' },
  { task: 'Write Essay', topic: 'Technology in classrooms', when: 'Yesterday', score: 64, skill: 'Writing' },
];

export type Course = { id: string; title: string; lessons: number; duration: string; progress: number; icon: IconName };
export const courses: Course[] = [
  { id: 'pte-video', title: 'PTE Preparation Video Course', lessons: 14, duration: '8h 40m', progress: 0.36, icon: 'play' },
  { id: 'grammar-vocab', title: 'PTE for English Grammar & Vocabulary', lessons: 9, duration: '6h 15m', progress: 0.2, icon: 'text' },
  { id: 'speaking-fluency', title: 'Speaking Fluency Workshop', lessons: 8, duration: '3h 20m', progress: 0, icon: 'mic' },
];

/** Lesson currently open in the course player. */
export const currentLesson = {
  courseId: 'pte-video', section: 'Speaking', title: 'Describe Image template',
  lessonNumber: 6, completedLessons: 5, position: '11:12', length: '24:20', positionRatio: 0.46,
};

/** Profile learning statistics. */
export const learningStats = { questions: 214, mockTestsTaken: 2 };
