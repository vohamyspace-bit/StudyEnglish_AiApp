// FIX: Replaced incorrect content with proper type definitions and exports to resolve import errors across the application.
export enum FeedbackStatus {
    IDLE = 'IDLE',
    CORRECT = 'CORRECT',
    INCORRECT = 'INCORRECT',
}

export type Level = 'Sơ cấp' | 'Trung cấp' | 'Nâng cao';

export enum Duration {
    SHORT = 'Ngắn',
    MEDIUM = 'Trung bình',
    LONG = 'Dài',
}

export interface Option {
    value: string;
    label: string;
}

export interface AnalysisResult {
    analysis: string;
    ipa: string;
    translation: string;
}

export interface Lesson {
    title: string;
    level: string;
    type: string;
    topic: string;
    script: string[];
}

export interface User {
    id: number;
    name: string;
}

export interface HistoryEntry {
    historyId: string;
    userId: number;
    userName: string;
    date: string;
    lessonTitle: string;
    sentence: string;
    correct: number;
    total: number;
    level: string; // Added level for statistics
}