function zeroOneKnapsack(items, capacity) {
    if (!Array.isArray(items)) {
        throw new TypeError("Items must be provided as an array.");
    }
    if (!Number.isSafeInteger(capacity) || capacity < 0 || capacity > 10000) {
        throw new RangeError("Capacity must be a whole number between 0 and 10000.");
    }

    const validatedItems = items.map((item, index) => {
        if (!item || !Number.isSafeInteger(item.weight) || item.weight <= 0) {
            throw new RangeError(`Item ${index + 1} must have a positive whole-number weight.`);
        }
        if (!Number.isFinite(item.value) || item.value < 0) {
            throw new RangeError(`Item ${index + 1} must have a finite, non-negative value.`);
        }
        return { ...item };
    });

    const rows = Array.from(
        { length: validatedItems.length + 1 },
        () => new Float64Array(capacity + 1)
    );

    for (let itemIndex = 1; itemIndex <= validatedItems.length; itemIndex++) {
        const item = validatedItems[itemIndex - 1];
        for (let currentCapacity = 0; currentCapacity <= capacity; currentCapacity++) {
            const withoutItem = rows[itemIndex - 1][currentCapacity];
            const withItem = item.weight <= currentCapacity
                ? rows[itemIndex - 1][currentCapacity - item.weight] + item.value
                : -Infinity;
            if (!Number.isFinite(withItem) && withItem !== -Infinity) {
                throw new RangeError("Maximum value exceeds the supported numeric range.");
            }
            rows[itemIndex][currentCapacity] = Math.max(withoutItem, withItem);
        }
    }

    const selectedItems = [];
    let remainingCapacity = capacity;
    for (let itemIndex = validatedItems.length; itemIndex > 0; itemIndex--) {
        if (rows[itemIndex][remainingCapacity] > rows[itemIndex - 1][remainingCapacity]) {
            const item = validatedItems[itemIndex - 1];
            selectedItems.push({ ...item });
            remainingCapacity -= item.weight;
        }
    }
    selectedItems.reverse();

    const totalWeight = selectedItems.reduce((total, item) => total + item.weight, 0);
    return {
        selectedItems,
        totalWeight,
        maximumValue: rows[validatedItems.length][capacity]
    };
}

window.zeroOneKnapsack = zeroOneKnapsack;
