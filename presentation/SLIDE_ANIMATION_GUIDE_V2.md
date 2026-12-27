# Raahi Stakeholder Presentation V2 — Animation & Motion Guide

File: `Raahi_Stakeholder_Presentation_V2.pptx`

Every visual element (headings, flow blocks, arrows, photos, device mockups, and brand marks) was built as a **separate editable PowerPoint object**.

---

## Quick Setup in PowerPoint Desktop

1. **Slide Transitions (`Transitions` tab):**
   - Select Slides **2–15** → choose **Morph** (Duration: **`0.70 s`**).
   - Shared object names prefixed with **`!!`** (`!!raahi_logo`, `!!eyebrow`, `!!slide_title`, `!!hero_phone`, `!!video_phone`) automatically glide and resize smoothly across consecutive slides.
2. **Silent App Recordings (`Playback` tab):**
   - Slides **10, 11, and 13** include embedded silent MP4 recordings (`cust_demo_mp4`, `prov_demo_mp4`, `admin_portal_mp4`).
   - Set **Start** to `Automatically` or `In Click Sequence` depending on whether you want the flow to begin immediately or on click.

---

## Slide-by-Slide Motion Plan

| Slide | Transition | Suggested Object Animations (`Animations` tab) |
| --- | --- | --- |
| **01 · Introduction** | Fade (`0.6s`) | Subtle Fade In on headline (`With Previous`), smooth Fly In from Right on `!!hero_phone` |
| **02 · The Problem** | Morph (`0.7s`) | Progressive Fade (`0.4s` each, `On Click`) across problem bars 1 → 2 → 3 (`prob_title_1..3`) |
| **03 · What Is Raahi?** | Push (`0.5s`) | Appear `rel_explorer_photo` + `rel_provider_photo` → Wipe `rel_arrow_left` & `rel_arrow_right` inward to `rel_center_hub` |
| **04 · Three Services** | Morph (`0.7s`) | Gentle staggered Rise (`Float In`, `0.4s`) across Food (`svc_photo_1`), Ride (`2`), and Stay (`3`) |
| **05 · Who Is Raahi For?** | Fade (`0.5s`) | Fade in Left Explorers panel (`aud_explorers_panel`) → Click → Slide/Fade Right Providers panel (`aud_providers_panel`) |
| **06 · Research Process** | Morph (`0.7s`) | Sequential Wipe (`From Left`) across `proc_step_1` → `proc_step_7` → Fade in `research_board_img` |
| **07 · Competitor Analysis** | Fade (`0.5s`) | Reveal competitor rows sequentially (`comp_row_1..5`) while speaking through each learning point |
| **08 · Understanding Users** | Fade (`0.5s`) | Staggered `Float In` across the three columns (`persona_col_1` → `2` → `3`) |
| **09 · Info Architecture** | Zoom (`0.6s`) | Zoom in `ia_root` → Wipe down columns (`ia_col_1..4`) → Fast stagger cascade on child screens (`ia_node_*`) |
| **10 · Customer Experience** | Morph (`0.7s`) | Sequential Wipe across `cust_flow_1..6` (`On Click`), followed by playback of `cust_demo_mp4` |
| **11 · Provider Experience** | Morph (`0.7s`) | `!!video_phone` morphs cleanly to left → play `prov_demo_mp4` → progressive Wipe across `prov_flow_1..5` |
| **12 · App Showcase** | Morph (`0.75s`) | Gentle upward stagger (`Float In`, `0.12s` offset) across `showcase_phone_1..5` |
| **13 · Admin Management** | Fade (`0.5s`) | Play `admin_portal_mp4` inside browser frame → click-through bullet list on right |
| **14 · Trust & Safety** | Fade (`0.5s`) | Compare "Available Today" panel first (`On Click`), then reveal "Planned Before Launch" panel |
| **15 · What's Next?** | Morph (`0.75s`) | Sequential Fade across milestones (`next_dot_1..5` + captions) → subtle Fade on `!!raahi_logo_close` & `Thank you.` |
