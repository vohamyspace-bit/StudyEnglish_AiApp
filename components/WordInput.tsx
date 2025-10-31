import React, { useRef, useEffect } from 'react';
import { FeedbackStatus } from '../types';

interface WordInputProps {
    sentenceWords: string[];
    userWords: string[];
    setUserWords: (words: string[]) => void;
    activeWordIndex: number;
    setActiveWordIndex: (index: number) => void;
    feedbackStatus: FeedbackStatus;
    disabled: boolean;
    correctIndices: Set<number>;
}

const WordInput: React.FC<WordInputProps> = ({
    sentenceWords,
    userWords,
    setUserWords,
    activeWordIndex,
    setActiveWordIndex,
    feedbackStatus,
    disabled,
    correctIndices,
}) => {
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        inputRefs.current[activeWordIndex]?.focus();
    }, [activeWordIndex]);

    const handleInputChange = (index: number, value: string) => {
        // If user types a space at the end, it's a delimiter to move to the next word.
        if (value.endsWith(' ')) {
            const newUserWords = [...userWords];
            newUserWords[index] = value.trim(); // Save the word without the trailing space
            setUserWords(newUserWords);

            if (index < sentenceWords.length - 1) {
                setActiveWordIndex(index + 1);
            }
            return;
        }

        // If a space is not at the end (e.g., pasted content or typed in middle), don't allow it.
        if (value.includes(' ')) {
            return;
        }

        const newUserWords = [...userWords];
        newUserWords[index] = value;
        setUserWords(newUserWords);
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowRight') {
            if (index < sentenceWords.length - 1) {
                e.preventDefault();
                setActiveWordIndex(index + 1);
            }
        } else if (e.key === 'ArrowLeft') {
            if (index > 0) {
                e.preventDefault();
                setActiveWordIndex(index - 1);
            }
        } else if (e.key === 'Backspace' && userWords[index] === '' && index > 0) {
             e.preventDefault();
             setActiveWordIndex(index - 1);
        }
    };
    
    const normalizeText = (text: string): string => {
        return text.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?]/g, "");
    };

    const getWordStyle = (index: number) => {
        if (feedbackStatus === FeedbackStatus.CORRECT) {
            // When autocompleting, correctIndices contains words the user got right *before* the action.
            // So if an index is in the set, it was user-correct (green).
            // Otherwise, it was autocompleted (yellow).
            return correctIndices.has(index) 
                ? 'border-green-500 text-green-300' 
                : 'border-yellow-500 text-yellow-300';
        }

        if (feedbackStatus === FeedbackStatus.INCORRECT) {
            const isCorrect = normalizeText(userWords[index]) === normalizeText(sentenceWords[index]);
            if (isCorrect) {
                return 'border-green-500 text-green-300';
            }
            if (userWords[index] === '') {
                 return 'border-yellow-500 text-yellow-300'; // Style for empty words on check
            }
            return 'border-red-500 text-red-300 line-through';
        }
        
        // Default (IDLE)
        return 'border-slate-600 focus:border-sky-500';
    };

    return (
        <div className="flex flex-wrap gap-x-2 gap-y-4 leading-loose">
            {sentenceWords.map((word, index) => (
                <div key={index} className="relative">
                    <input
                        // FIX: Changed the ref callback to a block body to prevent it from returning a value, which caused a type error.
                        ref={el => { inputRefs.current[index] = el; }}
                        type="text"
                        value={userWords[index] || ''}
                        placeholder={"_".repeat(word.length)}
                        onChange={(e) => handleInputChange(index, e.target.value)}
                        onFocus={() => setActiveWordIndex(index)}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        disabled={disabled}
                        className={`bg-transparent border-b-2 pb-1 text-center text-xl focus:outline-none transition-colors duration-300 ${getWordStyle(index)}`}
                        style={{ width: `${Math.max(word.length, (userWords[index] || '').length) * 1.1}ch`, minWidth: '3ch' }}
                        autoComplete="off"
                    />
                </div>
            ))}
        </div>
    );
};

export default WordInput;