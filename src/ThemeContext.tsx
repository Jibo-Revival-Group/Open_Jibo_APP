import React, {createContext, useContext, useMemo} from 'react';
import {useColorScheme} from 'react-native';
import {Palette, darkColors, lightColors} from './theme';

type Scheme = 'light' | 'dark';

type ThemeValue = {
  colors: Palette;
  scheme: Scheme;
};

const ThemeContext = createContext<ThemeValue>({
  colors: lightColors,
  scheme: 'light',
});

export function ThemeProvider({children}: {children: React.ReactNode}) {
  const system = useColorScheme();
  const scheme: Scheme = system === 'dark' ? 'dark' : 'light';
  const value = useMemo<ThemeValue>(
    () => ({colors: scheme === 'dark' ? darkColors : lightColors, scheme}),
    [scheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}

/**
 * Build a themed StyleSheet from a factory. The factory must be a stable
 * module-scope reference (e.g. `const makeStyles = (colors: Palette) => ...`),
 * so the styles are recomputed only when the active palette changes.
 */
export function useThemedStyles<T>(factory: (colors: Palette) => T): T {
  const {colors} = useTheme();
  return useMemo(() => factory(colors), [colors, factory]);
}
