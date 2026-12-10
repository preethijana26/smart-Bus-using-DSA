function findBusRouteBacktracking(graph, source, destination, maximumStops = null) {
    if (!graph || typeof graph !== "object" ||
        !graph.adjacencyList || typeof graph.adjacencyList !== "object" ||
        typeof graph.getRouteDistance !== "function") {
        throw new TypeError("A SmartBus graph with adjacencyList and getRouteDistance is required.");
    }
    if (typeof source !== "string" || !source.trim() ||
        typeof destination !== "string" || !destination.trim()) {
        throw new TypeError("Source and destination cities are required.");
    }
    if (maximumStops !== null &&
        (!Number.isInteger(maximumStops) || maximumStops < 0)) {
        throw new RangeError("Maximum stops must be a non-negative whole number or null.");
    }

    const start = source.trim();
    const end = destination.trim();
    const adjacencyList = graph.adjacencyList;
    if (!Object.prototype.hasOwnProperty.call(adjacencyList, start) ||
        !Object.prototype.hasOwnProperty.call(adjacencyList, end)) {
        return { found: false, route: [], distance: null, stops: null };
    }
    if (start === end) {
        return { found: true, route: [start], distance: 0, stops: 0 };
    }

    const visited = new Set([start]);
    const path = [start];

    function search(currentCity) {
        for (const nextCity of adjacencyList[currentCity]) {
            if (typeof nextCity !== "string" || visited.has(nextCity)) {
                continue;
            }

            const isDestination = nextCity === end;
            const stopsSoFar = path.length - 1;
            if (!isDestination &&
                maximumStops !== null && stopsSoFar >= maximumStops) {
                continue;
            }

            path.push(nextCity);
            if (isDestination) {
                return true;
            }

            visited.add(nextCity);
            if (search(nextCity)) {
                return true;
            }
            visited.delete(nextCity);
            path.pop();
        }

        return false;
    }

    if (!search(start)) {
        return { found: false, route: [], distance: null, stops: null };
    }

    const route = [...path];
    return {
        found: true,
        route,
        distance: graph.getRouteDistance(route),
        stops: Math.max(0, route.length - 2)
    };
}

window.findBusRouteBacktracking = findBusRouteBacktracking;
