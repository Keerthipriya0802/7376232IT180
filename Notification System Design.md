# Notification System Design

## Goal

Deliver a priority inbox that always surfaces the top 10 unread notifications first, where priority is determined by:

1. Notification type weight: Placement > Result > Event
2. Recency: newer notifications outrank older ones when the weight is the same

## Data Model

Each notification contains:

- `ID`
- `Type`
- `Message`
- `Timestamp`

The frontend keeps track of viewed notification IDs in `localStorage` so the UI can distinguish between new and already viewed items without requiring a backend write path.

## Priority Strategy

The ranking is implemented with a small binary min-heap that keeps only the best 10 notifications seen so far.

### Score rule

- Placement = 3
- Result = 2
- Event = 1

If two notifications have the same weight, the newer timestamp wins.

### Why a heap

A full sort works, but it is not efficient when notifications keep arriving.

With a fixed-size heap of 10 items:

- Each new notification is processed in `O(log 10)` time
- Memory stays constant at `O(10)`
- The algorithm is easy to update incrementally as new notifications arrive

That makes it a good fit for a live inbox that constantly receives new items.

## Maintenance Approach

When a new notification arrives:

1. Convert its type into a weight.
2. Parse its timestamp into a comparable numeric value.
3. Compare it against the weakest item in the heap.
4. Insert it only if it belongs in the top 10.

This keeps the priority inbox current without rescanning the entire dataset every time.

## Frontend Design

The Next application has two views:

- All Notifications
- Priority Inbox

The UI uses Material UI components only, with a compact layout, clear state chips, and responsive card-based notification lists.

Viewed notifications are marked locally so the user can tell what is new versus already seen.

## Logging Integration

Every significant server-side action uses the reusable `Log(stack, level, package, message)` function:

- notification fetches
- priority ranking operations
- API error handling
- page and interaction telemetry

This keeps the app observable without relying on console output.
