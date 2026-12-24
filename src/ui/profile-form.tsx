import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/lib/api';
import { CONCERN_KEYS, CONCERNS, SENSITIVITIES, SENSITIVITY_KEYS, SKIN_TYPE_KEYS, SKIN_TYPES } from '@/shared/constants';
import type { Me, SkinProfile } from '@/shared/types';
import { Button, Chip, ErrorText, Field, Grid, Icon, Txt } from './kit';
import { color } from './theme';

type Draft = Omit<SkinProfile, 'skinType'> & { skinType: SkinProfile['skinType'] | null };
const EMPTY: Draft = { skinType: null, concerns: [], sensitivities: [], customSensitivities: [] };
const toggle = <T,>(items: T[], item: T) => (items.includes(item) ? items.filter((i) => i !== item) : [...items, item]);

/** Holds the draft for both onboarding (one step at a time) and the profile editor (all at once). */
export function useProfileForm(initial: SkinProfile | null, onSaved?: () => void) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Draft>(initial ?? EMPTY);
  const [pending, setPending] = useState('');
  const withPending = (d: Draft): Draft => {
    // Someone who types an ingredient and goes straight to Save still expects it to count.
    const extra = pending
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.length > 1);
    return extra.length ? { ...d, customSensitivities: [...new Set([...d.customSensitivities, ...extra])] } : d;
  };
  const save = useMutation({
    mutationFn: () => api<SkinProfile>('PUT', '/profile', withPending(draft)),
    onSuccess: async (profile) => {
      setDraft(profile);
      setPending('');
      // Every stored result depends on the profile.
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
      onSaved?.();
      client.setQueryData<Me>(['me'], (me) => (me ? { ...me, profile } : me));
    },
  });
  const addPending = () => {
    setDraft(withPending);
    setPending('');
  };
  return { draft, setDraft, pending, setPending, addPending, save };
}
type Form = ReturnType<typeof useProfileForm>;

export const SkinTypeSection = ({ form }: { form: Form }) => (
  <View accessibilityRole="radiogroup">
    <Grid>
      {SKIN_TYPE_KEYS.map((key) => {
        const selected = form.draft.skinType === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            aria-checked={selected}
            onPress={() => form.setDraft((d) => ({ ...d, skinType: key }))}
            style={[s.option, selected && { borderColor: color.teal, backgroundColor: color.mint }]}>
            <View style={{ flex: 1 }}>
              <Txt kind="strong">{SKIN_TYPES[key].label}</Txt>
              <Txt kind="small">{SKIN_TYPES[key].hint}</Txt>
            </View>
            <View style={[s.dot, selected && { backgroundColor: color.teal, borderColor: color.teal }]}>
              {selected ? <Icon name="check" size={14} tint="#FFFFFF" /> : null}
            </View>
          </Pressable>
        );
      })}
    </Grid>
  </View>
);

export const ConcernSection = ({ form }: { form: Form }) => (
  <View style={s.wrap}>
    {CONCERN_KEYS.map((key) => (
      <Chip
        key={key}
        label={CONCERNS[key]}
        selected={form.draft.concerns.includes(key)}
        onPress={() => form.setDraft((d) => ({ ...d, concerns: toggle(d.concerns, key) }))}
      />
    ))}
  </View>
);

export function SensitivitySection({ form }: { form: Form }) {
  const { draft, setDraft } = form;
  return (
    <View style={{ gap: 16 }}>
      <View style={s.list}>
        {SENSITIVITY_KEYS.map((key, i) => {
          const selected = draft.sensitivities.includes(key);
          return (
            <Pressable
              key={key}
              accessibilityRole="checkbox"
              aria-checked={selected}
              onPress={() => setDraft((d) => ({ ...d, sensitivities: toggle(d.sensitivities, key) }))}
              style={[s.item, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }, selected && { backgroundColor: color.mint }]}>
              <View style={{ flex: 1 }}>
                <Txt kind="label">{SENSITIVITIES[key].label}</Txt>
                <Txt kind="small">{SENSITIVITIES[key].hint}</Txt>
              </View>
              <View style={[s.dot, { borderRadius: 6 }, selected && { backgroundColor: color.teal, borderColor: color.teal }]}>
                {selected ? <Icon name="check" size={14} tint="#FFFFFF" /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Field
        label="Anything else?"
        hint="Type an ingredient name as it appears on labels"
        placeholder="For example, Squalane"
        value={form.pending}
        onChangeText={form.setPending}
        onSubmitEditing={form.addPending}
        autoCapitalize="words"
        returnKeyType="done"
      />
      {form.pending.trim().length > 1 ? <Button title={`Add ${form.pending.trim()}`} kind="secondary" icon="add" onPress={form.addPending} /> : null}
      {draft.customSensitivities.length ? (
        <View style={s.wrap}>
          {draft.customSensitivities.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${name}`}
              style={s.tag}
              onPress={() => setDraft((d) => ({ ...d, customSensitivities: d.customSensitivities.filter((c) => c !== name) }))}>
              <Txt kind="label" tint={color.forest}>
                {name}
              </Txt>
              <Icon name="close" size={16} tint={color.forest} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export const SaveButton = ({ form, title }: { form: Form; title: string }) => (
  <>
    <ErrorText>{form.save.error?.message}</ErrorText>
    <Button title={title} busy={form.save.isPending} disabled={!form.draft.skinType} onPress={() => form.save.mutate()} />
  </>
);

const s = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 16,
    padding: 14,
  },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#A9B3AC', alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  list: { backgroundColor: color.card, borderRadius: 16, borderWidth: 1, borderColor: color.line, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, borderRadius: 20, backgroundColor: color.mint, paddingHorizontal: 14 },
});
