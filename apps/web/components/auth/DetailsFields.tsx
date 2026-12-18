import React, { memo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DatePicker } from '../DatePicker';
import { isTeenDob } from '../../utils/signUp';
import { Tick } from './Bits';
import { Field, type FieldRef } from './Field';
import { AUTH, AUTH_FONT, DATE_TINT } from './look';

export const DetailsFields = memo(function DetailsFields({
  nickname,
  onChangeNickname,
  nicknameRef,
  dob,
  onChangeDob,
  guardianConsent,
  onToggleGuardianConsent,
  guardianName,
  onChangeGuardianName,
  guardianEmail,
  onChangeGuardianEmail,
  busy = false,
}: {
  nickname: string;
  onChangeNickname: (v: string) => void;
  nicknameRef?: React.Ref<FieldRef>;
  dob: string;
  onChangeDob: (v: string) => void;
  guardianConsent: boolean;
  onToggleGuardianConsent: () => void;
  guardianName: string;
  onChangeGuardianName: (v: string) => void;
  guardianEmail: string;
  onChangeGuardianEmail: (v: string) => void;
  busy?: boolean;
}) {
  const guardianEmailRef = useRef<FieldRef>(null);
  const currentYear = new Date().getFullYear();
  const isTeen = isTeenDob(dob);

  return (
    <>
      <Field
        ref={nicknameRef}
        label="Name or nickname"
        hint="What should Fola call you?"
        value={nickname}
        onChangeText={onChangeNickname}
        maxLength={60}
        autoComplete="nickname"
        textContentType="nickname"
        returnKeyType="done"
        editable={!busy}
      />
      <View style={styles.gap} />
      <Text style={styles.label}>Date of birth</Text>
      <View style={{ marginTop: 7 }}>
        <DatePicker
          value={dob}
          onChange={onChangeDob}
          minYear={1920}
          maxYear={currentYear}
          label="Date of birth"
          tint={DATE_TINT}
        />
      </View>
      <Text style={styles.note}>Accounts require age 13 or over. Progress photos require age 18 or over.</Text>

      {isTeen ? (
        <View style={{ marginTop: 18, gap: 10 }}>
          <Text style={styles.label}>Parent or guardian consent (ages 13–17)</Text>
          <Text style={styles.note}>
            Under Nigerian data protection law, a parent or guardian must give permission before we sync your workout data
            to our servers. Without guardian consent, your account stays offline on this device only.
          </Text>
          <Tick
            label={guardianConsent ? 'Guardian consents to cloud sync' : 'Tap if parent or guardian consents to sync'}
            accessibilityLabel="Parent or guardian consents to cloud sync"
            checked={guardianConsent}
            onToggle={onToggleGuardianConsent}
            disabled={busy}
          />
          {guardianConsent ? (
            <>
              <Field
                label="Guardian full name"
                hint="Guardian's full name"
                value={guardianName}
                onChangeText={onChangeGuardianName}
                autoComplete="off"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => guardianEmailRef.current?.focus()}
                editable={!busy}
              />
              <Field
                ref={guardianEmailRef}
                label="Guardian email"
                hint="Guardian's email"
                value={guardianEmail}
                onChangeText={onChangeGuardianEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="off"
                returnKeyType="done"
                editable={!busy}
              />
            </>
          ) : null}
        </View>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  gap: { height: 16 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: AUTH.ink2 },
  note: { marginTop: 8, fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 18, color: AUTH.ink2 },
});
