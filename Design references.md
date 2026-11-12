# Design References

Workout App 1.0 · gathered 7 Nov 2026 · where to look for inspiration, the guidelines to follow, and what they change in our wireframes

Three findings matter most:

1. **Our onboarding is long by app standards.** A study of 24 health and fitness apps found 4 to 6 question screens is the norm. We have 6 screens, but about 25 questions, most of them for safety. Keep them, but make the length feel lighter.
2. **The workout screen is missing a rest state.** Rest-timer guidance asks for a visible countdown with -15 s and +15 s, Skip rest, and what's next.
3. **Apple advises against an in-app dark-mode switch.** Apps should follow the phone's setting. That conflicts with our Appearance setting, so it needs a decision (section 4, change 4).

We use these to learn patterns, not to copy any app's look.

## 1. Where to look for inspiration

| Source | What it is | Use it for |
| --- | --- | --- |
| [Screensdesign showcase](https://screensdesign.com/showcase/lazyfit-home-workout-planner) | Screen recordings of real apps, including home-workout apps such as [LazyFit](https://screensdesign.com/showcase/lazyfit-home-workout-planner), [FitMe](https://screensdesign.com/showcase/fitme-lazy-workout-at-home), [30 Day Fitness](https://screensdesign.com/showcase/30-day-fitness-home-workout) and [WalkFit](https://screensdesign.com/showcase/walking-weight-loss-walkfit) | How others pace a long onboarding quiz and reveal the plan |
| [Mobbin](https://mobbin.com/blog/mobbin-vs-page-flows) | A large library of real app screens and flows, searchable by screen type; free sign-up, full access paid | Finding many examples of one screen (onboarding, timers, profiles) |
| [Page Flows](https://mobbin.com/blog/mobbin-vs-page-flows) | Recorded journeys through real apps; paid | Seeing a whole flow move, not just still screens |
| Dribbble and Behance (search "home workout app") | Designers' concept work; free | Visual style ideas for the look-and-feel stage (concepts, not tested products) |
| [Lazyweb design research](https://design.lazyweb.com/blog/how-many-quiz-questions-health-fitness-apps.md) | Short benchmark studies of app onboarding | Checking our choices against what's normal |

## 2. Guidelines to follow

| Guideline | What it says that matters for us |
| --- | --- |
| [Apple: Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) | Follow the phone's setting (including automatic switching). Avoid an app-only appearance setting: it means two settings to manage, and people may think the app is broken. Use a separate dark colour set, not inverted colours. Contrast at least 4.5:1, aiming for 7:1 for small text. Soften large white areas in images so they don't glow. Check that icons and dark parts of illustrations stay visible. |
| [Google Material: dark theme codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme) and [Theme Builder](https://m3.material.io/theme-builder) | A tool that makes matching light and dark colour sets from one brand colour. A good starting point for the look-and-feel stage. |
| [web.dev: Patterns for promoting PWA installation](https://web.dev/articles/promote-install) | Offer "Add to home screen" after a meaningful step, not on first load. If someone dismisses it, don't ask again until something changes. A menu entry is a good permanent home for it on laptops. |
| [web.dev: Permission UX](https://web.dev/articles/push-notifications-permissions-ux) | Never ask for notification permission on arrival. Show your own explanation first, and trigger the phone's prompt only when they tap yes (once blocked, you can't ask again). Tell people how to turn notifications off. |
| [WCAG 2.2: contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Text at least 4.5:1 against its background; large text and controls at least 3:1. Applies to both light and dark. |

## 3. Research and examples

| Source | Finding |
| --- | --- |
| [Lazyweb: quiz questions in health and fitness apps](https://design.lazyweb.com/blog/how-many-quiz-questions-health-fitness-apps.md) (July 2026) | 24 apps: an average of 6.2 question screens, median 4.5, maximum 21. "Around 4 to 6 questions is the norm." The counts come from screen captures, so they're approximate. |
| [Screensdesign: rest-timer controls](https://screensdesign.com/articles/workout-app-rest-timer-controls-ux/) | Label the adjust buttons with amounts (-15 s, +15 s) on either side of Skip rest. Keep Pause, Skip rest and Finish workout clearly separate. Show the next exercise, set number and reps under the countdown. Rest can start automatically after a set, but visibly and without a pop-up. The timer must keep counting if the phone locks or the app goes to the background. |
| [Medium: optimising a fitness app's onboarding](https://medium.com/@charan.jayanthi/optimising-the-user-onboarding-flow-of-a-health-and-fitness-app-an-attempt-to-minimise-drop-offs-814dcbdc4e82) | Split long questionnaires into small chunks, and explain fitness words people may not know. (From the search summary; not read in full.) |

## 4. What this changes in our wireframes (all five accepted on 7 Nov 2026, with the in-app Light/Dark setting kept)

1. **Workout screen: add the rest state.** After "Done", rest starts on its own: a large countdown, -15 s and +15 s on either side of Skip rest, and "Next: Sit to stand, set 2 of 2, 10 reps" underneath. Pause, Skip rest and End workout stay clearly separate. Build note: the countdown must survive the phone locking.
2. **Onboarding: make 25 questions feel lighter.**
    - A one-line "Why we ask" on the health check and starting-point screens, so the safety questions feel worth answering.
    - Answers saved as they go, so people can stop and pick up later.
    - A short "Building your plan" moment before the plan appears, so it feels made for them.
3. **Reminders: tidy the asks.**
    - Add "You can turn reminders off any time in Me > Reminders".
    - If someone taps "Not now", don't ask again; the option stays in Me > Reminders.
    - On laptops, an "Install app" entry in the side menu.
4. **Dark mode: a decision.** Apple advises following the phone's setting with no in-app switch. My recommendation is to keep **Match my phone** as the default, plus the Light and Dark choices tucked in settings, because this is a web app. Laptops and many older Android phones in Nigeria have no system dark mode, so an in-app choice is the only way those users get one. If you'd rather follow Apple strictly, we drop the switch and dark mode simply follows the device.
5. **Look and feel, for later:** a separate dark colour set (not inverted), contrast checked in both modes, and illustrations that work on dark backgrounds.

## Sources

All links are in the tables above. The Apple, Lazyweb and rest-timer pages were read in full. The web.dev, Material and Medium points come from search summaries of those pages.
