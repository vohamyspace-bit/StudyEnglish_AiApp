import { useState, useRef, useCallback, useEffect } from 'react';
import { decode, decodeAudioData } from '../utils/audioUtils';

export enum PlaybackState {
    PLAYING = 'PLAYING',
    PAUSED = 'PAUSED',
    STOPPED = 'STOPPED',
}

export const useAudioPlayer = () => {
    const [playbackState, setPlaybackState] = useState<PlaybackState>(PlaybackState.STOPPED);
    const audioContextRef = useRef<AudioContext | null>(null);
    const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const repeatCountRef = useRef<number>(0);
    const repeatDelayRef = useRef<number>(0);
    const audioBufferRef = useRef<AudioBuffer | null>(null);
    const lastAudioDataRef = useRef<string | null>(null); // To cache the decoded buffer

    useEffect(() => {
        if (typeof window !== 'undefined' && !audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
                sampleRate: 24000,
            });
        }
        return () => {
            audioContextRef.current?.close().catch(e => console.error("Error closing AudioContext", e));
        }
    }, []);

    const stopAudio = useCallback(() => {
        repeatCountRef.current = 0;
        if (currentSourceRef.current) {
            currentSourceRef.current.onended = null;
            try {
                currentSourceRef.current.stop();
            } catch (e) { /* Ignore errors from stopping an already stopped source */ }
            currentSourceRef.current = null;
        }
        if (audioContextRef.current?.state === 'suspended') {
            audioContextRef.current.resume();
        }
        setPlaybackState(PlaybackState.STOPPED);
    }, []);

    const playAudioInternal = useCallback(() => {
        if (!audioBufferRef.current || !audioContextRef.current) return;
        
        if (audioContextRef.current.state === 'suspended') {
             audioContextRef.current.resume();
        }

        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBufferRef.current;
        source.connect(audioContextRef.current.destination);

        source.onended = () => {
            // Check repeatCountRef. It's set to 0 by stopAudio to prevent looping.
            if (repeatCountRef.current > 1) {
                repeatCountRef.current -= 1;
                setTimeout(() => {
                     playAudioInternal(); // Re-call to play the next repetition after delay
                }, repeatDelayRef.current * 1000);
            } else {
                setPlaybackState(PlaybackState.STOPPED);
                currentSourceRef.current = null;
            }
        };

        currentSourceRef.current = source;
        source.start(0);
        setPlaybackState(PlaybackState.PLAYING);
    }, []);

    const play = useCallback(async (audioB64: string, repeat: number = 1, delay: number = 1) => {
        if (!audioB64 || !audioContextRef.current) return;
        stopAudio();
        repeatCountRef.current = repeat;
        repeatDelayRef.current = delay;
        
        try {
            if (audioB64 !== lastAudioDataRef.current) {
                const decodedBytes = decode(audioB64);
                audioBufferRef.current = await decodeAudioData(
                    decodedBytes,
                    audioContextRef.current,
                    24000,
                    1
                );
                lastAudioDataRef.current = audioB64;
            }
            playAudioInternal();
        } catch (error) {
            console.error("Failed to play audio:", error);
            setPlaybackState(PlaybackState.STOPPED);
        }
    }, [stopAudio, playAudioInternal]);

    const pause = useCallback(async () => {
        if (playbackState === PlaybackState.PLAYING && audioContextRef.current) {
            await audioContextRef.current.suspend();
            setPlaybackState(PlaybackState.PAUSED);
        }
    }, [playbackState]);

    const resume = useCallback(async () => {
        if (playbackState === PlaybackState.PAUSED && audioContextRef.current) {
            await audioContextRef.current.resume();
            setPlaybackState(PlaybackState.PLAYING);
        }
    }, [playbackState]);

    return { play, pause, resume, stopAudio, playbackState };
};