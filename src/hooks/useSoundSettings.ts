import { useState, useEffect, useCallback } from 'react';

interface SoundSettings {
  coinSounds: boolean;
  environmentSounds: boolean;
}

const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  coinSounds: true,
  environmentSounds: true,
};

const STORAGE_KEY = 'moneytree_sound_settings';

export function useSoundSettings() {
  const [settings, setSettings] = useState<SoundSettings>(DEFAULT_SOUND_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      console.log('Loading sound settings from localStorage:', stored);
      if (stored) {
        const parsed = JSON.parse(stored);
        console.log('Parsed sound settings:', parsed);
        setSettings({ ...DEFAULT_SOUND_SETTINGS, ...parsed });
      } else {
        console.log('No stored sound settings found, using defaults:', DEFAULT_SOUND_SETTINGS);
      }
    } catch (error) {
      console.error('Failed to load sound settings:', error);
    } finally {
      setIsLoaded(true);
      console.log('Sound settings loaded, isLoaded set to true');
    }
  }, []);

  // Listen for cross-instance updates (same-tab custom event and cross-tab storage)
  useEffect(() => {
    const handleCustomUpdate = (e: Event) => {
      try {
        const customEvent = e as CustomEvent;
        // Skip if this event was triggered by our own save operation
        if (customEvent.detail && typeof customEvent.detail === 'object' && 'source' in customEvent.detail) {
          return;
        }
        const detail = customEvent.detail as Partial<SoundSettings> | undefined;
        if (detail) {
          setSettings(prev => ({ ...prev, ...detail }));
        } else {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) setSettings({ ...DEFAULT_SOUND_SETTINGS, ...JSON.parse(raw) });
        }
      } catch (err) {
        console.error('Failed to handle sound settings event:', err);
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setSettings({ ...DEFAULT_SOUND_SETTINGS, ...JSON.parse(e.newValue) });
        } catch {}
      }
    };
    window.addEventListener('moneytree:soundSettings', handleCustomUpdate as EventListener);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('moneytree:soundSettings', handleCustomUpdate as EventListener);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    if (isLoaded) {
      try {
        console.log('Saving sound settings to localStorage:', settings);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        // Broadcast to other instances in same tab (but not to self)
        const ev = new CustomEvent('moneytree:soundSettings', { 
          detail: { ...settings, source: 'save' } // Add source to prevent self-triggering
        });
        window.dispatchEvent(ev);
      } catch (error) {
        console.error('Failed to save sound settings:', error);
      }
    }
  }, [settings, isLoaded]);

  const updateSettings = useCallback((newSettings: Partial<SoundSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  const toggleCoinSounds = useCallback(() => {
    console.log('Toggling coin sounds, current value:', settings.coinSounds);
    setSettings(prev => ({ ...prev, coinSounds: !prev.coinSounds }));
  }, [settings.coinSounds]);

  const toggleEnvironmentSounds = useCallback(() => {
    console.log('Toggling environment sounds, current value:', settings.environmentSounds);
    setSettings(prev => ({ ...prev, environmentSounds: !prev.environmentSounds }));
  }, [settings.environmentSounds]);

  const resetToDefaults = useCallback(() => {
    setSettings(DEFAULT_SOUND_SETTINGS);
  }, []);

  return {
    settings,
    isLoaded,
    updateSettings,
    toggleCoinSounds,
    toggleEnvironmentSounds,
    resetToDefaults,
  };
}
