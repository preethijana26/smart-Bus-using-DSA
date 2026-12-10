/* ================= PHASE 2 =================
   GRAPH - ADJACENCY LIST
   BFS + DFS
   SmartBus
================================================ */


class BusGraph {

    constructor() {

        this.adjacencyList = {};
        this.distances = {};
    }


    /* ================= ADD CITY ================= */

    addCity(city) {

        if (!this.adjacencyList[city]) {

            this.adjacencyList[city] = [];
        }
    }


    /* ================= ADD ROUTE ================= */

    addRoute(city1, city2, distanceKm) {

        const distance = distanceKm === undefined ? 0 : Number(distanceKm);

        if (!Number.isFinite(distance) || distance < 0) {
            throw new Error("Route distance must be a non-negative number.");
        }

        this.addCity(city1);
        this.addCity(city2);

        if (!this.distances[city1]) {
            this.distances[city1] = {};
        }

        if (!this.distances[city2]) {
            this.distances[city2] = {};
        }

        if (!this.adjacencyList[city1].includes(city2)) {
            this.adjacencyList[city1].push(city2);
        }

        if (!this.adjacencyList[city2].includes(city1)) {
            this.adjacencyList[city2].push(city1);
        }

        this.distances[city1][city2] = distance;
        this.distances[city2][city1] = distance;
    }


    /* ================= BFS ================= */

    bfs(startCity) {

        if (!this.adjacencyList[startCity]) {
            return [];
        }

        const visited = {};
        const queue = [];
        const result = [];

        visited[startCity] = true;

        queue.push(startCity);


        while (queue.length > 0) {

            const current =
                queue.shift();

            result.push(current);


            this.adjacencyList[current].forEach(
                function(city) {

                    if (!visited[city]) {

                        visited[city] = true;

                        queue.push(city);
                    }
                }
            );
        }


        return result;
    }


    /* ================= DFS ================= */

    dfs(startCity) {

        if (!this.adjacencyList[startCity]) {
            return [];
        }

        const visited = {};
        const result = [];


        const traverse =
            (city) => {

                visited[city] = true;

                result.push(city);


                this.adjacencyList[city].forEach(
                    function(nextCity) {

                        if (!visited[nextCity]) {

                            traverse(nextCity);
                        }
                    }
                );
            };


        traverse(startCity);


        return result;
    }


    /* ================= DISPLAY GRAPH ================= */
findRouteBFS(startCity, destination) {
    if (
        !this.adjacencyList[startCity] ||
        !this.adjacencyList[destination]
    ) {
        return [];
    }

    const visited = new Set([startCity]);
    const queue = [[startCity, [startCity]]];

    while (queue.length > 0) {
        const [currentCity, path] = queue.shift();

        if (currentCity === destination) {
            return path;
        }

        for (const nextCity of this.adjacencyList[currentCity]) {
            if (!visited.has(nextCity)) {
                visited.add(nextCity);
                queue.push([nextCity, [...path, nextCity]]);
            }
        }
    }

    return [];
}

    getRouteDistance(route) {

        if (!Array.isArray(route) || route.length < 2) {
            return 0;
        }

        let totalDistance = 0;

        for (let index = 0; index < route.length - 1; index++) {
            const distance =
                this.distances[route[index]] &&
                this.distances[route[index]][route[index + 1]];

            if (!Number.isFinite(distance)) {
                return null;
            }

            totalDistance += distance;
        }

        return totalDistance;
    }

    getGraph() {

        return this.adjacencyList;
    }
}