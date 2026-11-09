import { useEffect, useState } from "react";

export function useInitialLoad<T>(
  request: () => Promise<Response>,
  errorMessage: string,
  useResponseDetail = false,
  onSuccess?: () => void,
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState(false);
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [previousLoad, setPreviousLoad] = useState({
    request,
    errorMessage,
    useResponseDetail,
    onSuccess,
    attempt,
  });

  if (
    previousLoad.request !== request ||
    previousLoad.errorMessage !== errorMessage ||
    previousLoad.useResponseDetail !== useResponseDetail ||
    previousLoad.onSuccess !== onSuccess ||
    previousLoad.attempt !== attempt
  ) {
    setPreviousLoad({
      request,
      errorMessage,
      useResponseDetail,
      onSuccess,
      attempt,
    });
    setData(null);
    setError(null);
    setNetworkError(false);
    setSlow(false);
  }

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => setSlow(true), 4000);

    async function load() {
      let receivedResponse = false;
      try {
        const response = await request();
        receivedResponse = true;
        if (!response.ok) {
          let message = errorMessage;
          if (useResponseDetail) {
            const body: { detail?: string } = await response.json();
            message = body.detail || errorMessage;
          }
          if (active) setError(message);
          return;
        }
        const body: T = await response.json();
        if (active) {
          setData(body);
          onSuccess?.();
        }
      } catch {
        if (active) {
          setNetworkError(true);
          setError(
            receivedResponse
              ? "Răspunsul serverului nu a putut fi citit."
              : "Nu s-a putut contacta serverul. Verifică conexiunea.",
          );
        }
      } finally {
        window.clearTimeout(timer);
        if (active) setSlow(false);
      }
    }

    void load();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [request, errorMessage, useResponseDetail, onSuccess, attempt]);

  return {
    data,
    setData,
    error,
    networkError,
    slow,
    retry: () => setAttempt((n) => n + 1),
  };
}
