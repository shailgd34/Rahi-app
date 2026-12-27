# Raahi — Slide-by-Slide Animation & Motion Guide

This PowerPoint deck (`Raahi_Product_Vision_and_UX_Strategy.pptx`) was engineered specifically for native PowerPoint motion choreography. Every diagram node, card, text block, chart, arrow, and device frame was generated as an **independent editable vector/media shape**—not flattened raster slides.

PptxGenJS creates static `.pptx` shapes without proprietary OOXML animation timelines (`p:timing`). Below is the exact step-by-step guide to apply **Morph transitions** and **purposeful entrance animations** inside Microsoft PowerPoint Desktop (`365 / 2021+`).

---

## Global Setup (2 Minutes)

1. **Apply Subtle Slide Transitions (`Transitions` tab):**
   - Select Slides **2–15** → choose **Morph** (Duration: **`0.75 s`**).
   - Matching object names prefixed with **`!!`** (`!!brand_mark`, `!!eyebrow_label`, `!!slide_title`, `!!hero_phone`, `!!hero_screen`, `!!video_phone`) automatically morph size and position smoothly across consecutive slides:
     - `Slide 1 → Slide 2`: Hero phone (`!!hero_phone`) & Raahi icon (`!!brand_mark`) glide smoothly from cover lockup to header & overview slot.
     - `Slide 5 → Slide 6 → Slide 11 → Slide 12`: Mobile phone bezels (`!!hero_phone`, `!!video_phone`) glide across left/right positions between flows.

2. **MP4 Playback Behaviour (`Playback` tab on Slides 11, 12, 14):**
   - Select each embedded MP4 video (`customer_journey_mp4`, `provider_journey_mp4`, `admin_portal_mp4`).
   - Set **Start**: `Automatically` (or `In Click Sequence` for presenter control) and enable **Loop until Stopped** cleanly if presenting unattended.

---

## Slide-by-Slide Choreography

| Slide | Theme & Focus | Recommended Transition | Click Sequence / Object Animation (`Animations` tab) |
| --- | --- | --- | --- |
| **01 · Cover Page** | Royal Sapphire brand anchor + Onboarding mockup | Fade (`0.6s`) | 1. Fade in left headline & subtitle (`0.5s`, With Previous)<br>2. Fly In (`From Right`, `0.65s`, Smooth End) on `!!hero_phone` |
| **02 · Product Overview** | 3-surface ecosystem + Economic boundary | Morph (`0.75s`) | 1. Wipe (`From Left`, `0.4s`) sequentially on `overview_pillar_1`, `2`, `3`<br>2. Fade in bottom Dark Navy Boundary banner (`After Previous`) |
| **03 · Problem Statement** | Customer vs Provider friction asymmetry | Push (`From Right`, `0.5s`) | 1. Fade (`0.35s`) on Customer rows (`01 → 02 → 03`)<br>2. Fade (`0.35s`) on Provider rows (`01 → 02 → 03`)<br>3. Emphasize amber Rigor Footer with gentle Pulse (`After Previous`) |
| **04 · Product Vision & Opportunity** | Vision anchor + 2x2 Strategic Advantage | Wipe (`From Left`, `0.5s`) | 1. Appear left Deep Navy block<br>2. Float In (`0.4s`) sequentially on `vision_quad_1` → `vision_quad_2` → `vision_quad_3` → `vision_quad_4` |
| **05 · Food, Ride & Stay** | 3-vertical lifestyle & UI showcase | Push (`From Bottom`, `0.6s`) | 1. Float In (`0.45s`) sequentially on `vertical_col_1` (Food), `vertical_col_2` (Ride), `vertical_col_3` (Stay) staggered by `0.15s` |
| **06 · Target Audience** | Segment matrix + Role parity mockup | Morph (`0.75s`) | 1. Fade in table (`0.4s`)<br>2. Pop (`Zoom`, `0.35s`) on bottom A11y metric cards (`44px`, `EN/HI`, `130%`) |
| **07 · UX Research Methodology** | 4-stage protocol + Validated vs Hypothesis split | Fade (`0.5s`) | 1. Wipe connecting bar<br>2. Progressive reveal (`Fade`, `0.35s`): `meth_node_1 + meth_card_1` → `2` → `3` → `4`<br>3. Wipe Up bottom Emerald (`Validated`) & Amber (`Hypotheses`) cards |
| **08 · Competitor Analysis** | Benchmark table + Evidence boundary note | Push (`From Right`, `0.5s`) | 1. Fade in comparison table<br>2. Emphasize bottom **Raahi (Target)** row + Wipe Right on Evidence Note (`On Click`) |
| **09 · Proto-Personas** | Food, Ride & Stay customer/provider dyads | Fade (`0.5s`) | 1. Float In (`0.45s`) per row (`persona_dyad_1` → `persona_dyad_2` → `persona_dyad_3`) paired with presenter narration |
| **10 · Information Architecture** | 5-branch React Router sitemap | Zoom (`0.6s`) | 1. Zoom In `ia_root` + trunk<br>2. Wipe (`From Top`, `0.4s`) across `ia_branch_1..5`<br>3. Cascade Fade (`0.25s` stagger) down child route leaves `ia_leaf_*` |
| **11 · Customer User Flow** | 6-step progressive funnel + Customer MP4 | Fade (`0.5s`) | 1. Progressive sequential reveal: `cust_step_1` → `cust_arrow_1` → `cust_step_2` → `3` → `cust_arrow_2` → `4` → `5` → `cust_arrow_3` → `6`<br>2. `On Click`: reveal `cust_recovery_branch`<br>3. Play `customer_journey_mp4` |
| **12 · Service Provider Flow** | 5-step intake + Voice AI MP4 | Morph (`0.75s`) | 1. `!!video_phone` morphs from right (Slide 11) to left (Slide 12)<br>2. Play `provider_journey_mp4`<br>3. Wipe (`From Left`) sequentially on `prov_step_1..5` + alert Pulse on KYC gap banner |
| **13 · Application UI Showcase** | 4-screen mobile showcase on Deep Navy | Morph (`0.8s`) | 1. Staggered Rise Up (`Float In`, `0.45s`, `0.12s` delay) across `ui_frame_1` → `ui_frame_2` → `ui_frame_3` → `ui_frame_4` |
| **14 · Admin Portal & Governance** | Desktop MP4 demo + Editable bar chart | Fade (`0.5s`) | 1. Fade in browser frame + play `admin_portal_mp4`<br>2. Animate native **Unlock Conversion Chart** (`Animation -> By Category`, staggered `0.3s` per bar: Views → Get Details → Initiated → Unlocked) |
| **15 · Roadmap & Closing** | 4-phase GTM horizon + Sapphire Closing | Morph (`0.75s`) | 1. Progressive reveal (`roadmap_dot_1 + card_1` → `2` → `3` → `4`)<br>2. Smooth Fade on closing Sapphire band (`!!brand_mark` returns) |

---

## Motion Restraint Principles Applied
- Maximum single-animation duration kept between **`0.35s – 0.75s`** (`Smooth End` easing) to match enterprise SaaS polish.
- Never animate static background dividers or body disclaimers.
- Use **Click Triggers** before demo videos (`Slides 11, 12, 14`) and high-risk findings (`KYC-gate conflict`) so speakers control narrative pacing naturally.
