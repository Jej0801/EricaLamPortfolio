---
title: Automated Core Wire Notching Device
summary: "Benchtop grinding fixture that notches medical core wire at 0.0008 in (20 µm) per step, with self-homing, automated passes, and 4 safety interlocks."
order: 1
date: "‹June 2026 – August 2026›"
duration: "‹duration›"
role: "‹role›"
roleShort: "‹role›"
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
doodle: spring
---

## Problem & requirements

Medical core wire needs precise notches ground into it. ‹One sentence on why it was done by hand before, or what was wrong with the old method.›

| Requirement | Target | Achieved |
| --- | --- | --- |
| Feed resolution | ‹target› | 0.0008 in (20 µm) per step |
| Repeatable start position | homes before every run | homes and confirms 3× against limit switch |
| Operator safety | no unguarded motion | e-stop, over-travel limit, safe jog, position lockout |

## Design process

A stepper motor on a lead screw advances a rotary grinding tool, giving 0.0008 in (20 µm) of travel per step.

I modeled the enclosure in SolidWorks and 3D printed 3 iterations. Each one improved fit, component mounting, and access to the controls. ‹Add a photo of v1 next to v3.›

## Analysis

‹Show how 20 µm per step comes from lead-screw pitch, steps per rev, and microstepping. One line of math is enough.›

## Build & manufacturing

**Controller.** The device homes itself and confirms its position against the limit switch 3 times. It then runs an automated cycle:

1. Fast approach
2. 3 slow grinding passes at 1/6 rev/s
3. Retract

LED progress lights show the cycle stage, and a buzzer sounds when it's done.

**Safety interlocks.**

- Emergency stop
- Over-travel limit switch, checked before every motor step
- Jog mode limited to safe travel
- Lockout that blocks notching unless the tool is in position

**Electronics.** I designed a custom PCB in KiCad to replace the perfboard prototype, then hand-soldered and debugged the assembly.

## Testing & results

During testing, the stepper wires melted. I fixed the thermal failure by:

- moving from 22 AWG to 18 AWG wire
- adding slow-blow fuses
- adding a cooling fan

‹Add notch measurements: target depth vs. measured, over N parts.›

## Reflection

- Going from perfboard to a custom PCB taught me practical circuit design and soldering.
- ‹What the thermal failure taught you›
- ‹What you'd change next time›
