/** Shape of a message exchanged with the dev API server over WebSocket */
export interface WebSocketMessage {
	/** Message type discriminator, e.g. "connected" or "buildComplete" */
	type: string;
	/** Message-specific data payload */
	payload?: unknown;
}

/**
 * Manages the single shared WebSocket connection used by every useWebSocket
 * consumer, with automatic reconnection and per-consumer message listeners.
 */
class WebSocketManager {
	/** Active WebSocket connection, or null when disconnected */
	instance: WebSocket | null = null;
	/** URL of the current connection target */
	url: string | null = null;
	/** Registered per-consumer message listeners */
	listeners = new Set<(message: WebSocketMessage) => void>();
	/** Whether the current connection is open */
	isConnected = false;
	/** Most recent connection failure message, or null when healthy */
	connectionError: string | null = null;
	/** Reconnection attempts made since the last successful connection */
	reconnectAttempt = 0;
	/** Reconnection attempts allowed before giving up */
	maxReconnectAttempts = 5;
	/** Delay between reconnection attempts in milliseconds */
	reconnectInterval = 3000;
	/** Pending reconnection timer, or null when none is scheduled */
	reconnectTimeout: NodeJS.Timeout | null = null;
	/** Whether to keep reconnecting after the connection drops */
	shouldReconnect = true;

	/** Connects to the given URL unless an active connection to it already exists */
	connect(url: string): void {
		if (this.isConnectionActive(url)) {
			return;
		}

		this.cleanup();
		this.url = url;

		try {
			const ws = new WebSocket(url);
			this.instance = ws;
			this.attachHandlers(ws, url);
		} catch (error) {
			console.error("Failed to create WebSocket:", error);
			this.connectionError = "Failed to create WebSocket connection";
		}
	}

	/** Whether the existing connection to the given URL is connecting or already open */
	private isConnectionActive(url: string): boolean {
		return (
			this.instance !== null &&
			this.url === url &&
			(this.instance.readyState === WebSocket.CONNECTING || this.instance.readyState === WebSocket.OPEN)
		);
	}

	/** Wires the open, message, close, and error handlers of a new connection */
	private attachHandlers(ws: WebSocket, url: string): void {
		ws.onopen = () => this.handleOpen();
		ws.onmessage = (event) => this.handleMessage(event);
		ws.onclose = (event) => this.handleClose(event, url);
		ws.onerror = (error) => this.handleError(error);
	}

	/** Marks the connection open and resets the reconnection counter */
	private handleOpen(): void {
		console.log("WebSocket connected");
		this.isConnected = true;
		this.connectionError = null;
		this.reconnectAttempt = 0;
	}

	/** Parses an incoming frame and relays it to every registered listener */
	private handleMessage(event: MessageEvent): void {
		try {
			const message: WebSocketMessage = JSON.parse(event.data);
			this.listeners.forEach((listener) => listener(message));
		} catch (error) {
			console.error("Failed to parse WebSocket message:", error);
		}
	}

	/** Marks the connection closed and schedules a reconnection attempt */
	private handleClose(event: CloseEvent, url: string): void {
		console.log("WebSocket disconnected", event.code, event.reason);
		this.isConnected = false;
		this.instance = null;

		if (this.shouldReconnect && this.reconnectAttempt < this.maxReconnectAttempts) {
			this.reconnectAttempt++;
			console.log(`Attempting WebSocket reconnection ${this.reconnectAttempt}/${this.maxReconnectAttempts}...`);

			this.reconnectTimeout = setTimeout(() => {
				this.connect(url);
			}, this.reconnectInterval);
		} else if (this.reconnectAttempt >= this.maxReconnectAttempts) {
			this.connectionError = "Failed to establish WebSocket connection after multiple attempts";
		}
	}

	/** Logs a socket error and records it as the current connection error */
	private handleError(error: Event): void {
		console.error("WebSocket error:", error);
		this.connectionError = "WebSocket connection error";
	}

	/** Cancels the pending reconnection timer and closes the open connection */
	cleanup(): void {
		if (this.reconnectTimeout) {
			clearTimeout(this.reconnectTimeout);
			this.reconnectTimeout = null;
		}
		if (this.instance) {
			this.instance.close();
			this.instance = null;
		}
	}

	/** Registers a message listener */
	addListener(callback: (message: WebSocketMessage) => void): void {
		this.listeners.add(callback);
	}

	/** Removes a previously registered message listener */
	removeListener(callback: (message: WebSocketMessage) => void): void {
		this.listeners.delete(callback);
	}

	/** Sends a message when the connection is open, or warns when it is not */
	send(message: WebSocketMessage): void {
		if (this.instance && this.instance.readyState === WebSocket.OPEN) {
			this.instance.send(JSON.stringify(message));
		} else {
			console.warn("WebSocket is not connected, cannot send message");
		}
	}

	/** Closes the connection permanently, disabling reconnection */
	close(): void {
		this.shouldReconnect = false;
		this.cleanup();
		this.isConnected = false;
	}
}

/** Global singleton that survives React StrictMode double-mounting */
export const globalWebSocketManager = new WebSocketManager();
