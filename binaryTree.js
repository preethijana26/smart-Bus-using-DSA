/* ================= PHASE 2 =================
   BINARY TREE + BINARY SEARCH TREE
   SmartBus
================================================ */


/* ================= TREE NODE ================= */

class BusTreeNode {

    constructor(bus) {

        this.bus = bus;

        this.left = null;

        this.right = null;
    }
}


/* ================= BINARY SEARCH TREE ================= */

class BusBST {

    constructor() {

        this.root = null;
    }


    /* ================= INSERT ================= */

    insert(bus) {

        const newNode =
            new BusTreeNode(bus);

        if (this.root === null) {

            this.root = newNode;

            return;
        }

        let current =
            this.root;


        while (true) {

            if (
                bus.id <
                current.bus.id
            ) {

                if (
                    current.left === null
                ) {

                    current.left =
                        newNode;

                    return;
                }

                current =
                    current.left;

            } else {

                if (
                    current.right === null
                ) {

                    current.right =
                        newNode;

                    return;
                }

                current =
                    current.right;
            }
        }
    }


    /* ================= SEARCH ================= */

    search(id) {

        let current =
            this.root;


        while (
            current !== null
        ) {

            if (
                id ===
                current.bus.id
            ) {

                return current.bus;
            }


            if (
                id <
                current.bus.id
            ) {

                current =
                    current.left;

            } else {

                current =
                    current.right;
            }
        }


        return null;
    }


    /* ================= INORDER ================= */

    inorder(
        node = this.root,
        result = []
    ) {

        if (node === null) {

            return result;
        }


        this.inorder(
            node.left,
            result
        );


        result.push(
            node.bus
        );


        this.inorder(
            node.right,
            result
        );


        return result;
    }


    /* ================= PREORDER ================= */

    preorder(
        node = this.root,
        result = []
    ) {

        if (node === null) {

            return result;
        }


        result.push(
            node.bus
        );


        this.preorder(
            node.left,
            result
        );


        this.preorder(
            node.right,
            result
        );


        return result;
    }


    /* ================= POSTORDER ================= */

    postorder(
        node = this.root,
        result = []
    ) {

        if (node === null) {

            return result;
        }


        this.postorder(
            node.left,
            result
        );


        this.postorder(
            node.right,
            result
        );


        result.push(
            node.bus
        );


        return result;
    }
}