import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../utils/apiConfig';
import HarlequinCompanionPopup from './HarlequinCompanionPopup';
import { resolveHarlequinWorldEvent } from '../utils/harlequinEvents';
import { playHarlequinCardTapSound } from '../utils/harlequinAudio';
import { isTrophyToastActive } from '../utils/xpSystem';

export default function HarlequinGlobalCompanion() {
  const [profile, setProfile] = useState(null);
  const [activeEvent, setActiveEvent] = useState(null);
  const profileRef = useRef(null);
  const profilePromiseRef = useRef(null);
  const mountedRef = useRef(true);

  const loadProfile = useCallback(async () => {
    if (profilePromiseRef.current) return profilePromiseRef.current;
    const req = axios
      .get(`${API_BASE_URL}/guild-bazaar/status`)
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          profileRef.current = res.data.data;
          if (mountedRef.current) {
            setProfile(res.data.data);
          }
          return res.data.data;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        profilePromiseRef.current = null;
      });
    profilePromiseRef.current = req;
    return req;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    const retryTimers = [];

    const initLoad = async () => {
      const loaded = await loadProfile();
      if (!loaded && !cancelled) {
        [2500, 6000, 12000].forEach((delay) => {
          const id = window.setTimeout(() => {
            if (!cancelled && !profileRef.current) {
              loadProfile();
            }
          }, delay);
          retryTimers.push(id);
        });
      }
    };
    initLoad();

    const onSync = (ev) => {
      if (ev?.detail) {
        profileRef.current = ev.detail;
        setProfile(ev.detail);
        if (ev.detail.avatarEnabled === false) {
          setActiveEvent(null);
        }
      } else {
        loadProfile();
      }
    };

    const onWorldEvent = async (ev) => {
      const { type, payload } = ev?.detail || {};
      if (!type) return;

      let currentProfile = profileRef.current;
      if (!currentProfile) {
        currentProfile = await loadProfile();
      }
      if (cancelled || !currentProfile || currentProfile.avatarEnabled === false) return;

      const nextSeed = Date.now() % 97;
      const reaction = resolveHarlequinWorldEvent({
        type,
        payload,
        profile: currentProfile,
        seed: nextSeed,
      });
      if (!reaction) return;

      const suppressAudio = Boolean(reaction.silentSound || isTrophyToastActive());
      if (!suppressAudio) {
        playHarlequinCardTapSound(reaction.skinId, reaction.soundMood, false);
      }
      setActiveEvent({
        ...reaction,
        suppressAudio,
        key: `global_${reaction.eventId}_${Date.now()}`,
      });
    };

    window.addEventListener('cine-harlequin-profile-sync', onSync);
    window.addEventListener('cine-harlequin-world-event', onWorldEvent);
    return () => {
      cancelled = true;
      mountedRef.current = false;
      retryTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('cine-harlequin-profile-sync', onSync);
      window.removeEventListener('cine-harlequin-world-event', onWorldEvent);
    };
  }, [loadProfile]);

  const isVisible = Boolean(profile && profile.avatarEnabled !== false && activeEvent);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    window.dispatchEvent(
      new CustomEvent('cine-harlequin-popup-visibility', { detail: { visible: isVisible } })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent('cine-harlequin-popup-visibility', { detail: { visible: false } })
      );
    };
  }, [isVisible]);

  const handleDismiss = useCallback(() => {
    setActiveEvent(null);
  }, []);

  if (!isVisible) return null;

  return (
    <HarlequinCompanionPopup
      event={activeEvent}
      soundEnabled={!activeEvent.suppressAudio}
      autoCloseMs={11000}
      onDismiss={handleDismiss}
    />
  );
}
