/**
 * @format
 */

import React from 'react';
import ReactTestRenderer, {ReactTestInstance} from 'react-test-renderer';
import App from '../App';
import {createJiboWifiQrCodes, parseJiboSetupQrData, parseJiboWifiQrData} from '../src/wifiQr';

const mockLoadSession = jest.fn();
const mockSaveSession = jest.fn();
const mockClearSession = jest.fn();
const mockGetLoops = jest.fn();
const mockPrepareRobot = jest.fn();

jest.mock('react-native-gesture-handler', () => {
  return {GestureHandlerRootView: 'GestureHandlerRootView'};
});

jest.mock('react-native-qrcode-svg', () => 'QRCode');

jest.mock('react-native-safe-area-context', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const {View} = jest.requireActual('react-native') as typeof import('react-native');
  return {
    SafeAreaProvider: ({children}: {children?: React.ReactNode}) =>
      React.createElement(React.Fragment, null, children),
    SafeAreaView: ({children, ...props}: {children?: React.ReactNode}) =>
      React.createElement(View, props, children),
    useSafeAreaInsets: () => ({bottom: 0, left: 0, right: 0, top: 0}),
  };
});

jest.mock('@react-navigation/native', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    NavigationContainer: ({children}: {children?: React.ReactNode}) =>
      React.createElement(React.Fragment, null, children),
    useNavigation: () => ({navigate: jest.fn(), goBack: jest.fn()}),
    useRoute: () => ({params: {}}),
    useFocusEffect: () => {},
    DefaultTheme: {dark: false, colors: {}},
    DarkTheme: {dark: true, colors: {}},
  };
});

jest.mock('@react-navigation/native-stack', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    createNativeStackNavigator: () => ({
      Navigator: ({children}: {children?: React.ReactNode}) =>
        React.createElement(React.Fragment, null, children),
      Screen: ({component}: {component: React.ComponentType}) =>
        React.createElement(component),
    }),
  };
});

jest.mock('../src/storage/session', () => ({
  clearSession: () => mockClearSession(),
  loadSession: () => mockLoadSession(),
  saveSession: (...args: unknown[]) => mockSaveSession(...args),
}));

jest.mock('../src/api/jiboApi', () => ({
  STATIC_ACCESS_TOKEN: 'JiboLivesSo',
  changePassword: jest.fn(),
  createAccount: jest.fn(),
  getLoops: (...args: unknown[]) => mockGetLoops(...args),
  inviteMember: jest.fn(),
  listMedia: jest.fn(() => Promise.resolve([])),
  loginAccount: jest.fn(),
  prepareRobot: (...args: unknown[]) => mockPrepareRobot(...args),
  removeMember: jest.fn(),
  updateAccount: jest.fn(),
  updateMember: jest.fn(),
}));

// Reassemble chunked QR codes the same way Jibo's oobe-config skill does:
// strip each `codeId/totalCodes` header, concatenate chunks in order, then
// hand the combined payload to the parser as a single code.
function reassemble(codes: string[]): string {
  const chunks: string[] = [];

  for (const code of codes) {
    const metaEnd = code.indexOf('\n');
    const [codeId] = code.substring(0, metaEnd).split('/');
    chunks[Number.parseInt(codeId, 10) - 1] = code.substring(metaEnd + 1);
  }

  return `1/1\n${chunks.join('')}`;
}

async function flushAsyncWork(times = 3) {
  for (let i = 0; i < times; i++) {
    await ReactTestRenderer.act(async () => {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    });
  }
}

function collectText(node: ReactTestInstance): string {
  const children = node.props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (!Array.isArray(children)) return '';
  return children
    .map(child => (typeof child === 'string' || typeof child === 'number' ? String(child) : ''))
    .join('');
}

function hasText(renderer: ReturnType<typeof ReactTestRenderer.create>, expected: string): boolean {
  return renderer.root.findAll(node => collectText(node).includes(expected)).length > 0;
}

beforeEach(() => {
  mockLoadSession.mockResolvedValue(null);
  mockSaveSession.mockResolvedValue(undefined);
  mockClearSession.mockResolvedValue(undefined);
  mockGetLoops.mockResolvedValue([]);
  mockPrepareRobot.mockResolvedValue('oobe-token');
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});

