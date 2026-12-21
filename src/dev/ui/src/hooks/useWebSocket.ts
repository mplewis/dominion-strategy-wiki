import { type RefObject, useEffect, useRef, useState } from "react";
import { globalWebSocketManager, type WebSocketMessage } from "../web-socket-manager";

export type { WebSocketMessage } from "../web-socket-manager";

/** Options accepted by the useWebSocket hook */
interface UseWebSocketOptions {
	/** WebSocket URL to connect to */
	url: string;
	/** Callback invoked for every message received from the server */
	onMessage?: (message: WebSocketMessage) => void;
	/** Delay between reconnection attempts in milliseconds */
	reconnectInterval?: number;
	/** Reconnection attempts allowed before giving up */
	maxReconnectAttempts?: number;
}

/** Return shape of the useWebSocket hook */
interface UseWebSocketReturn {
	/** Whether the WebSocket connection is currently open */
	isConnected: boolean;
	/** Most recent connection failure message, or null when healthy */
	connectionError: string | null;
	/** Sends a message over the connection */
	send: (message: WebSocketMessage) => void;
	/** Closes the connection permanently and disables reconnection */
	close: () => void;
}

/**
 * Subscribes the hook to the shared manager: connects, relays messages to
 * the consumer, and polls the manager's state into React state on an interval.
 */
function useSharedConnection(
	url: string,
	reconnectInterval: number,
	maxReconnectAttempts: number,
	onMessageRef: RefObject<((message: WebSocketMessage) => void) | undefined>,
): [boolean, string | null] {
	const [isConnected, setIsConnected] = useState(globalWebSocketManager.isConnected);
	const [connectionError, setConnectionError] = useState<string | null>(globalWebSocketManager.connectionError);

	useEffect(() => {
		globalWebSocketManager.reconnectInterval = reconnectInterval;
		globalWebSocketManager.maxReconnectAttempts = maxReconnectAttempts;

		globalWebSocketManager.connect(url);

		const messageListener = (message: WebSocketMessage) => {
			onMessageRef.current?.(message);
		};
		globalWebSocketManager.addListener(messageListener);

		const syncState = () => {
			setIsConnected(globalWebSocketManager.isConnected);
			setConnectionError(globalWebSocketManager.connectionError);
		};
		syncState();
		const stateSync = setInterval(syncState, 100);

		return () => {
			globalWebSocketManager.removeListener(messageListener);
			clearInterval(stateSync);
		};
	}, [url, maxReconnectAttempts, reconnectInterval, onMessageRef]);

	return [isConnected, connectionError];
}

/**
 * Custom hook for managing WebSocket connections with automatic reconnection.
 * Provides connection state management, message handling, and cleanup.
 */
export const useWebSocket = ({
	url,
	onMessage,
	reconnectInterval = 3000,
	maxReconnectAttempts = 5,
}: UseWebSocketOptions): UseWebSocketReturn => {
	const onMessageRef = useRef(onMessage);

	useEffect(() => {
		onMessageRef.current = onMessage;
	}, [onMessage]);

	const [isConnected, connectionError] = useSharedConnection(
		url,
		reconnectInterval,
		maxReconnectAttempts,
		onMessageRef,
	);

	const send = (message: WebSocketMessage) => {
		globalWebSocketManager.send(message);
	};

	const close = () => {
		globalWebSocketManager.close();
	};

	return {
		isConnected,
		connectionError,
		send,
		close,
	};
};
