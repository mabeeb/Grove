import React from 'react';
import { Image } from 'react-native';
import { Avatar, type AvatarLook } from './Avatar';

/** The person's own picture, or their avatar when they haven't added one. Only they see it. */
export function ProfilePicture({ picture, look, size }: { picture: string | null; look: AvatarLook | null; size: number }) {
  if (!picture) return <Avatar look={look} size={size} />;
  return (
    <Image
      source={{ uri: picture }}
      accessibilityLabel="Your picture"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  );
}
