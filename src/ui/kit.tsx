import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Children, type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { CATEGORIES } from '@/shared/constants';
import type { ProductSummary, Verdict } from '@/shared/types';
import { useLayout } from './layout';
import { color, font, MAX_WIDTH, verdictTone, WIDE_WIDTH } from './theme';

type SymbolName = Exclude<SymbolViewProps['name'], string>;
const icons = {
  home: { ios: 'house', android: 'home', web: 'home' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  scan: { ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' },
  saved: { ios: 'bookmark', android: 'bookmark', web: 'bookmark' },
  profile: { ios: 'person', android: 'person', web: 'person' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  history: { ios: 'clock', android: 'history', web: 'history' },
  compare: { ios: 'rectangle.split.2x1', android: 'compare', web: 'compare' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  light: { ios: 'flashlight.on.fill', android: 'flashlight_on', web: 'flashlight_on' },
  product: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
} as const satisfies Record<string, SymbolName>;
export type IconName = keyof typeof icons;

export const Icon = ({ name, size = 22, tint = color.ink }: { name: IconName; size?: number; tint?: string }) => (
  <SymbolView name={icons[name]} size={size} tintColor={tint} />
);

const text = StyleSheet.create({
  display: { fontFamily: font.display, fontSize: 30, lineHeight: 37, letterSpacing: -0.6, color: color.ink },
  title: { fontFamily: font.display, fontSize: 21, lineHeight: 28, letterSpacing: -0.3, color: color.ink },
  heading: { fontFamily: font.title, fontSize: 16, lineHeight: 23, color: color.ink },
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 24, color: color.ink },
  strong: { fontFamily: font.strong, fontSize: 16, lineHeight: 24, color: color.ink },
  small: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.muted },
  label: { fontFamily: font.strong, fontSize: 14, lineHeight: 20, color: color.ink },
});
export function Txt({ kind = 'body', tint, style, ...props }: TextProps & { kind?: keyof typeof text; tint?: string }) {
  const heading = kind === 'display' || kind === 'title' || kind === 'heading';
  return <Text accessibilityRole={heading ? 'header' : undefined} {...props} style={[text[kind], tint ? { color: tint } : null, style]} />;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'onDark' | 'danger';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};
export function Button({ title, onPress, kind = 'primary', icon, busy, disabled, style }: ButtonProps) {
  const look = {
    primary: { bg: color.forest, fg: '#FFFFFF', border: color.forest },
    secondary: { bg: color.card, fg: color.forest, border: color.line },
    onDark: { bg: '#FFFFFF', fg: color.forest, border: '#FFFFFF' },
    danger: { bg: color.card, fg: color.coral, border: color.line },
  }[kind];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={off}
      aria-busy={busy}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: look.bg, borderColor: look.border, opacity: off ? 0.55 : pressed ? 0.8 : 1 }, style]}>
      {busy ? <ActivityIndicator color={look.fg} size="small" /> : icon ? <Icon name={icon} size={20} tint={look.fg} /> : null}
      <Text style={[text.strong, { color: look.fg, textAlign: 'center', flexShrink: 1 }]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, active }: { icon: IconName; label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-selected={active}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [s.iconButton, active && { backgroundColor: color.forest, borderColor: color.forest }, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={20} tint={active ? '#FFFFFF' : color.ink} />
    </Pressable>
  );
}

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  role?: 'checkbox' | 'radio' | 'tab';
  /** Shares the row equally with its neighbors instead of hugging the label. */
  fill?: boolean;
};
export function Chip({ label, selected, onPress, role = 'checkbox', fill }: ChipProps) {
  const { compact } = useLayout();
  return (
    <Pressable
      accessibilityRole={role}
      aria-selected={role === 'tab' ? selected : undefined}
      aria-checked={role === 'tab' ? undefined : selected}
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        fill && { flex: 1, paddingHorizontal: 4, alignItems: 'center' },
        selected && { backgroundColor: color.teal, borderColor: color.teal },
        pressed && { opacity: 0.8 },
      ]}>
      <Text numberOfLines={fill ? 1 : undefined} style={[text.label, { color: selected ? '#FFFFFF' : color.ink }, fill && { fontSize: compact ? 12 : 13.5 }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export const Card = ({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) => <View style={[s.card, style]}>{children}</View>;

export function Field({ label, hint, error, style, ...props }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt kind="label">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#75827D"
        {...props}
        style={[s.input, props.multiline && { minHeight: 150, paddingTop: 12, textAlignVertical: 'top' }, error ? { borderColor: color.coral } : null, style]}
      />
      {error ? (
        <Txt kind="small" tint={color.coral}>
          {error}
        </Txt>
      ) : hint ? (
        <Txt kind="small">{hint}</Txt>
      ) : null}
    </View>
  );
}

export const ErrorText = ({ children }: { children: string | null | undefined }) =>
  children ? (
    <View accessibilityLiveRegion="polite" style={s.error}>
      <Txt kind="small" tint={color.coral}>
        {children}
      </Txt>
    </View>
  ) : null;

type ScreenProps = PropsWithChildren<{
  title?: string;
  /** Shows a back button that returns here when there is no history, for example after a web refresh. */
  back?: boolean;
  actions?: ReactNode;
  footer?: ReactNode;
  /** Uses the extra width on large screens. Leave off for forms and reading. */
  wide?: boolean;
}>;
export function Screen({ title, back, actions, footer, wide, children }: ScreenProps) {
  const { short } = useLayout();
  const maxWidth = wide ? WIDE_WIDTH : MAX_WIDTH;
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: color.bg }}>
      {back ? (
        <View style={[s.bar, { paddingTop: insets.top + 8 }]}>
          <View style={[s.barInner, { maxWidth }]}>
            <IconButton icon="back" label="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            <Txt kind="heading" numberOfLines={1} style={{ flex: 1 }}>
              {title}
            </Txt>
            {actions}
          </View>
        </View>
      ) : null}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          s.content,
          { maxWidth: maxWidth + 40, paddingTop: back ? 12 : insets.top + 20, paddingBottom: footer ? 24 : insets.bottom + 32 },
        ]}>
        {!back && title ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Txt kind="display" style={{ flex: 1 }}>
              {title}
            </Txt>
            {actions}
          </View>
        ) : null}
        {children}
      </ScrollView>
      {footer ? (
        <View style={[s.footer, { paddingTop: short ? 8 : 14, paddingBottom: insets.bottom + (short ? 8 : 14) }]}>
          <View style={[s.footerInner, { maxWidth }]}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** Stacks buttons on phones and puts them side by side where height is short or width is plentiful. */
export function Actions({ children }: PropsWithChildren) {
  const { rail } = useLayout();
  return (
    <View style={{ flexDirection: rail ? 'row' : 'column', gap: 10, alignItems: rail ? 'flex-end' : undefined }}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={[{ gap: 10 }, rail && { flex: 1 }]}>
          {child}
        </View>
      ))}
    </View>
  );
}

