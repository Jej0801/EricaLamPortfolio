---
title: Miniature Aluminum Chair
summary: "Miniature aluminum chair, CNC milled and manually machined to ±0.01 in, with SolidCAM toolpaths that cut machining cycle time 65%."
order: 4
date: "Fall 2026"
duration: "Sep 2026 – present"
role: "Machining project"
ownership:
  - "3-axis CNC toolpaths in SolidCAM, plus tooling, feeds, and speeds"
  - "DFM changes to the chair-back geometry"
  - "Leg and seat turned and milled by hand on a manual lathe and mill"
  - "Dimensional inspection against the drawings with calipers"
tools: [SolidCAM, CNC Mill, Manual Lathe, Manual Mill, Calipers]
tags: [CNC Milling, SolidCAM, DFM, Manual Machining]
status: in progress
results:
  - { value: "65", unit: "%", label: "shorter cycle time" }
  - { value: "±0.01", unit: "in", label: "held on manual parts" }
onObjectText: "SMALL CHAIR, TIGHT TOLERANCES"
# links to the project's own material, e.g.
#   - { label: "cad files", href: "https://..." }
#   - { label: "final report", href: "/reports/aluminum-chair.pdf" }
links: []
doodle: gear
---

## Problem & requirements

Make a miniature aluminum chair from 2D drawings: a CNC-milled chair back, plus a leg and seat machined by hand.

| Requirement | Target | Achieved |
| --- | --- | --- |
| Manual-part tolerance | ±0.01 in | ±0.01 in |
| Chair-back dimensions | per drawing | verified against design intent |

## Design process

I applied DFM to the chair back, adjusting internal radii so a 3-axis CNC could actually cut the part. ‹Before/after radii and the tool that set them.›

## Analysis

I optimized tooling, feeds, and speeds in SolidCAM, which cut machining cycle time 65%. ‹Original vs. final cycle time, and which change saved the most.›

## Build & manufacturing

- **Chair back:** 3-axis toolpaths programmed in SolidCAM, CNC milled from aluminum.
- **Leg and seat:** turned and milled from aluminum stock on a manual lathe and mill.

‹Setup and in-progress photos with captions.›

## Testing & results

I checked every part against the drawings with calipers. When dimensions were off, I troubleshot and iterated the setups until they passed.

- Cycle time down **65%**.
- Manual parts held to **±0.01 in**.

## Reflection

- ‹What you'd change›
- ‹What you learned about fixturing or setups›
