# Grove

**A home workout app for Nigeria.** Grove asks a few questions, builds a weekly workout plan that fits your body, your home and your time, and then changes that plan as your days change. You need no gym. Most moves need nothing at all; some use a chair, a wall or a backpack.

It runs on the phone and in the browser.

![Four screens of Grove: today's workout, the warm-up with a timer and the parrot, the tree that grows with every workout, and the library of moves](docs/pictures/grove-screens.jpg)

> **Status: in development.** Grove isn't in the app stores yet. It gives general fitness guidance and isn't medical advice. Some safety questions still wait for a doctor, a dietitian and other professionals.

## What makes it different

- **Safety comes first.** The health questions decide which moves you can get at all. A sore knee, a pregnancy, being 65 or older, no floor exercises, a small room or neighbours downstairs: each one changes the plan.
- **It fits real life.** Short on time, tired, somewhere else today? The workout changes and you keep your streak going.
- **It grows with you.** Every week the app looks back and makes the next week a little harder, the same or easier.
- **It's made for Nigerian homes:** small spaces, no equipment, and workouts that can stay quiet.

## What's in the app

### Your own plan

- A guided sign-up, led by **Ayo**, an African grey parrot who also gives tips during the workout.
- 2 to 5 days a week, 10 to 45 minutes a session, at a **Gentle**, **Moderate** or **Challenging** level.
- Six goals: feel healthier, build strength, shape an area, improve stamina, lose body fat or loosen up.
- The plan trains each muscle group on at least two days a week. If your answers make that impossible, the app says so.

### Kinds of workouts

| Style | What it is |
| --- | --- |
| **Normal workout** | Strength, cardio, balance and stretching |
| **Calisthenics** | Bodyweight strength and skills |
| **Walking workouts** | Easy and brisk steps, with a short strength part twice a week |
| **Yoga-style stretch** | Poses in rounds, balance and calm breathing |
| **Pilates** | Slow, controlled work for the middle, hips and back |
| **Ballet-inspired** and **Dance cardio** | Coming later |

You can change the style at any time and keep your level and progress.

### Every day

- **A quick check-in** before the workout: how you slept, your energy, and whether something hurts. The session changes to match, or the app tells you to rest.
- **A guided workout:** warm-up, sets, timers with an alarm, a rest with a breathing circle, and a cool-down. Rain, waves or forest sounds if you like. Moves can show a short animation.
- **Something hurts** is always one tap away.
- **Make today work:** a shorter session, a swapped move, another day, another place, two halves, or a bit extra when you feel strong.
- **A daily walk or jog,** if you feel like it: 3, 10, 20 or 30 minutes. The phone measures the distance.

### Progress and motivation

- **Your tree** grows from a sapling with every workout and is fully grown when the week's plan is done. On Monday a new one starts.
- Streaks, points, a history and a weekly review.
- **Progress photos** every three weeks, for you only.
- **A weekly leaderboard,** for adults who choose to join. Others see a nickname, not your health answers.
- **A community,** for adults who choose to join, with rules, reports and moderators.
- An animated 3D avatar.

### Library

- 138 moves with steps, breathing, common mistakes and an easier version.
- 25 short lessons with quizzes, and about 200 daily tips. They appear in the app after they've been checked and published.
- Extra workouts for the core, glutes, legs, arms or upper body.
- **A food scanner:** scan a barcode to see what's in a product, with data from [Open Food Facts](https://world.openfoodfacts.org).

## Safety and privacy

- **For ages 13 and up.** Teenagers need a guardian's agreement before their data is stored online. The leaderboard and the community are for adults only.
- Warning signs in the health check stop the plan and tell people to see a doctor first.
- From 65, plans have no jumping and no floor exercises, and include balance work.
- During pregnancy, plans leave out moves such as lying on the back after the first months.
- Health answers are never shown to other members.
- You can download your data or delete your account inside the app.

## The admin site

Grove has its own website for staff, with roles, permissions and a log of what was changed. Staff use it to:

- write, check and publish moves, animations, workout styles, lessons and tips;
- see totals about how people train;
- handle feedback, safety alerts, reports and requests;
- send announcements and watch the health of the system.

## How it's built

| Part | Made with | Folder |
| --- | --- | --- |
| App (iPhone, Android, web) | Expo, React Native, TypeScript | `apps/web` |
| Admin site | React, Vite, TypeScript | `apps/admin` |
| Server | Python, FastAPI, SQLite | `apps/api` |
| Plan engine | Python rules and 120 ready-made plans | `Plan templates` |
| Daily and weekly decisions | Python rules, with a copy on the phone for when it's offline | `Decision Model` |
| Moves with their safety tags | JSON | `Exercise library` |
| Lessons, tips and how-to texts | JSON | `Written content` |

The plan engine doesn't use AI to choose workouts. It follows written rules, so the same answers always give the same plan, and each rule can be read and tested. More than a thousand automated tests check the app, the server and the plans.

## Try it on your own computer

You need Linux or macOS, Python 3.14 (3.13 works too) and Node.js.

```bash
./start-workout-app.sh
```

It installs what's missing, starts the server and the app, and opens `http://localhost:8081`. Press Ctrl+C to stop.

## What comes next

1. The ballet-inspired workouts, then dance cardio.
2. Answers from the professionals who check the content.
3. A hosted server, real builds for iPhone and Android, and the legal review before launch.
