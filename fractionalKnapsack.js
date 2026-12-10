function fractionalKnapsack(items, capacity) {
    if (!Array.isArray(items)) {
        throw new TypeError("Items must be provided as an array.");
    }
    if (!Number.isFinite(capacity) || capacity < 0) {
        throw new RangeError("Capacity must be a finite, non-negative number.");
    }

    const rankedItems = items.map((item, index) => {
        if (!item || !Number.isFinite(item.weight) || item.weight <= 0) {
            throw new RangeError(`Item ${index + 1} must have a positive, finite weight.`);
        }
        if (!Number.isFinite(item.value) || item.value < 0) {
            throw new RangeError(`Item ${index + 1} must have a finite, non-negative value.`);
        }
        const ratio = item.value / item.weight;
        if (!Number.isFinite(ratio)) {
            throw new RangeError(`Item ${index + 1} has a value-to-weight ratio outside the supported numeric range.`);
        }
        return {
            item: { ...item },
            index,
            ratio
        };
    }).sort((left, right) => right.ratio - left.ratio || left.index - right.index);

    let remainingCapacity = capacity;
    let totalWeight = 0;
    let maximumValue = 0;
    const selectedItems = [];

    for (const rankedItem of rankedItems) {
        if (remainingCapacity <= 0) {
            break;
        }

        const weight = Math.min(rankedItem.item.weight, remainingCapacity);
        const fraction = weight / rankedItem.item.weight;
        const value = rankedItem.item.value * fraction;
        const nextMaximumValue = maximumValue + value;
        if (!Number.isFinite(nextMaximumValue)) {
            throw new RangeError("Maximum value exceeds the supported numeric range.");
        }

        selectedItems.push({
            ...rankedItem.item,
            ratio: rankedItem.ratio,
            fraction,
            selectedWeight: weight,
            selectedValue: value
        });
        totalWeight += weight;
        maximumValue = nextMaximumValue;
        remainingCapacity = Math.max(0, remainingCapacity - weight);
    }

    return { selectedItems, totalWeight, maximumValue };
}

window.fractionalKnapsack = fractionalKnapsack;
