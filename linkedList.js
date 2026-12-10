/* ================= LINKED LIST ================= */

class ReservationNode {

    constructor(data) {
        this.data = data;
        this.next = null;
    }
}


class ReservationLinkedList {

    constructor() {
        this.head = null;
    }


    add(data) {

        const newNode =
            new ReservationNode(data);

        if (this.head === null) {
            this.head = newNode;
            return;
        }

        let current = this.head;

        while (current.next !== null) {
            current = current.next;
        }

        current.next = newNode;
    }

delete(bookingId) {

    if (this.head === null) {
        return false;
    }

    if (this.head.data.bookingId === bookingId) {
        this.head = this.head.next;
        return true;
    }

    let current = this.head;

    while (
        current.next !== null &&
        current.next.data.bookingId !== bookingId
    ) {
        current = current.next;
    }

    if (current.next === null) {
        return false;
    }

    current.next = current.next.next;

    return true;
}
    getAll() {

        const records = [];

        let current = this.head;

        while (current !== null) {

            records.push(current.data);

            current = current.next;
        }

        return records;
    }
}