import {
  getLoopMembers,
  getLoops,
  inviteMember,
  listMedia,
} from '../src/api/jiboApi';
import type {LoopMember, LoopRecord, MediaItem} from '../src/api/jiboApi';

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

function mockJsonResponse(body: unknown) {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => JSON.stringify(body),
  });
}

const loop: LoopRecord = {
  id: 'loop-openjibo-default',
  name: 'OpenJibo Loop',
  owner: 'usr_openjibo_owner',
  robot: '5a0b6398faa0f0001c5d0df1',
  robotFriendlyId: 'Royal-Current-Sage-Canvas',
  members: [],
  isSuspended: false,
  created: 1,
  updated: 2,
};

const member: LoopMember = {
  id: 'mem-owner',
  loopId: loop.id,
  accountId: 'usr_openjibo_owner',
  account: {
    email: 'marc@example.com',
    firstName: 'Marc',
    lastName: 'Noguera',
  },
  enrolled: {face: true, voice: true},
  status: 'active',
  type: 'owner',
  created: 1,
};

const media: MediaItem = {
  path: '/media/photo.jpg',
  created: 1,
  type: 'photo',
  reference: 'photo.jpg',
  accountId: 'usr_openjibo_owner',
  loopId: loop.id,
  isEncrypted: false,
  isDeleted: false,
};

test('accepts direct Loop.List arrays from the .NET server', async () => {
  mockJsonResponse([loop]);

  await expect(getLoops('http://openjibo.local')).resolves.toEqual([loop]);

  expect(fetchMock).toHaveBeenCalledWith(
    'http://openjibo.local/',
    expect.objectContaining({
      headers: expect.objectContaining({
        'X-Amz-Target': 'Loop_20160324.List',
      }),
    }),
  );
});

test('accepts direct Loop.ListMembers arrays from the .NET server', async () => {
  mockJsonResponse([member]);

  await expect(getLoopMembers('http://openjibo.local', loop.id)).resolves.toEqual([member]);
});

test('accepts direct loop objects from member mutations', async () => {
  mockJsonResponse(loop);

  await expect(inviteMember('http://openjibo.local', loop.id, {firstName: 'Ada'})).resolves.toEqual(loop);
});

test('accepts direct Media.List arrays and filters deleted items', async () => {
  mockJsonResponse([media, {...media, path: '/media/deleted.jpg', isDeleted: true}]);

  await expect(listMedia('http://openjibo.local', [loop.id])).resolves.toEqual([media]);
});
