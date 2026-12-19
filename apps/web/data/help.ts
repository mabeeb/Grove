// Me › Help. DRAFT (19 Dec 2026), waiting for the owner's OK. The topics are the ones other workout
// apps' help pages cover (Fitbod, Freeletics, Nike, Hevy, Centr); every answer was checked against
// what Grove really does. Change an answer here when the app changes.
export interface HelpLink { label: string; screen: string; params?: object }
export interface HelpItem { q: string; a: string; link?: HelpLink; adultsOnly?: boolean; community?: boolean }
export interface HelpGroup { title: string; items: HelpItem[] }

export const HELP: HelpGroup[] = [
  {
    title: 'If something is wrong',
    items: [
      { q: 'Something hurts. What do I do?', a: "Stop the move. Tap Something hurts and tell us where. You can skip it, swap it or end for today, and your streak is safe. If the pain is strong or doesn't go away, see a doctor." },
      { q: "I'm ill, pregnant or have a health problem", a: "Ask your doctor or midwife first. Then do the health check again, so your plan fits you. Grove isn't a doctor and can't tell you what is wrong.", link: { label: 'Do the health check again', screen: 'Onboarding' } },
    ],
  },
  {
    title: 'Workouts',
    items: [
      { q: 'What do I need to start?', a: 'A little space and comfortable clothes. Your plan uses only what you told us you have, like a chair, a wall or a backpack. No equipment is fine too.' },
      { q: 'How do I change my days, time or equipment?', a: 'Go to Me, then Change my days, time or equipment.', link: { label: 'Change them now', screen: 'WhereAndWhen', params: { edit: true } } },
      { q: "Today doesn't work for me", a: 'On Today, tap Make today work. You can make it shorter, swap a move, change the place, move it to another day or split it in two.' },
      { q: 'It is too easy or too hard', a: "Tell us in your weekly review, and next week changes to fit. For today only, tap Make today work: Swap a move, or Feeling strong." },
      { q: 'How do I do a move?', a: 'Open Library and tap the move, or tap Form during a workout. Most moves show the steps, how to breathe and what to watch out for.' },
      { q: 'Can I change how long I rest?', a: 'Yes, from 15 to 90 seconds. You can also have Grove say it when the time is up.', link: { label: 'Open Settings', screen: 'Settings' } },
      { q: 'Does it work without internet?', a: 'Yes. Your plan, workouts and check-ins work, and go up to your account when you are back online. You need internet to sign in, to make a new plan and to scan food.' },
    ],
  },
  {
    title: 'Streaks and points',
    items: [
      { q: 'How does my streak work?', a: 'It counts the planned workouts you finish in a row. Rest days never break it, and neither does a rest day from your check-in. Missing a planned workout starts it again from zero, but your best streak is kept.' },
      { q: "Why didn't I get points?", a: 'A workout gives points once a day, when you go to the end and it was open for at least half its planned time. Going lighter because something hurts still counts fully.' },
    ],
  },
  {
    title: 'Your account',
    items: [
      { q: 'I have a new phone', a: 'Sign in with the same email and everything comes back. If you use two phones, sign in again on one to see what you did on the other.' },
      { q: 'I forgot my password', a: "On the sign-in page, tap Forgot password? and we'll email you a code. If you know it and want a new one, change it here.", link: { label: 'Change password', screen: 'ChangePassword' } },
      { q: "The code didn't arrive", a: "Look in your spam folder first. Then wait a minute and tap Resend code. Only the newest code works." },
      { q: "I can't get into my email any more", a: "On the sign-in page, tap Forgot password?, then Can't get into your email? We send the code to your backup email. Add one now, while you can.", link: { label: 'Add a backup email', screen: 'BackupEmail' } },
      { q: 'Who can see my information?', a: 'Your health answers and photos are only for you. Our staff pages never show them.', link: { label: 'What we keep', screen: 'WhatWeKeep' } },
      { q: 'How do I get a copy of my data?', a: 'Go to Me, Account, Download my data. You get one file with everything.', link: { label: 'Download my data', screen: 'DownloadData' } },
      { q: 'How do I delete my account?', a: 'Go to Me, Account, Delete my account. You can delete it now, or in 7 days so you can change your mind.', link: { label: 'Delete my account', screen: 'DeleteAccount' } },
    ],
  },
  {
    title: 'Reminders and other people',
    items: [
      { q: "My reminders don't come", a: "Check they are on in Settings here. Then check that notifications for Grove are on in your phone's own settings.", link: { label: 'Open Settings', screen: 'Settings' } },
      { q: 'Someone was unkind, or a post worries me', a: 'Tap Report on the post, and a person on our team looks at it. You can also block them, and they will not know. If someone is in danger, call 112.', community: true },
      { q: 'Who sees me on the leaderboard?', a: 'Nobody until you join. Then members see your nickname, country, points and streak, and your picture and bio only if you turn that on. You can leave any time.', adultsOnly: true, link: { label: 'Open the leaderboard', screen: 'Leaderboard' } },
    ],
  },
];
