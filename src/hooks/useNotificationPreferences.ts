import { useState, useCallback } from 'react';
import {
  NotificationPreference,
  NotificationCategory,
  NotificationChannel,
} from '../types';

/**
 * Hook for managing a merchant's notification preferences.
 * Handles local state and provides update/toggle helpers.
 *
 * In a real app this would sync with an API, but for now it's
 * purely client-side state management.
 */

interface UseNotificationPreferencesReturn {
  preferences: NotificationPreference[];
  loading: boolean;
  error: string | null;
  toggleCategory: (category: NotificationCategory) => void;
  toggleChannel: (category: NotificationCategory, channel: NotificationChannel) => void;
  setQuietHours: (
    category: NotificationCategory,
    start: string | undefined,
    end: string | undefined
  ) => void;
  isDirty: boolean;
  reset: () => void;
}

const DEFAULT_PREFERENCES: NotificationPreference[] = [
  {
    category: 'order_update',
    channels: ['email', 'in_app'],
    enabled: true,
  },
  {
    category: 'shipping_update',
    channels: ['email', 'push'],
    enabled: true,
  },
  {
    category: 'promotion',
    channels: ['email'],
    enabled: false,
  },
  {
    category: 'account_alert',
    channels: ['email', 'in_app'],
    enabled: true,
  },
  {
    category: 'inventory_alert',
    channels: ['email', 'in_app', 'push'],
    enabled: true,
  },
  {
    category: 'review_request',
    channels: ['email'],
    enabled: true,
  },
];

export function useNotificationPreferences(
  initialPreferences?: NotificationPreference[]
): UseNotificationPreferencesReturn {
  const initial = initialPreferences || DEFAULT_PREFERENCES;
  const [preferences, setPreferences] = useState<NotificationPreference[]>(initial);
  const [originalPreferences] = useState<NotificationPreference[]>(initial);
  const [loading] = useState(false);
  const [error] = useState<string | null>(null);

  const isDirty = JSON.stringify(preferences) !== JSON.stringify(originalPreferences);

  const toggleCategory = useCallback((category: NotificationCategory) => {
    setPreferences((prev) =>
      prev.map((pref) =>
        pref.category === category
          ? { ...pref, enabled: !pref.enabled }
          : pref
      )
    );
  }, []);

  const toggleChannel = useCallback(
    (category: NotificationCategory, channel: NotificationChannel) => {
      setPreferences((prev) =>
        prev.map((pref) => {
          if (pref.category !== category) return pref;

          const hasChannel = pref.channels.includes(channel);
          const newChannels = hasChannel
            ? pref.channels.filter((c) => c !== channel)
            : [...pref.channels, channel];

          return { ...pref, channels: newChannels };
        })
      );
    },
    []
  );

  const setQuietHours = useCallback(
    (category: NotificationCategory, start: string | undefined, end: string | undefined) => {
      setPreferences((prev) =>
        prev.map((pref) =>
          pref.category === category
            ? { ...pref, quietHoursStart: start, quietHoursEnd: end }
            : pref
        )
      );
    },
    []
  );

  const reset = useCallback(() => {
    setPreferences(originalPreferences);
  }, [originalPreferences]);

  return {
    preferences,
    loading,
    error,
    toggleCategory,
    toggleChannel,
    setQuietHours,
    isDirty,
    reset,
  };
}
