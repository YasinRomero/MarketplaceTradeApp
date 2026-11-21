import { logger } from "../utils/logger.js";

let realtimeServer;

/** Only authenticated sockets can join their own user room (see chat.socket.js). */
export function configureMarketplaceNotifications(io) {
	realtimeServer = io;
}

export function notifyUser(userId, title, body, url = "/requests") {
	if (!realtimeServer || !Number.isSafeInteger(Number(userId))) return;
	realtimeServer.to(`user:${Number(userId)}`).emit("marketplace:notification", {
		title,
		body,
		url,
	});
	logger.info({ event: "marketplace.notification", userId: Number(userId) }, "Marketplace event emitted");
}
