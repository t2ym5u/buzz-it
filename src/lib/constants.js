export const COLORS = [
	"#FF3B30",
	"#FF9500",
	"#FFCC00",
	"#34C759",
	"#00C7BE",
	"#007AFF",
	"#AF52DE",
	"#FF2D55",
	"#FF6B35",
	"#30D158",
	"#64D2FF",
	"#BF5AF2",
	"#FFD60A",
	"#32ADE6",
	"#FF375F",
	"#AC8E68",
];

export const VALID_HEX = /^#[0-9A-Fa-f]{6}$/;

export function sanitizeColor(c) {
	return VALID_HEX.test(c) ? c : "#888888";
}

// Code de partie : 6 caractères sans 0/O ni 1/I pour éviter les confusions.
export const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE = /^[A-HJ-NP-Z2-9]{6}$/;

export function makeRoomCode() {
	const bytes = crypto.getRandomValues(new Uint8Array(6));
	return Array.from(bytes, (b) => ROOM_CODE_CHARS[b % ROOM_CODE_CHARS.length]).join("");
}
