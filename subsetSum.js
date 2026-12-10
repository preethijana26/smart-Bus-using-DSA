function subsetSum(numbers, target) {
    if (!Array.isArray(numbers) || numbers.some((number) => !Number.isFinite(number))) {
        throw new TypeError("Numbers must be an array of finite values.");
    }
    if (!Number.isFinite(target)) {
        throw new TypeError("Target must be a finite number.");
    }
    if (target === 0) {
        return { found: true, subset: [], indices: [], sum: 0 };
    }

    const chosenIndices = [];
    const remainingMinimums = new Array(numbers.length + 1).fill(0);
    const remainingMaximums = new Array(numbers.length + 1).fill(0);

    for (let index = numbers.length - 1; index >= 0; index--) {
        remainingMinimums[index] = remainingMinimums[index + 1] + Math.min(numbers[index], 0);
        remainingMaximums[index] = remainingMaximums[index + 1] + Math.max(numbers[index], 0);
        if (!Number.isFinite(remainingMinimums[index]) ||
            !Number.isFinite(remainingMaximums[index])) {
            throw new RangeError("Possible subset sums exceed the supported numeric range.");
        }
    }

    function search(index, currentSum) {
        const tolerance = chosenIndices.length === 0
            ? 0
            : Number.EPSILON *
                Math.max(Number.MIN_VALUE, Math.abs(target), Math.abs(currentSum)) *
                chosenIndices.length;
        if (Math.abs(currentSum - target) <= tolerance) {
            return true;
        }
        if (index >= numbers.length) {
            return false;
        }

        const minimumReachable = currentSum + remainingMinimums[index];
        const maximumReachable = currentSum + remainingMaximums[index];
        if (!Number.isFinite(minimumReachable) || !Number.isFinite(maximumReachable)) {
            throw new RangeError("Possible subset sums exceed the supported numeric range.");
        }
        const boundTolerance = Number.EPSILON *
            Math.max(
                Number.MIN_VALUE,
                Math.abs(target),
                Math.abs(minimumReachable),
                Math.abs(maximumReachable)
            ) * Math.max(1, numbers.length);
        if (target < minimumReachable - boundTolerance ||
            target > maximumReachable + boundTolerance) {
            return false;
        }

        chosenIndices.push(index);
        const includedSum = currentSum + numbers[index];
        if (!Number.isFinite(includedSum)) {
            chosenIndices.pop();
            throw new RangeError("A subset sum exceeds the supported numeric range.");
        }
        if (search(index + 1, includedSum)) {
            return true;
        }
        chosenIndices.pop();

        return search(index + 1, currentSum);
    }

    if (!search(0, 0)) {
        return { found: false, subset: [], indices: [], sum: null };
    }

    const indices = [...chosenIndices];
    const subset = indices.map((index) => numbers[index]);
    return { found: true, subset, indices, sum: subset.reduce((sum, number) => sum + number, 0) };
}

window.subsetSum = subsetSum;
