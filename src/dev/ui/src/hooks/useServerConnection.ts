import { useCallback, useRef, useState } from "react";
import { useWebSocket, type WebSocketMessage } from "./useWebSocket";

/** Return shape of the useServerConnection hook */
interface UseServerConnectionReturn {
	/** Whether the WebSocket connection to the dev server is open */
	isConnected: boolean;
	/** Connection failure message, or null when connected or connecting */
	connectionError: string | null;
	/** Most recent message received from the dev server, or null */
	wsMessage: WebSocketMessage | null;
}

/** Derives the dev server WebSocket URL from the current browser location */
function getServerUrl(): string {
	return `ws://${window.location.hostname}:${window.location.port || "3001"}`;
}

/**
 * Connects to the dev server WebSocket, reloading the page when the server
 * restarts and surfacing connection state plus the latest server message.
 * @param onFileChanged - Callback invoked when the dev server reports a source file change
 */
export const useServerConnection = (onFileChanged: () => void): UseServerConnectionReturn => {
	const [wsMessage, setWsMessage] = useState<WebSocketMessage | null>(null);
	const execIdRef = useRef<string | null>(null);

	const handleWebSocketMessage = useCallback(
		(message: WebSocketMessage) => {
			setWsMessage(message);

			if (message.type === "connected") {
				const payload = message.payload as { execId?: string };
				if (payload?.execId) {
					if (execIdRef.current && execIdRef.current !== payload.execId) {
						window.location.reload();
						return;
					}
					execIdRef.current = payload.execId;
				}
			}

			if (message.type === "fileChanged") {
				onFileChanged();
			}
		},
		[onFileChanged],
	);

	const { isConnected, connectionError } = useWebSocket({ url: getServerUrl(), onMessage: handleWebSocketMessage });

	return { isConnected, connectionError, wsMessage };
};
