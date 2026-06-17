# shot CV — Implementation Plan

## Context
Build a viral, shareable "face personality CV" web app. Users upload/take a selfie → a vision LLM analyzes facial features through the lens of nhân tướng học → produces a funny Gen Z personality archetype with strengths/weaknesses radar chart where the user's face is geometrically warped onto the radar polygon. Results are persisted and shareable via Supabase.

---

## Architecture Overview

```
Camera/Upload → Vision LLM (Claude claude-sonnet-4-6) → nhân tướng học MD prompt
                                    ↓
                           Archetype + Scores JSON
                                    ↓
              ┌─────────────────────┴────────────────────────┐
         Radar Chart (SVG/Canvas)              CV Card (theme, typography)
         Face warped onto polygon              Archetype title + bio
              └─────────────────────┬────────────────────────┘
                                    ↓
                         Supabase → Shareable Link
```

---

## Phase 1: nhân tướng học Knowledge Base

**Task:** Create `/src/data/nhan-tuong-hoc.md` as a structured prompt-engineering document.

Structure:
```
## Facial Feature Analysis System

### Eyes
- Shape (round/almond/hooded/monolid)
- Distance (close-set/wide-set)
- Size (large/small)
→ Personality mappings per combination

### Eyebrows
- Thickness (thin/medium/thick/bushy)
- Arch (flat/curved/arched/angular)
→ Personality mappings

### Nose
- Bridge (high/low/wide/narrow)
- Tip (upturned/downturned/bulbous/refined)
→ Personality mappings

### Jawline
- Shape (square/round/oval/heart/angular)
→ Personality mappings

### Face Shape
- Overall (round/oval/square/heart/diamond/oblong)
→ Dominant personality type

### Archetypes (output categories)
Each maps to: title, bio, strengths[], weaknesses[], color scheme, font
- The Office NPC
- Main Character
- The Keyboard Warrior  
- The Toxic Teammate
- The Cucumber
- The Sigma
- The Chronically Online
- The Unhinged Bestie
- NPC Sidequest
- The Underdog Arc
```

---

## Phase 2: Core App Structure

### Pages / Screens
1. **Landing** (`/`) — Hero with CTA "Get Your Face Read"
2. **Camera** (`/scan`) — Webcam capture or file upload
3. **Processing** (`/processing`) — Animated loading state
4. **Results** (`/results/:id`) — The CV card (shareable)

### Components
- `CameraCapture.tsx` — webcam + file upload, captures base64 image
- `RadarFaceChart.tsx` — SVG radar + face warp engine
- `CVCard.tsx` — full result card (archetype, bio, radar, theme)
- `ShareButton.tsx` — copy link / native share API
- `ArchetypeTheme.tsx` — applies dynamic color/font per archetype

---

## Phase 3: Vision LLM Integration

**Model:** Claude claude-sonnet-4-6 (vision capable, already in env context)  
**Prompt strategy:** Pass base64 image + nhân tướng học MD as system context.

**API call (server-side or edge function via Supabase):**
```
POST /api/analyze
body: { imageBase64: string }
→ returns: {
    archetype: string,
    title: string,  // e.g. "The Office NPC"
    bio: string,    // 2-3 sentences, gen Z sarcasm
    scores: {
      charisma: number,     // 0-100
      socialBattery: number,
      mainCharacterEnergy: number,
      toxicityLevel: number,
      npcVibes: number,
      sigmaGrindset: number
    },
    faceLandmarks: {       // approx percentages for warp
      eyeWidth: number,
      noseWidth: number,
      jawWidth: number,
      foreheadWidth: number,
      faceLength: number,
      cheekboneWidth: number
    },
    palette: { primary, secondary, accent, bg, text },
    fontPair: { display: string, body: string }
  }
```

---

## Phase 4: Radar Face Warp Engine

