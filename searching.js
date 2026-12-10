/* ========== PHASE 3 ========== */
/*       LINEAR SEARCH          */

function linearSearchBus(buses, busId) {
    if (!Array.isArray(buses)) {
        return null;
    }

    const targetId = Number(busId);

    for (let i = 0; i < buses.length; i++) {
        if (Number(buses[i].id) === targetId) {
            return buses[i];
        }
    }

    return null;
}

/* ========== BINARY SEARCH ========== */

function binarySearchBus(buses, busId) {
    if (!Array.isArray(buses) || buses.length === 0) {
        return null;
    }

    const targetId = Number(busId);
    const sortedBuses = [...buses].sort((a, b) => Number(a.id) - Number(b.id));

    let low = 0;
    let high = sortedBuses.length - 1;

    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const midId = Number(sortedBuses[mid].id);

        if (midId === targetId) {
            return sortedBuses[mid];
        }

        if (midId < targetId) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }

    return null;
}

window.linearSearchBus = linearSearchBus;
window.binarySearchBus = binarySearchBus;