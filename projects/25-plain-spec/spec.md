# Shedkeep: reserve a tool for one day

## What this adds and why

A member reserves a tool from a phone, takes it from the shed, and returns it the same day. Shedkeep reminds the member to bring it back.

Shedkeep is a tool library with 140 tools in one locked shed. Volunteers are there on Saturdays only. Members therefore need to borrow tools on other days without a volunteer.

## How a member borrows a tool

1. The member opens a personal link, which Shedkeep sends by text message. No password is needed.
2. The member reserves one tool for one day. The day can be today or one of the next six days.
3. On that day, the member taps "I have it" on the phone.
4. Shedkeep then shows the code that opens the shed lock that day.
5. The member takes the tool in the morning.
6. The member returns the tool by 8 pm and taps "It is back".

Everybody gets the same code on the same day. Volunteers set the list of daily codes on Saturday.

## What happens when something goes differently

- **No "I have it" tap by noon:** the reservation ends, and the tool is free again.
- **No "It is back" tap by 5 pm:** Shedkeep sends the borrower one reminder text. There is no other reminder.
- **No "It is back" tap by 8 pm:** the tool counts as late. Shedkeep tells the next person who reserved it right away.
- **The tool is missing or broken:** the member with the reservation taps "Not there or broken". That reservation ends, and the volunteers see the report.

## What is not included

This feature has no payments, deposits, fines or connected locks. A reservation cannot be longer than one day.

## Assumptions still to confirm

- Shedkeep tells the next person about a late tool by text message.
- Volunteers see the "Not there or broken" reports on their own page.

## Limits to know about

- Anyone who has a member's personal link can act as that member and can see the day's code.
- Shedkeep only knows what members tap. It cannot tell whether a tool is really in the shed.

## How to check the finished feature

Each acceptance criterion (AC) below describes one result the finished feature must show. "Verification" says how to check that result. Nobody has run these checks, because the feature is not built yet.

Automated tests use invented members and send no real text messages. A test clock lets a test jump to a chosen time. A stand-in text sender records each message instead of sending it.

### AC-001: A member can reserve a free tool

- Scenario: a tool is free on one of the seven days. If that day is today, it is before noon.
- Action: a member reserves the tool for that day.
- Expected: the reservation appears in the member's list of reservations.
- Must not: allow two reservations for one tool on one day, or a day outside the seven.
- Verification: automated test of today, the sixth day after today, the seventh day after, and a double booking.
- Priority: Required

### AC-002: The personal link opens the member's page

- Scenario: a member has a personal link.
- Action: the member opens the link on a phone.
- Expected: the member's page opens without a password and fits the phone screen.
- Must not: show another member's reservations.
- Verification: automated test with two members, and a person looking at every member page on a phone.
- Priority: Required

### AC-003: The code appears only after "I have it"

- Scenario: a member has a reservation for today, and volunteers have set today's code.
- Action: the member taps "I have it".
- Expected: the page shows today's code.
- Must not: show the code before the tap, or to a member without a reservation for today.
- Verification: automated test before the tap, after the tap, and without a reservation.
- Priority: Required

### AC-004: An unused reservation ends at noon

- Scenario: a member has not tapped "I have it" for today's reservation.
- Action: the clock reaches noon.
- Expected: the reservation ends and Shedkeep shows the tool as free.
- Must not: end a reservation after its member tapped "I have it".
- Verification: automated test with a test clock, with and without the tap.
- Priority: Required

### AC-005: The borrower gets one reminder

- Scenario: a member tapped "I have it" today.
- Action: the clock reaches 5 pm.
- Expected: if the member has not tapped "It is back", the member gets exactly one text.
- Must not: send a reminder after that tap, or send a second reminder.
- Verification: automated test with a stand-in text sender that counts messages.
- Priority: Required

### AC-006: The next person hears about a late tool

- Scenario: a borrower has not tapped "It is back", and another member has the next reservation.
- Action: the clock reaches 8 pm.
- Expected: Shedkeep tells the next member that the tool is late.
- Must not: send this message if the borrower tapped "It is back".
- Verification: automated test with a test clock and a stand-in text sender.
- Priority: Required

### AC-007: A member can report a missing or broken tool

- Scenario: a member has a reservation and finds the tool missing or broken.
- Action: the member taps "Not there or broken".
- Expected: that reservation ends, and the volunteers see the report.
- Must not: end any other member's reservation.
- Verification: automated test, and a person looking at the volunteers' page.
- Priority: Required

## Questions that block part of the work

Each question needs an answer before anyone builds the part it affects.

1. How many reservations may one person have at once? The volunteers decide this. It blocks the limit on reserving.
2. Can a member reserve a tool for today after noon? If so, when does that reservation end without "I have it"?
3. How do volunteers sign in? Their page holds the codes, so it cannot be built without this answer.
4. How does a member first get the personal link? How is a lost or shared link replaced?

## Other questions without an answer

1. What does the member's page show if volunteers have set no code for today?
2. Can a member cancel a reservation? Can the next person cancel after hearing that the tool is late?
3. Does Shedkeep show a late tool as free or taken until somebody returns it?
