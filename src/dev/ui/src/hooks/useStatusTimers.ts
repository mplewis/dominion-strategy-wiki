import { type MutableRefObject, useCallback, useEffect, useRef } from "react";

/** Time in milliseconds to hide the status when idle */
const STATUS_HIDE_DELAY = 2000;

/** Time in milliseconds for the fade-out transition */
const FADE_OUT_DURATION = 300;

/** Extra time after the fade completes to cleanly hide the element */
const FADE_OUT_TAIL = 500;

/** Ref holding a pending status timer */
type TimerRef = MutableRefObject<NodeJS.Timeout | null>;

/** Return shape of the useStatusTimers hook */
interface StatusTimers {
	/** Cancels both pending timers */
	clear: () => void;
	/** Schedules the auto-hide sequence: fade out, then stop rendering */
	scheduleHide: (onFadeOut: () => void, onHide: () => void) => void;
}

/** Cancels the timer held in a ref and clears the ref */
function cancelTimer(timerRef: TimerRef): void {
	if (timerRef.current) {
		clearTimeout(timerRef.current);
	}
	timerRef.current = null;
}

/** Manages the auto-hide and fade-out timers behind the status indicator */
export const useStatusTimers = (): StatusTimers => {
	const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
	const fadeTimerRef = useRef<NodeJS.Timeout | null>(null);

	const clear = useCallback(() => {
		cancelTimer(hideTimerRef);
		cancelTimer(fadeTimerRef);
	}, []);

	const scheduleHide = useCallback((onFadeOut: () => void, onHide: () => void) => {
		hideTimerRef.current = setTimeout(() => {
			onFadeOut();
			hideTimerRef.current = null;
			fadeTimerRef.current = setTimeout(() => {
				onHide();
				fadeTimerRef.current = null;
			}, FADE_OUT_DURATION + FADE_OUT_TAIL);
		}, STATUS_HIDE_DELAY);
	}, []);

	useEffect(() => clear, [clear]);

	return { clear, scheduleHide };
};
