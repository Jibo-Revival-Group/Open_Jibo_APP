import {ImageSourcePropType} from 'react-native';
import {LoopRecord} from './api/jiboApi';
import {RobotCustomizationMap} from './storage/robotCustomization';

// 12 avatar options shipped in assets/media/avatar_big_01..12.png
export const AVATARS: ImageSourcePropType[] = [
  require('./assets/media/avatar_big_01.png'),
  require('./assets/media/avatar_big_02.png'),
  require('./assets/media/avatar_big_03.png'),
  require('./assets/media/avatar_big_04.png'),
  require('./assets/media/avatar_big_05.png'),
  require('./assets/media/avatar_big_06.png'),
  require('./assets/media/avatar_big_07.png'),
  require('./assets/media/avatar_big_08.png'),
  require('./assets/media/avatar_big_09.png'),
  require('./assets/media/avatar_big_10.png'),
  require('./assets/media/avatar_big_11.png'),
  require('./assets/media/avatar_big_12.png'),
];

export function defaultAvatarIndex(loop: LoopRecord, fallback: number): number {
  const key = loop.robot ?? loop.id ?? String(fallback);
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % AVATARS.length;
}

export function avatarIndexFor(
  loop: LoopRecord,
  index: number,
  custom: RobotCustomizationMap,
): number {
  const saved = custom[loop.id]?.avatarIndex;
  return saved != null ? saved : defaultAvatarIndex(loop, index);
}

export function avatarFor(
  loop: LoopRecord,
  index: number,
  custom: RobotCustomizationMap,
): ImageSourcePropType {
  return AVATARS[avatarIndexFor(loop, index, custom)];
}

export function robotLabel(loop: LoopRecord, custom: RobotCustomizationMap): string {
  return (
    custom[loop.id]?.name?.trim() ||
    loop.name ||
    loop.robotFriendlyId ||
    loop.robot ||
    'Jibo'
  );
}
