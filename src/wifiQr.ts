export type StaticWifiSettings = {
  staticIP: string;
  netmask: string;
  gateway: string;
  dns1: string;
  dns2: string;
};

export type WifiForm = {
  ssid: string;
  password: string;
  staticSettings?: StaticWifiSettings | null;
};

export type JiboWifiConfig = {
  ssid: string;
  pswd: string;
  security: 'WPA-PSK' | 'NONE';
  hidden: 0;
  networkType: 0 | 1;
  staticSettings: StaticWifiSettings | null;
};

export type JiboSetupConfig = JiboWifiConfig & {
  accessToken: string;
};

const QR_KEY =
  'Wow, you cracked our secret code. Impressive. Maybe you should check out jibo.com/jobs.';

// Max characters per QR chunk — Jibo's camera struggles with dense codes.
const MAX_CHARS_PER_CODE = 25;

function xorString(value: string, key: string): string {
  let result = '';
  for (let i = 0; i < value.length; i++) {
    // eslint-disable-next-line no-bitwise
    result += String.fromCharCode(key.charCodeAt(i % key.length) ^ value.charCodeAt(i));
  }
  return result;
}

function buildSetupPayload(form: WifiForm, accessToken?: string): string {
  const lines = [form.ssid.trim(), form.password];
  const s = form.staticSettings;
  if (s && s.staticIP.trim() && s.netmask.trim() && s.gateway.trim()) {
    lines.push(s.staticIP.trim(), s.netmask.trim(), s.gateway.trim(), s.dns1.trim(), s.dns2.trim());
  }
  lines.push(accessToken ?? STATIC_ACCESS_TOKEN);
  return lines.join('\n');
}

export const STATIC_ACCESS_TOKEN = 'JiboLivesSo';

function splitEncodedPayload(encoded: string): string[] {
  const totalCodes = Math.max(1, Math.ceil(encoded.length / MAX_CHARS_PER_CODE));
  const codes: string[] = [];
  for (let id = 1; id <= totalCodes; id++) {
    const start = (id - 1) * MAX_CHARS_PER_CODE;
    const end = Math.min(start + MAX_CHARS_PER_CODE, encoded.length);
    codes.push(`${id}/${totalCodes}\n${encoded.substring(start, end)}`);
  }
  return codes;
}

// Jibo's OOBE skill expects one logical payload containing WiFi data and the
// OOBE access token. Large payloads are split into numbered QR chunks.
export function createJiboWifiQrCodes(form: WifiForm, accessToken?: string): string[] {
  return splitEncodedPayload(xorString(buildSetupPayload(form, accessToken), QR_KEY));
}

// ── Parser (for Jibo-side / testing) ─────────────────────────────────────────

export function parseJiboSetupQrData(barcode: string): JiboSetupConfig {
  const metaEnd = barcode.indexOf('\n');
  if (metaEnd < 0) throw new Error('Invalid Jibo QR payload');

  const [codeId, totalCodes] = barcode
    .substring(0, metaEnd)
    .split('/')
    .map(p => parseInt(p, 10));

  if (codeId <= 0 || totalCodes <= 0) throw new Error('Invalid Jibo QR metadata');

  const decoded = xorString(barcode.substring(metaEnd + 1), QR_KEY);
  const parts = decoded.split('\n');
  const accessToken = parts.pop() ?? '';

  const [ssid, password, staticIP, netmask, gateway, dns1, dns2] = parts;
  const staticSettings = staticIP
    ? {staticIP, gateway, netmask, dns1: dns1 || '8.8.8.8', dns2: dns2 || '8.8.4.4'}
    : null;

  return {
    ssid,
    pswd: password,
    security: password ? 'WPA-PSK' : 'NONE',
    hidden: 0,
    networkType: staticSettings ? 1 : 0,
    staticSettings,
    accessToken,
  };
}

export function parseJiboWifiQrData(barcode: string): JiboWifiConfig {
  const {accessToken: _accessToken, ...wifiConfig} = parseJiboSetupQrData(barcode);
  return wifiConfig;
}