**Technique:** HTML5 Canvas + SVG hybrid
1. Draw standard hexagonal radar chart (6 axes = 6 score dimensions)
2. Plot score polygon
3. Clip the user's face image to the score polygon using `canvas.clip()`
4. Apply a perspective/mesh warp to stretch the face along the polygon's geometry
5. Overlay the radar grid lines and axis labels on top

**Key implementation:**
```tsx
// RadarFaceChart.tsx
// 1. Canvas layer: warped face clipped to radar polygon
// 2. SVG layer: grid, labels, axis lines (on top)
// The face image is transformed using ctx.setTransform() per polygon segment
```

---

## Phase 5: Supabase Integration

Tables:
```sql
faces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  image_url TEXT,           -- stored in Supabase Storage
  archetype TEXT,
  title TEXT,
  bio TEXT,
  scores JSONB,
  palette JSONB,
  font_pair JSONB,
  is_public BOOLEAN DEFAULT true
)
```

Flow:
1. Upload image to Supabase Storage → get public URL
2. Store analysis results in `faces` table
3. Result page loads from `faces` table by UUID
4. Share URL = `facecv.app/results/:uuid`

---

## Phase 6: Archetype Theming

Each archetype gets a locked visual identity applied to the CV card and result page:

| Archetype | Colors | Font Display | Font Body |
|---|---|---|---|
| The Office NPC | #E8E8E8 / #6B7280 | "Courier New" | "Arial" |
| Main Character | #FFD700 / #FF6B6B | "Playfair Display" | "Lato" |
| The Keyboard Warrior | #00FF41 / #0D0D0D | "Share Tech Mono" | "IBM Plex Mono" |
| The Cucumber | #A8E6CF / #FFEAA7 | "Nunito" | "Quicksand" |
| The Sigma | #1A1A2E / #E94560 | "Bebas Neue" | "Roboto" |
| The Toxic Teammate | #FF4500 / #FF8C00 | "Anton" | "Open Sans" |
| The Chronically Online | #7C3AED / #EC4899 | "Righteous" | "Nunito Sans" |
| The Unhinged Bestie | #FF69B4 / #FF1493 | "Pacifico" | "Varela Round" |
| NPC Sidequest | #708090 / #B0C4DE | "VT323" | "Source Code Pro" |
| The Underdog Arc | #4169E1 / #32CD32 | "Oswald" | "Merriweather" |

---

## Critical Files to Create/Modify

1. `src/app/App.tsx` — Router setup (React Router already installed)
2. `src/app/components/CameraCapture.tsx`
3. `src/app/components/RadarFaceChart.tsx` — Canvas + SVG face warp
4. `src/app/components/CVCard.tsx` — Full shareable card
5. `src/app/components/ShareButton.tsx`
6. `src/data/nhan-tuong-hoc.md` — Knowledge base
7. `src/lib/analyzeface.ts` — Claude API call wrapper
8. `src/lib/supabase.ts` — Supabase client
9. `src/styles/fonts.css` — Google Fonts for all archetype fonts

---

## Confirmed Decisions

1. **API:** Supabase Edge Function — Claude API key stays server-side, never exposed to browser.
2. **nhân tướng học MD:** Build a solid placeholder now at `src/data/nhan-tuong-hoc.md`; user will expand with Kimi swarm output later.
3. **Face warp:** Full mesh warp — face vertices distorted to match polygon points exactly, matching the reference image's chaotic stretched look.
4. **Landmark detection:** Claude Vision returns approximate facial proportions (eyeWidth, noseWidth, jawWidth, etc. as 0–1 ratios). These drive the warp. We map the 6 warp dimensions to the 6 radar axes. No separate landmark API needed for MVP.

---

---

## UPDATE — Iteration 2: Mesh Warp + Consistent Results

