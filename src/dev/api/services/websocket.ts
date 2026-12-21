import type { IncomingMessage, Server } from "node:http";
import type { WebSocketServer, WebSocket as WSWebSocket } from "ws";
import { WebSocketServer as WSServer } from "ws";
import { log } from "../../../logging.js";

/** Message exchanged with dev UI clients over the WebSocket connection */
export interface WebSocketMessage {
	/** Message type discriminator, e.g. "connected" or "buildComplete" */
	type: string;
	/** Message-specific data payload */
	payload?: unknown;
}

/**
 * WebSocket service for managing real-time communication with clients.
 * Handles connection management, message broadcasting, and cleanup.
 */
export class WebSocketService {
	private wss: WebSocketServer | null = null;
	private connections: Set<WSWebSocket> = new Set();
	private execId: string | null = null;

	/**
	 * Initializes the WebSocket server on the given HTTP server
	 */
	public init(server: Server, execId?: string): void {
		this.execId = execId || null;
		this.wss = new WSServer({ server });

		this.wss.on("connection", (ws: WSWebSocket, request: IncomingMessage) => {
			log.info({ remoteAddress: request.socket.remoteAddress }, "WebSocket client connected");
			this.connections.add(ws);

			ws.on("close", () => {
				log.info("WebSocket client disconnected");
				this.connections.delete(ws);
			});

			ws.on("error", (error) => {
				log.error({ error: error.message }, "WebSocket error");
				this.connections.delete(ws);
			});

			this.sendToClient(ws, {
				type: "connected",
				payload: {
					message: "WebSocket connection established",
					execId: this.execId,
				},
			});
		});
	}

	/**
	 * Broadcasts a message to all connected clients
	 */
	public broadcast(message: WebSocketMessage): void {
		const messageStr = JSON.stringify(message);
		let sentCount = 0;

		for (const ws of this.connections) {
			if (ws.readyState === ws.OPEN) {
				try {
					ws.send(messageStr);
					sentCount++;
				} catch (error) {
					log.error({ error: error.message }, "Error sending WebSocket message");
					this.connections.delete(ws);
				}
			} else {
				this.connections.delete(ws);
			}
		}

		log.info(
			{
				sentCount,
				messageType: message.type,
			},
			"Broadcasted message to clients",
		);
	}

	/**
	 * Sends a message to a specific client
	 */
	private sendToClient(ws: WSWebSocket, message: WebSocketMessage): void {
		if (ws.readyState === ws.OPEN) {
			try {
				ws.send(JSON.stringify(message));
			} catch (error) {
				log.error({ error: error.message }, "Error sending WebSocket message to client");
				this.connections.delete(ws);
			}
		}
	}

	/**
	 * Gets the number of active connections
	 */
	public getConnectionCount(): number {
		for (const ws of this.connections) {
			if (ws.readyState !== ws.OPEN) {
				this.connections.delete(ws);
			}
		}
		return this.connections.size;
	}

	/**
	 * Closes all connections and shuts down the WebSocket server
	 */
	public close(): void {
		for (const ws of this.connections) {
			ws.close();
		}
		this.connections.clear();

		if (this.wss) {
			this.wss.close();
			this.wss = null;
		}
	}
}

/** Singleton WebSocket service used by the dev server's routes and rebuild flow */
export const webSocketService = new WebSocketService();
