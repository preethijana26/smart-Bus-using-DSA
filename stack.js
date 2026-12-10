/* ================= STACK USING LINKED LIST ================= */

class StackNode {

    constructor(data) {
        this.data = data;
        this.next = null;
    }
}


class HistoryStack {

    constructor() {
        this.top = null;
    }


    push(action) {

        const newNode =
            new StackNode(action);

        newNode.next = this.top;

        this.top = newNode;
    }


    pop() {

        if (this.top === null) {
            return null;
        }

        const removed =
            this.top.data;

        this.top =
            this.top.next;

        return removed;
    }


    peek() {

        if (this.top === null) {
            return null;
        }

        return this.top.data;
    }


    getAll() {

        const records = [];

        let current = this.top;

        while (current !== null) {

            records.push(
                current.data
            );

            current = current.next;
        }

        return records;
    }
}
/* ================= EXPRESSION HANDLING USING STACK ================= */

function evaluateExpression(expression) {

    const values = [];
    const operators = [];


    function applyOperation() {

        const b = values.pop();
        const a = values.pop();
        const operator = operators.pop();

        if (operator === "+") {
            values.push(a + b);
        }

        else if (operator === "-") {
            values.push(a - b);
        }

        else if (operator === "*") {
            values.push(a * b);
        }

        else if (operator === "/") {
            values.push(a / b);
        }
    }


    const tokens =
        expression.match(/\d+|[+\-*/]/g);


    if (!tokens) {
        return null;
    }


    tokens.forEach(function(token) {

        if (!isNaN(token)) {

            values.push(
                Number(token)
            );

        } else {

            while (
                operators.length > 0
            ) {
                applyOperation();
            }

            operators.push(token);
        }
    });


    while (
        operators.length > 0
    ) {
        applyOperation();
    }


    return values.length === 1
        ? values[0]
        : null;
}