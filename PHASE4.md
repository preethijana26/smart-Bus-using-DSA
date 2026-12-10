# Phase 4: SmartBus Algorithms

Phase 4 now demonstrates three algorithms against bus reservation problems:
greedy seat allocation, dynamic-programming seat preference optimization, and
backtracking route search. The page uses the existing SmartBus bus catalog,
seat map, in-memory reservations, and Phase 2 city graph.

## Problems and definitions

### A. Greedy seat allocation

Given the actual seat availability for one bus and travel date, select exactly
`k` seats when at least `k` are available. The rule is to sort available seat
codes by numeric row and then letter (`1A`, `1B`, …, `2A`) and choose the first
`k`. Booked seats are excluded before sorting. The rule is intentionally
deterministic and easy to explain; it does not claim to optimize arbitrary
preferences such as keeping a group together or selecting window seats.

**Input:** `{ seatCode, available }[]` and a positive integer `k`.

**Output:** success with unique selected seat codes and the availability count,
or an explicit insufficient-availability result with no selected seats.

```text
validate k and each unique seat record
available = all seats whose available flag is true
sort available by numeric row, then seat letter
if length(available) < k:
    return insufficient availability
return first k seats
```

Time: `O(S log S)` for `S` seat records. Additional space: `O(S)`.

### B. Dynamic programming seat preference optimization

This is a maximum-weight bipartite assignment problem. Each demonstration
passenger has a score from 1 to 5 for each seat they are willing to take. A
passenger must receive exactly one seat, a seat must be available for the
selected bus/date, and no seat can be assigned twice. A missing preference
means that passenger will not accept that seat. The objective is to maximize
the sum of the assigned preference scores while allocating every passenger.

The page accepts demonstration rows such as:

```text
P1: 1A=5, 1B=4
P2: 1A=5, 1B=1
```

These are explicit example ratings, not stored customer preferences or booking
data. The optimizer receives the real availability array and the parsed rows.
It supports up to 10 passengers and 20 seat codes.

Let `DP(i, mask)` be the maximum score assignable from passenger `i` onward
when the bits in `mask` identify already-used seats. For each available,
unassigned seat `s` that passenger `i` accepts:

```text
DP(i, mask) = max(score(i, s) + DP(i + 1, mask OR bit(s)))
DP(P, mask) = 0
```

If no accepted available seat remains for a passenger, that state is
impossible. Memoization reuses `(i, mask)` states. The algorithm reconstructs
an optimal assignment by following transitions that equal the stored optimum;
ties are resolved by ascending seat-code order.

Time: `O(P * 2^S * S)` worst case for `P` passengers and `S` available seats.
Space: `O(P * 2^S)` memoized states plus the result. The interface caps the
input to keep this exponential state space bounded.

**Example:** For the rows above and available seats `1A`, `1B`, assigning `1A`
to both passengers is forbidden. The maximum is `P1 → 1B` (4) and
`P2 → 1A` (5), total score 9.

### C. Backtracking bus route search

Find a simple path (no repeated city) between two vertices in the existing
Phase 2 undirected bus graph. An optional stop limit counts intermediate
cities, not route edges. Recursion tries neighbors in the graph's adjacency
insertion order. On a failed branch it removes the city from the current path
and visited set, then tries the next neighbor. The algorithm returns the first
valid route in that deterministic order, not necessarily the shortest route.

```text
search(city):
    for next in adjacencyList[city] in stored order:
        skip next if already on current path
        skip non-destination next if stop limit would be exceeded
        append next
        if next is destination: succeed
        mark next visited
        if search(next): succeed
        unmark next and remove it from path
    fail
```

The route distance is computed only by the graph's `getRouteDistance`; an
unknown edge distance is reported as unavailable. For `V` cities and `E`
connections, worst-case time is `O(V!)` in a dense graph because all simple
paths may be explored. The recursion/path/visited space is `O(V)`.

