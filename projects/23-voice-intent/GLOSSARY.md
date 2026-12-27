# Appointment line

A phone line where a **Caller** manages one **Appointment** by speaking.

## Language

**Caller**:
The person on the phone.
_Avoid_: user, customer, client

**Appointment**:
A visit held for a **Caller** on a **Day** at a **Time**.
_Avoid_: booking, slot, meeting

**Intent**:
The one thing the **Caller** wants in a turn: book, move or cancel an **Appointment**, hear the opening hours, or reach a person.
_Avoid_: request, command, action

**Day**:
The day the **Caller** wants, as said (a weekday, today or tomorrow). For a move it is the new day, never the old one.
_Avoid_: date

**Time**:
The clock time the **Caller** wants. The line opens 9 to 5, so a bare "3" means 3 in the afternoon. A bare 6, 7 or 8 is not a **Time**.
_Avoid_: hour, slot

**Escalation**:
Handing the call to a person, always with a reason. An **Intent** to reach a person is one.
_Avoid_: fallback, transfer error
