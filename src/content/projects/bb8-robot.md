---
title: BB-8 Autonomous Robot
summary: "Internal arm mechanism for a spherical robot, made 14% lighter through FEA while holding a 2.0 factor of safety under dynamic and cyclic loads."
order: 3
date: "2025 – 2026"
duration: "Oct 2025 – Jun 2026"
role: "‹Mechanical lead for the internal arm›"
roleShort: "arm design + fea"
team: "3 cross-functional sub-teams"
ownership:
  - "Weight and structural (FEA) analysis of the 3-DOF internal arm mechanism"
  - "Geometry optimization: 14% lighter at a 2.0 factor of safety"
  - "Custom parts via CNC machining, wiring integration, and composite layups"
teamContributions:
  - "Holonomic spherical drivetrain and magnetically coupled sensor-head stabilization, designed across 3 sub-teams from CAD reviews to integration and validation testing"
tools: [SolidWorks, FEA, CNC Machining, Composite Layup]
tags: [FEA, SolidWorks, Mechanisms, Machining]
status: tested
results:
  - { value: "14", unit: "%", label: "arm mass reduction" }
  - { value: "2.0", unit: "", label: "factor of safety" }
  - { value: "3", unit: "DOF", label: "internal arm" }
onObjectText: "LIGHTER INSIDE, STILL ROLLING"
doodle: bearing
---

## Problem & requirements

A BB-8-style robot drives from inside a sphere, so every gram in the internal mechanism costs drivetrain performance. The 3-DOF internal arm had to get lighter without losing strength under dynamic and cyclic loads.

| Requirement | Target | Achieved |
| --- | --- | --- |
| Factor of safety (dynamic + cyclic) | ≥ 2.0 | 2.0 |
| Arm mass | ‹target› | 14% lighter |

## Design process

The robot combines a holonomic spherical drivetrain with a magnetically coupled sensor head that stays stable on top of the sphere. Three cross-functional sub-teams took it from CAD design reviews through system integration, validation testing, and iteration. ‹Your part in the reviews and one design change that came out of them.›

## Analysis

I ran weight and structural (FEA) analysis on the internal arm and removed material where stress was low, holding a 2.0 factor of safety. ‹Add the stress contour and one sentence on where the peak stress sits.›

## Build & manufacturing

I rapid prototyped custom components with CNC machining, wiring integration, and composite layups. ‹Build photos with captions.›

## Testing & results

- Internal arm mass down **14%**.
- Factor of safety held at **2.0** under dynamic and cyclic loads.
- ‹Validation test results for the full robot.›

## Reflection

- ‹What you'd change›
- ‹What you learned working across sub-teams›
