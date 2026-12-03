---
title: Medical Device Test Fixture
summary: "1-DOF test fixture with stepper actuation on a custom PCB, cutting manual effort 50% and production time 25% at a medical device company."
order: 2
date: "Summer 2026"
duration: "Jun – Aug 2026"
role: "Mechanical Engineering Intern, Cerebrova KP Medical"
roleShort: "intern"
team: "‹team size›"
ownership:
  - "Fixture design in SolidWorks and rapid prototyping with 3D printing (PrusaSlicer)"
  - "2D drawings with GD&T and tolerance analysis, used to revise QMS procedures"
  - "Custom KiCAD PCB, schematics, and SMD soldering to drive a stepper from an Arduino Nano"
  - "Full-factorial DOE on resin 3D-printing parameters for intracranial artery (ICA) models, with test protocols and verification reports"
tools: [SolidWorks, PrusaSlicer, "GD&T", KiCAD, Arduino Nano, DOE]
tags: [Test Fixtures, "GD&T", PCB Design, DOE]
status: tested
results:
  - { value: "50", unit: "%", label: "less manual effort" }
  - { value: "25", unit: "%", label: "shorter production time" }
  - { value: "10", unit: "trials", label: "full-factorial DOE" }
onObjectText: "ONE AXIS, REPEATABLE EVERY TIME"
# links to the project's own material, e.g.
#   - { label: "cad files", href: "https://..." }
#   - { label: "final report", href: "/reports/medical-test-fixture.pdf" }
links: []
doodle: bolt
confidential: true
---

## Problem & requirements

‹One or two sentences: what step the fixture replaced and why it was manual before. Keep it generic. This is company work.›

## Design process

I designed a 1-DOF test fixture in SolidWorks and rapid prototyped it with FDM 3D printing (PrusaSlicer). ‹Concepts considered and why this one won.›

I detailed 2D drawings with GD&T and a tolerance analysis. They were used to revise QMS procedures so quality control is standardized.

## Analysis

To characterize resin 3D-printing parameters for intracranial artery (ICA) models, I ran a full-factorial DOE with a 10-trial statistical analysis. ‹Which factors and levels, and which one mattered most.›

## Build & manufacturing

I integrated the hardware myself: a custom KiCAD PCB, electronic schematics, and SMD-soldered components connecting an Arduino Nano to stepper motor actuation.

## Testing & results

I validated design intent through testing and wrote the test protocols and verification reports.

- Manual effort for the task dropped **50%** with the fixture.
- Stepper actuation cut production time **25%**.

## Reflection

- ‹What you'd change›
- ‹What you learned about designing under a QMS›
