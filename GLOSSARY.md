# Appointment Slots

A free, forkable booking page for anyone who sells their time. A Provider offers open Slots to Clients, who pick one and send a Booking Request to the Provider over WhatsApp or email.

## Language

**Provider**:
The person or business whose time is booked (e.g. the doctor). Owns one deployment of the app.
_Avoid_: Doctor, owner, admin, user

**Client**:
A person who books time with the Provider.
_Avoid_: Patient, customer, visitor

**Slot**:
A single bookable block of time on a specific date, with a fixed length.
_Avoid_: Appointment, time, opening

**Weekly Template**:
The Provider's recurring working days, hours, slot length, breaks and days off, from which candidate Slots are generated.
_Avoid_: Schedule, availability rules

**Setup**:
The first-run step where the Provider enters name, contact, branding and hours, producing the configuration the site runs on. Until it is done, the Home Page shows a prompt to start it.
_Avoid_: Onboarding, installation

**Extra Slot**:
A one-off Slot the Provider adds to a single Offer, outside the Weekly Template (a single time or a range filled at a chosen length).
_Avoid_: Custom slot, manual slot

**Offer**:
The set of Slots the Provider chose to send to a Client, delivered as a shareable link.
_Avoid_: Availability message, invitation

**Booked Slot**:
A Slot the Provider has marked as taken (admin mode only), so it is no longer offered on any link or in the Home Page's optional list.
_Avoid_: Reserved, blocked

**Expiry**:
The moment an Offer stops being usable: when its last Slot passes, or earlier if the Provider set a time limit.
_Avoid_: Timeout, validity

**Home Page**:
The page a Client reaches without an Offer link. It offers a Time Request and a way for the Provider to reach the provider tool; it lists open Slots only if the Provider switched that on.
_Avoid_: Public Page, landing page, calendar

**Time Request**:
A prefilled WhatsApp or email message from a Client asking the Provider to send available times. The Provider replies with an Offer.
_Avoid_: Inquiry, availability request

**PIN**:
A short code the Provider sets in Setup that locks the provider tools. It is a soft lock on static hosting, not strong security.
_Avoid_: Password, login

**Booking Request**:
A prefilled WhatsApp or email message from a Client to the Provider naming the chosen Slot, the Client's name and phone. It is not a booking until the Provider confirms.
_Avoid_: Booking, reservation, appointment

**Draft**:
A Booking Request or Offer that has been composed but not yet marked as sent; it stays editable and resendable until the sender confirms it went out.
_Avoid_: Pending message

**Confirmation**:
The Provider's reply that accepts a Booking Request, turning the Slot into an Appointment.
_Avoid_: Approval

**Appointment**:
A Slot that the Provider has confirmed for a Client.
_Avoid_: Booking, reservation
