const formatError = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const logger = {
	info: (message: string) => console.info(`[INTIDO] ${message}`),
	warn: (message: string) => console.warn(`[INTIDO] ${message}`),
	error: (message: string, error?: unknown) =>
		console.error(`[INTIDO] ${message}${error === undefined ? "" : `: ${formatError(error)}`}`),
};