/** One column on phones, two on large screens. */
export function Grid({ children }: PropsWithChildren) {
  const { wide } = useLayout();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -5 }}>
      {Children.map(children, (child) => (child ? <View style={{ width: wide ? '50%' : '100%', padding: 5 }}>{child}</View> : null))}
    </View>
  );
}

/** Two groups that sit side by side on large screens and follow each other on phones. */
export function Split({ left, right }: { left: ReactNode; right: ReactNode }) {
  const { wide } = useLayout();
  const column = [{ gap: 16 }, wide && { flex: 1 }];
  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 24 : 16 }}>
      <View style={column}>{left}</View>
      <View style={column}>{right}</View>
    </View>
  );
}

export const Loading = ({ label }: { label?: string }) => (
  <View style={s.center}>
    <ActivityIndicator color={color.teal} size="large" />
    {label ? <Txt kind="small">{label}</Txt> : null}
  </View>
);

export function Message({ icon = 'product', title, body, action }: { icon?: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <View style={s.center}>
      <View style={s.messageIcon}>
        <Icon name={icon} size={26} tint={color.teal} />
      </View>
      <Txt kind="heading" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      <Txt kind="small" style={{ textAlign: 'center', maxWidth: 340 }}>
        {body}
      </Txt>
      {action}
    </View>
  );
}

