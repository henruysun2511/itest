import { useSaveDraft } from '@/queries/useExamAttemptQuery';
import type { SaveDraftBody } from '@/shares/types/body';
import { useEffect, useMemo, useRef, useState } from 'react';

type DraftSaveStatus = 'idle' | 'saving' | 'saved' | 'error';
type DraftSnapshot = { attemptId: string; answers: string; status: DraftSaveStatus };
const SAVE_DELAY_MS = 500;
const RETRY_DELAY_MS = 10_000;

export function useExamAutoSave(
    examSessionId: string,
    examAttemptId: string | null,
    userAnswers: SaveDraftBody['changes']
) {
    const { mutateAsync: saveDraft } = useSaveDraft();
    const [snapshot, setSnapshot] = useState<DraftSnapshot>();
    const serializedAnswers = useMemo(() => JSON.stringify(userAnswers), [userAnswers]);
    const currentDraftRef = useRef({ answers: userAnswers, serialized: serializedAnswers });
    const scheduleSaveRef = useRef<() => void>(undefined);

    useEffect(() => {
        if (!examAttemptId) return;
        const attemptId = examAttemptId;

        let active = true;
        let inFlight = false;
        let lastSavedAnswers = '';
        let timer: ReturnType<typeof setTimeout> | undefined;
        async function save() {
            const { answers: currentAnswers, serialized: answersString } = currentDraftRef.current;
            if (inFlight || currentAnswers.length === 0 || answersString === lastSavedAnswers) return;

            inFlight = true;
            const update = (status: DraftSaveStatus) => {
                if (active) setSnapshot({ attemptId, answers: answersString, status });
            };
            update('saving');
            try {
                const response = await saveDraft({ examSessionId, changes: currentAnswers });
                if (response.data.success === true) {
                    lastSavedAnswers = answersString;
                    update('saved');
                } else {
                    update('error');
                }
            } catch {
                update('error');
            } finally {
                inFlight = false;
                if (active && currentDraftRef.current.serialized !== answersString) {
                    schedule(SAVE_DELAY_MS);
                } else if (active && lastSavedAnswers !== answersString) {
                    schedule(RETRY_DELAY_MS);
                }
            }
        }
        function schedule(delay: number) {
            clearTimeout(timer);
            timer = setTimeout(() => { void save(); }, delay);
        }
        scheduleSaveRef.current = () => schedule(SAVE_DELAY_MS);

        return () => {
            active = false;
            scheduleSaveRef.current = undefined;
            clearTimeout(timer);
        };
    }, [examAttemptId, examSessionId, saveDraft]);

    useEffect(() => {
        currentDraftRef.current = { answers: userAnswers, serialized: serializedAnswers };
        scheduleSaveRef.current?.();
    }, [examAttemptId, examSessionId, userAnswers, serializedAnswers, saveDraft]);

    if (!examAttemptId || userAnswers.length === 0) return 'idle';
    if (snapshot?.attemptId === examAttemptId && snapshot.answers === serializedAnswers) {
        return snapshot.status;
    }
    return 'saving';
}
