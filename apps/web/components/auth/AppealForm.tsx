import React, { memo, useEffect, useRef, useState } from 'react';
import { Image, Keyboard, Platform, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { APPEAL_LEAST, APPEAL_MOST, sendAppeal, type ClosedAccount, type ClosedReason } from '../../utils/appeal';
import { AuthPage } from './AuthForms';
import { Note } from './Bits';
import { Field } from './Field';
import { LiquidButton } from './LiquidButton';
import { AUTH, AUTH_FONT } from './look';

const WHY: Record<ClosedReason, string> = {
  under_13: 'Grove is for people of 13 and over, and it looks like this account belongs to someone younger.',
  rules: 'It was used in a way that breaks our rules.',
  fake: "It looks like it isn't used by a real person, or is used for spam.",
};
const day = (seconds: number) => new Date(seconds * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** "Ask us to look again": a selfie (adults only) and a few words, once, while the account isn't erased yet. */
export const AppealForm = memo(function AppealForm({ start, onBack }: { start: ClosedAccount; onBack: () => void }) {
  const [closed, setClosed] = useState(start);
  const [text, setText] = useState('');
  const [selfie, setSelfie] = useState<{ uri: string; base64: string } | null>(null);
  const [camera, setCamera] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permission, askPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const openCamera = async () => {
    setError(null);
    Keyboard.dismiss();
    const allowed = permission?.granted || (await askPermission().catch(() => null))?.granted;
    if (!alive.current) return;
    if (!allowed) { setError("Grove can't use the camera. Allow it in your phone's settings, then try again."); return; }
    setReady(false);
    setCamera(true);
  };
  const take = async () => {
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.4, base64: true });
      if (!photo?.base64) throw new Error('empty');
      if (!alive.current) return;
      setSelfie({ uri: photo.uri, base64: photo.base64 });
      setCamera(false);
    } catch { if (alive.current) setError('The selfie was not taken. Try again.'); }
  };
  const send = async () => {
    if (busy) return;
    setError(null);
    if (closed.selfie && !selfie) { setError('Please take a selfie first.'); return; }
    if (text.trim().length < APPEAL_LEAST) { setError('Please write a little more.'); return; }
    Keyboard.dismiss();
    setBusy(true);
    try {
      const next = await sendAppeal(closed, text, selfie?.base64 ?? null);
      if (!alive.current) return;
      setSelfie(null);
      setText('');
      setClosed(next);
    } catch (err) { if (alive.current) setError(err instanceof Error ? err.message : "We couldn't send it. Please try again."); } finally { if (alive.current) setBusy(false); }
  };

  if (closed.status) {
    return (
      <AuthPage title="Your account is closed" onBack={onBack}>
        <Note kind="info" text={closed.status === 'open'
          ? "We have your appeal. A person on our team will look at your account again, and we'll email you the answer. Nothing is erased before that."
          : 'We looked at your account again, and it stays closed. Everything in it will be erased.'} />
      </AuthPage>
    );
  }
  return (
    <AuthPage title="Your account is closed" line={WHY[closed.reason]} onBack={onBack}>
      <Text style={styles.heading} accessibilityRole="header">Ask us to look again</Text>
      <Text style={styles.text}>Everything in your account is erased on {day(closed.delete_at)}. If we got it wrong, tell us before then.</Text>
      {closed.selfie ? (
        <View style={styles.block}>
          <Text style={styles.label}>Your selfie</Text>
          {camera ? (
            <View>
              <CameraView ref={cameraRef} style={styles.picture} facing="front" onCameraReady={() => setReady(true)} />
              <LiquidButton label="Take the selfie" onPress={take} disabled={!ready} style={styles.below} />
            </View>
          ) : selfie ? (
            <View>
              <Image source={{ uri: selfie.uri }} style={[styles.picture, styles.mirror]} accessibilityLabel="Your selfie" />
              <LiquidButton label="Take it again" variant="glass" onPress={openCamera} disabled={busy} style={styles.below} />
            </View>
          ) : <LiquidButton label="Open the camera" variant="glass" onPress={openCamera} />}
          <Text style={styles.small}>It shows us there's a real person. Only our team sees it, and it's deleted as soon as we've answered.</Text>
        </View>
      ) : null}
      <View style={styles.block}>
        <Field label="Why should we open it again?" value={text} onChangeText={(v) => { setText(v); setError(null); }} multiline maxLength={APPEAL_MOST} editable={!busy} autoCorrect spellCheck />
      </View>
      {error ? <View style={styles.below}><Note text={error} /></View> : null}
      <LiquidButton label="Send" onPress={send} busy={busy} disabled={camera} style={styles.send} />
    </AuthPage>
  );
});

const styles = StyleSheet.create({
  heading: { fontFamily: AUTH_FONT.sans, fontSize: 16, fontWeight: '700', color: AUTH.ink },
  text: { marginTop: 6, fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 21, color: AUTH.ink2 },
  block: { marginTop: 18 },
  label: { marginBottom: 7, fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: AUTH.ink2 },
  picture: { width: '100%', aspectRatio: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: AUTH.chip },
  mirror: Platform.OS === 'web' ? {} : { transform: [{ scaleX: -1 }] },
  below: { marginTop: 10 },
  small: { marginTop: 9, fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 18, color: AUTH.ink2 },
  send: { marginTop: 18 },
});
