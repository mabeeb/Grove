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
- **Every detail, measured:** section 11 describes both screens exactly (layers, positions, sizes, colours, textures, timings, states, and what the code draws), so they can be built directly from this file.
- **Only the signed-out pages get this look:** these two screens, plus sign-up, the code step, the password reset and Google's first-time details (owner, 4 Dec 2026: "Same look now"; section 11.15). The rest of the app keeps the UI 2.0 look (`Coding tasks/04 UI map ...`, section 4).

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
| — | Their position | "at the bottom centre of the screen, but not completely at the bottom, I'd say at 75vh" | Centred left to right; the middle of the two boxes aims for **75% of the screen's height** (`75vh`), moved up just enough when everything under it wouldn't fit (owner, 4 Dec 2026; section 11.7). |
| 1b | **A "Sign in" button** | "if you press the sign in button it does the work" (owner, 4 Dec 2026) | Inside the same box, right under the password box: pressing it signs in. Pencil-drawn, with the words engraved like the other buttons. |
| 2 | **"Forgot password?"** | "right under the box a small forgot password?" | Small text link, right under the boxes. |
| 3 | **"Sign in with Google"** | "right under it a small curved-edges box saying sign in with google" | A small box with rounded corners, right under "Forgot password?". |
| 4 | **"Sign up?"** | "under the button you will see a sign up? at the bottom right corner of the page, signalling the last thing on the page" | Small, at the **bottom right corner**, the last thing on the page. In the tighter layout (owner, 4 Dec 2026) it shares the last line with the Google button (section 11.7). |

- **Signing in:** pressing the **"Sign in" button** under the password does it (owner, 4 Dec 2026). The Enter key does the same: "go" or "return" on a phone's keyboard, Enter on a laptop. That adds nothing to the page; it's only a shortcut for people who use it. Sign-in uses the existing `loginAccount` in `apps/web/utils/auth.ts`, which calls `POST /v1/auth/login`.
- **Existing behaviour stays:**
  - a wrong email or password shows the same messages `AccountScreen.tsx` shows today, in the engraved style;
  - an account that isn't verified yet goes to the existing 6-digit code step;
  - **Built 9 Dec 2026 (step 4a):** the server now says `email_not_verified` (403) only when the password is right but the email isn't verified, so only the account's owner learns it; a wrong email or a wrong password still get the same answer (401, `invalid_credentials`), now also in the same time (a dummy password check for unknown emails). The message is shown in a pencil note (section 11.7), in the plain font.
  - **Security pass, 9 Dec 2026 (owner: "yes, yes, yes, yes"):**
    - The wrong-sign-in message is now **"Email or password is incorrect."** (approved by the owner).
    - **10 wrong passwords within 15 minutes** stop sign-in for that email for **15 minutes**, even with the right password. Emails without an account are treated the same, so the limit can't show who has an account. The 10th try already gets the message (429, `too_many_attempts`): **"Too many sign-in attempts. Please wait 15 minutes and try again."** (approved by the owner on 10 Dec 2026: "yes it works"). The counter keeps a hash of the email, not the email.
    - The server's limit of 15 sign-in tries a minute from one device or network (429 without our own message) shows **"Too many tries. Please wait a minute and try again."** (draft wording, waiting for the owner's OK). Before this, it wrongly showed "Email or password is incorrect."
    - Known trade-off: anyone who knows an email can lock it for 15 minutes by typing wrong passwords. The password reset (step 4d) should clear the lock, since it proves the email is yours.
    - On an iPhone or Android phone the sign-in is kept in the phone's Keychain or Keystore (`expo-secure-store`, approved by the owner), for this phone only; in a browser, in the browser's storage as before.
  - once signed in, the app opens exactly as it does today.
- **"Sign up?"** opens sign-up, which works exactly as today (`AccountScreen.tsx`, `mode` `'register'`, including the teen guardian consent), in the pencil-and-wood look (owner, 4 Dec 2026: "Same look now"; section 11.15).
- **The keyboard** must never cover the boxes. Use the same approach as `Page` in `apps/web/components/ui.tsx` (`KeyboardAvoidingView`).

---

## 5. "Forgot password?" and "Sign in with Google": built in this item

**The owner, 4 Dec 2026: "Build them now".** Both are part of this item, no longer item 5. The rule still holds (owner, 29 Nov 2026): no button may do nothing, so each one shows only where it really works. VERIFIED 4 Dec 2026: there's no password-reset or Google route in `apps/api/main.py` yet.

### 5.1 Forgot password? (every platform: iPhone, Android, web)

1. **Tap "Forgot password?"** and type your email.
2. **The server emails a 6-digit code,** the same way sign-up does (`apps/api/mailer.py`). It gives the same answer whether or not that email has an account, so nobody can use it to find out who uses the app.
3. **Type the code and a new password** (at least 8 characters, the same rule as sign-up: `PASSWORD_MIN_LENGTH` in `apps/api/accounts.py`). Then you're signed in.

- **Server:** two new routes, proposed `POST /v1/auth/forgot-password` and `POST /v1/auth/reset-password`. Use the existing `email_codes` table with a new `purpose` value, `reset_password` (VERIFIED: the table has a `purpose` column; today only `verify_email` uses it), and the same limits as sign-up codes: 20-minute expiry, 5 tries, 5 codes an hour, and a new code cancels the older ones.
- ~~**Ask the owner while building:** after a reset, should other phones that are signed in to that account be signed out?~~ **Answered 9 Dec 2026 (owner): yes**, "sign them out". After a reset, every other phone or browser signed in to that account is signed out (this also matches `Backend and database.md`: "All other devices are signed out").
- **VERIFIED 9 Dec 2026 (owner asked: "I think I worked on that already"):** not built yet. `apps/api/main.py` has only `/v1/auth/register`, `/verify-email`, `/resend-code`, `/login` and `/me`; there's no reset route in `main.py`, `accounts.py`, `utils/auth.ts` or `AccountScreen.tsx`. What does exist and is reused: the Gmail sender (`apps/api/mailer.py`, from coach.grove.ng@gmail.com), the 6-digit codes and their table (`email_codes`, with a `purpose` column), and the 20-minute expiry (`CODE_EXPIRY_SECONDS = 20 * 60` in `accounts.py`; the email says 20 minutes, not 15).
- **Look:** the same as the answer to question 10 (sign-up and the code step).
- **Built 10 Dec 2026 (step 4d):** both routes, as above, plus: the new password must meet the owner's rule of 10 Dec (8 or more characters with a letter, a number and a symbol); the email counts as verified and the wrong-password lock is cleared after a reset; other phones are signed out through a `token_version` on the account that every sign-in token carries. Over 5 codes an hour, "Send code" still answers the same and quietly sends nothing.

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
- **Owner, 9 Dec 2026:** "I have a google api something that lets me send users codes ... that was what I wanted to use for sign in with google". VERIFIED by reading `apps/api/mailer.py`: that is the **Gmail API**, allowed only to send email (`gmail.send`) from the app's Gmail address; it sends the sign-up codes. It can't sign people in with their Google accounts. Sign in with Google needs one more free item in the **same Google project**: a "Web" OAuth client ID (above). The owner wants to use that Google setup for this, so the Web client ID goes in the same project.

