// Pieces the community pages share. New wording is a draft for the owner's OK.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { AUTH_FONT, Card, ChoiceChip, Field, GlassSheet, LiquidButton, Note, Tick, UI2 } from './ui2';
import { initials } from '../utils/leaderboard';
import { ago, Author, blockMember, cardLines, deleteComment, deletePost, Post, Reaction, REACTIONS, REASONS, sendReport, ShareCard } from '../utils/community';

export const problem = (err: unknown) => (err instanceof Error ? err.message : 'That did not work. Please try again.');

const Dots = (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill={UI2.ink2}>
    <Circle cx={5} cy={12} r={2} /><Circle cx={12} cy={12} r={2} /><Circle cx={19} cy={12} r={2} />
  </Svg>
);

export function WhoLine({ author, at, what, onMore, small = false }: { author: Author; at: number; what: string; onMore?: () => void; small?: boolean }) {
  return (
    <View style={styles.who}>
      <View style={[styles.badge, small && { width: 30, height: 30, borderRadius: 15 }]}>
        <Text style={[styles.badgeText, small && { fontSize: 11 }]}>{initials(author.nickname) || '?'}</Text>
      </View>
      <Text style={[styles.name, { flex: 1 }]} numberOfLines={1}>
        {author.you ? `You (${author.nickname})` : author.nickname}
        <Text style={styles.small}>{`  ${ago(at)}`}</Text>
      </Text>
      {onMore ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`More about ${author.you ? 'your' : `${author.nickname}'s`} ${what}`} onPress={onMore} style={styles.more}>{Dots}</Pressable>
      ) : null}
    </View>
  );
}

export function ProgressBox({ card }: { card: ShareCard }) {
  const { title, line } = cardLines(card);
  return (
    <View style={styles.progress} accessible accessibilityLabel={`${title}. ${line}`}>
      <Text style={styles.progressTitle}>{title}</Text>
      {line ? <Text style={styles.small}>{line}</Text> : null}
    </View>
  );
}