### Context
User provided reference images (POLA APEX ads). The current implementation uses 6 large affine-transformed triangles which looks flat/2D. Target is:
1. **Deterministic results** — same face → same archetype every time
2. **Background removal** — only face skin fills the polygon, not photo background
3. **Low-poly 3D mesh UV** — face looks like it's mapped onto a 3D faceted mesh with flat-shaded lighting per triangle (blocky, angular, not smooth)
4. **Relighting** — dramatic directional light (upper-left) creates the editorial 3D look from the reference

---

### Change 1 — Consistent Results (temperature only, no cache yet)
**File:** `supabase/functions/server/index.tsx`

- Drop Kimi temperature from `0.75` → `0.05` for near-deterministic output from the same image
- No client-side caching yet — evaluate consistency after this change first

---

### Change 2 — Clean Background Removal (WASM, no API key)
**Package:** `@imgly/background-removal` (browser-side ONNX Runtime, clean alpha mask, no external API)

**Flow:**
1. Install `@imgly/background-removal` via pnpm
2. In `CameraCapture.tsx` (or a new `preprocessFace.ts` util), after the user confirms their photo:
   - Call `removeBackground(blob)` from the package → returns a `Blob` with transparent PNG
   - Convert the result blob back to a base64 data URL
   - Pass this cleaned image forward to analysis + warp
3. Show a "Removing background..." status step in `ProcessingPage` / `ScanPage`
4. The warp in `RadarFaceChart` receives an already-transparent image — no further masking needed

**Why this package:** Runs entirely in-browser using ONNX segmentation model, supports face/portrait inputs, produces clean alpha-channel PNG output. No API key. Model weights are loaded once and cached.

---

### Change 3 — Low-Poly 3D Mesh UV Warp with 5 axes / 10 pull points
**File:** `src/app/components/RadarFaceChart.tsx` — full warp section rewrite

**Axis change:** 5 axes (pentagon) instead of 6 (hexagon)
- Update `AXES` array and `SCORE_LABELS` to 5 dimensions
- Update `src/lib/archetypes.ts` `AnalysisScores` interface to 5 fields
- Update server prompt in `supabase/functions/server/index.tsx` to request 5 scores
- Update simulation fallback in `analyzeface.ts` to 5 scores

**5 score axes:**
```
charisma, mainCharacterEnergy, toxicityLevel, sigmaGrindset, socialBattery
```
(drop `npcVibes` — least interesting visually; merge its concept into `sigmaGrindset`)

**10 warp control points (5 axes × 2 rings):**
- `RINGS = 2` outer rings that have score-driven distortion: inner ring (r=0.5) and outer ring (r=1.0)
- Inner ring vertex at axis `s`: `radius = maxR * 0.5 * lerp(0.6, 1.0, score_s)` — subtle pull
- Outer ring vertex at axis `s`: `radius = maxR * lerp(0.4, 1.0, score_s)` — strong pull
- This gives 5×2 = 10 control points that independently pull the face texture in/out per axis direction

**Mesh subdivision for "blocky" look:**
- `RINGS = 5` total rings for rendering (finer for lighting granularity)
- `SECTORS = 5` matching the 5 axes
- Each quad (r, s) → 2 triangles = 5×5×2 = 50 triangles
- Vertex radius interpolated between score-driven inner/outer anchor values using `smoothstep`

**UV source mapping:**
- Source face center: `(faceCx, faceCy) = (imgW/2, imgH * 0.40)` — slightly above center to prioritize face
- Source radius: `faceRadius = Math.min(imgW, imgH) * 0.46`
- Source vertex `(r, s)` = `polarToCart(faceCx, faceCy, (r/RINGS) * faceRadius, angles[s])`

