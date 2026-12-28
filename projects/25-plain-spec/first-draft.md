# Shedkeep: reserve a tool for one day

## Goal

A member reserves a tool from a phone, takes it from the locked shed, and brings it back the same day. Shedkeep is a tool library with 140 tools in one shed. Volunteers are there on Saturdays only, so the feature has to work without them on other days.

## Who does what

- Member: reserves, taps "I have it", taps "It is back", and can report a tool as not there or broken.
- Volunteers: set the list of day codes on Saturday and see the reports.

## Access

Each member gets a personal link by text message. There is no password. Whoever holds the link can act as that member.

## Reserving

- A member can reserve any day of the week, up to seven days ahead. Today counts as one of the seven.
- A reservation is for one tool and one day. A tool has at most one active reservation per day.
- How many reservations one person may have at once is an open question. The volunteers have to decide it.

## The day of the reservation

1. The member opens the link and taps "I have it".
2. Only then does the page show the day's code for the shed lock. There is one code per day, the same for everybody.
3. The member takes the tool in the morning.
4. The member brings it back by 8 pm and taps "It is back".

If "I have it" is not tapped by noon, the reservation ends and the tool is free again.

## Messages

- Reminder: one text to the borrower at 5 pm on the same day, if the tool is not marked as back. There are no other reminders.
- Late notice: if "It is back" is not tapped by 8 pm, the next person who reserved that tool is told right away.

## Problems

- The next person can tap "Not there or broken". Their reservation ends and the volunteers see the report.
- The system relies on what members tap. It cannot tell whether a tool is really in the shed.

## Screens

All screens are for a phone and open from the personal link.

- Tool list with the free days of each tool.
- My reservations, with "I have it", the day's code, "It is back" and "Not there or broken".
- Volunteer view: the list of day codes and the reports. How volunteers sign in to it is not decided.

## Acceptance criteria

- AC-001: A member can reserve a free tool for today or one of the next six days.
- AC-002: A second reservation for the same tool and day is refused.
- AC-003: The day's code is not shown before the member taps "I have it".
- AC-004: A member without a reservation for today sees no code.
- AC-005: At noon, a reservation without "I have it" ends and the tool can be reserved again.
- AC-006: At 5 pm, a borrower who has not tapped "It is back" gets exactly one text.
- AC-007: At 8 pm, if "It is back" is not tapped, the next person who reserved the tool is told.
- AC-008: "Not there or broken" ends the reservation and shows the report to the volunteers.

## Assumptions not confirmed in the interview

- The late notice goes by text message.
- "Seven days" means today and the six days after it.

## Open questions

1. How many reservations may one person have at once? The volunteers decide.
2. Can a tool be reserved for today after noon? If so, when does that reservation end without "I have it"?
3. How does a member first get the link, and how is a lost or shared link replaced?
4. How do volunteers sign in?
5. What does the page show if the volunteers have set no code for today?
6. Can a member cancel a reservation? Does the next person get that choice after a late notice?
7. What happens to the late tool's status until somebody brings it back?

## Out of scope

Payments, deposits, fines, connected locks, and reservations longer than one day.