export function PostCard({ post, onReact, onOpen, onMore }: {
  post: Post; onReact: (kind: Reaction) => void; onOpen?: () => void; onMore: () => void;
}) {
  const comments = post.comments === 1 ? '1 comment' : `${post.comments} comments`;
  return (
    <Card style={{ gap: 12 }}>
      <WhoLine author={post.author} at={post.at} what="post" onMore={onMore} />
      {post.checking ? <Note kind="info" text="A moderator is checking this post. Only you can see it for now." /> : null}
      {post.card ? <ProgressBox card={post.card} /> : null}
      {post.text ? <Text style={styles.body}>{post.text}</Text> : null}
      <View style={styles.row}>
        {REACTIONS.map(({ kind, label }) => {
          const n = post.reactions[kind];
          const mine = post.mine === kind;
          return (
            <Pressable
              key={kind} accessibilityRole="button" accessibilityState={{ selected: mine }} accessibilityLabel={`${label}: ${n}${mine ? ', yours' : ''}`}
              onPress={() => onReact(kind)} style={[styles.reaction, mine && styles.reactionOn]}
            >
              <Text style={[styles.reactionText, mine && { color: UI2.accentDark }]}>{n ? `${label} ${n}` : label}</Text>
            </Pressable>
          );
        })}
      </View>
      {!post.comments_on ? <Text style={styles.small}>Comments are off for this post.</Text> : onOpen ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${comments}${post.new_comments ? ', new' : ''}. Open`} onPress={onOpen} style={styles.comments}>
          <Text style={styles.link}>{post.comments ? comments : 'Comment'}</Text>
          {post.new_comments ? <View style={styles.dot} /> : null}
        </Pressable>
      ) : null}
    </Card>
  );
}

export interface Target { kind: 'post' | 'comment'; id: string; author: Author }

/** "More" on a post or comment: delete your own, or report and block someone else's. */
export function MoreSheet({ token, target, onClose, onDone }: {
  token: string; target: Target | null; onClose: () => void; onDone: (what: 'deleted' | 'reported' | 'blocked', target: Target) => void;
}) {
  const [step, setStep] = useState<'menu' | 'report' | 'block' | 'delete'>('menu');
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setStep('menu'); setReason(null); setNote(''); setAlsoBlock(false); setError(null);
  }, [target]);

  const run = async (work: () => Promise<unknown>, what: 'deleted' | 'reported' | 'blocked') => {
    if (!target || busy) return;
    setBusy(true);
    setError(null);
    try {
      await work();
      onDone(what, target);
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(false);
    }
  };
  const name = target?.author.nickname ?? '';
  const what = target?.kind ?? 'post';
  const title = step === 'report' ? `Report this ${what}` : step === 'block' ? `Block ${name}?` : step === 'delete' ? `Delete this ${what}?` : `Your choices for this ${what}`;
  return (
    <GlassSheet visible={!!target} title={title} onClose={onClose}>
      {target ? (
        <View style={{ gap: 12 }}>
          {error ? <Note text={error} /> : null}
          {step === 'menu' ? (target.author.you ? <LiquidButton label="Delete" variant="glass" onPress={() => setStep('delete')} /> : (
            <>
              <LiquidButton label="Report" onPress={() => setStep('report')} />
              <LiquidButton label={`Block ${name}`} variant="glass" onPress={() => setStep('block')} />
            </>
          )) : step === 'delete' ? (
            <>
              <Text style={styles.body}>It disappears for everyone. You can't bring it back.</Text>
              <LiquidButton label="Yes, delete it" busy={busy} onPress={() => run(() => (target.kind === 'post' ? deletePost : deleteComment)(token, target.id), 'deleted')} />
            </>
          ) : step === 'block' ? (
            <>
              <Text style={styles.body}>You won't see their posts or comments, and they can't comment on or react to yours. They aren't told.</Text>
              <LiquidButton label={`Yes, block ${name}`} busy={busy} onPress={() => run(() => blockMember(token, target.author.id), 'blocked')} />
            </>
          ) : (
            <>
              <Text style={styles.label}>Why are you reporting it?</Text>
              <View style={styles.row}>
                {REASONS.map((r) => <ChoiceChip key={r.key} label={r.label} selected={reason === r.key} disabled={busy} onPress={() => setReason(r.key)} />)}
              </View>
              <Field label="Anything else? (optional)" value={note} onChangeText={setNote} maxLength={200} multiline autoCapitalize="sentences" editable={!busy} />
              <Tick label={`Also block ${name}. They aren't told.`} checked={alsoBlock} onToggle={() => setAlsoBlock((v) => !v)} disabled={busy} />
              <Text style={styles.small}>We hide it for you now. A person on our team checks it, usually within a day. {name} isn't told who reported it.</Text>
              <LiquidButton label="Send report" busy={busy} disabled={!reason} onPress={() => run(() => sendReport(token, { kind: target.kind, id: target.id, reason: reason!, note, block: alsoBlock }), 'reported')} />
            </>
          )}
        </View>
      ) : null}
    </GlassSheet>
  );
}

export function Rules({ rules }: { rules: string[] }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.title}>How we treat each other</Text>
      <Text style={styles.small}>Most people here just want to get stronger and cheer others on. To keep it that way:</Text>
      {rules.map((rule, i) => (
        <View key={rule} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={[styles.body, { fontWeight: '700' }]}>{i + 1}.</Text>
          <Text style={[styles.body, { flex: 1 }]}>{rule}</Text>
        </View>
      ))}
      <Text style={styles.small}>If a post breaks a rule, a person on our team removes it and tells you which rule. You can ask us to look again.</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 38 },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: UI2.infoBg },
  badgeText: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '700', color: UI2.accentDark },
  name: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 20, fontWeight: '700', color: UI2.ink },
  more: { width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center', ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null) },
  progress: { padding: 14, borderRadius: 18, backgroundColor: UI2.infoBg, gap: 2 },
  progressTitle: { fontFamily: AUTH_FONT.display, fontSize: 17, lineHeight: 23, fontWeight: '700', color: UI2.ink },
  title: { fontFamily: AUTH_FONT.display, fontSize: 18, lineHeight: 24, fontWeight: '700', color: UI2.ink },
  body: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 22, color: UI2.ink },
  small: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, fontWeight: '400', color: UI2.ink2 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '600', color: UI2.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reaction: {
    minHeight: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1.5, borderColor: UI2.line, alignItems: 'center', justifyContent: 'center', backgroundColor: UI2.card,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null),
  },
  reactionOn: { borderColor: UI2.accent, backgroundColor: UI2.infoBg },
  reactionText: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: UI2.ink2 },
  comments: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginBottom: -8, ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null) },
  link: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '700', color: UI2.accentDark },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: UI2.accent },
});
