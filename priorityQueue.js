/* ================= PRIORITY QUEUE USING LINKED LIST ================= */

class QueueNode {

    constructor(data) {
        this.data = data;
        this.next = null;
    }
}


class WaitingQueue {

    constructor() {
        this.front = null;
        this.rear = null;
    }


    enqueue(passenger) {

        const newNode =
            new QueueNode(passenger);

        /*
           Lower number = higher priority.

           1 = Physically Challenged
           2 = Senior Citizen
           3 = Normal Passenger

           Equal priority keeps FIFO order.
        */

        // Queue is empty
        if (this.front === null) {

            this.front = newNode;
            this.rear = newNode;

            return;
        }


        // Higher priority than front
        if (
            passenger.priority <
            this.front.data.priority
        ) {

            newNode.next = this.front;

            this.front = newNode;

            return;
        }


        let current = this.front;


        /*
           Move forward until we find the
           correct priority position.

           Using <= keeps equal-priority
           passengers in FIFO order.
        */

        while (
            current.next !== null &&
            current.next.data.priority <=
            passenger.priority
        ) {

            current = current.next;
        }


        newNode.next =
            current.next;

        current.next =
            newNode;


        // New node became the rear
        if (newNode.next === null) {

            this.rear = newNode;
        }
    }


    dequeue() {

        if (this.front === null) {
            return null;
        }

        const passenger =
            this.front.data;

        this.front =
            this.front.next;


        if (this.front === null) {
            this.rear = null;
        }

        return passenger;
    }


    peek() {

        if (this.front === null) {
            return null;
        }

        return this.front.data;
    }


    getAll() {

        const passengers = [];

        let current =
            this.front;

        while (current !== null) {

            passengers.push(
                current.data
            );

            current =
                current.next;
        }

        return passengers;
    }
}