**Example:** The current SmartBus graph finds
`Bengaluru → Mysuru → Mangalore`, distance 400 km, with one intermediate stop.
A maximum of zero stops disallows this route.

## Application integration

- `phase 4/greedySeatAllocation.js` is shared with the booking flow. It uses
  the same real seat map and this session's confirmed in-memory reservations;
  its result can be transferred into Step 3 for review and confirmation.
- `phase 4/seatPreferenceOptimization.js` implements the assignment DP. Its
  selectable seats are filtered against that same bus/date availability. Demo
  scores are not persisted or treated as real passenger data.
- `phase 4/busRouteBacktracking.js` searches the existing `BusGraph` built by
  `script.js`; it does not substitute for Phase 2 BFS. BFS returns a route with
  the fewest edges, whereas this backtracker returns the first valid simple
  route in adjacency order.
- `script.js` prepares the UI inputs, parses the transparent score format, and
  renders success, no-solution, and input-error results.
- `phase 4/phase4Algorithms.test.js` contains executable browser-side
  regression tests. To run them from the browser developer console, load the
  test file and then invoke the exported runner:

  ```js
  const phase4TestScript = document.createElement("script");
  phase4TestScript.src = "phase 4/phase4Algorithms.test.js";
  document.head.appendChild(phase4TestScript);
  // After the script loads:
  window.runPhase4AlgorithmTests();
  ```

The previous standalone `fractionalKnapsack.js`, `zeroOneKnapsack.js`, and
`subsetSum.js` files remain in the project but are no longer loaded or connected
to the Phase 4 page. No files were removed.

## Test cases

The browser regression suite covers:

| Area | Case | Expected result |
|---|---|---|
| Greedy | Unsorted availability with booked seats | Passed: sorted to `1A`, `1B`, `1D`; booked `1C` excluded |
| Greedy | Request exceeds availability / no available seats | Passed: `fulfilled: false`, no suggestion |
| Greedy | Zero, fractional, or duplicate input | Passed: explicit validation errors |
| Dynamic programming | Competing two-passenger preferences | Passed: global score 9 (`P1 → 1B`, `P2 → 1A`), rather than a locally greedy score |
| Dynamic programming | Booked preferred seat | Passed: only an available seat was assigned |
| Dynamic programming | Conflicting choices / no complete allocation | Passed: `fulfilled: false` |
| Dynamic programming | Empty passengers, duplicate passenger, invalid score | Passed: input validation or no-allocation result |
| Backtracking | Multiple paths and dead-end branch | Passed: first valid simple path in adjacency order, with graph distance; failed branches are undone before exploring later neighbors |
| Backtracking | Unconnected cities / too-low stop limit | Passed: no route |
| Backtracking | Same source and destination | Passed: single-city route, zero distance and stops |
| Backtracking | Negative stop limit | Passed: input validation error |

**Executed results:** all 12 browser-side algorithm regression tests passed.
The browser UI also produced three greedy seats for a request of three,
reported insufficient availability for a request of 18 when 17 were available,
displayed the DP score-9 allocation and no-solution/invalid-input states, and
found the existing `Bengaluru → Mysuru → Mangalore` route at 400 km. A
zero-intermediate-stop constraint correctly produced no route for that trip.
There were no browser console errors.

The website UI additionally displays available-seat counts, transfers a valid
greedy selection to Step 3, and keeps route search results in their own panel.
The booking-flow check logged in, transferred greedy-selected seats to Step 3,
continued to passenger details, and completed the existing demo cash
confirmation. A subsequent greedy run in the same page session excluded those
confirmed seats. The Phase 4 page was checked at desktop and mobile widths;
mobile had no horizontal overflow.

## Limitations

Seat occupancy and booking history are held in memory for the current page
session. They are not live inventory and do not persist across reloads. Phase 4
does not create reservations; the normal payment demonstration remains the
existing confirmation path. Preference scores are demonstration input only.
