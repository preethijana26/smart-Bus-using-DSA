function greedySeatAllocation(seatAvailability, requestedCount) {
    if (!Array.isArray(seatAvailability)) {
        throw new TypeError("Seat availability must be an array.");
    }

    if (!Number.isInteger(requestedCount) || requestedCount < 1) {
        throw new RangeError("Requested seat count must be a positive integer.");
    }

    const seenSeats = new Set();
    const availableSeats = [];
    let availableCount = 0;

    seatAvailability.forEach((seat) => {
        if (!seat || typeof seat.seatCode !== "string" ||
            typeof seat.available !== "boolean" || !seat.seatCode.trim()) {
            throw new TypeError("Each seat must have a seatCode and an available flag.");
        }

        const seatCode = seat.seatCode.trim().toUpperCase();
        if (seenSeats.has(seatCode)) {
            throw new Error(`Duplicate seat in availability data: ${seatCode}.`);
        }
        seenSeats.add(seatCode);

        if (seat.available) {
            availableCount += 1;
            availableSeats.push(seatCode);
        }
    });

    if (availableCount < requestedCount) {
        return {
            fulfilled: false,
            requestedCount,
            availableCount,
            selectedSeats: []
        };
    }

    availableSeats.sort((left, right) => {
        const leftMatch = left.match(/^(\d+)([A-Z]+)$/);
        const rightMatch = right.match(/^(\d+)([A-Z]+)$/);
        if (!leftMatch || !rightMatch) {
            return left.localeCompare(right, undefined, { numeric: true });
        }

        return Number(leftMatch[1]) - Number(rightMatch[1]) ||
            leftMatch[2].localeCompare(rightMatch[2]);
    });

    return {
        fulfilled: true,
        requestedCount,
        availableCount,
        selectedSeats: availableSeats.slice(0, requestedCount)
    };
}

window.greedySeatAllocation = greedySeatAllocation;
