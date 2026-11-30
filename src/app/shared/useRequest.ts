import { useEffect, useState } from 'react';

type Result<T> = { data: T; failed?: never } | { data?: never; failed: true };

export function useRequest<T>(request: (signal: AbortSignal) => Promise<T>) {
    const [state, setState] = useState<{ request: typeof request; result: Result<T> }>();
    useEffect(() => {
        const controller = new AbortController();
        request(controller.signal).then(
            (data) => {
                if (!controller.signal.aborted) setState({ request, result: { data } });
            },
            () => {
                if (!controller.signal.aborted) setState({ request, result: { failed: true } });
            },
        );
        return () => controller.abort();
    }, [request]);
    return state?.request === request ? state.result : undefined;
}