**Flat-shaded 3D lighting per triangle:**
1. Assign pseudo-Z to each vertex: `Z = (1 - r/RINGS) * score_at_sector * 60` — face bulges from center
2. Compute triangle normal: `N = normalize(cross(v1-v0, v2-v0))` where v = `{x, y, Z}`
3. Key light: `L = normalize({x: -0.5, y: -0.7, z: 0.5})` — upper-left dramatic
4. Fill light: `F = normalize({x: 0.3, y: 0.2, z: 0.8})` — soft front fill
5. `diffuse = max(0, dot(N, L))`; `fill = max(0, dot(N, F)) * 0.3`; `ambient = 0.2`
6. `brightness = clamp(ambient + diffuse + fill, 0, 1)`
7. Draw face texture triangle, then overlay shadow triangle: `rgba(0,0,0, (1-brightness)*0.65)` — flat shading
8. For bright facets (`brightness > 0.7`): add `rgba(255,255,255, (brightness-0.7)*0.5)` highlight

**Mesh edge lines:**
```js
ctx.strokeStyle = `${primaryColor}55`
ctx.lineWidth = 0.6
// stroke each triangle edge after all fills — creates visible facet boundaries
```

---

### Files to modify
1. `supabase/functions/server/index.tsx` — temperature → 0.05, update score dimensions to 5
2. `src/lib/archetypes.ts` — `AnalysisScores` → 5 fields, update `SCORE_LABELS`, update all archetype default scores
3. `src/lib/analyzeface.ts` — update simulation to 5 scores
4. `src/app/components/RadarFaceChart.tsx` — full warp rewrite: 5-axis mesh + bg transparency + flat-shaded lighting
5. `src/app/components/CameraCapture.tsx` or new `src/lib/removeBackground.ts` — integrate `@imgly/background-removal`
6. `src/app/components/ScanPage.tsx` — add "Removing background..." processing step

### Unchanged
- All page components, CVCard, archetypes, theme, fonts
- `solveAffine()` helper — reused as-is

### Verification
- Upload `IMG_7804-small.png` twice → same archetype assigned
- Radar chart shows visible triangular facets with different shading per facet
- Face appears without photo background (only face skin visible inside polygon)
- Viewed from the preview: face looks like a 3D low-poly mesh, not a flat stretched photo

---

## UPDATE — Non-Face Upload: Roast Card

### Context
When MediaPipe finds no face (all control points default to 0.5,0.5), the current flow silently continues into Kimi analysis with bad data. Instead: detect the non-face, ask Kimi to classify what it is, and return a short sarcastic roast card that's still shareable but leaner — no radar, no stat bars, just the image + a brutal 3-line read on the person who uploaded it.

### Detection hook
**`src/lib/detectFace.ts`**: After `faceDetector.detect()`, check if any detection was found. Add a `faceDetected: boolean` field to `DetectFaceResult`:
```typescript
export interface DetectFaceResult {
  faceLandmarks: FaceLandmarks;
  croppedImageBase64: string;
  faceDetected: boolean;  // NEW
}
```
Return `faceDetected: false` (and full original image, default landmarks) when no face is found.

### Non-face analysis
**`src/lib/analyzeface.ts`**: Export a new `analyzeNonFace(imageBase64)` function. Calls `POST /make-server-0c8a876c/analyze-non-face` with the image. Returns:
```typescript
export interface NonFaceAnalysis {
  uploadType: string;        // "cat", "dog", "food", "keyboard", "meme", "landscape", etc.
  fakeTitle: string;         // "The Cat Parent", "The Keyboard Warrior (confirmed)", "The Coward"
  roastLines: string[];      // 3 short punchy lines
  imageBase64: string;       // the original upload
  isNonFace: true;           // discriminator flag
}
```

### Server endpoint
**`supabase/functions/server/index.tsx`**: Add `POST /make-server-0c8a876c/analyze-non-face`. Prompt to Kimi:
- Identify what's in the image (1-2 words: cat, dog, food, keyboard, meme, baby, group, landscape, art, etc.)
- Generate a fake personality title that roasts the person who uploaded this
- Write exactly 3 roast lines — short, sarcastic, deadpan. Roast the uploader, not the content.
- Keep the tone consistent with the main app: "The Cat Parent. We see you. Send us YOUR face or go touch grass."