export const Failed = ({ error, retry }: { error: Error; retry: () => void }) => (
  <Message icon="warning" title="That did not load" body={error.message} action={<Button title="Try again" kind="secondary" onPress={retry} />} />
);

export const VerdictPill = ({ verdict, score }: { verdict: Verdict; score?: number | null }) => {
  const tone = verdictTone[verdict];
  return (
    <View style={[s.pill, { backgroundColor: tone.bg }]}>
      <Text style={[text.label, { color: tone.fg, fontSize: 13, lineHeight: 18 }]}>{typeof score === 'number' ? `${tone.label}, ${score}` : tone.label}</Text>
    </View>
  );
};

export function ScoreRing({ score, verdict, size = 104 }: { score: number | null; verdict: Verdict; size?: number }) {
  const stroke = size * 0.09;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <View
      accessible
      accessibilityLabel={score === null ? 'No score' : `Score ${score} out of 100`}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={color.line} strokeWidth={stroke} fill="none" />
        {score === null ? null : (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={verdictTone[verdict].fg}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${(length * score) / 100} ${length}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <Text style={{ fontFamily: font.display, fontSize: size * 0.31, lineHeight: size * 0.4, color: color.ink }}>{score ?? '?'}</Text>
    </View>
  );
}

export function ProductImage({ uri, size = 60 }: { uri: string | null; size?: number }) {
  return (
    <View style={[s.image, { width: size, height: size }]}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size - 8, height: size - 8 }} contentFit="contain" transition={150} />
      ) : (
        <Icon name="product" size={size * 0.42} tint={color.teal} />
      )}
    </View>
  );
}

type ProductRowProps = {
  product: ProductSummary;
  onPress: () => void;
  below?: ReactNode;
  /** Decoration at the end of the row, part of its tap area. */
  trailing?: ReactNode;
  /** A separate button at the end of the row. */
  action?: ReactNode;
};
export function ProductRow({ product, onPress, trailing, action, below }: ProductRowProps) {
  return (
    <View style={[s.card, s.row, { flexGrow: 1 }]}>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.rowMain, pressed && { opacity: 0.7 }]}>
        <ProductImage uri={product.imageUrl} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt kind="strong" numberOfLines={2} style={{ lineHeight: 21 }}>
            {product.name}
          </Txt>
          <Txt kind="small" numberOfLines={2}>
            {[product.brand, product.source === 'user' ? 'Added by you' : CATEGORIES[product.category]].filter(Boolean).join(', ')}
          </Txt>
          {below ??
            (product.hasIngredients ? null : (
              <Txt kind="small" tint={color.amber}>
                No ingredient list yet
              </Txt>
            ))}
        </View>
        {action ? null : (trailing ?? <Icon name="next" size={20} tint={color.muted} />)}
      </Pressable>
      {action}
    </View>
  );
}

const s = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: 25,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 21,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.card,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  card: { backgroundColor: color.card, borderRadius: 16, borderWidth: 1, borderColor: color.line, padding: 16 },
  input: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: font.body,
    fontSize: 16,
    color: color.ink,
  },
  error: { backgroundColor: color.coralBg, borderRadius: 12, padding: 12 },
  bar: { paddingBottom: 8, paddingHorizontal: 20, alignItems: 'center' },
  barInner: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12 },
  content: { flexGrow: 1, width: '100%', alignSelf: 'center', paddingHorizontal: 20, gap: 16 },
  footer: { borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.bg, paddingHorizontal: 20, alignItems: 'center' },
  footerInner: { width: '100%', gap: 10 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 36, paddingHorizontal: 12 },
  messageIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
  pill: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  image: { borderRadius: 12, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 0, paddingRight: 12 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingLeft: 12 },
});
