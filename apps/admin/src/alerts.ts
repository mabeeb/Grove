// Alerts on this computer when someone asks for something (apps/api/staff_alerts.py).
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminFetch } from './api';

export interface AlertStatus { key: string; devices: { id: string; label: string; created_at: number }[]; phones: number; email: boolean; every_minutes: number }
export interface Waiting { kinds: Record<string, number>; pages: Record<string, number>; total: number }

export const canAlert = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const bytes = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
const text = (raw: ArrayBuffer | null) => (raw ? btoa(String.fromCharCode(...new Uint8Array(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');
const thisComputer = () => {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const system = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'computer';
  return `${browser} on ${system}`;
};

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!canAlert()) return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export async function turnOnHere(): Promise<AlertStatus> {
  if (!canAlert()) throw new Error("This browser can't show alerts. Use Chrome, Edge or Firefox.");
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Alerts are blocked for this site. Allow notifications in the browser, then try again.');
  const { key } = await adminFetch<AlertStatus>('/v1/admin/alerts');
  await navigator.serviceWorker.register('/alerts-sw.js', { scope: '/' });
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && text(sub.options.applicationServerKey) !== key) { await sub.unsubscribe(); sub = null; } // made for an older key
  if (!sub) {
    try {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
    } catch {
      throw new Error("The browser couldn't reach its notification service. Check the internet connection and try again.");
    }
  }
  return adminFetch<AlertStatus>('/v1/admin/alerts/device', {
    method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint, p256dh: text(sub.getKey('p256dh')), auth: text(sub.getKey('auth')), label: thisComputer() }),
  });
}

export async function turnOffHere(): Promise<AlertStatus> {
  const sub = await currentSubscription();
  const status = await adminFetch<AlertStatus>('/v1/admin/alerts/device/remove', { method: 'POST', body: JSON.stringify({ device: sub?.endpoint ?? '' }) });
  await sub?.unsubscribe().catch(() => false);
  return status;
}

let audio: AudioContext | null = null;
/** Browsers allow sound only after a click somewhere on the page. */
export const readySound = () => { try { audio ??= new AudioContext(); void audio.resume(); } catch { audio = null; } };
/** Three bell notes, played twice. */
export function ring() {
  if (!audio || audio.state !== 'running') return;
  const out = audio;
  [0, 0.22, 0.44, 1.3, 1.52, 1.74].forEach((at, i) => {
    for (const [mult, loud] of [[1, 0.32], [2.76, 0.09]]) {
      const osc = out.createOscillator(), vol = out.createGain(), t = out.currentTime + at;
      osc.frequency.value = [784, 988, 1175][i % 3] * mult;
      vol.gain.setValueAtTime(0, t);
      vol.gain.linearRampToValueAtTime(loud, t + 0.01);
      vol.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      osc.connect(vol).connect(out.destination);
      osc.start(t);
      osc.stop(t + 1.2);
    }
  });
}

/** The numbers in the menu. Rings when a new request arrives while the site is open. */
export function useWaiting(): Waiting | null {
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const navigate = useNavigate();
  const look = useCallback(async (quiet: boolean) => {
    const next = await adminFetch<Waiting>('/v1/admin/waiting').catch(() => null);
    if (!next) return;
    setWaiting((before) => { if (!quiet && before && next.total > before.total) ring(); return next; });
    document.title = next.total ? `(${next.total}) Grove Admin` : 'Grove Admin';
  }, []);
  useEffect(() => {
    void look(true);
    const timer = setInterval(() => void look(false), 60_000);
    const changed = () => { if (!document.hidden) void look(true); };
    const told = (e: MessageEvent) => {
      if (e.data?.type === 'grove-alert') { ring(); void look(true); }
      if (e.data?.type === 'grove-open' && /^\/[a-z]+$/.test(e.data.page)) navigate(e.data.page);
    };
    document.addEventListener('visibilitychange', changed);
    document.addEventListener('pointerdown', readySound);
    navigator.serviceWorker?.addEventListener('message', told);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', changed);
      document.removeEventListener('pointerdown', readySound);
      navigator.serviceWorker?.removeEventListener('message', told);
    };
  }, [look, navigate]);
  return waiting;
}