**Testing on a phone before launch:** it needs a development build. On the iPhone, that needs the Apple Developer membership. That membership is also needed to put Grove on the App Store at all, so it comes with launch (build queue item 10). Until then, test Google sign-in on the web.

**On the public tunnel link** (`./start-workout-app.sh --tunnel`): its web address changes every run, and Google only accepts addresses listed in advance. So web Google sign-in works on `localhost`, or on the tunnel only if that day's address is added.

---

## 6. The look

### 6.1 An exquisite pencil drawing

- **What's drawn in pencil:** the tree, roots, weeds, flowers, garden, birds, falling leaves, **and the boxes and buttons**.
- **Two exceptions:** the coin beside "Grove" stays the existing coloured coin (owner, 4 Dec 2026), and the "Sign in with Google" button must be Google's own design (Google's rules, section 11.10).
- **The style:** graphite on warm off-white paper; fine hatching and cross-hatching for shade; soft, smudged shadows; lines slightly uneven, like a careful hand; a faint paper grain over the whole screen.
- **Colour on the flowers** (owner, 4 Dec 2026: "Colour on flowers"): the "beautiful flowers" (on the roots, in the foreground, and the orchid blossoms) get soft coloured pencil; everything else stays grey graphite. Proposed: faded, gentle colours, such as dusty pink, pale violet and soft yellow, as the garden is dying, for the owner to approve on the first preview.

### 6.2 Writing engraved in fifty-year-old wood

- **Every piece of writing** looks cut into old, weathered wood: the app's name, "Sign in", the box labels, "Forgot password?" and "Sign up?". ("Sign in with Google" is Google's own button and can't be carved: section 11.10.) Letters carved into the grain, darker inside the cuts, worn at the edges.
- **What people type** in the email and password boxes stays plain, clear text. It must be readable and can't be a picture.
- **Fonts:** VERIFIED 4 Dec 2026, the app bundles no fonts. Phones use the system font; the web loads Bricolage Grotesque and Inter from Google Fonts (`apps/web/utils/fonts.ts`); `expo-font` isn't installed. **Decided 4 Dec 2026 (owner):** add a carved-style font ("Yes, add them"), and **draw the wood grain in code, not as a picture** ("make it a coding not picture"). So: one open-licence font file and the `expo-font` package (installed with `npx expo install expo-font` when building), and no wood-texture image. Section 11.8 has the details.

### 6.3 How the drawings get made: all in code, lifelike (owner, 4 Dec 2026)

> **Changed 9 Dec 2026 (owner: "update", answering whether the generated pictures replace "everything drawn in code").** The scenes, birds, leaves, petals, field frames and paper tags are now **pictures**: the set in `apps/web/assets/welcome/` (made with an image generator on 9 Dec 2026, originals in `raw/`; `manifest.json` lists every piece and its size; `index.html` is the reference design every position comes from). The screens show the "-toned" files, which already carry the green grade and paper grain. The **coin** stays the existing coloured coin, and the **carved writing** is still drawn in code (SVG text with a grain fill and carved edges, `components/welcome/CarvedText.tsx`, `CarvedLine`), in Cinzel Bold (approved 9 Dec 2026). The rest of section 6.3 and section 11.13 describe the earlier all-in-code plan and are kept only as history.

**The owner chose: "Code them too, everything to be lifelike"** (after "make it a coding not picture"). This replaces the image generator chosen earlier the same day. **Everything is drawn by code:** the garden, the tree, the roots, the weeds, the flowers, the birds, the leaves, the boxes and the carved writing. No image generator, no artist's pictures, no photos. The only picture used is the existing coin (`apps/web/assets/ayo-coin.png`), which the owner chose to keep in colour, plus Google's own button, which Google's rules require.

**Lifelike** means: real proportions and anatomy (the tree grows like a tree, the birds are built like real small songbirds), many fine strokes rather than simple shapes, light from one direction (the top left) with real shading, and natural movement (section 11.13).

**How the code draws it:**
- **With rules and a fixed random seed.** The tree grows by a branching rule; the bark, grass and hatching are many generated strokes. The same seed draws exactly the same scene every time, so it can be checked and approved.
- **Like a pencil:** every line is a stroke that varies a little in width and darkness and wobbles slightly. Shading is hatching and cross-hatching (more lines crossing makes it darker), clipped to each shape. A faint smudge layer softens the shadows, and a noise pattern gives the paper its grain.
- **Where the code lives:** `apps/web/components/welcome/draw/`, in TypeScript, drawing with `react-native-svg` (installed 4 Dec 2026), the same on iPhone, Android and the web.
- **Speed, measured, not guessed:** a lifelike tree needs thousands of strokes. Draw the still layers once and never redraw them while the leaves and birds move. If a still layer is slow to appear on an older phone (measure it), the same code draws that layer into an image once, when the app is built, the way Fola and the coin were made (`Design source/tools/ayo_parts.py`, `ayo_coin.py`). It's still drawn by code. Tell the owner before doing that.

**Honest note (Claude, 4 Dec 2026):** drawing a lifelike pencil scene entirely in code is the hardest of the three ways that were offered. It can be very detailed, but it may not look as exquisite as a skilled artist's drawing. So **the owner sees a still preview of each screen early, before any animation is built**, and judges it.

