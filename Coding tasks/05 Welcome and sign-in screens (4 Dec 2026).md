# Welcome and sign-in screens: the owner's design (4 Dec 2026)

> **For any AI helper:** this is **build queue item 1** (`Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 1). The owner made it the first task on 4 Dec 2026. Read `docs/AI_RULES.md` first: it wins over this file.
>
> Build exactly what this file describes. Every point marked **NEEDS CONFIRMATION** is the owner's call: ask all of them in one numbered batch (section 10) before you build those parts, and build only the parts that don't depend on the answers while you wait. Never add wording, colours, scenes or behaviour that aren't here.

---

## 1. The owner's words (4 Dec 2026, unchanged, typos kept)

> now i need you to make the sign in screen be the first page to show but heres how itll be there will bve a first welcome pagfe where at the left part of the screen is a very large orchid tree that's dying its roots are very large and rooted in the ground with weed plants growing on them adn some beautiful flowers and tree's leafs are falling down and little birds are pecking on the tree some are sightseeing and some just flew away the cycle goad as long as forever the whole backgorund is like a sloemn old large dying orchid tree in a garden alushlfull garden yet dying also and the workout app pop out very large and bounce to the bottom corner of the screen where its logo is beside the ayo coin the workout app wording
>
> And the bottom part of the screenwhih would be overlaying the roots of the tree which extends n to the ground in the baclground , is where the sign in bottom is
>
> And it'll ask to sign in and once they click that the sign in with email box and passowrd box would apear from the hshadows with a slow animation(itl appear and the bottom center of the screen but not completely at the bottom id say at 75 vh of the screen and after the box right under the box a small forgot passrword? would be there and right under it a small curved edges boxx saying sign in with google would be there aand under the botton you will see a sign up? at the bottom right corner of the age signallingt jelast thing on the page the background of this second screen would be backviewof the first welcome page of the tree orchid tree
>
> all of thus sketched with a pencill the drawinsg the dirds the falling leaves the boxes should look like annexqyite pencil drawing
>
> All the writing is like an engraving on a fifty year old wood
>
> That's how it feels

> dont draw it, make an image to show me or just write it into the ui screen so the ai can create the screen directly an amke it the first tak itd do in the build

---

## 2. What it is, in short

- **Two screens, shown before anyone is signed in:** screen A, **Welcome**, then screen B, **Sign in**.
- **They replace what a signed-out person sees first today.** VERIFIED 4 Dec 2026: `apps/web/App.tsx` shows `AccountGate` while there's no `accessToken` (around line 833), and `AccountGate` shows `AccountScreen` (around line 782), which opens on the **sign-up** form (`mode` starts as `'register'` in `apps/web/screens/AccountScreen.tsx`).
- **Signed-in people never see them.** The app stays account-first (owner, 2 Dec 2026): nothing else in the app shows until someone signs in.
- **The feel (owner's words):** a solemn, old, large dying orchid tree in a lush, full garden that is dying too. **Everything is an exquisite pencil drawing; all writing is like an engraving on fifty-year-old wood.**
- **Only these two screens get this look.** The rest of the app keeps the UI 2.0 look (`Coding tasks/04 UI map ...`, section 4) unless the owner says otherwise.

---

## 3. Screen A: Welcome

### 3.1 The scene (fills the whole screen)

| Part | What the owner described | How to place it (positions are proposals, adjust after the owner sees it) |
| --- | --- | --- |
| Background | "a solemn old large dying orchid tree in a garden, a lush full garden yet dying also" | The garden fills the whole screen behind everything: thick plants and old flower beds, some full and green, some withered. |
| The tree | "at the left part of the screen is a very large orchid tree that's dying" | Trunk around 20–35% from the left edge; the crown is so large it runs off the top and the left edge. Thin, bare branches mixed with the last leaves and orchid blossoms. |
| Roots | "its roots are very large and rooted in the ground" | Huge roots spread from the trunk across the bottom of the screen and into the ground. |
| On the roots | "weed plants growing on them and some beautiful flowers" | Weeds climb the roots; a few beautiful flowers grow among them. |
| Ground | "the roots of the tree which extends into the ground in the background" | The roots sink into the ground along the bottom third of the screen, behind the Sign in button. |

### 3.2 The life in it, looping for ever

The owner: "tree's leaves are falling down and little birds are pecking on the tree, some are sightseeing and some just flew away; the cycle goes as long as forever".

- **Falling leaves:** they keep falling from the crown, drifting and turning slowly, and fade on the ground. Proposed: 6 to 10 on screen at once, each fall taking 6 to 10 seconds, starting at random moments.
- **Little birds, three kinds that change over time:**
  - **pecking:** perched on a branch or the trunk, pecking at the bark;
  - **sightseeing:** perched, turning the head to look around;
  - **flying away:** taking off and leaving the screen.
  - New birds fly in, land, and become peckers or sightseers, so the scene never empties and never stops. Proposed: 3 to 5 birds on the tree, one flies away every 8 to 15 seconds, and another arrives soon after.
- **It never ends** while the screen is open (see the reduce-motion rule in section 7).

### 3.3 The app's name: pop, bounce, then the logo

The owner: "the workout app pop out very large and bounce to the bottom corner of the screen, where its logo is beside the Ayo coin, the workout app wording".

1. **When the page opens,** the app's name appears very large in the middle of the screen, popping out.
2. **It then drops and bounces** down into the **bottom right corner** of the screen.
3. **It stays there as the logo:** the coin, with **"Grove"** written beside it. The coin is the app's existing coin with the mascot on it, `apps/web/assets/ayo-coin.png`. The mascot is now called **Fola** (owner, 4 Dec 2026), so the owner's "Ayo coin" is the Fola coin.

- Proposed timing: pop in over 0.5 s, hold 0.6 s, then drop over about 1.2 s with two small bounces. It happens each time the Welcome page opens.
- **The name: "Grove"** (answered by the owner, 4 Dec 2026: "it'd be grove"; it's also the app's name in `apps/web/app.json`).
- **The corner: bottom right** (answered by the owner, 4 Dec 2026). The tree and its roots fill the left side; the Sign in button stays at the bottom centre.
- **The coin: kept in colour, exactly as it is** (answered by the owner, 4 Dec 2026: "Keep it in colour"). It's the one coloured thing on the pencil page; don't redraw it.

### 3.4 The Sign in button

- **Where:** "the bottom part of the screen, overlaying the roots of the tree". Proposed: centred left to right, about 85% down the screen, drawn over the roots.
- **Label:** "Sign in" (the owner's words: "it'll ask to sign in").
- **Look:** a pencil-drawn box, with the words engraved like old wood (section 6).
- **Tapping it** opens screen B.

---

## 4. Screen B: Sign in

### 4.1 Background

- The owner: "the background of this second screen would be the back view of the first welcome page of the orchid tree".
- The same old tree and garden, **seen from behind**, with the same pencil look, falling leaves and birds.
- **The tree stays on the left** (answered by the owner, 4 Dec 2026: "Keep it on the left"). It's the same tree seen from behind, still on the left side of the screen: the back of the trunk and crown, the far side of the roots, and the garden seen from the other side.
- **Going from A to B: a slow fade** (answered by the owner, 4 Dec 2026: "Yes, slow fade"). The welcome page fades into the sign-in page over about 1 second, as if walking round the tree. With reduce motion on, it switches straight away.

### 4.2 The form, from top to bottom

| Order | Element | The owner's words | Detail |
| --- | --- | --- | --- |
| 1 | **Email box and password box** | "the sign in with email box and password box would appear from the shadows with a slow animation" | They rise out of darkness: start dark and soft, then the shadow lifts and the boxes sharpen into place. Proposed: 1.2 to 1.6 seconds. |
| — | Their position | "at the bottom centre of the screen, but not completely at the bottom, I'd say at 75vh" | Centred left to right; the middle of the two boxes sits at about **75% of the screen's height** from the top (`75vh`). |
| 1b | **A "Sign in" button** | "if you press the sign in button it does the work" (owner, 4 Dec 2026) | Inside the same box, right under the password box: pressing it signs in. Pencil-drawn, with the words engraved like the other buttons. |
| 2 | **"Forgot password?"** | "right under the box a small forgot password?" | Small text link, right under the boxes. |
| 3 | **"Sign in with Google"** | "right under it a small curved-edges box saying sign in with google" | A small box with rounded corners, right under "Forgot password?". |
| 4 | **"Sign up?"** | "under the button you will see a sign up? at the bottom right corner of the page, signalling the last thing on the page" | Small, at the **bottom right corner**, the last thing on the page. |

- **Signing in:** pressing the **"Sign in" button** under the password does it (owner, 4 Dec 2026). The Enter key does the same: "go" or "return" on a phone's keyboard, Enter on a laptop. That adds nothing to the page; it's only a shortcut for people who use it. Sign-in uses the existing `loginAccount` in `apps/web/utils/auth.ts`, which calls `POST /v1/auth/login`.
- **Existing behaviour stays:**
  - a wrong email or password shows the same messages `AccountScreen.tsx` shows today, in the engraved style;
  - an account that isn't verified yet goes to the existing 6-digit code step;
  - once signed in, the app opens exactly as it does today.
- **"Sign up?"** opens the existing sign-up form (`AccountScreen.tsx`, `mode` `'register'`), including the teen guardian consent, exactly as it is. **NEEDS CONFIRMATION:** should sign-up and the code step get the pencil-and-wood look now, or later?
- **The keyboard** must never cover the boxes. Use the same approach as `Page` in `apps/web/components/ui.tsx` (`KeyboardAvoidingView`).

---

## 5. "Forgot password?" and "Sign in with Google": built in this item

**The owner, 4 Dec 2026: "Build them now".** Both are part of this item, no longer item 5. The rule still holds (owner, 29 Nov 2026): no button may do nothing, so each one shows only where it really works. VERIFIED 4 Dec 2026: there's no password-reset or Google route in `apps/api/main.py` yet.

### 5.1 Forgot password? (every platform: iPhone, Android, web)

1. **Tap "Forgot password?"** and type your email.
2. **The server emails a 6-digit code,** the same way sign-up does (`apps/api/mailer.py`). It gives the same answer whether or not that email has an account, so nobody can use it to find out who uses the app.
3. **Type the code and a new password** (at least 8 characters, the same rule as sign-up: `PASSWORD_MIN_LENGTH` in `apps/api/accounts.py`). Then you're signed in.

- **Server:** two new routes, proposed `POST /v1/auth/forgot-password` and `POST /v1/auth/reset-password`. Use the existing `email_codes` table with a new `purpose` value, `reset_password` (VERIFIED: the table has a `purpose` column; today only `verify_email` uses it), and the same limits as sign-up codes: 20-minute expiry, 5 tries, 5 codes an hour, and a new code cancels the older ones.
- **Ask the owner while building:** after a reset, should other phones that are signed in to that account be signed out?
- **Look:** the same as the answer to question 10 (sign-up and the code step).

### 5.2 Sign in with Google

**The owner, 4 Dec 2026:** Google sign-in is free (right; the paid part is Apple's), and "I'm building for production, it's no more a scaffold". So Google sign-in is built for the **real Grove app**, not just for testing.

**Words used here:**
- **Expo Go:** the free testing app from the App Store that runs Grove while it's being built. Real users never use it.
- **The real Grove app:** Grove built as its own app, installed from the App Store or Google Play (a "production build"). A **development build** is the same kind of app, made for testing before release.

**What Expo's official docs say** (VERIFIED 4 Dec 2026, docs.expo.dev):
- "Expo Go cannot be used for local development and testing of OAuth or OpenID Connect-enabled apps due to the inability to customize your app scheme" ("Authentication with OAuth or OpenID providers").
- The Google sign-in libraries "can't be used in Expo Go because they require custom native code" ("Using Google authentication").

So Google sign-in works in the **real app** and on the **web**, but not inside Expo Go.

**What to build now:**
- **Web:** Google's own sign-in for websites, with a "Web" client ID. It works, and can be tested, straight away.
- **The real phone apps (iPhone and Android):** Google's native sign-in, with the library Expo's guide names, `@react-native-google-signin/google-signin` (installed with `npx expo install`; confirm the package with the owner at install time, build guide 4.2). It works in the real app and in a development build.
- **Inside Expo Go only,** the Google box is hidden, because it can't work there (the no-dead-button rule). Show the box only when the Google sign-in module is really available. Real users never use Expo Go, so every real user sees it. (`expo-constants` alone can't tell Expo Go from a development build: VERIFIED, its `storeClient` value covers both.)
- **The server** checks Google's sign-in token with the `google-auth` library, which is already installed (`apps/api/requirements.txt`). Proposed route: `POST /v1/auth/google`.
- **The first time someone signs in with Google,** the app still asks their nickname and date of birth (the age rules), and a guardian's consent for ages 13 to 17, exactly as in sign-up. After that, Google sign-in goes straight in. An email Google has already checked counts as verified, and if the email already has a Grove account, it signs in to that account.

**What the owner sets up (free, in their own Google account), step by step with the AI:**
- now: a **Web** client ID in Google Cloud Console, with the app's web address as an allowed origin;
- once the app has its iPhone and Android names (build queue item 10): an **iOS** and an **Android** client ID.
- The verification emails already come from a Google project (`apps/api/credentials.json`, not in git), so the same project can probably hold these too (NEEDS CONFIRMATION). The owner never pastes passwords or secret keys into the chat.

**Testing on a phone before launch:** it needs a development build. On the iPhone, that needs the Apple Developer membership. That membership is also needed to put Grove on the App Store at all, so it comes with launch (build queue item 10). Until then, test Google sign-in on the web.

**On the public tunnel link** (`./start-workout-app.sh --tunnel`): its web address changes every run, and Google only accepts addresses listed in advance. So web Google sign-in works on `localhost`, or on the tunnel only if that day's address is added.

---

## 6. The look

### 6.1 An exquisite pencil drawing

- **What's drawn in pencil:** the tree, roots, weeds, flowers, garden, birds, falling leaves, **and the boxes and buttons**.
- **The one exception:** the coin beside "Grove" stays the existing coloured coin (owner, 4 Dec 2026).
- **The style:** graphite on warm off-white paper; fine hatching and cross-hatching for shade; soft, smudged shadows; lines slightly uneven, like a careful hand; a faint paper grain over the whole screen.
- **NEEDS CONFIRMATION:** grey pencil only, or a little coloured pencil (for example on the "beautiful flowers")?

### 6.2 Writing engraved in fifty-year-old wood

- **Every piece of writing** looks cut into old, weathered wood: the app's name, "Sign in", the box labels, "Forgot password?", "Sign in with Google" and "Sign up?". Letters carved into the grain, darker inside the cuts, worn at the edges.
- **What people type** in the email and password boxes stays plain, clear text. It must be readable and can't be a picture.
- **Fonts:** VERIFIED 4 Dec 2026, the app bundles no fonts. Phones use the system font; the web loads Bricolage Grotesque and Inter from Google Fonts (`apps/web/utils/fonts.ts`); `expo-font` isn't installed. A carved-wood look needs a suitable font file and/or wood-texture images. **Adding a font, `expo-font` or texture images needs the owner's OK** (build guide section 4.2).

### 6.3 How the drawings get made: an image generator (owner, 4 Dec 2026)

**The owner chose option B: "Image generator".** Options A (an artist or the owner) and C (drawn in code) weren't chosen.

1. **The AI writes the prompts from sections 3, 4 and 6** (the owner's scene, the pencil look) and makes the pictures with an image generator it has access to. If it has none, it gives the owner the exact prompts to run themselves.
2. **The owner approves every picture** before it goes into the app. A rejected picture is made again; nothing unapproved is used.
3. **Check the generator's terms** before choosing it: the pictures must be allowed in a published app, including commercial use. Tell the owner which generator and what its terms say.
4. **Make each layer as its own picture** on a plain or transparent background (an image generator gives flat pictures), or cut the approved scene into layers. Every part that moves (each leaf, each bird pose) is a separate picture.
5. **Keep the prompts** in `Design source/welcome/prompts.md` (proposed), so a picture can be made again in the same style.

The art must come as **separate layers**, so the scene can move (the same idea as Fola's 7 picture layers in `apps/web/assets/ayo/`):
- garden background;
- tree trunk and crown;
- roots and ground;
- weeds and flowers;
- 3 or 4 single leaves;
- the birds in each pose (pecking, looking around, flying, with 2 or 3 frames each);
- the box and button frames;
- a wood texture for the letters.

The **front view** (screen A) and the **back view** (screen B) are both needed. Proposed places: `apps/web/assets/welcome/` for the images, and `Design source/tools/` for any script that makes them. **The owner approves a still preview of both screens before any animation is built.**

---

## 7. Rules it must keep

- **Reduce motion** (`useReduceMotion` in `apps/web/theme.ts`): no falling leaves, no birds moving, no pop or bounce. The drawing is still, the name is already in its corner, and the form appears without moving.
- **Light on older phones:** few moving pieces, the native animation driver, and every animation paused when the screen isn't showing.
- **Readable:** text no smaller than the app's `type.body`; enough contrast between the pencil grey and the paper on every box, button and label; a screen-reader label on every control ("Sign in", "Email", "Password", "Forgot password?", "Sign in with Google", "Sign up?").
- **Works everywhere:** the iPhone in Expo Go, and the web at 375x812 and at laptop width (on a wide screen the tree keeps to the left and the form keeps its place).
- **Words:** only the owner's: "Sign in", "Forgot password?", "Sign in with Google", "Sign up?" and "Grove". Box labels, error messages and any other text come from the owner or from `AccountScreen.tsx` as it is today. No emoji.
- **Nothing else changes:** sign-up, the teen consent and the code step behave exactly as today; signed-in people never see these screens.

---

## 8. The files it will touch (VERIFIED 4 Dec 2026)

- `apps/web/App.tsx`: `AccountGate` and the `!accessToken` gate show Welcome first. A protected file (04 map, section 4); this change is allowed because the owner asked for it.
- New: `apps/web/screens/WelcomeScreen.tsx` and `apps/web/screens/SignInScreen.tsx` (proposed names), the scene pieces in `apps/web/components/`, and the images in `apps/web/assets/welcome/`.
- `apps/web/screens/AccountScreen.tsx`: reused for sign-up and the code step.
- `apps/web/utils/auth.ts`: gains the password reset and Google sign-in calls (section 5).
- `apps/api/main.py` and `apps/api/accounts.py`: the password-reset and Google routes, with tests (`apps/api/test_accounts.py`).

---

## 9. Done when

- [ ] Signed out, the app opens on **Welcome**: the name pops out, bounces into its corner and stays beside the coin; leaves fall; birds peck, look around and fly away, and new ones arrive, for ever.
- [ ] Tapping **Sign in** shows the **back view**, and the email and password boxes rise from the shadows, centred at about 75% of the screen's height.
- [ ] "Forgot password?", "Sign in with Google" and "Sign up?" sit where section 4.2 says. A forgotten password is reset with an emailed code on every platform; Google sign-in works on the web and is built into the real phone apps; inside Expo Go the box is hidden (section 5.2).
- [ ] A real account signs in; a wrong password shows an error; an unverified account goes to the code step; "Sign up?" opens sign-up.
- [ ] Reduce motion is respected; there are no console errors; the browser check at 375x812 passes; every test in build guide section 6.2 passes.
- [ ] **The owner approves the look** on the iPhone, and `docs/BUILD_STATE.md` is updated and committed on `dev`.

---

## 10. Questions to ask the owner first (one batch)

Also decided on 4 Dec 2026: the mascot's name is **Fola** (it was "Ayo"). Users only see "Fola"; the code and file names keep "ayo".


1. ~~The name next to the coin: "Grove" or "Workout App"?~~ **Answered 4 Dec 2026: "Grove".**
2. ~~Which bottom corner for the logo: right (proposed) or left?~~ **Answered 4 Dec 2026: bottom right.**
3. ~~The coin: keep it in colour, or a pencil version?~~ **Answered 4 Dec 2026: keep it in colour.**
4. ~~The back view: the tree on the right?~~ **Answered 4 Dec 2026: keep it on the left, and a slow fade (about 1 second) from screen A to screen B.**
5. ~~How is sign-in sent?~~ **Answered 4 Dec 2026: a "Sign in" button under the password box** ("if you press the sign in button it does the work"). The keyboard's Enter key also works, as a shortcut.
6. ~~"Forgot password?" and "Sign in with Google": now or later?~~ **Answered 4 Dec 2026: "Build them now"** (section 5): the password reset everywhere; Google sign-in on the web, and in the real phone apps with Google's native library; hidden only inside Expo Go, which can't run it.
7. ~~The drawings: option A, B or C?~~ **Answered 4 Dec 2026: B, an image generator, with the owner approving every picture** (section 6.3).
8. Grey pencil only, or a little colour on the flowers?
9. OK to add a font and wood-texture images for the engraved writing (and `expo-font`, if needed)?
10. Should sign-up and the 6-digit code step get the same look now, or later?
