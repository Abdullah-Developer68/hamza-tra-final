import { useWindowDimensions } from 'react-native';

/** Layout facts for the current window. Updates live when it is resized or the device is rotated. */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;
  /** A phone on its side: plenty of width, very little height. */
  const short = height < 500 && width > height;
  return { width, height, wide, short, rail: wide || short, compact: width < 360 };
}
