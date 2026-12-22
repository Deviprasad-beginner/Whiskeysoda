"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getBaseById, getGarnishById, getMixerById } from "@/engine/catalog";
import { INITIAL_TASTE_PROFILE, applyFeedback, computeMix } from "@/engine/mixingEngine";
import type {
  FeedbackTag,
  IceStyle,
  MixingMode,
  PersonalTasteProfile,
  SavedPour,
} from "@/engine/types";

interface TasteState {
  baseId: string;
  mixerId: string;
  garnishId: string;
  mode: MixingMode;
  withIce: boolean;
  iceStyle: IceStyle;
  soundEnabled: boolean;
  customMixerMl?: number;
  profile: PersonalTasteProfile;
  history: SavedPour[];
  pourVersion: number;
  pourKind: "reset" | "top";

  setBaseId: (id: string) => void;
  setMixerId: (id: string) => void;
  setGarnishId: (id: string) => void;
  setMode: (mode: MixingMode) => void;
  setIceStyle: (style: IceStyle) => void;
  toggleIce: () => void;
  toggleSound: () => void;
  setCustomMixerMl: (ml?: number) => void;
  triggerPour: () => void;
  loadPour: (entry: SavedPour) => void;
  submitFeedback: (tag: FeedbackTag) => void;
  resetProfile: () => void;
}

export const useTasteStore = create<TasteState>()(
  persist(
    (set, get) => ({
      baseId: "jw-black",
      mixerId: "soda",
      garnishId: "orange",
      mode: "classic",
      withIce: true,
      iceStyle: "large-cube",
      soundEnabled: false,
      customMixerMl: undefined,
      profile: INITIAL_TASTE_PROFILE,
      history: [],
      pourVersion: 0,
      pourKind: "reset",

      setBaseId: (baseId) =>
        set((s) => ({
          baseId,
          customMixerMl: undefined,
          pourVersion: s.pourVersion + 1,
          pourKind: "reset",
        })),

      setMixerId: (mixerId) =>
        set((s) => ({
          mixerId,
          customMixerMl: undefined,
          pourVersion: s.pourVersion + 1,
          pourKind: "top",
        })),

      setGarnishId: (garnishId) =>
        set({
          garnishId,
        }),

      setMode: (mode) =>
        set((s) => ({
          mode,
          customMixerMl: undefined,
          pourVersion: s.pourVersion + 1,
          pourKind: "top",
        })),

      setIceStyle: (iceStyle) =>
        set({
          iceStyle,
          withIce: iceStyle !== "none",
        }),

      toggleIce: () =>
        set((s) => {
          const nextWithIce = !s.withIce;
          return {
            withIce: nextWithIce,
            iceStyle: nextWithIce
              ? s.iceStyle === "none"
                ? "large-cube"
                : s.iceStyle
              : "none",
          };
        }),

      toggleSound: () =>
        set((s) => ({
          soundEnabled: !s.soundEnabled,
        })),

      setCustomMixerMl: (customMixerMl) =>
        set({
          customMixerMl,
          mode: customMixerMl !== undefined ? "personal" : get().mode,
        }),

      triggerPour: () =>
        set((s) => ({ pourVersion: s.pourVersion + 1, pourKind: "reset" })),

      loadPour: (entry) =>
        set((s) => {
          const iceStyle: IceStyle =
            entry.iceStyle ?? (entry.withIce ? "large-cube" : "none");
          return {
            baseId: getBaseById(entry.baseId).id,
            mixerId: getMixerById(entry.mixerId).id,
            garnishId: getGarnishById(entry.garnishId).id,
            mode: entry.mode,
            withIce: iceStyle !== "none",
            iceStyle,
            customMixerMl: undefined,
            pourVersion: s.pourVersion + 1,
          };
        }),

      submitFeedback: (tag) => {
        const s = get();
        const currentMix = computeMix({
          baseId: s.baseId,
          mixerId: s.mixerId,
          garnishId: s.garnishId,
          mode: s.mode,
          withIce: s.withIce,
          iceStyle: s.iceStyle,
          profile: s.profile,
          customMixerMl: s.customMixerMl,
        });
        const nextProfile = applyFeedback(s.profile, tag);
        const entry: SavedPour = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
          baseId: s.baseId,
          mixerId: s.mixerId,
          garnishId: s.garnishId,
          withIce: s.withIce,
          iceStyle: s.iceStyle,
          mode: s.mode,
          baseMl: currentMix.baseMl,
          mixerMl: currentMix.mixerMl,
          feedback: tag,
        };
        set({
          profile: nextProfile,
          mode: "personal",
          customMixerMl: undefined,
          history: [entry, ...s.history].slice(0, 12),
          pourVersion: s.pourVersion + 1,
          pourKind: "top",
        });
      },

      resetProfile: () =>
        set({
          profile: INITIAL_TASTE_PROFILE,
          history: [],
          customMixerMl: undefined,
        }),
    }),
    {
      name: "soda-whiskey-taste-v2",
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<TasteState> | undefined) ?? {};
        const merged = { ...currentState, ...persisted };
        if (persisted.iceStyle === undefined && persisted.withIce === false) {
          merged.iceStyle = "none";
        } else if (persisted.iceStyle !== undefined) {
          merged.withIce = persisted.iceStyle !== "none";
        }
        return merged;
      },
    }
  )
);
