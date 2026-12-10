function optimizeSeatPreferences(seatAvailability, passengers) {
    if (!Array.isArray(seatAvailability)) {
        throw new TypeError("Seat availability must be an array.");
    }
    if (!Array.isArray(passengers) || passengers.length === 0) {
        throw new TypeError("At least one passenger preference row is required.");
    }
    if (passengers.length > 10) {
        throw new RangeError("The demonstration supports at most 10 passengers.");
    }

    const allSeats = new Map();
    seatAvailability.forEach((seat) => {
        if (!seat || typeof seat.seatCode !== "string" ||
            typeof seat.available !== "boolean" || !seat.seatCode.trim()) {
            throw new TypeError("Each seat must have a seatCode and an available flag.");
        }

        const seatCode = seat.seatCode.trim().toUpperCase();
        if (allSeats.has(seatCode)) {
            throw new Error(`Duplicate seat in availability data: ${seatCode}.`);
        }
        allSeats.set(seatCode, seat.available);
    });

    const availableSeats = [...allSeats]
        .filter(([, available]) => available)
        .map(([seatCode]) => seatCode)
        .sort((left, right) => {
            const leftMatch = left.match(/^(\d+)([A-Z]+)$/);
            const rightMatch = right.match(/^(\d+)([A-Z]+)$/);
            if (!leftMatch || !rightMatch) {
                return left.localeCompare(right, undefined, { numeric: true });
            }
            return Number(leftMatch[1]) - Number(rightMatch[1]) ||
                leftMatch[2].localeCompare(rightMatch[2]);
        });

    if (availableSeats.length > 20) {
        throw new RangeError("The demonstration supports at most 20 available seats.");
    }

    const seenPassengers = new Set();
    const validatedPassengers = passengers.map((passenger, passengerIndex) => {
        if (!passenger || typeof passenger.passengerId !== "string" ||
            !passenger.passengerId.trim() || !Array.isArray(passenger.preferences)) {
            throw new TypeError(`Passenger ${passengerIndex + 1} needs an ID and a preferences array.`);
        }

        const passengerId = passenger.passengerId.trim();
        const normalizedId = passengerId.toLowerCase();
        if (seenPassengers.has(normalizedId)) {
            throw new Error(`Duplicate passenger ID: ${passengerId}.`);
        }
        seenPassengers.add(normalizedId);

        const seenPreferences = new Set();
        const preferences = new Map();
        passenger.preferences.forEach((preference) => {
            if (!preference || typeof preference.seatCode !== "string" ||
                !preference.seatCode.trim() || !Number.isInteger(preference.score) ||
                preference.score < 1 || preference.score > 5) {
                throw new RangeError("Each preference needs a seat code and an integer score from 1 to 5.");
            }

            const seatCode = preference.seatCode.trim().toUpperCase();
            if (!allSeats.has(seatCode)) {
                throw new Error(`Unknown seat in preferences: ${seatCode}.`);
            }
            if (seenPreferences.has(seatCode)) {
                throw new Error(`Duplicate ${seatCode} preference for ${passengerId}.`);
            }
            seenPreferences.add(seatCode);
            preferences.set(seatCode, preference.score);
        });

        return { passengerId, preferences };
    });

    if (validatedPassengers.length > availableSeats.length) {
        return {
            fulfilled: false,
            requestedCount: validatedPassengers.length,
            availableCount: availableSeats.length,
            assignments: [],
            totalScore: null
        };
    }

    const seatIndexes = new Map(availableSeats.map((seatCode, index) => [seatCode, index]));
    const memo = Array.from({ length: validatedPassengers.length + 1 }, () => new Map());

    function bestScore(passengerIndex, usedSeatsMask) {
        if (passengerIndex === validatedPassengers.length) {
            return 0;
        }
        const cached = memo[passengerIndex].get(usedSeatsMask);
        if (cached !== undefined) {
            return cached;
        }

        let best = -Infinity;
        for (const [seatCode, score] of validatedPassengers[passengerIndex].preferences) {
            const seatIndex = seatIndexes.get(seatCode);
            if (seatIndex === undefined || (usedSeatsMask & (1 << seatIndex)) !== 0) {
                continue;
            }

            const followingScore = bestScore(
                passengerIndex + 1,
                usedSeatsMask | (1 << seatIndex)
            );
            if (followingScore !== -Infinity) {
                best = Math.max(best, score + followingScore);
            }
        }

        memo[passengerIndex].set(usedSeatsMask, best);
        return best;
    }

    const totalScore = bestScore(0, 0);
    if (totalScore === -Infinity) {
        return {
            fulfilled: false,
            requestedCount: validatedPassengers.length,
            availableCount: availableSeats.length,
            assignments: [],
            totalScore: null
        };
    }

    const assignments = [];
    let usedSeatsMask = 0;
    for (let passengerIndex = 0; passengerIndex < validatedPassengers.length; passengerIndex += 1) {
        const passenger = validatedPassengers[passengerIndex];
        const targetScore = bestScore(passengerIndex, usedSeatsMask);
        const choices = [...passenger.preferences]
            .filter(([seatCode]) => seatIndexes.has(seatCode))
            .sort(([seatA], [seatB]) => seatIndexes.get(seatA) - seatIndexes.get(seatB));

        for (const [seatCode, score] of choices) {
            const seatIndex = seatIndexes.get(seatCode);
            if ((usedSeatsMask & (1 << seatIndex)) !== 0) {
                continue;
            }

            const nextMask = usedSeatsMask | (1 << seatIndex);
            if (score + bestScore(passengerIndex + 1, nextMask) === targetScore) {
                assignments.push({ passengerId: passenger.passengerId, seatCode, score });
                usedSeatsMask = nextMask;
                break;
            }
        }
    }

    return {
        fulfilled: true,
        requestedCount: validatedPassengers.length,
        availableCount: availableSeats.length,
        assignments,
        selectedSeats: assignments.map((assignment) => assignment.seatCode),
        totalScore
    };
}

window.optimizeSeatPreferences = optimizeSeatPreferences;