Example outputs by type:
- cat → "The Cat Parent" / "We see you." / "Your cat didn't consent to this." / "Neither did we."
- dog → "The Dog Apologist" / "Cute redirect." / "Didn't work." / "Try again with your actual face."
- food → "The Food Photographer" / "Classic Main Character behavior." / "We're not rating your lunch." / "We rate faces. Ideally yours."
- keyboard → "The Keyboard Warrior (Confirmed)" / "You didn't need to show us." / "We already knew." / "Face. Now."
- meme → "Chronically Online (Self-report)" / "A meme. You uploaded a meme." / "This is somehow worse than nothing." / "impressive and also concerning."
- landscape → "The Escape Artist" / "Beautiful." / "Absolutely irrelevant." / "We need your face, not your hiking content."
- group photo → "The Hider" / "Pick one." / "You don't get to hide in the crowd." / "Come back when you're ready to commit."
- baby → "The Alibi" / "Not yours, or at least we hope not." / "Cute try." / "We're waiting."

### ScanPage flow change
**`src/app/components/ScanPage.tsx`**: In `runLandmarks()`, after detectFaceAndLandmarks returns, check `result.faceDetected`:
- If `false`: call `analyzeNonFace(workingImage)` → store as `nonFaceAnalysis` in sessionStorage → navigate to `/results/:id` with a flag
- If `true`: proceed as normal

### NonFaceCard component
**`src/app/components/NonFaceCard.tsx`** — NEW. Lean shareable card:
- Large uploaded image (displayed as-is, full width)
- `fakeTitle` in large Piazzolla serif, same editorial style
- 3 roast lines, deadpan, no explanation
- A separator line
- Single CTA: "Try again with your face →" → links back to /scan
- Share button (same as main card)
- No radar chart, no stat bars, no detected features section

### ResultsPage update
**`src/app/components/ResultsPage.tsx`**: Check for `isNonFace: true` on the loaded analysis → render `<NonFaceCard>` instead of `<CVCard>`.

### Storage
Store in the same KV pattern: `face:analysis:{id}` with `isNonFace: true` flag. `loadResult()` in `supabase.ts` already returns the raw analysis — ResultsPage just checks the flag.

### Files to modify/create
1. `src/lib/detectFace.ts` — add `faceDetected` to return type
2. `src/lib/analyzeface.ts` — add `analyzeNonFace()` + `NonFaceAnalysis` interface
3. `supabase/functions/server/index.tsx` — add `/analyze-non-face` route
4. `src/app/components/ScanPage.tsx` — branch on `faceDetected: false`
5. `src/app/components/NonFaceCard.tsx` — NEW lean roast card
6. `src/app/components/ResultsPage.tsx` — render NonFaceCard when `isNonFace`

### Verification
- Upload a cat photo → get roast card, not an error
- Upload keyboard → see "The Keyboard Warrior (Confirmed)"
- Roast card is shareable via same /results/:uuid URL
- "Try again" CTA goes back to /scan
- Real face upload still works as before

---

## UPDATE — Iteration 4: Low-Poly Solid-Edge Mesh Look (POLA APEX reference)

### Context
User provided reference image (POLA APEX ads) showing faces mapped onto radar polygons with large, clearly visible triangular facets — like texture wrapped onto a 3D low-poly mesh. Edges between facets look solid and geometric. Current implementation has 110 triangles (too many, too fine) with weak shading contrast (max shadow 72%) and thin edge lines (0.6px). All changes are confined to `src/app/components/RadarFaceChart.tsx`.

---

### What makes the reference look work

The reference has three visual properties that our current render lacks:

1. **Large facets** — ~20–30 visible triangles instead of 110. You can see actual facial content (eye, nose, cheek) within each single triangle.
2. **Hard shading discontinuities** — adjacent triangles have clearly different brightness because the 3D dome Z-profile is steep. The normal difference between neighbours is large enough to produce visible edge "creases".
3. **Solid edge lines** — the wireframe drawn on top is thick and opaque enough to look like geometry seams, not decoration.

