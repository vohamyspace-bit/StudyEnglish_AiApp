import { GOOGLE_APP_SCRIPT_URL } from '../config';
import { User, HistoryEntry } from '../types';

// FIX: Cast GOOGLE_APP_SCRIPT_URL to string to resolve a TypeScript error where it compares two distinct string literal types.
if (!GOOGLE_APP_SCRIPT_URL || (GOOGLE_APP_SCRIPT_URL as string) === 'PASTE_YOUR_GOOGLE_APP_SCRIPT_URL_HERE') {
    console.error("GOOGLE_APP_SCRIPT_URL is not configured in config.ts. Data persistence will not work.");
}


export async function fetchUsers(): Promise<User[]> {
    if (!GOOGLE_APP_SCRIPT_URL) throw new Error("App Script URL is not configured.");
    const response = await fetch(`${GOOGLE_APP_SCRIPT_URL}?action=getUsers`);
    if (!response.ok) {
        throw new Error('Failed to fetch users from Google Sheet.');
    }
    const users = await response.json();
    // Ensure ID is a number to prevent type mismatches.
    return users.map((user: any) => ({
        ...user,
        id: Number(user.id)
    }));
}

export async function fetchHistoryForUser(userId: number): Promise<HistoryEntry[]> {
    if (!GOOGLE_APP_SCRIPT_URL) throw new Error("App Script URL is not configured.");
    const response = await fetch(`${GOOGLE_APP_SCRIPT_URL}?action=getHistory&userId=${userId}`);
    if (!response.ok) {
        let errorMessage = 'Failed to fetch history from Google Sheet.';
        try {
            const errorBody = await response.json();
            if (errorBody && errorBody.error) {
                errorMessage = errorBody.error;
            }
        } catch (e) {
            // Ignore if body is not JSON
        }
        throw new Error(errorMessage);
    }
    
    const historyData = await response.json();

    // CRITICAL FIX: Ensure the response from the sheet is an array before processing.
    if (!Array.isArray(historyData)) {
        console.error("History API did not return an array:", historyData);
        return []; // Return empty array to prevent crashing the app.
    }
    
    // Ensure IDs are correct types for consistency.
    return historyData.map((entry: any) => ({
        ...entry,
        userId: Number(entry.userId), // Ensure userId is a number
        historyId: String(entry.historyId),
        correct: Number(entry.correct),
        total: Number(entry.total),
        level: entry.level || 'Không xác định', // Ensure level exists
    })).sort((a: HistoryEntry, b: HistoryEntry) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export async function addUser(userName: string): Promise<User> {
     if (!GOOGLE_APP_SCRIPT_URL) throw new Error("App Script URL is not configured.");
    const response = await fetch(GOOGLE_APP_SCRIPT_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({ action: 'addUser', userName }),
    });
    if (!response.ok) {
        throw new Error('Failed to add user to Google Sheet.');
    }
    const result = await response.json();
    // The result from the script should have a userId. Convert to number.
    return { id: Number(result.userId), name: result.userName };
}

export async function addHistory(data: Omit<HistoryEntry, 'historyId' | 'date'>): Promise<void> {
    if (!GOOGLE_APP_SCRIPT_URL) throw new Error("App Script URL is not configured.");
    const response = await fetch(GOOGLE_APP_SCRIPT_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({ action: 'addHistory', data }),
    });
    if (!response.ok) {
        throw new Error('Failed to add history to Google Sheet.');
    }
    await response.json();
}