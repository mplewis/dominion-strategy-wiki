import { useCallback, useEffect, useState } from "react";
import { useStatusTimers } from "./useStatusTimers";

/** Inputs driving the status indicator display */
interface StatusDisplayInputs {
	/** Whether the dev server WebSocket connection is open */
	isConnected: boolean;
	/** WebSocket connection failure message, or null when healthy */
	connectionError: string | null;
	/** Most recent WebSocket message, or null */
	message?: { type: string; payload?: unknown } | null;
}

/** Return shape of the useStatusDisplay hook */
interface StatusDisplay {
	/** Status text to display */
	wsStatus: string;
	/** Whether to render the indicator at all */
	showStatus: boolean;
	/** Whether the indicator is visible or faded out */
	isVisible: boolean;
	/** Whether to style the status as a build in progress */
	isBuilding: boolean;
	/** Whether to style the status as an error */
	isError: boolean;
}

/** Status update derived from a single WebSocket message */
interface MessageStatus {
	/** Status text to display */
	status: string;
	/** Whether to style the status as a build in progress */
	isBuilding: boolean;
	/** Whether to style the status as an error */
	isError: boolean;
}

/** Maps a WebSocket message to the status text and styling it should display */
function resolveMessageStatus(message: { type: string; payload?: unknown }): MessageStatus | null {
	if (message.type === "connected") {
		return { status: "Connected", isBuilding: false, isError: false };
	}
	if (message.type === "fileChanged") {
		const { filePath } = message.payload as { filePath: string };
		return { status: `File changed: ${filePath}`, isBuilding: false, isError: false };
	}
	if (message.type === "buildStarted") {
		return { status: "Building...", isBuilding: true, isError: false };
	}
	if (message.type === "buildComplete") {
		const payload = message.payload as { buildDuration: number };
		return { status: `Build completed in ${payload.buildDuration}ms`, isBuilding: false, isError: false };
	}
	if (message.type === "buildError") {
		const payload = message.payload as { error: string };
		return { status: `Build failed: ${payload.error}`, isBuilding: false, isError: true };
	}
	return null;
}

/** Owns the status indicator's display state, reacting to connection changes and server messages */
export const useStatusDisplay = ({ isConnected, connectionError, message }: StatusDisplayInputs): StatusDisplay => {
	const [wsStatus, setWsStatus] = useState<string>("Connecting...");
	const [showStatus, setShowStatus] = useState<boolean>(true);
	const [isVisible, setIsVisible] = useState<boolean>(true);
	const [isBuilding, setIsBuilding] = useState<boolean>(false);
	const [isError, setIsError] = useState<boolean>(false);
	const { clear, scheduleHide } = useStatusTimers();

	const setStatusPersistent = useCallback(
		(status: string, building: boolean, error: boolean) => {
			clear();
			setWsStatus(status);
			setShowStatus(true);
			setIsVisible(true);
			setIsBuilding(building);
			setIsError(error);
		},
		[clear],
	);

	const setStatusWithHide = useCallback(
		(status: string, building = false, error = false) => {
			setStatusPersistent(status, building, error);
			scheduleHide(
				() => setIsVisible(false),
				() => setShowStatus(false),
			);
		},
		[scheduleHide, setStatusPersistent],
	);

	useEffect(() => {
		if (!message) return;
		const update = resolveMessageStatus(message);
		if (update) {
			setStatusWithHide(update.status, update.isBuilding, update.isError);
		}
	}, [message, setStatusWithHide]);

	useEffect(() => {
		if (connectionError) {
			setStatusPersistent(`Error: ${connectionError}`, false, true);
		} else if (isConnected) {
			setStatusWithHide("Connected");
		} else {
			setStatusPersistent("Connecting...", true, false);
		}
	}, [isConnected, connectionError, setStatusPersistent, setStatusWithHide]);

	return { wsStatus, showStatus, isVisible, isBuilding, isError };
};
