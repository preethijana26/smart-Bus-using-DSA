function runPhase4AlgorithmTests() {
    const results = [];
    const failures = [];

    function test(name, callback) {
        try {
            callback();
            results.push({ name, passed: true });
        } catch (error) {
            results.push({ name, passed: false, error: error.message });
            failures.push(`${name}: ${error.message}`);
        }
    }

    function equal(actual, expected, message) {
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
            throw new Error(message || `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`);
        }
    }

    function throws(callback, ErrorType) {
        let thrown = null;
        try {
            callback();
        } catch (error) {
            thrown = error;
        }
        if (!thrown || (ErrorType && !(thrown instanceof ErrorType))) {
            throw new Error(`Expected ${ErrorType?.name || "an error"} to be thrown.`);
        }
    }

    const seats = [
        { seatCode: "1D", available: true },
        { seatCode: "1C", available: false },
        { seatCode: "1B", available: true },
        { seatCode: "1A", available: true },
        { seatCode: "2A", available: true }
    ];

    test("Greedy sorts available seats by row and letter", () => {
        const result = window.greedySeatAllocation(seats, 3);
        equal(result.selectedSeats, ["1A", "1B", "1D"]);
        equal(result.availableCount, 4);
    });
    test("Greedy excludes booked and duplicate seats", () => {
        const result = window.greedySeatAllocation(seats, 4);
        equal(result.selectedSeats.includes("1C"), false);
        equal(new Set(result.selectedSeats).size, result.selectedSeats.length);
    });
    test("Greedy reports insufficient and zero availability", () => {
        equal(window.greedySeatAllocation(seats, 5).fulfilled, false);
        equal(window.greedySeatAllocation([{ seatCode: "1A", available: false }], 1).availableCount, 0);
        equal(window.greedySeatAllocation([{ seatCode: "1A", available: false }], 1).fulfilled, false);
    });
    test("Greedy rejects invalid counts and duplicate availability data", () => {
        throws(() => window.greedySeatAllocation(seats, 0), RangeError);
        throws(() => window.greedySeatAllocation(seats, 1.5), RangeError);
        throws(() => window.greedySeatAllocation([
            { seatCode: "1A", available: true },
            { seatCode: "1a", available: true }
        ], 1), Error);
    });

    test("DP finds the global maximum for competing preferences", () => {
        const result = window.optimizeSeatPreferences(
            [
                { seatCode: "1A", available: true },
                { seatCode: "1B", available: true }
            ],
            [
                { passengerId: "P1", preferences: [{ seatCode: "1A", score: 5 }, { seatCode: "1B", score: 4 }] },
                { passengerId: "P2", preferences: [{ seatCode: "1A", score: 5 }, { seatCode: "1B", score: 1 }] }
            ]
        );
        equal(result.totalScore, 9);
        equal(result.assignments, [
            { passengerId: "P1", seatCode: "1B", score: 4 },
            { passengerId: "P2", seatCode: "1A", score: 5 }
        ]);
    });
    test("DP only allocates available seats", () => {
        const result = window.optimizeSeatPreferences(
            [{ seatCode: "1A", available: false }, { seatCode: "1B", available: true }],
            [{ passengerId: "P1", preferences: [{ seatCode: "1A", score: 5 }, { seatCode: "1B", score: 2 }] }]
        );
        equal(result.selectedSeats, ["1B"]);
        equal(result.totalScore, 2);
    });
    test("DP reports no full assignment for conflicting preferences", () => {
        const result = window.optimizeSeatPreferences(
            [{ seatCode: "1A", available: true }, { seatCode: "1B", available: true }],
            [
                { passengerId: "P1", preferences: [{ seatCode: "1A", score: 5 }] },
                { passengerId: "P2", preferences: [{ seatCode: "1A", score: 4 }] }
            ]
        );
        equal(result.fulfilled, false);
        equal(result.assignments, []);
    });
    test("DP rejects empty, duplicate, and invalid preferences", () => {
        throws(() => window.optimizeSeatPreferences([], []), TypeError);
        equal(window.optimizeSeatPreferences([], [
            { passengerId: "P1", preferences: [] }
        ]).fulfilled, false);
        throws(() => window.optimizeSeatPreferences(
            [{ seatCode: "1A", available: true }],
            [{ passengerId: "P1", preferences: [{ seatCode: "1A", score: 6 }] }]
        ), RangeError);
        throws(() => window.optimizeSeatPreferences(
            [{ seatCode: "1A", available: true }],
            [
                { passengerId: "P1", preferences: [] },
                { passengerId: "p1", preferences: [] }
            ]
        ), Error);
    });

    const routeGraph = new BusGraph();
    routeGraph.addRoute("Origin", "First", 5);
    routeGraph.addRoute("First", "Destination", 5);
    routeGraph.addRoute("Origin", "Second", 1);
    routeGraph.addRoute("Second", "Destination", 1);
    routeGraph.addCity("Isolated");

    test("Backtracking returns the first simple route in adjacency order", () => {
        const result = window.findBusRouteBacktracking(routeGraph, "Origin", "Destination");
        equal(result.route, ["Origin", "First", "Destination"]);
        equal(result.distance, 10);
        equal(result.stops, 1);
    });
    test("Backtracking abandons a dead end and finds a later valid route", () => {
        const graph = new BusGraph();
        graph.addRoute("Start", "DeadEnd", 1);
        graph.addRoute("Start", "Viable", 2);
        graph.addRoute("Viable", "Finish", 3);
        const result = window.findBusRouteBacktracking(graph, "Start", "Finish");
        equal(result.route, ["Start", "Viable", "Finish"]);
        equal(result.distance, 5);
    });
    test("Backtracking respects stop limits and disconnected routes", () => {
        equal(window.findBusRouteBacktracking(routeGraph, "Origin", "Destination", 0).found, false);
        equal(window.findBusRouteBacktracking(routeGraph, "Origin", "Destination", 1).route,
            ["Origin", "First", "Destination"]);
        equal(window.findBusRouteBacktracking(routeGraph, "Origin", "Isolated").found, false);
    });
    test("Backtracking handles source equal to destination and invalid limits", () => {
        equal(window.findBusRouteBacktracking(routeGraph, "Origin", "Origin"),
            { found: true, route: ["Origin"], distance: 0, stops: 0 });
        throws(() => window.findBusRouteBacktracking(routeGraph, "Origin", "Destination", -1), RangeError);
    });

    if (failures.length) {
        throw new Error(`${failures.length} of ${results.length} Phase 4 algorithm tests failed:\n${failures.join("\n")}`);
    }
    return results;
}

window.runPhase4AlgorithmTests = runPhase4AlgorithmTests;
