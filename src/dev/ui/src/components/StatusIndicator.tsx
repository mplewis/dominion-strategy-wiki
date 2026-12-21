import type React from "react";
import { useStatusDisplay } from "../hooks/useStatusDisplay";
import { StatusContainer, StatusDot } from "./StatusIndicator.styles";

/** Props for the StatusIndicator component */
interface StatusIndicatorProps {
	/** Whether the dev server WebSocket connection is open */
	isConnected: boolean;
	/** WebSocket connection failure message, or null when healthy */
	connectionError: string | null;
	/** Most recent WebSocket message, or null */
	message?: { type: string; payload?: unknown } | null;
}

/**
 * WebSocket status indicator with auto-hide functionality.
 * Shows connection status and hides after a delay when idle.
 */
export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ isConnected, connectionError, message }) => {
	const { wsStatus, showStatus, isVisible, isBuilding, isError } = useStatusDisplay({
		isConnected,
		connectionError,
		message,
	});

	if (!showStatus) {
		return null;
	}

	return (
		<StatusContainer connected={isConnected} isVisible={isVisible} isBuilding={isBuilding} isError={isError}>
			<StatusDot connected={isConnected} isBuilding={isBuilding} isError={isError} />
			{wsStatus}
		</StatusContainer>
	);
};
