import { useState, useRef, useCallback } from 'react';

export enum RecorderState {
    IDLE = 'IDLE',
    REQUESTING_PERMISSION = 'REQUESTING_PERMISSION',
    PERMISSION_DENIED = 'PERMISSION_DENIED',
    RECORDING = 'RECORDING',
    STOPPED = 'STOPPED',
}

export const useRecorder = () => {
    const [recorderState, setRecorderState] = useState<RecorderState>(RecorderState.IDLE);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const blobToBase64 = (blob: Blob): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = (reader.result as string).split(',')[1];
                resolve(base64String);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    };

    const startRecording = useCallback(async () => {
        setRecorderState(RecorderState.REQUESTING_PERMISSION);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorder.start();
            setRecorderState(RecorderState.RECORDING);
            return true;
        } catch (err) {
            console.error("Error accessing microphone:", err);
            setRecorderState(RecorderState.PERMISSION_DENIED);
            return false;
        }
    }, []);

    const stopRecording = useCallback((): Promise<string | null> => {
        return new Promise((resolve) => {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
                mediaRecorderRef.current.onstop = async () => {
                    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                    try {
                        const base64String = await blobToBase64(audioBlob);
                        resolve(base64String);
                    } catch (error) {
                        console.error("Error converting blob to base64:", error);
                        resolve(null);
                    }
                    audioChunksRef.current = [];
                    // Stop all media tracks to turn off the microphone indicator
                    mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
                };
                mediaRecorderRef.current.stop();
                setRecorderState(RecorderState.STOPPED);
            } else {
                resolve(null);
            }
        });
    }, []);

    const resetRecorder = useCallback(() => {
        setRecorderState(RecorderState.IDLE);
    }, []);

    return { recorderState, startRecording, stopRecording, resetRecorder };
};