---

### Change 1 — Fewer, larger triangles

**`RENDER_RINGS: 5 → 3`**

- Current: 5 rings × 10 sectors × 2 triangles + 10 center = **110 triangles**
- New: 3 rings × 10 sectors × 2 + 10 center = **70 triangles**

With 3 rings each triangle covers ~33% of the radial distance instead of 20%. Combined with 10 sectors, each facet is visually large enough to show a distinct face region. This alone is the most impactful single change.

---

### Change 2 — Steeper Z dome → stronger normals → harder edge creases

**Z formula: `(1 - ringNorm) * score * 55` → `(1 - ringNorm)² * score * 140`**

- Squared falloff makes the dome steep near the center and nearly flat at the outer edge
- Z range increases from ~0–55 to ~0–140
- Adjacent triangles share an edge but have significantly different Z levels → cross-product normals diverge more → diffuse dot-product difference between neighbours is larger → shading discontinuity at each edge becomes visible as a hard crease

The dome shape also makes the center appear to protrude like a convex face surface, matching the 3D effect in the reference.

---

### Change 3 — Stronger flat shading

**Shadow:** `(1 - brightness) * 0.72` → `(1 - brightness) * 0.88`  
**Highlight threshold:** `brightness > 0.65` → `brightness > 0.52`  
**Highlight multiplier:** `* 0.55` → `* 0.75`

Shadow max alpha goes from 0.72 → 0.88 (darker shadow facets). Highlight activates earlier and is brighter. Result: the brightest and darkest facets are further apart in apparent value, making every edge between them read as solid geometry.

Also shift the key light slightly: `normalize3(-0.5, -0.7, 0.5)` → `normalize3(-0.6, -0.65, 0.45)` — more dramatic side angle gives stronger across-face contrast.

---

### Change 4 — Solid mesh edge lines

**Current:** `${primaryColor}55` (33% opacity) at `lineWidth = 0.6`

**New approach — two-pass edge rendering:**
1. First pass: `rgba(0,0,0,0.55)` at `lineWidth = 2.0` — dark shadow line creates depth
2. Second pass: `${primaryColor}` at `lineWidth = 0.8` — color crease on top

This makes edges look like actual geometry seams (dark gap + colored highlight) rather than drawn-on grid lines. Matches the reference where edges read as fold lines in 3D fabric.

---

### Change 5 — More aggressive face fill

**`faceRadius: iW * 0.46 → iW * 0.52`**

Currently the face control points (MediaPipe tips) sit at 46% of the image radius. Increasing to 52% pulls more of the face to the polygon extremities, so each outer polygon vertex shows a distinct facial region (eye, cheekbone, chin) rather than a blended average. This strengthens the "texture wrapped onto polygon" illusion.

---

### File to modify
`src/app/components/RadarFaceChart.tsx` — 5 targeted edits, no new files.

| Line | Current | New |
|---|---|---|
| `RENDER_RINGS` | `5` | `3` |
| Z formula | `(1-r) * score * 55` | `(1-r)² * score * 140` |
| Shadow alpha | `* 0.72` | `* 0.88` |
| Highlight | `> 0.65 * 0.55` | `> 0.52 * 0.75` |
| Edge lines | single `0.6px primaryColor55` | two-pass: `2px black55` + `0.8px primaryColor` |
| `faceRadius` | `iW * 0.46` | `iW * 0.52` |
| Key light | `(-0.5, -0.7, 0.5)` | `(-0.6, -0.65, 0.45)` |

### Verification
- Result should show ~30–40 clearly visible facets on the face
- Adjacent facets should have clearly different brightness (no need to zoom to notice the edges)
- Edge lines should read as geometry seams, not decoration
- Face content (eye region, nose, cheek) should be identifiable within individual triangles

