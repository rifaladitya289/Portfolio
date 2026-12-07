# QA and release notes

- Hosting: GitHub Pages.
- Main entry: `index.html`.
- Detail pages: `pages/`.
- Active scripts and styles: `src/`.
- Media and screenshots: `assets/`.
- Do not delete existing media until usage is verified.

## Portfolio quality audit

### Static checks and code-level corrections
- Navigation targets and collection links must point to existing sections or detail pages.
- Main-page action sounds must not be suppressed merely because the action is an in-page anchor; navbar navigation remains silent.
- Motion reveals must fail open when `IntersectionObserver` is unavailable.
- Respect `prefers-reduced-motion` for reveal, hover, marquee, and detail-page effects. The decorative background video is disabled on compact screens, reduced-motion devices, and browsers requesting data savings; the poster remains as fallback.
- Contact form wording must not imply a message was sent. The current form validates and previews readiness only; it has no email delivery integration. Name, email, and message lengths are capped.
- Notes are browser-local only. They are not sent to the site owner, public comments, or synchronized between visitors or devices. The UI warns visitors not to enter sensitive information.
- Local note names and messages are rendered with DOM textContent (not innerHTML), image uploads are type/size checked and resized, and storage failures are reported instead of silently clearing the form.
- Keep the collection placeholders honest; do not present future slots as completed work.

### Manual release checklist
Run these checks on the deployed GitHub Pages site after the branch is reviewed and merged:

1. Open the intro on a fresh browser session, skip it by tapping anywhere, and confirm the brand docks without jumping.
2. Reload in the same session and confirm the intro does not replay unexpectedly.
3. Test Home, About, Portfolio, and Contact navigation with touch, mouse, keyboard, and direct hash URLs.
4. Test the primary Home and About calls to action, collection tabs, folder previews, and detail-page links.
5. Drag the collection rail horizontally; confirm the document itself remains vertically scrollable.
6. Check the portrait reveal with mouse and touch.
7. Confirm intentional action sounds work after a user gesture, while hover and navbar movement stay silent.
8. Submit the contact form empty, with invalid email, and with complete values; confirm it never claims a message was sent.
9. Save a local note with and without an image; test an oversized/non-image file and a storage failure if possible.
10. Check the project and design detail pages at narrow phone, tablet, laptop, and desktop widths.
11. Enable reduced motion and confirm nonessential motion is removed.
12. Inspect browser console, network requests, media loading, and keyboard focus states.

A code review cannot guarantee zero bugs or replace real-device/browser testing. Record any remaining manual-test failures before merging to `main`.
