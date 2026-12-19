// Me › Account: change password, download my data, delete my account (apps/api/privacy.py).
import { Linking, Platform } from 'react-native';
import { accountCall, type AuthSessionResult, type OwnerProof } from './auth';
import { API_BASE_URL } from './planEngine';

export const changePassword = (token: string, newPassword: string, proof: OwnerProof) =>
  accountCall<AuthSessionResult>('/v1/auth/change-password', token, { new_password: newPassword, ...proof }, 'Could not change your password. Please try again.');

/** The phone's browser saves the file: a ZIP with a page to read, the raw data and the photos. */
export async function downloadMyData(token: string, proof: OwnerProof): Promise<void> {
  const { path } = await accountCall<{ path: string }>('/v1/privacy/download', token, proof, 'Could not make your file. Please try again.');
  const url = `${API_BASE_URL}${path}`;
  // The same page on the web: a new tab opened after waiting for the server is often blocked.
  if (Platform.OS === 'web') window.location.assign(url);
  else await Linking.openURL(url);
}

export type Deletion = { status: 'waiting'; delete_at: number } | { status: 'deleted' } | { status: 'deleting' };

export const deleteAccount = (token: string, atOnce: boolean, proof: OwnerProof) =>
  accountCall<Deletion>('/v1/privacy/delete', token, { at_once: atOnce, ...proof }, 'Could not delete your account. Please try again.');

/** What stays on the screen after signing out. Draft wording (19 Dec 2026), waiting for the owner's OK. */
export function goodbye(result: Deletion): string {
  if (result.status === 'deleted') return 'Your account and everything in it is deleted. Thank you for training with us.';
  if (result.status === 'deleting') return "We're deleting your account now. It may take a few hours to finish.";
  const day = new Date(result.delete_at * 1000).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return `Your account will be deleted on ${day}. Changed your mind? Sign in before then and nothing is lost.`;
}
