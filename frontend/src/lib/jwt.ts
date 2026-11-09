import { UserSessionType } from "@/schemas/auth.schema";

interface DemoTokenPayload {
	sub: number | string;
	correo: string;
	rol: string;
	exp: number;
}

const toBase64Url = (value: string) => {
	const bytes = new TextEncoder().encode(value);
	let binary = "";
	bytes.forEach((byte) => {
		binary += String.fromCharCode(byte);
	});
	return globalThis.btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
};

const fromBase64Url = (value: string) => {
	const base64 = value
		.replace(/-/g, "+")
		.replace(/_/g, "/")
		.padEnd(Math.ceil(value.length / 4) * 4, "=");
	return globalThis.atob(base64);
};

// Academic JWT-shaped token only; a future backend must issue a cryptographically signed token.
export function createDemoToken(usuario: UserSessionType): string {
	const header = toBase64Url(JSON.stringify({ alg: "none", typ: "JWT" }));
	const payload: DemoTokenPayload = {
		sub: usuario.id,
		correo: usuario.correo,
		rol: usuario.rol,
		exp: Math.floor(Date.now() / 1000) + 60 * 60,
	};

	return `${header}.${toBase64Url(JSON.stringify(payload))}.academic-demo`;
}

export function isDemoTokenExpired(token: string): boolean {
	try {
		const parts = token.split(".");
		if (parts.length !== 3) return true;
		const payload = JSON.parse(fromBase64Url(parts[1])) as Partial<DemoTokenPayload>;
		return typeof payload.exp !== "number" || payload.exp <= Math.floor(Date.now() / 1000);
	} catch {
		return true;
	}
}