The drawing is built as **separate layers**, so parts can move (the same idea as Fola's 7 layers in `apps/web/assets/ayo/`): the garden; the tree; the roots and ground; the front weeds and flowers; each leaf; each bird in each pose; the box and button frames. Both the **front view** (screen A) and the **back view** (screen B).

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
- New: `apps/web/screens/WelcomeScreen.tsx` and `apps/web/screens/SignInScreen.tsx` (proposed names), the scene pieces in `apps/web/components/`, and the drawing code in `apps/web/components/welcome/draw/`.
- `apps/web/screens/AccountScreen.tsx`: sign-up and the code step, redrawn in the pencil-and-wood look with the same behaviour and wording (section 11.15).
- `apps/web/components/DatePicker.tsx` (protected): gains a pencil look option only; how it works doesn't change.
- `apps/web/utils/auth.ts`: gains the password reset and Google sign-in calls (section 5).
- `apps/web/assets/fonts/` (the carved font) and `apps/web/package.json` (`expo-font`, owner's OK 4 Dec 2026).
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

**All 11 answered by the owner on 4 Dec 2026.** Still to approve on the previews: the still drawing, the draft wording in section 11.15, and the font samples (section 11.8). Still to ask while building: whether a password reset signs other phones out (section 5.1), and which Google project to use (section 5.2).

**Answered 9 Dec 2026 (owner):** the draft wording in section 11.15 is approved (sign-up's "Sign in?", the six code boxes, the password reset's words, Google's "A few details first" and "Continue"); the font is **Cinzel Bold**; a password reset **signs other phones out**; Google sign-in uses the **same Google project** as the Gmail sender; the pictures replace the all-in-code drawings (section 6.3). The look and motion were tested on the owner's iPhone in seven rounds (`docs/BUILD_STATE.md`, "Stopped at", 9 Dec 2026).

Also decided on 4 Dec 2026: the mascot's name is **Fola** (it was "Ayo"). Users only see "Fola"; the code and file names keep "ayo".


1. ~~The name next to the coin: "Grove" or "Workout App"?~~ **Answered 4 Dec 2026: "Grove".**
2. ~~Which bottom corner for the logo: right (proposed) or left?~~ **Answered 4 Dec 2026: bottom right.**
3. ~~The coin: keep it in colour, or a pencil version?~~ **Answered 4 Dec 2026: keep it in colour.**
4. ~~The back view: the tree on the right?~~ **Answered 4 Dec 2026: keep it on the left, and a slow fade (about 1 second) from screen A to screen B.**
5. ~~How is sign-in sent?~~ **Answered 4 Dec 2026: a "Sign in" button under the password box** ("if you press the sign in button it does the work"). The keyboard's Enter key also works, as a shortcut.
6. ~~"Forgot password?" and "Sign in with Google": now or later?~~ **Answered 4 Dec 2026: "Build them now"** (section 5): the password reset everywhere; Google sign-in on the web, and in the real phone apps with Google's native library; hidden only inside Expo Go, which can't run it.
7. ~~The drawings: option A, B or C?~~ **Answered 4 Dec 2026:** first B (an image generator), then changed the same day to **C, everything drawn in code, lifelike** ("Code them too, everything to be lifelike"; section 6.3).
8. ~~Grey pencil only, or a little colour on the flowers?~~ **Answered 4 Dec 2026: colour on the flowers** (sections 6.1 and 11.13).
9. ~~OK to add a font and wood-texture images?~~ **Answered 4 Dec 2026: add the font ("Yes, add them"), and draw the wood grain in code instead of a picture ("make it a coding not picture")** (section 11.8).
10. ~~Should sign-up and the 6-digit code step get the same look now, or later?~~ **Answered 4 Dec 2026: "Same look now"**: sign-up, the code step, the password reset and Google's first-time details (section 11.15).
11. ~~Move the form up on phones so everything fits?~~ **Answered 4 Dec 2026: "Yes, move it up", then "Tighter, near 70%"** (section 11.7: hints inside the fields, slightly smaller boxes and gaps, "Sign up?" on the Google button's line; the box sits at about 70% on a 375 × 812 iPhone and 74% on a 430 × 932 one).

---

## 11. The full picture: every detail, for building the screens directly

> Written by Claude on 4 Dec 2026 at the owner's request ("vividly describe everything for the UI so it can just do the screen directly"). Sections 1 to 10 hold the owner's decisions; this section turns them into exact measurements, colours, layers, timings and states. **Every number here is a design proposal for the owner to approve on the first preview, not an owner decision.** Where this section and sections 1 to 10 disagree, sections 1 to 10 win. Points still waiting for the owner are marked **(open: question N)**.

### 11.1 The mood in one paragraph

An old garden at the end of a long afternoon, drawn by a patient hand in graphite on warm paper. On the left stands a huge orchid tree that has lived far longer than anyone in the garden: its bark split and peeling, half its branches bare and brittle, the other half still holding leaves and a few sprays of drooping orchid blossoms. Its roots are enormous; they heave out of the earth, arch and sink back, and weeds and creeping vines have claimed them, with a few small, beautiful flowers growing through. The garden around it is still lush: ferns, hedges, tall grass, orchids in cracked clay pots. But it's fading too. Leaves let go of the tree one at a time and drift down. Little birds come and go: one pecks at the bark, one sits and looks about, one lifts off and is gone, and another arrives. Nothing hurries. It's solemn, quiet and beautiful, and it never stops. The words on the page don't look printed: they look cut into old, silver-grey wood that has weathered for fifty years.

### 11.2 The canvas, colours and textures

**Screen sizes.** The design is drawn for a phone held upright, **375 × 812 points** (an iPhone with a home bar: 47 points of safe area at the top, 34 at the bottom). It must also work from 320 × 568 (a small phone) up to a laptop window (section 11.9). Positions below are percentages of the screen's width (x, from the left) and height (y, from the top), so they scale.

**The paper (the base of both screens).**
- Warm off-white paper, `#F2ECE1`, with a fine, even paper grain (a tiling texture at about 6% strength) and a soft darkening towards the four edges (a vignette, about 12% darker at the corners). The darkening is a little stronger at the bottom, where the roots and the "shadows" are.

**The pencil palette** (graphite shades; all drawings use only these, except the coloured coin, the Google button and the flowers, which get soft coloured pencil: owner, 4 Dec 2026):

| Name | Colour | Used for |
| --- | --- | --- |
| Graphite 900 | `#2A2826` | the darkest cracks in the bark, typed text, error text |
| Graphite 700 | `#4A4642` | outlines of near things: trunk, roots, box edges |
| Graphite 500 | `#77726B` | mid shading, placeholder text |
| Graphite 300 | `#A9A39A` | far garden, light hatching, disabled things |
| Graphite 150 | `#D3CDC2` | the faintest strokes: sky hatching, smudges |

**The weathered wood palette** (for the writing only; fifty-year-old wood turns silvery grey-brown, which sits well with the pencil greys):

| Name | Colour | Used for |
| --- | --- | --- |
| Wood face | `#8C8173` | the surface of the letters |
| Wood grain | `#6E6457` | the grain lines running through the letters |
| Wood groove | `#3B332B` | the deepest part of each cut (the letter's darkest edge) |
| Wood highlight | `#C9BFB1` | a thin light edge where the cut catches the light |

These colours live in their own file for this screen (proposed `apps/web/components/welcome/palette.ts`), because `apps/web/theme.ts` is a protected file (04 map, section 4).

**Contrast.** Typed text (Graphite 900 on the paper) and the darkest part of every carved word (Wood groove on the paper) are both far above the 4.5 : 1 minimum for reading. Check the final colours with a contrast checker before finishing.

### 11.3 Screen A, layer by layer (back to front)

| # | Layer | What it shows | Where (x, y as % of the screen) | Moves? |
| --- | --- | --- | --- | --- |
| A0 | Paper | Section 11.2 | Fills the screen | No |
| A1 | Far garden | Faint hedges, a trellis that has half fallen, tall grass, ferns, orchids in cracked clay pots, a mossy stone path winding away to the right; all in light pencil (Graphite 150 to 300), so it feels distant. The top 40% is mostly open paper (the sky) with two or three soft hatched clouds. | Fills the screen; the garden sits between y 35% and 80%, densest on the right half | No |
| A2 | The tree | One huge, ancient orchid tree. The trunk is as wide as **30% of the screen** at its base, rising from about **x 22%, y 78%**, leaning slightly right as it rises, then bending back to the left. The bark has deep vertical cracks (Graphite 900), peeling strips and moss; there's a dark hollow knot about halfway up. The crown spreads from y 0% to about 45%, running off the top edge and the left edge. About half the branches are bare and brittle, one of them snapped and hanging; the other half carry the last leaves and four or five sprays of drooping orchid blossoms. | Trunk centre at x 22%; the whole tree covers roughly x −10% to 62%, y −5% to 80% | No (the leaves and birds move on their own layers) |
| A3 | Roots and ground | The roots heave out of the base and spread **to the right and towards the viewer**, across the bottom of the screen: two or three huge roots arch above the earth and dive back in, the longest reaching about x 85%. The ground line is around y 80%; below it the earth is shaded darker. Weeds (thistle-like stems, long grass blades), creeping vines and ivy wind over the roots. | x 0% to 90%, y 72% to 100% | No |
| A4 | Front weeds and flowers | A few weeds and **small, beautiful flowers** growing through the roots in the foreground, overlapping the root edges for depth: two or three small orchid blooms, a cluster of tiny wildflowers. The flowers in soft coloured pencil (owner, 4 Dec 2026); the weeds in grey. | Mostly x 5% to 75%, y 82% to 100% | No |
| A5 | Falling leaves | Section 11.5 | Under the crown, falling to the ground | Yes |
| A6 | Birds | Section 11.6 | On the branches and trunk, flying off to the right | Yes |
| A7 | "Sign in" button | Section 11.7 | Centred, at y 86% (see 11.4) | Fades in once |
| A8 | The Grove logo | Section 11.4 | Pops in the middle, then settles bottom right | Once, on opening |

### 11.4 Screen A: the name "Grove" and the coin

**The logo at rest (bottom right).**
- The coloured coin (`apps/web/assets/ayo-coin.png`), **40 × 40 points**, with the word **"Grove"** to its right, carved in wood (section 11.8), 26 points tall. 8 points between the coin and the word.
- A soft pencil shadow under the coin (a small smudged oval, Graphite 300 at 40%).
- The right edge of "Grove" sits **16 points from the right edge** of the screen. The bottom of the logo sits **16 points above the bottom safe area** (on a 375 × 812 phone: its bottom at y 812 − 34 − 16 = 762).

**The entrance, every time screen A opens** (proposed timings; total about 2.6 seconds):

| Time | What happens |
| --- | --- |
| 0.0 s | The paper and the far garden fade in (0.6 s). |
| 0.2 s | The tree, roots and front flowers fade in (0.8 s). |
| 0.8 s | The logo pops: it appears in the middle (centre at x 50%, y 42%), "Grove" about 70% of the screen wide. It grows from 0 to 115% and settles back to 100% (0.5 s, a springy ease). |
| 1.3 s | It holds still (0.6 s). |
| 1.9 s | It **drops** to the bottom right, shrinking to its resting size on the way (0.6 s, speeding up like something falling). |
| 2.5 s | It **bounces** twice where it lands: up 18 points and down (0.18 s), then up 6 points and down (0.12 s). |
| 2.0 s | The "Sign in" button fades in (0.6 s). |
| 1.0 s onwards | Leaves start falling and birds start moving, and never stop while the screen is open. |

### 11.5 The falling leaves (both screens)

- **4 leaf drawings** (different shapes, each 14 to 26 points long), in pencil.
- **6 to 8 on screen** at once. Each one starts at a random spot under the crown (x 5% to 60%, y 10% to 40%), at a random moment.
- **The fall:** 6 to 10 seconds to reach the ground (y 80% to 92%). On the way it sways side to side (up to 20 points each way, two slow swings), and turns slowly (up to half a turn).
- **On the ground:** it rests for 1 second, then fades out (1 second). A new leaf starts somewhere else.
- Leaves pass **behind** the button, the logo and the form, never in front.

### 11.6 The birds (both screens)

- **Little songbirds**, about **22 points** long, in pencil, all the same kind.
- **Perches** on screen A (x, y): P1 30%, 22% (a high branch) · P2 44%, 31% (the end of a bare branch) · P3 13%, 36% (a low branch on the left) · P4 27%, 52% (on the trunk, by the hollow knot). Screen B uses the same places, mirrored to its branches.
- **Three behaviours, each with its own drawings:**
  - **Pecking** (perched, 2 drawings: head up, head down): two or three quick pecks (0.15 s each), a pause of 1 to 3 seconds, and again.
  - **Looking around** (perched, 3 drawings: looking left, straight, right): turns its head every 1.5 to 3 seconds; sometimes hops round to face the other way.
  - **Flying** (2 drawings: wings up, wings down, flapped 8 times a second): flies away on a gentle curve, **up and to the right**, off the screen, in 2.5 to 4 seconds. Arriving birds use the same drawings, coming in from the right and gliding the last part onto a free perch.
- **The cycle:** 3 or 4 birds at once. Every 8 to 15 seconds one bird flies away; 2 to 5 seconds later another arrives at a free perch and starts pecking or looking around. There's always at least one bird on the tree.

### 11.7 Buttons, boxes and fields (the pencil-drawn parts)

**How every box is drawn.** A hand-drawn rectangle: two slightly uneven strokes on top of each other (Graphite 700), the corners slightly overshooting so the lines cross, as a sketch does. Light diagonal hatching (Graphite 300) along the bottom and right edges, for a shadow. Inside: the paper colour at 88% opacity, so the drawing behind shows through faintly.

**The "Sign in" button on screen A.**
- **64% of the screen wide** (at most 280 points), **56 points tall**, centred left to right. Its centre at **y 86%**, but never lower than 100 points above the bottom safe area, so it never touches the logo.
- The words **"Sign in"**, carved (section 11.8), 20 points.
- **Pressed:** the hatching thickens and the box moves down 2 points. **Keyboard focus** (laptop): a dashed pencil line 3 points outside the box.
- Tap target at least 48 × 48 points (it already is).

**The sign-in form on screen B: the tighter layout** (owner, 4 Dec 2026: "Tighter, near 70%"). From top to bottom; widths are the form's width: 86% of the screen, at most 360 points, centred.

| Element | Size | Detail |
| --- | --- | --- |
| Email field | full width, 48 points tall | A pencil box (above). **No label above it:** the word "Email" is the light hint inside the box (Graphite 500), so the form is shorter. When someone starts typing, the hint gives way to what they type: Graphite 900, the plain system font, 17 points, never carved. |
| Gap | 10 points | |
| Password field | full width, 48 points tall | The same, with the hint "Password" inside, and "Show" / "Hide" at the right edge in small carved letters (today's toggle in `AccountScreen.tsx`) |
| Gap | 12 points | |
| **"Sign in" button** | full width, 48 points tall | As screen A's button, smaller words (18 points). While signing in, the words become three pencil dots that pulse, and the button can't be pressed again. |
| Gap | 10 points | |
| **"Forgot password?"** | 15 points, carved | Centred, with a faint hand-drawn underline. Tap area at least 44 points tall. |
| Gap | 10 points | |
| **The last line: Google, and "Sign up?"** | 44 points tall | **"Sign in with Google"**: Google's own light pill button, about 200 × 44 points, centred. **Not pencil and not wood** (Google's rules, section 11.10). On phones it's hidden inside Expo Go only (section 5.2). **"Sign up?"**, on the same line at the **bottom right corner**: 15 points, carved, with a faint underline, 16 points from the right edge, tap area at least 44 × 44. Reading order puts it last, so it's still "the last thing on the page". Whenever they'd be closer than 12 points (measured: 11.5 points apart on a 375-wide iPhone, overlapping on a 320-wide phone), the Google button moves left just enough to keep 12 points between them. |
| Bottom | 16 points above the bottom safe area | The bottom of the last line |

**Where the form sits** (owner, 4 Dec 2026: "Yes, move it up", then "Tighter, near 70%"). The box (the two fields) aims for 75% of the screen's height. If everything under it doesn't fit above the bottom, the whole form moves up just enough.
- **Measured:** the two fields with their gap are 106 points tall; everything under them adds 144 points; the last line ends 16 points above the bottom safe area (34 points on these iPhones).
- **Where the box's centre lands** (measured 4 Dec 2026): about **70%** of the height on a 375 × 812 iPhone, **74%** on a 430 × 932 iPhone, **68%** on a 375 × 667 iPhone SE, and **62%** on a 320 × 568 phone (the smallest supported). A box at exactly 75% would need about 40 more points on the 812-tall iPhone.
- **The earlier, roomier layout** (labels above the fields, 52-point boxes, "Sign up?" on its own line) only reached 58% and 63%. It's kept here only so nobody brings it back by mistake.

**Errors and messages** (today's wording, from `AccountScreen.tsx`): under the password field, in a small pencil-drawn note box with a hand-drawn "!" in a circle, the text in Graphite 900, 15 points, plain font (never carved, so it's easy to read). Screen readers announce it.

**The keyboard.** When a field is tapped, the form slides up so the field being typed in stays above the keyboard (as `Page` does today in `apps/web/components/ui.tsx`); the background stays still.

### 11.8 The carved-wood writing

- **How a carved word looks:** each letter is cut into weathered wood. The letter's face is filled with a fine wood-grain texture (Wood face, with Wood grain lines running sideways). The upper-left inner edge of each letter is the deepest shadow (Wood groove), and a thin light edge (Wood highlight) runs along the lower-right, as if light falls from the top left into the cut. The edges are very slightly rough, like a chisel cut.
- **The letters:** a sturdy serif typeface with wedge-shaped serifs (the shape of carved signboards), medium to bold weight, letters slightly spaced.
- **The font (owner, 4 Dec 2026: "Yes, add them"):** a carved-style display font with an open licence that allows use in a published app (for example, one from Google Fonts under the SIL Open Font Licence). Show the owner two or three samples of "Grove" and "Sign in" in the candidates before choosing. The file goes in `apps/web/assets/fonts/`, loaded with `expo-font` (installed with `npx expo install expo-font`). Until it loads, the system serif (`Georgia` on iPhone and the web, `serif` on Android) stands in, so the words never disappear.
- **The wood grain is drawn in code, not a picture (owner, 4 Dec 2026: "make it a coding not picture"),** with `react-native-svg` (installed 4 Dec 2026). It looks the same on iPhone, Android and the web:
  1. **The grain:** a pattern (`<Pattern>`) of 12 to 20 thin wavy lines running sideways in Wood grain on a Wood face background. Each line's waviness comes from a few gentle sine curves, and its spacing and thickness vary a little. Add two or three small oval knots, with the lines bending round them, and a few short dark cracks. Use a fixed random seed, so the grain looks exactly the same every time the screen opens.
  2. **The letters:** each carved word is SVG `<Text>` in the carved font, **filled with that pattern**, so the grain runs through the letters.
  3. **The carving:** under each word, two copies of the same text: one in Wood highlight, 1 point down and right (the edge that catches the light), and one in Wood groove, 1 point up and left (the deep cut). That makes the letters look sunk into the wood. Bigger words (the "Grove" logo) get 2 points instead of 1.
  4. **The grain stays put:** it doesn't move or shimmer. It's a carving.
  5. **Check this first, on the owner's iPhone in Expo Go:** `react-native-svg` has `Pattern` and `Text` (VERIFIED in the installed package, 4 Dec 2026), but whether pattern-filled text draws correctly on iPhone and Android hasn't been tried. Build one carved word first and show the owner. If the pattern doesn't fill the letters on a phone, fall back to a gentle sideways gradient of Wood face and Wood grain, with the carving copies, and tell the owner.
- **The word "Grove" in the logo** is drawn the same way: SVG text in the carved font, wood grain from the code, and the carving copies. No picture.
- **Never carved:** what people type, the hints inside fields, error messages, and the Google button.

### 11.9 Screen B: the back view

- **The same tree, seen from behind, still on the left** (owner): the back of the trunk, with different marks from the front (a long split down the bark, ivy climbing it), the crown from behind, branches reaching back towards the viewer.
- **The roots from the far side:** they spread away from the viewer, back into the ground, and the garden beyond is the side we couldn't see before: the stone path leading back towards where screen A was "drawn from", old flower beds, more pots.
- **A little darker overall** (the paper vignette about 20% stronger), and a **pool of soft graphite shadow** in the lower middle, centred where the form appears, so the boxes really do come "from the shadows".
- The same falling leaves and birds (sections 11.5 and 11.6), with perches on the back-view branches.
- The logo isn't on screen B.

**Going from A to B** (owner: a slow fade):
1. The "Sign in" button on A fades out (0.2 s).
2. Screen A fades out while screen B fades in (1.0 s, easing in and out).
3. **The form rises from the shadows** (1.4 s): it starts invisible, 24 points lower than its final place and blurred (on the web: 6-point blur; on phones, just the fade and the rise). It drifts up into place as it sharpens and appears. The shadow pool behind it lightens a little as the form arrives.
4. "Forgot password?" and the Google button fade in 0.2 s after the form, and "Sign up?" 0.2 s after them.

**Going back** (the phone's back gesture, or the browser's back button): screen B fades back into screen A (0.6 s), without replaying the logo's pop.

### 11.10 Google's rules for its button (VERIFIED 4 Dec 2026)

From Google's "Sign in with Google Branding Guidelines" (developers.google.com/identity/branding-guidelines): an app "must follow these guidelines to complete the app verification process"; the button "must always include the standard color for the Google 'G'"; you "can't change the size or color of the Google 'G' logo", and it must "appear on a white background"; the shape may be "Rectangular" or "Pill"; the button text font is Google Sans Medium.

So the Google button keeps the owner's "small curved edges box" (Google's **pill** shape), but it **can't** be pencil-drawn or carved. Use Google's own pre-approved light pill button from its download bundle. Like the coloured coin, it's one of the two things on the page that aren't pencil or wood.

**Owner's decision, 9 Dec 2026:** "the sign in with google should be written same way forgot password is written". After being told about these guidelines, the owner chose a carved link like "Forgot password?" (as in the reference design `apps/web/assets/welcome/index.html`). Risk to keep in mind: Google may ask for its own button when the app's Google sign-in is reviewed (`docs/USER_PROFILE.md`, 9 Dec 2026).

### 11.11 Laptops and wide screens

- Up to 600 points wide: the phone layout above, scaled.
- Wider (laptops): the drawing keeps its height and stays anchored to the left edge; the garden layer (A1) continues to the right so there are no empty sides; the tree never grows wider than 45% of the window. The logo stays bottom right of the window. The "Sign in" button and the form stay in the middle of the window at their phone sizes (the form at most 360 points wide).

### 11.12 Calm mode (reduce motion) and accessibility

- **Reduce motion on** (`useReduceMotion`, `apps/web/theme.ts`): no falling leaves (none shown), the birds sit still (two perched birds, one pecking pose and one looking), the logo is already in its corner, the screens switch with no fade, and the form simply appears.
- **Screen readers:** the drawing is hidden from them (it's decoration). They read, in order: "Grove" (a heading), then "Sign in" (a button). On screen B (the fields keep their names for screen readers even though the words are hints inside the boxes): "Email" (text field), "Password" (text field), "Show password" (button), "Sign in" (button), "Forgot password?" (button), "Sign in with Google" (button), "Sign up?" (button).
- **Bigger text:** the carved words and the fields grow with the phone's text-size setting, up to 1.5 times; the form moves up to make room.
- **Battery and older phones:** at most 8 leaves and 4 birds; every animation uses the native driver; everything pauses when the screen isn't showing or the app is in the background.

### 11.13 What the code draws, piece by piece (lifelike)

> **History since 9 Dec 2026:** the drawings are pictures now (section 6.3, owner's decision). This section is kept for reference only.

Everything below is drawn in code (owner, 4 Dec 2026; section 6.3) in the pencil palette, with the light from the top left. Darker means more hatching lines crossing, not a flat grey. Sizes are on the 375 × 812 screen.

**The pencil stroke (used by everything).** Each line is a thin tapered path: it starts and ends a little lighter, its width varies between 0.6 and 1.4 points, and it bends very slightly so it never looks ruler-straight. A darker tone is drawn by adding more strokes, not by thickening one. A faint smudge (the same shape, blurred, at 10 to 20% strength) sits under the darkest areas. The paper grain is a fine noise pattern over the whole screen.

| Piece | What makes it lifelike |
| --- | --- |
| **The garden (far)** | Hedges drawn as masses of tiny leaf strokes, lighter towards the top; a half-fallen wooden trellis (slats with wood grain lines, two snapped); clay pots with curved rims, crack lines and shaded insides, each with a wilting orchid whose leaves droop over the edge; a stone path of irregular flat stones, moss in the gaps (stippled dots), getting smaller into the distance; tall grass as hundreds of thin curved blades. Everything light (Graphite 150 to 300), so it feels far away. |
| **The tree trunk** | Grows from wide roots up into a gnarled trunk that leans right and curves back left. The bark is long, broken vertical ridges with deep dark cracks between them, curving round the trunk so it looks round (more hatching on the right, the side away from the light). Strips of bark peel back, showing smoother wood underneath. Moss sits in the cracks low down. The hollow knot is an oval opening with a dark inside and a rim of folded bark. |
| **The branches** | Grown by a branching rule from the trunk: each branch splits into two or three thinner ones, getting thinner each time, bending a little towards the light. About half end in **bare, brittle twigs** (thin, sharp, a few broken short); one big branch has **snapped** and hangs down, with splintered wood at the break. |
| **The leaves on the tree** | Clusters of simple oval leaves at the ends of the living branches, each with a midrib line, some curled or torn at the edge, some darker (overlapping). Fewer leaves than a healthy tree. |
| **The orchid blossoms** | Sprays hanging from the living branches: each flower has the orchid shape (three outer petals, two side petals, and the lip in the middle), drooping on thin curved stems; a few petals already fallen on the roots below. **In soft, faded coloured pencil** (owner: colour on the flowers), such as dusty pink and pale violet, with grey pencil shading over the colour. |
| **The roots** | Five to seven huge roots, each a long tapering shape that leaves the trunk, arches above the ground, and dives back in. Bark lines follow each root's curve. The ground under each arch is darker (shadow). Smaller roots branch off and vanish into the soil. |
| **Weeds and vines on the roots** | Thistles (spiky leaves, a round spiky head), long grass blades bending over, a creeping vine that winds round two roots with small heart-shaped leaves, and ivy on the back of the trunk (screen B). Grey pencil. |
| **The small flowers on the roots** | A few small orchid blooms, as on the tree, and clusters of tiny wildflowers (five round petals and a dotted centre) growing through cracks between the roots, in **soft coloured pencil** (dusty pink, pale violet, soft yellow), shaded with grey. |
| **The ground** | Darker soil below the root line, shaded with short sideways hatching; small pebbles; fallen leaves lying flat. |
| **The falling leaves** | The same leaf shape as on the tree, in 4 variations. **Lifelike fall:** as a leaf falls, it tumbles: its width squeezes and widens as it turns over (it looks like it's flipping in the air), it swings side to side in slow arcs, slows a little at the end of each swing, and now and then a soft gust pushes several leaves a little to the right together. It lands flat and lies still before fading. |
| **The birds** | Small songbirds about 22 points long, built like real ones: a round body; a smaller round head with a short pointed beak and a dark round eye with a tiny white highlight; folded wings with layered feathers (short rows of curved strokes); a tail of fanned feathers; thin legs and toes gripping the branch. Breast lighter, back and wings darker, a faint streaked pattern on the breast. All one kind. |
| **The boxes and buttons** | The hand-drawn boxes in section 11.7. |

**Lifelike movement** (each one also stops under reduce motion, section 11.12):
- **Pecking:** the bird leans forward from its legs, the head goes down quickly and comes back up, two or three times, then a pause, sometimes a small shake of the head.
- **Looking around:** quick, small head turns (birds move their heads in little jerks, not smooth turns), now and then a tail flick and a blink. While perched, the body rises and falls very slightly (breathing, about 1% bigger and smaller).
- **Hopping:** sometimes a bird hops along its branch to a nearby spot (a quick crouch, a short jump in an arc, a landing with a small wing flick).
- **Flying away:** a quick crouch, a push off the branch, fast wing beats while it climbs, then wing beats in bursts with short glides between, curving up and to the right until it's off the screen. **Arriving** is the reverse: it glides in, slows with spread wings and fanned tail, and lands with a small bounce of the branch tip.
- **The branch it lands on** dips slightly and settles back (only that twig).
- **The tree itself:** the thinnest twig tips sway very slightly, about 1 degree, very slowly. The trunk and roots never move. (A proposal for the owner to judge on the preview.)

**The back view (screen B)** uses the same drawing code from behind: the trunk's back, with a long split in the bark and ivy climbing it; the roots spreading away into the ground; the far side of the garden; the same birds and leaves.

**Approval:** the owner sees a **still preview of each screen** (the code's drawing, nothing moving) before any animation is built, and approves it or asks for changes. Each change to the drawing is a change to the code's rules or seed, so it can be redone exactly.

### 11.14 How to build it (the pieces)

- `apps/web/screens/WelcomeScreen.tsx` (screen A) and `apps/web/screens/SignInScreen.tsx` (screen B), shown by `AccountGate` in `apps/web/App.tsx` while nobody is signed in.
- `apps/web/components/welcome/`: `GardenScene` (the layers, in order, sized as in 11.3), `FallingLeaves`, `Birds`, `CarvedText`, `PencilBox` (buttons and fields), `palette.ts`, and `draw/` (the drawing code: the pencil stroke, hatching, the tree's branching rule, the roots, plants, flowers, leaves and birds, with a fixed seed; section 11.13).
- Animations with React Native's `Animated` and the native driver; a timer schedules leaves and birds; everything stops when the screen loses focus or the app goes to the background, and follows reduce motion (11.12).
- Sign-up, the 6-digit code step, the password reset and Google's first-time details use the same look (section 11.15).
- Build order: (0) one carved word on the owner's iPhone (section 11.8, step 5) and one drawn test branch, to check the drawing code works and is fast on a phone; (1) a **still** preview of both screens, drawn by the code, for the owner's OK; (2) the logo's entrance and the A-to-B fade; (3) leaves and birds; (4) the forms: sign-in, then sign-up, the code step, the password reset and Google's first-time details (section 11.15), with the server routes for the reset and Google; (5) calm mode, accessibility and laptop widths; tests and checks after each (build guide section 1.1).

### 11.15 Sign-up, the code step, the password reset and Google's first-time details: the same look (owner, 4 Dec 2026)

**The owner: "Same look now".** Every page a signed-out person can reach gets the pencil-and-wood look in this item: sign-up, the 6-digit code step, the password reset, and the details Google sign-in asks for the first time. They all sit on **screen B's background** (the back view of the tree, the birds and the falling leaves keep going), and each form **rises from the shadows** the same way (section 11.9).

**Moving between these pages:** the current form sinks back into the shadows (0.6 s, fading and moving 24 points down), then the next one rises (1.0 s). The background never changes or restarts. The phone's back gesture goes back one page the same way.

**Wording:** today's words in `apps/web/screens/AccountScreen.tsx` are kept exactly. Words marked **(draft)** are new; the owner approves them on the preview (build guide: never write wording yourself without the owner). **Approved by the owner on 9 Dec 2026** ("yes approved", "password reset yes", "google yes").

**Where these forms sit:** they're taller than the sign-in form, so they start higher, with the top of the form at about **35%** of the screen's height, and they scroll if they don't fit (the background stays still while the form scrolls). The same widths as section 11.7: 86% of the screen, at most 360 points, centred.

#### Sign-up ("Sign up?")

| Order | Element | Wording (today's unless marked) | Look |
| --- | --- | --- | --- |
| 1 | Heading | "Create your account" | Carved, 26 points |
| 2 | One line under it | "Keep your progress photos privately on your account across phones." | Plain Graphite 700 text, 15 points (a sentence is easier to read plain than carved) |
| 3 | Email | Label "Email"; hint "you@example.com" | Small carved label above a pencil box, 48 points tall (sign-up has room for labels, so they stay above the boxes as today) |
| 4 | Password | Label "Password"; hint "At least 8 characters"; "Show" / "Hide" | As above |
| 5 | Name or nickname | Label "Name or nickname"; hint "What should Fola call you?" | As above |
| 6 | Date of birth | Label "Date of birth"; the Day, Month and Year boxes | The existing date boxes (`apps/web/components/DatePicker.tsx`, a protected file) drawn as pencil boxes. Add a look option to the component only, without changing how it works (allowed, because the owner asked for this look). |
| 7 | The age note | "Accounts require age 13 or over. Progress photos require age 18 or over." | Plain Graphite 500 text, 13 points |
| 8 | Guardian consent (only for ages 13 to 17, as today) | Heading "Parent or guardian consent (ages 13–17)"; the tick "Tap if parent or guardian consents to sync", which becomes "✓ Guardian consents to cloud sync" when ticked; hints "Guardian's full name" and "Guardian's email" | Carved heading; a hand-drawn pencil tick box (an empty pencil square, which gets a pencil tick when tapped); two pencil boxes. It still starts unticked and empty (decided 4 Dec 2026: no prefilled or pre-ticked boxes). |
| 9 | Button | "Create account" | Pencil button, full width, 48 points, carved words; pencil dots while it works |
| 10 | Back to sign in | **"Sign in?" (draft)**, bottom right corner, the last thing on the page | Mirrors "Sign up?" on the sign-in page: small, carved, faint underline |

**Built 10 Dec 2026 (step 4b; `components/welcome/SignUpForm.tsx`):** as in the table, with these differences for the owner's OK:
- **A pale paper mist behind the form** (`PaperMist.tsx`), fading in just above the heading, and the carved words in the dark tone: on the bare picture the plain sentence and notes couldn't be read. The tree's top and the birds still show; the scene shows faintly through the mist. **Kept by the owner on 10 Dec 2026** ("keep the paper mist"); the code step and the password reset use it too.
- The heading is centred on the screen: at 26 points it's 9 points wider than the form.
- Today's "Enter 6-digit verification code" link (after an error) shows only when the email already has an account.
- **New password rule (owner, 10 Dec 2026):** at least 8 characters, with at least one letter, one number and one symbol (like - . |), and **no maximum length**. Error: **"Password must be at least 8 characters, with a letter, a number and a symbol (like - . |)." (draft)**; a note under the password box: **"Use 8 or more characters, with a letter, a number and a symbol (like - . |)." (draft)**. Signing in doesn't check the rule, so older passwords still work. The password reset (step 4d) uses the same rule.
- Until step 4c, "Create account" opens today's code step.

#### The 6-digit code step (after sign-up, or when an unverified account signs in)

| Order | Element | Wording (today's unless marked) | Look |
| --- | --- | --- | --- |
| 1 | Heading | "Verify your email" | Carved, 26 points |
| 2 | Line | "Enter the 6-digit code to finish setting up your account." | Plain text |
| 3 | Where it went | "Sent to" and the email | Plain Graphite 500, 13 points |
| 4 | The code | **Six separate pencil boxes, one digit each (draft design;** today it's one box with the hint "000000"). Typing fills them left to right; pasting a code fills all six. | Each box 44 × 52 points, the digit plain, 24 points |
| 5 | Button | "Verify email" | Pencil button, carved |
| 6 | Small links | "Resend code" and "Use a different email" | Small carved links, side by side under the button |
| — | Test code (development only, as today) | Today's "Local test code:" note | Plain note; never shown in the real app |

**Built 10 Dec 2026 (step 4c; `components/welcome/CodeForm.tsx`, `CodeBoxes.tsx`):** as in the table, on the paper mist like sign-up, with these additions:
- Today's news line ("We sent a 6-digit verification code to ...", "Your email isn't verified yet. We sent a fresh 6-digit code to ...", "A fresh 6-digit code was sent to ...") and the test code are shown in pencil notes with an "i".
- Pasting a code with spaces or words around it still fills the six boxes; on an iPhone the keyboard can offer the code from an email.
- "Use a different email" goes back to sign-up as it was left (after sign-up), or opens sign-up (after an unverified sign-in).

#### The password reset ("Forgot password?"; section 5.1)

All of this wording is **draft**; the owner approves it.

| Step | Element | Wording (draft) | Look |
| --- | --- | --- | --- |
| 1 | Heading | "Reset your password" | Carved |
| 1 | Line | "We'll email you a 6-digit code." | Plain |
| 1 | Field | "Email" (hint) | Pencil box |
| 1 | Button | "Send code" | Pencil button, carved |
| 2 | Code | The six digit boxes, as in the code step, with "Sent to" and the email | As above |
| 2 | New password | "New password" (hint), at least 8 characters, with "Show" / "Hide" | Pencil box |
| 2 | Button | "Save new password" | Pencil button, carved |
| 2 | Small link | "Resend code" (today's wording) | Small carved link |
| 3 | After saving | Signed in straight away, into the app | The form sinks into the shadows, then the app opens |

The same message for every email (section 5.1): after "Send code", the page always moves to step 2, so nobody can tell whether an email has an account.

**Built 10 Dec 2026 (step 4d; `components/welcome/ResetForms.tsx`):** as in the table, on the paper mist, with: step 1's email box starts with the email typed on the sign-in page; step 2 keeps the heading "Reset your password", and has the password rule's note under "New password"; six digits move on to the password box. The reset email's words are new (draft): subject "123456 is your Grove password reset code"; "Someone asked to reset the password for your Grove account." and "If this wasn't you, you can ignore this email: your password stays the same."

#### Google's first-time details (section 5.2)

| Order | Element | Wording | Look |
| --- | --- | --- | --- |
| 1 | Heading | **"A few details first" (draft)** | Carved |
| 2 | Name or nickname, Date of birth, the age note and, for ages 13 to 17, guardian consent | Today's sign-up wording (rows 5 to 8 above) | As in sign-up |
| 3 | Button | **"Continue" (draft)** | Pencil button, carved |

The email comes from Google, so there's no email or password field.

**Not changed:** the signed-in account page inside the app (Me › Account: "Signed-in account", "Saved to your account:", "Sign out") keeps the app's normal look, because it's part of the app, not the welcome flow.
