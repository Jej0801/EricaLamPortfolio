---
title: Automated Core Wire Notching Device
summary: "Benchtop grinding fixture that notches medical core wire at 0.0008 in (20 µm) per step, with self-homing, automated passes, and 4 safety interlocks."
order: 1
date: "Summer 2026"
duration: "Jun 2026 – Aug 2026"
role: "Intern, Cerebrova KP Medical"
roleShort: "intern"
team: "‹team size›"
ownership:
  - "Mechanical design: lead-screw stage driving a rotary tool"
  - "Controller firmware in Arduino C++: homing, automated cycle, and interlocks"
  - "Enclosure in SolidWorks, 3D printed across 3 iterations"
  - "Custom KiCad PCB replacing the perfboard prototype, hand-soldered and debugged"
  - "Root-cause fix for a thermal failure in the stepper wiring"
tools: [SolidWorks, KiCad, "Arduino (C++)", 3D Printing]
tags: [Medical Devices, Mechatronics, PCB Design, SolidWorks]
status: prototype
results:
  - { value: "0.0008", unit: "in", label: "per-step resolution" }
  - { value: "4", unit: "", label: "safety interlocks" }
  - { value: "3", unit: "", label: "enclosure iterations" }
onObjectText: "TWENTY MICRONS AT A TIME"
hero:
  src: "../../assets/projects/core-wire-enclosure.png"
  alt: "SolidWorks render of the device enclosure: a box with a clear front window, control holes on the lid and side vents"
  caption: "fig. 01 · enclosure cad, final iteration"
links:
  - { label: "view pcb files", href: "https://drive.google.com/drive/folders/1WKPhW3vCq63bgs19btPk4wG_9_rmY44O" }
doodle: spring
---
