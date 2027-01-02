export interface TuiPalette {
  readonly noColor: boolean;
  readonly brand?: string;
  readonly accent?: string;
  readonly border?: string;
  readonly activeBorder?: string;
  readonly ok?: string;
  readonly warn?: string;
  readonly danger?: string;
  readonly muted?: string;
  readonly tabActiveBg?: string;
  readonly tabActiveFg?: string;
}

export function isNoColorEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const val = env["NO_COLOR"];
  return typeof val === "string" && val.length > 0;
}

export function createTuiPalette(env: NodeJS.ProcessEnv = process.env): TuiPalette {
  if (isNoColorEnabled(env)) {
    return { noColor: true };
  }
  return {
    noColor: false,
    brand: "#FF89AF",
    accent: "#AD1757",
    border: "#7E4B72",
    activeBorder: "#FF89AF",
    ok: "#7BE495",
    warn: "#FFD166",
    danger: "#FF6B81",
    muted: "gray",
    tabActiveBg: "#AD1757",
    tabActiveFg: "#FFF7ED",
  };
}
