import { useAuthStore } from '@/stores/useAuthStore';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { useEffect, useRef, useState } from 'react';

// Định nghĩa kiểu sự kiện
export type ExamSessionEventType =
  | 'STUDENT_JOINED'
  | 'STUDENT_SUBMITTED'
  | 'STUDENT_VIOLATION'
  | 'FACE_VERIFICATION_UNAVAILABLE'
  | 'SESSION_STATUS_CHANGED'
  | 'TIME_WARNING'
  | 'RETAKE_GRANTED'
  | 'ATTEMPT_PAUSED'
  | 'ATTEMPT_RESUMED'
  | 'ATTEMPT_DISCONNECTED'
  | 'TEACHER_COLLECTED'
  | 'WARNING'
  | 'STOP_FOR_SESSION_TRANSFER'
  | 'REPRIMAND'
  | 'SUSPENSION';

export interface ExamSessionEvent {
  examSessionId: string;
  type: ExamSessionEventType;
  data: any;
  timestamp: string;
}

export const useExamSSE = (examSessionId?: string, studentId?: string) => {
  const [latestEvent, setLatestEvent] = useState<ExamSessionEvent | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const accessToken = useAuthStore((state) => state.accessToken);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!examSessionId || !accessToken) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setLatestEvent(null);
    setIsConnected(false);

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
    const url = `${baseUrl.replace(/\/$/, '')}/exam-sessions/${encodeURIComponent(examSessionId)}/${studentId ? `student-events/${encodeURIComponent(studentId)}` : 'events'}`;

    const connect = async (connectionController: AbortController) => {
      try {
        setError(null);

        await fetchEventSource(url, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'text/event-stream',
          },
          signal: connectionController.signal,
          openWhenHidden: true,
          async onopen(response) {
            if (connectionController.signal.aborted) return;
            if (response.ok && response.headers.get('content-type')?.includes('text/event-stream')) {
              setError(null);
              setIsConnected(true);
              console.log('[SSE] Connected to exam session:', examSessionId);
            } else {
              throw new Error(`SSE Connection failed: ${response.status}`);
            }
          },
          onmessage(msg) {
            if (!connectionController.signal.aborted && msg.data) {
              try {
                const eventPayload: ExamSessionEvent = JSON.parse(msg.data);
                console.log('[SSE] Received Event:', eventPayload.type, eventPayload.data);
                setLatestEvent(eventPayload);
              } catch (e) {
                console.error('[SSE] Failed to parse message data:', e);
              }
            }
          },
          onclose() {
            if (connectionController.signal.aborted) return;
            setIsConnected(false);
            console.log('[SSE] Connection closed by server. Retrying...');
            // Ném lỗi để fetchEventSource biết là tự động kết nối lại
            throw new Error('Connection closed - force retry');
          },
          onerror(err) {
            if (connectionController.signal.aborted) throw err;
            setIsConnected(false);
            setError(err instanceof Error ? err : new Error('SSE Error'));
            console.error('[SSE] Error:', err);
            // Để trống (hoặc return undefined) thì fetchEventSource sẽ MẶC ĐỊNH kết nối lại
            // Đừng throw ở đây trừ khi muốn dừng hẳn
          }
        });
      } catch (err) {
        if (connectionController.signal.aborted) return;
        setIsConnected(false);
        setError(err instanceof Error ? err : new Error('SSE Error'));
      }
    };

    const handleOffline = () => {
      setIsConnected(false);
      setError(new Error('Network is offline'));
    };
    const handleOnline = () => {
      setIsConnected(false);
      setError(null);
      const current = abortControllerRef.current;
      if (!current || current.signal.aborted) return;
      current.abort();
      const retryController = new AbortController();
      abortControllerRef.current = retryController;
      void connect(retryController);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    void connect(controller);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      abortControllerRef.current?.abort();
      setIsConnected(false);
    };
  }, [examSessionId, studentId, accessToken]);

  return { latestEvent, isConnected, error };
};