---

## UPDATE — Iteration 3: Server-side BG Removal, Face Crop, MediaPipe Landmarks

### Context
Current browser-side ONNX background removal (`@imgly/background-removal`) is too slow — it downloads model weights in the browser each time. The face warp also uses only 6 crude ratios from Kimi Vision, causing uneven distortion. The user wants:
1. Background removal moved server-side (faster, no ONNX browser download)
2. Face-only crop — warp should only use the face region, not neck/body
3. Richer landmark model (MediaPipe FaceLandmarker, 478 pts) for even distortion

---

### Change 1 — Server-side Background Removal

**Why:** Browser ONNX downloads 40-80MB of model weights on every first load. A server HTTP call is instant.

**Approach:** User provides a self-hosted `rembg` API endpoint as a Supabase secret (`REMBG_API_URL`). The Hono server proxies the image to it and returns a clean PNG. If not configured, falls back to `remove.bg` API key (`REMOVE_BG_API_KEY`). Browser-side `@imgly` stays as last-resort fallback.

**rembg API contract:** `POST {REMBG_API_URL}` with `multipart/form-data`, field `file=<image blob>`, returns PNG bytes.

**Server changes (`supabase/functions/server/index.tsx`):**
```
POST /make-server-0c8a876c/remove-bg
body: { imageBase64: string, mimeType: string }
→ returns: { imageBase64: string }  // transparent PNG base64
```

Implementation in the route:
1. Decode base64 → binary
2. If `REMBG_API_URL` set: POST multipart to that URL → return PNG as base64
3. Else if `REMOVE_BG_API_KEY` set: POST to `https://api.remove.bg/v1.0/removebg` → return PNG
4. Else: return 503 so browser falls back to `@imgly`

**Frontend changes (`src/app/components/ScanPage.tsx` + `src/lib/removeBackground.ts`):**
- `removeBackground()` first tries `POST /make-server-0c8a876c/remove-bg` via fetch
- On 503/error: falls back to existing `@imgly` browser-side path
- Status messages: "Removing background..." → updates naturally

**Secrets needed:**
- `REMBG_API_URL` — user's own rembg endpoint (preferred)
- OR `REMOVE_BG_API_KEY` — remove.bg API key

---

### Change 2 — Face-only Crop (no neck/body entering the warp)

**Why:** Even after BG removal, the warp currently uses the full image canvas. The chin pulls toward the bottom, the neck/shoulders region bleeds into the polygon.

**Approach:** After BG removal, run a lightweight **face bounding box detection** client-side using MediaPipe `FaceDetector` (fast, ~3MB model, separate from the full FaceLandmarker). Crop the transparent image to `faceBox + 25% padding` before passing to the warp. Hair is preserved if it falls within the padded box.

Steps in `ScanPage.tsx` after BG removal:
1. Run `FaceDetector` → get normalized bounding box `{xMin, yMin, width, height}`
2. Add 20% padding on each side (more on top for hair)
3. Crop the transparent PNG canvas to that box
4. Pass cropped image to `analyzeFace()` and to warp

If `FaceDetector` finds no face → use original image (graceful fallback).

---

### Change 3 — MediaPipe FaceLandmarker (478 landmarks, even distortion)

**Why:** The current 6-number `FaceLandmarks` interface uses rough global ratios (jawWidth, eyeWidth, etc.) interpolated to 10 axes. This creates uneven, asymmetric pull. MediaPipe FaceLandmarker gives 478 precise 3D normalized landmark coordinates, letting us pick exact face geometry control points for each radar axis.

**Package:** `@mediapipe/tasks-vision` (already has FaceDetector + FaceLandmarker, ~6MB WASM, runs in browser)

**10 landmark control points → 10 radar axes:**