test('starts add robot setup at the first setup step and back returns home', async () => {
  mockLoadSession.mockResolvedValue({
    account: {
      accessKeyId: 'access-key',
      email: 'marc@example.com',
      firstName: 'Marc',
      id: 'account-1',
      lastName: 'Noguera',
      secretAccessKey: 'secret-key',
    },
    serverUrl: 'http://openjibo.local',
  });

  let renderer: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  await flushAsyncWork();

  expect(renderer).toBeDefined();
  const app = renderer!;
  const addButton = app.root.findByProps({accessibilityLabel: 'Add Jibo'});

  await ReactTestRenderer.act(async () => {
    addButton.props.onPress();
  });

  expect(hasText(app, 'Tip 01 · Power')).toBe(true);
  expect(hasText(app, 'WiFi setup')).toBe(false);

  const backButton = app.root.findByProps({accessibilityLabel: 'Back'});
  await ReactTestRenderer.act(async () => {
    backButton.props.onPress();
  });
  await flushAsyncWork();

  expect(app.root.findByProps({accessibilityLabel: 'Add Jibo'})).toBeTruthy();
  expect(hasText(app, 'Tip 01 · Power')).toBe(false);
});

test('chunks long payloads into multiple Jibo QR codes', () => {
  const codes = createJiboWifiQrCodes({
    ssid: 'Revival Lab',
    password: 'JiboLives',
    staticSettings: {
      staticIP: '192.168.1.42',
      netmask: '255.255.255.0',
      gateway: '192.168.1.1',
      dns1: '1.1.1.1',
      dns2: '8.8.8.8',
    },
  });

  expect(codes.length).toBeGreaterThan(1);
  codes.forEach((code, index) => {
    expect(code.startsWith(`${index + 1}/${codes.length}\n`)).toBe(true);
  });

  expect(parseJiboWifiQrData(reassemble(codes))).toEqual({
    ssid: 'Revival Lab',
    pswd: 'JiboLives',
    security: 'WPA-PSK',
    hidden: 0,
    networkType: 1,
    staticSettings: {
      staticIP: '192.168.1.42',
      netmask: '255.255.255.0',
      gateway: '192.168.1.1',
      dns1: '1.1.1.1',
      dns2: '8.8.8.8',
    },
  });
});

test('fits a short DHCP payload in a single QR code', () => {
  const codes = createJiboWifiQrCodes({
    ssid: 'WiFi',
    password: '12345678',
    staticSettings: null,
  });

  expect(codes).toHaveLength(1);
  expect(codes[0].startsWith('1/1\n')).toBe(true);
  expect(parseJiboWifiQrData(codes[0])).toEqual({
    ssid: 'WiFi',
    pswd: '12345678',
    security: 'WPA-PSK',
    hidden: 0,
    networkType: 0,
    staticSettings: null,
  });
});

test('chunks payloads carrying a server-issued token', () => {
  const token = 'oobe-0123456789abcdef0123456789abcdef';
  const codes = createJiboWifiQrCodes(
    {
      ssid: 'JiboNet',
      password: 'pass12345',
      staticSettings: null,
    },
    token,
  );

  const parsed = parseJiboSetupQrData(reassemble(codes));
  expect(parsed.ssid).toBe('JiboNet');
  expect(parsed.pswd).toBe('pass12345');
  expect(parsed.accessToken).toBe(token);
  expect(codes.every(code => code.trim().startsWith('{'))).toBe(false);
});

test('keeps the normal OOBE token flow in one low-density QR code', () => {
  const token = 'oobe-ab';
  const codes = createJiboWifiQrCodes(
    {
      ssid: 'JiboNet',
      password: 'pass12345',
      staticSettings: null,
    },
    token,
  );

  expect(codes).toHaveLength(1);
  expect(parseJiboSetupQrData(codes[0])).toMatchObject({
    ssid: 'JiboNet',
    pswd: 'pass12345',
    accessToken: token,
    networkType: 0,
  });
});
