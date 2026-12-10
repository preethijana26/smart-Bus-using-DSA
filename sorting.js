/* ========== PHASE 3 ========== */
/*       INSERTION SORT         */

function getDepartureMinutes(departureTime) {
    if (typeof departureTime !== "string") {
        return Number.MAX_SAFE_INTEGER;
    }

    const match = departureTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

    if (!match) {
        return Number.MAX_SAFE_INTEGER;
    }

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const period = match[3].toUpperCase();

    if (period === "PM" && hours !== 12) {
        hours += 12;
    }

    if (period === "AM" && hours === 12) {
        hours = 0;
    }

    return hours * 60 + minutes;
}

function insertionSortBuses(buses) {
    if (!Array.isArray(buses)) {
        return [];
    }

    const sortedBuses = [...buses];

    for (let i = 1; i < sortedBuses.length; i++) {
        const currentBus = sortedBuses[i];
        let j = i - 1;

        while (j >= 0 && Number(sortedBuses[j].price) > Number(currentBus.price)) {
            sortedBuses[j + 1] = sortedBuses[j];
            j--;
        }

        sortedBuses[j + 1] = currentBus;
    }

    return sortedBuses;
}

/* ========== QUICK SORT ========== */

function quickSortBuses(buses) {
    if (!Array.isArray(buses)) {
        return [];
    }

    if (buses.length <= 1) {
        return [...buses];
    }

    const pivot = buses[buses.length - 1];
    const left = [];
    const right = [];

    for (let i = 0; i < buses.length - 1; i++) {
        const currentBus = buses[i];

        if (getDepartureMinutes(currentBus.departure) <= getDepartureMinutes(pivot.departure)) {
            left.push(currentBus);
        } else {
            right.push(currentBus);
        }
    }

    return [
        ...quickSortBuses(left),
        pivot,
        ...quickSortBuses(right)
    ];
}

window.insertionSortBuses = insertionSortBuses;
window.quickSortBuses = quickSortBuses;