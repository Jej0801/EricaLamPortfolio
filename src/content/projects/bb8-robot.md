---
title: BB-8 Autonomous Robot
summary: "Internal arm for a spherical robot: 3 servo-driven axes, magnetically coupled to the head, made 14% lighter through FEA at a 2.0 factor of safety."
order: 3
date: "2025 – 2026"
duration: "October 2025 – June 2026"
role: "Internal arm team"
roleShort: "internal arm"
team: "Internal arm sub-team, within 3 cross-functional sub-teams"
ownership:
  - "Internal arm design on the internal arm team: the 3-DOF mechanism that carries the magnets which hold the head on top of the shell"
  - "Weight and structural (FEA) analysis of the arm; geometry optimized to be 14% lighter at a 2.0 factor of safety"
  - "Fit-up of the arm inside the shell: shortened the arm rod, magnet and wheel holder with ball casters, toleranced magnet pockets"
  - "Custom parts via CNC machining and 3D printing, plus wiring integration and composite layups"
teamContributions:
  - "Holonomic spherical drivetrain, chassis shell, head, power, and controls/sensing, designed across sub-teams from CAD reviews to integration and validation testing"
tools: [SolidWorks, FEA, CNC Machining, 3D Printing, Composite Layup]
tags: [FEA, SolidWorks, Mechanisms, Machining]
status: tested
results:
  - { value: "14", unit: "%", label: "arm mass reduction" }
  - { value: "2.0", unit: "", label: "factor of safety" }
  - { value: "3", unit: "DOF", label: "internal arm" }
onObjectText: "LIGHTER INSIDE, STILL ROLLING"
hero:
  src: "../../assets/projects/bb8-robot.jpg"
  alt: "The assembled BB-8 robot in the lab: a white and orange sphere with straps and its domed head on top"
  caption: "fig. 01 · the assembled robot in the lab"
video:
  src: "/videos/bb8-internal-arm.mp4"
  caption: "internal arm movement · cad motion study of the head-spin, pitch, and base-rotation axes"
links:
  - { label: "view demo", href: "#demo" }
doodle: bearing
---
