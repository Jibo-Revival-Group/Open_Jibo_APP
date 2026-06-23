export {STATIC_ACCESS_TOKEN} from '../wifiQr';

export type AccountInfo = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export type LoopMember = {
  id: string;
  loopId: string;
  accountId?: string;
  account: {
    email?: string;
    firstName?: string;
    lastName?: string;
    gender?: string;
    birthday?: number;
    isChild?: boolean;
    phoneNumber?: string;
  };
  enrolled: {face: boolean; voice: boolean};
  status: string;
  type: string;
  nickname?: string;
  phoneticName?: string;
  created: number;
};

export type LoopRecord = {
  id: string;
  name?: string;
  owner?: string;
  robot?: string;
  robotFriendlyId?: string;
  members: LoopMember[];
  isSuspended: boolean;
  created: number;
  updated: number;
};

export type MediaItem = {
  path: string;
  created: number;
  type: string;
  reference: string;
  accountId: string;
  loopId: string;
  url?: string;
  isEncrypted: boolean;
  isDeleted: boolean;
};

// ── helpers ──────────────────────────────────────────────────────────────────

function apiUrl(serverUrl: string): string {
  return serverUrl.endsWith('/') ? serverUrl : `${serverUrl}/`;
}

async function callApi<T>(
  serverUrl: string,
  service: string,
  operation: string,
  body: Record<string, unknown> = {},
): Promise<T> {
  const resp = await fetch(apiUrl(serverUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': `${service}.${operation}`,
      'ngrok-skip-browser-warning': 'true',
    },
    body: JSON.stringify(body),
  });

  const rawText = await resp.text();

  if (!resp.ok) {
    let message = `HTTP ${resp.status}`;
    try {
      const err = JSON.parse(rawText) as {message?: string};
      if (err.message) message = err.message;
    } catch {}
    throw new Error(message);
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new Error(`Non-JSON response (${resp.status}): ${rawText.slice(0, 120)}`);
  }
}

function unwrapArray<T>(data: T[] | Partial<Record<string, T[]>>, key: string): T[] {
  return Array.isArray(data) ? data : data[key] ?? [];
}

function unwrapRecord<T extends object>(data: T | Partial<Record<string, T>>, key: string): T {
  if (data && typeof data === 'object' && key in data) {
    const wrapped = (data as Partial<Record<string, T>>)[key];
    if (wrapped) return wrapped;
  }
  return data as T;
}

// ── account ───────────────────────────────────────────────────────────────────

async function callAccountApi(
  serverUrl: string,
  operation: string,
  body: Record<string, unknown>,
): Promise<AccountInfo> {
  const data = await callApi<Partial<AccountInfo>>(
    serverUrl,
    'Account_20151111',
    operation,
    body,
  );
  if (!data.id || !data.accessKeyId) {
    throw new Error(`Missing fields in server response: ${JSON.stringify(data).slice(0, 200)}`);
  }
  return {
    id: data.id,
    email: data.email ?? '',
    firstName: data.firstName ?? '',
    lastName: data.lastName ?? '',
    accessKeyId: data.accessKeyId,
    secretAccessKey: data.secretAccessKey ?? '',
  };
}

export async function createAccount(
  serverUrl: string,
  email: string,
  password: string,
  firstName: string,
  lastName: string,
): Promise<AccountInfo> {
  return callAccountApi(serverUrl, 'Create', {email, password, firstName, lastName});
}

export async function loginAccount(
  serverUrl: string,
  email: string,
  password: string,
): Promise<AccountInfo> {
  return callAccountApi(serverUrl, 'Login', {email, password});
}

export async function updateAccount(
  serverUrl: string,
  id: string,
  firstName: string,
  lastName: string,
  gender?: string,
  birthday?: number,
): Promise<AccountInfo> {
  return callAccountApi(serverUrl, 'Update', {id, firstName, lastName, gender, birthday});
}

export async function changePassword(
  serverUrl: string,
  id: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await callApi(serverUrl, 'Account_20151111', 'ChangePassword', {
    id,
    currentPassword,
    newPassword,
  });
}

// ── loop ─────────────────────────────────────────────────────────────────────

export async function getLoops(serverUrl: string): Promise<LoopRecord[]> {
  const data = await callApi<LoopRecord[] | {loops?: LoopRecord[]}>(
    serverUrl,
    'Loop_20160324',
    'List',
    {},
  );
  return unwrapArray(data, 'loops');
}

export async function updateLoop(
  serverUrl: string,
  loopId: string,
  params: {name?: string},
): Promise<LoopRecord> {
  const data = await callApi<LoopRecord | {loop?: LoopRecord}>(
    serverUrl,
    'Loop_20160324',
    'Update',
    {id: loopId, ...params},
  );
  return unwrapRecord<LoopRecord>(data, 'loop');
}

export async function getLoopMembers(
  serverUrl: string,
  loopId: string,
): Promise<LoopMember[]> {
  const data = await callApi<LoopMember[] | {members?: LoopMember[]}>(
    serverUrl,
    'Loop_20160324',
    'ListMembers',
    {loopId},
  );
  return unwrapArray(data, 'members');
}

export async function inviteMember(
  serverUrl: string,
  loopId: string,
  params: {
    email?: string;
    firstName?: string;
    lastName?: string;
    gender?: string;
    birthday?: number;
    isChild?: boolean;
    type?: string;
  },
): Promise<LoopRecord> {
  const data = await callApi<LoopRecord | {loop?: LoopRecord}>(
    serverUrl,
    'Loop_20160324',
    'InviteMember',
    {loopId, ...params},
  );
  return unwrapRecord<LoopRecord>(data, 'loop');
}

export async function removeMember(
  serverUrl: string,
  loopId: string,
  memberId: string,
): Promise<void> {
  await callApi(serverUrl, 'Loop_20160324', 'RemoveMember', {loopId, id: memberId});
}

export async function updateMember(
  serverUrl: string,
  loopId: string,
  memberId: string,
  params: {
    firstName?: string;
    lastName?: string;
    nickname?: string;
    phoneticName?: string;
    gender?: string;
    birthday?: number;
    isChild?: boolean;
  },
): Promise<LoopRecord> {
  const data = await callApi<LoopRecord | {loop?: LoopRecord}>(
    serverUrl,
    'Loop_20160324',
    'UpdateMember',
    {loopId, id: memberId, ...params},
  );
  return unwrapRecord<LoopRecord>(data, 'loop');
}

// ── media ─────────────────────────────────────────────────────────────────────

export async function listMedia(
  serverUrl: string,
  loopIds?: string[],
): Promise<MediaItem[]> {
  const data = await callApi<MediaItem[] | {media?: MediaItem[]}>(
    serverUrl,
    'Media_20160725',
    'List',
    {loopIds: loopIds ?? []},
  );
  return unwrapArray(data, 'media').filter(m => !m.isDeleted);
}

// ── oobe ─────────────────────────────────────────────────────────────────────

export async function prepareRobot(
  serverUrl: string,
  accountId?: string,
): Promise<string> {
  const data = await callApi<{token?: string}>(
    serverUrl,
    'OOBE_20161026',
    'PrepareRobot',
    {
      loopId: 'loop-openjibo-default',
      ...(accountId ? {accountId} : {}),
    },
  );
  if (!data.token) throw new Error('No token in server response');
  return data.token;
}

export async function getOobeStatus(
  serverUrl: string,
  token: string,
): Promise<boolean> {
  const data = await callApi<{complete?: boolean}>(
    serverUrl,
    'OOBE_20161026',
    'GetStatus',
    {token},
  );
  return !!data.complete;
}