| Axis | Landmark indices | Face region |
|---|---|---|
| charisma | avg(234, 227) | Right cheek center |
| mainCharacterEnergy | avg(10, 151) | Forehead top |
| toxicityLevel | 1 (nose tip) | Nose tip |
| sigmaGrindset | avg(127, 162) | Right temple |
| socialBattery | avg(454, 323) | Left cheek center |
| npcVibes | 152 (chin bottom) | Chin |
| rizzLevel | avg(33, 7) | Right eye outer |
| delusionLevel | avg(362, 263) | Left eye outer |
| unhingedEnergy | avg(78, 308) | Mouth corners spread |
| comebackEra | avg(356, 389) | Left temple |

These are all MediaPipe FaceMesh canonical landmark indices (well-documented, stable).

**Updated `FaceLandmarks` interface (`src/lib/archetypes.ts`):**
```typescript
export interface FaceLandmarks {
  // 10 normalized [0..1] control points, one per radar axis
  // Each is {x, y} in image space (0=top-left, 1=bottom-right)
  controlPoints: Array<{ x: number; y: number }>;
  // Bounding box for face crop (normalized)
  boundingBox: { x: number; y: number; w: number; h: number };
}
```

**Updated `RadarFaceChart.tsx` warp engine:**
- Instead of `polarToCart(faceCenter, faceRadius, angle[s])` for UV source,
  use `controlPoints[s]` directly as the UV source for each axis tip
- Inner ring UV = `lerp(faceCenter, controlPoints[s], 0.5)`
- This means each axis pulls the face texture from the actual cheek/forehead/nose region, creating natural anatomically-grounded distortion

**Flow in `ScanPage.tsx`:**
1. Camera capture
2. `removeBackground()` → clean PNG (server or fallback)
3. `detectFaceAndLandmarks()` → `{ landmarks: FaceLandmarks, croppedImage: string }`
   - Run `FaceDetector` for crop box
   - Run `FaceLandmarker` for 478 landmark coords
   - Extract 10 control points from landmark indices above
   - Crop image to face box
4. `analyzeFace(croppedImage)` → analysis (Kimi no longer needs to estimate landmarks — remove `faceLandmarks` from Kimi JSON, compute them client-side instead)
5. Merge: `analysis.faceLandmarks = mediapipeLandmarks`

**Kimi prompt update:** Remove `faceLandmarks` from required JSON output (MediaPipe handles this now). Kimi only returns archetype, scores, bio, strengths, weaknesses, palette, fontPair.

---

### New file: `src/lib/detectFace.ts`
```typescript
// Runs MediaPipe FaceDetector + FaceLandmarker in browser
// Returns: { faceLandmarks: FaceLandmarks, croppedImageBase64: string }
export async function detectFaceAndLandmarks(imageBase64: string): Promise<...>
```

---

### Files to modify
1. `supabase/functions/server/index.tsx` — add `/remove-bg` route, remove faceLandmarks from Kimi prompt
2. `src/lib/removeBackground.ts` — try server first, fallback to @imgly
3. `src/lib/detectFace.ts` — NEW: MediaPipe FaceDetector + FaceLandmarker
4. `src/lib/archetypes.ts` — update `FaceLandmarks` interface to `controlPoints` + `boundingBox`
5. `src/app/components/RadarFaceChart.tsx` — update UV source mapping to use `controlPoints[s]` directly
6. `src/app/components/ScanPage.tsx` — insert `detectFaceAndLandmarks()` step between BG removal and analysis
7. `src/lib/analyzeface.ts` — remove faceLandmarks from simulation (now computed by MediaPipe)

### Secrets to add
- `REMBG_API_URL` (user's own rembg server) OR `REMOVE_BG_API_KEY` (remove.bg)

### Verification
- BG removal via server: check network tab shows call to `/remove-bg` completing in <2s
- Face crop: result image shows only face/hair, no neck
- Landmark warp: distortion visibly follows face geometry (cheek → cheek axis, forehead → forehead axis)
- Upload same photo twice → same radar shape (landmark detection is deterministic)
