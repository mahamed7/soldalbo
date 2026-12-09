# Demo video: what we discussed and agreed

Notes from the session that made the client demo video (6 December 2026).

## The brief

A short video (about 1–2 minutes) the team can show the client. It walks through the two clickable Figma prototypes, which tell one story: order **SD-261206-0042**. Amina Yusuf orders 2× Bariis iskukaris + 1× Fresh mango juice for delivery to Sheikh Osman, pays with ZAAD, total **$12.50**.

## What we agreed

- **Keep it cheap.** No paid Figma AI tools (`generate_image` and similar); the Figma credits are nearly used up.
- **Method: exported screens stitched into a video**, not a screen recording.
  - Figma's `export_video` only renders keyframe animations, not prototypes, so it couldn't be used.
  - Recording the prototype in a browser needs a Figma sign-in and screen-recording software.
  - Exporting each frame as a PNG (free) and joining them with ffmpeg gives a clean, repeatable result.
- **Use the real Figma frames.** When some admin screens were missing, the choice was the design that best matches the rest. The real frames were exported once the Figma limit reset, so every screen in the video is the actual design. Nothing was redrawn.
- **Style:** 1920×1080, SoDalbo orange on a warm light background, each phone screen beside a caption, a "Step X of Y" counter and a progress bar. About 3 s per screen with 0.5 s crossfades.
- **GitHub stays with the project owner.** Nothing in this folder was committed or pushed.

## The result

[sodalbo-demo.mp4](sodalbo-demo.mp4): 66.8 s, 1920×1080, 30 fps, H.264, about 3.8 MB. Checked: it decodes end to end with no errors.

| Part | Screens, in order |
|---|---|
| Intro card | SoDalbo, restaurant ordering for Somaliland |
| Part 1: Customer app (9 steps) | C1 Welcome → C2 Login → C5 Home → C7 Barwaaqo Kitchen → C8 Bariis iskukaris → C9 Cart → C10 Checkout → C11 Order placed → C12 Tracking |
| Part 2: Admin app (12 steps) | A1 Sign in → A2 Dashboard → A3 Orders → A4 New order → Choose ready time (sheet) → A4b Accepted → A4c Preparing → A4d Out for delivery → A9 Payment details → A9b Confirm payment → A4e Paid → A4f Completed |
| Closing card | Thank you |

Screen PNGs (360×800, 1x exports) are in `screens/customer/` (9 files) and `screens/admin/` (12 files), numbered in flow order.

## Rebuilding the video

When the designs change (for example when real food photos replace the placeholders), re-export the same frames from Figma into the two `screens/` folders with the same file names, then run:

```
python -m pip install pillow imageio-ffmpeg
python design/make-demo-video.py
```

[make-demo-video.py](make-demo-video.py) holds the captions and step order. `imageio-ffmpeg` ships its own ffmpeg, so nothing else needs installing. The script also accepts Figma's default export names (for example `A2 Dashboard.png`) in `screens/admin/` and renames them.

## Things to know

- **Figma Starter plan limits.** The file can have at most 3 pages. The Figma MCP connection also has a tool-call rate limit: it stopped after about 10 screenshot exports in a row and worked again after a short wait. Export in small batches.
- **Food photos are still placeholders** (labelled orange boxes), so they show up in the video too. Rebuild the video once real, licensed photos are in.
- **Leftover image frame:** an earlier `generate_image` call was interrupted. No stray image frame was seen at the top level of pages 02 and 03; page 01 was not checked.
