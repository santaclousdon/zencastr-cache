/**
 * LRU Cache using Hash Map + Doubly Linked List.
 **/

export class LRUCache<K, V> {
    private capacity: number;
    private map: Map<K, Node<K, V>>;
    private head: Node<K, V>; // dummy head (sentinel)
    private tail: Node<K, V>; // dummy tail (sentinel)

    // optional stats for observability
    private _hits = 0;
    private _misses = 0;
    private _evictions = 0;
    private _sets = 0;
    private _gets = 0;
    private _deletes = 0;

    constructor(capacity: number) {
        if (!Number.isInteger(capacity) || capacity <= 0) {
            throw new Error("Capacity must be a positive integer");
        }
        this.capacity = capacity;
        this.map = new Map<K, Node<K, V>>();

        this.head = { key: undefined as any, value: undefined as any, prev: null, next: null };
        this.tail = { key: undefined as any, value: undefined as any, prev: null, next: null };
        this.head.next = this.tail;
        this.tail.prev = this.head;
    }

    /** Read current capacity */
    getCapacity(): number {
        return this.capacity;
    }

    /** Change capacity; evict if we are over the new limit */
    setCapacity(newCapacity: number): void {
        if (!Number.isInteger(newCapacity) || newCapacity <= 0) {
            throw new Error("Capacity must be a positive integer");
        }
        this.capacity = newCapacity;
        while (this.map.size > this.capacity) {
            this.evictOne();
        }
    }

    /** Number of entries */
    size(): number {
        return this.map.size;
    }

    /** Get value; moves node to MRU position if present */
    get(key: K): V | undefined {
        this._gets++;
        const node = this.map.get(key);
        if (!node) {
            this._misses++;
            return undefined;
        }
        this._hits++;
        this.moveToFront(node);
        return node.value;
    }

    /** Insert or update value; moves node to MRU. Evicts LRU if over capacity. */
    set(key: K, value: V): void {
        this._sets++;
        const node = this.map.get(key);
        if (node) {
            node.value = value;
            this.moveToFront(node);
            return;
        }
        const newNode: Node<K, V> = { key, value, prev: null, next: null };
        this.map.set(key, newNode);
        this.addToFront(newNode);

        if (this.map.size > this.capacity) {
            this.evictOne();
        }
    }

    /** Delete by key; returns true if existed */
    delete(key: K): boolean {
        const node = this.map.get(key);
        if (!node) return false;
        this._deletes++;
        this.removeNode(node);
        this.map.delete(key);
        return true;
    }

    /** Clear all entries */
    clear(): void {
        // rebuild sentinels; let GC clean old nodes
        this.map.clear();
        this.head.next = this.tail;
        this.tail.prev = this.head;
    }

    /** For introspection */
    keys(): K[] {
        const out: K[] = [];
        let cur = this.head.next;
        while (cur && cur !== this.tail) {
            out.push(cur.key);
            cur = cur.next;
        }
        return out;
    }

    /** For introspection */
    values(): V[] {
        const out: V[] = [];
        let cur = this.head.next;
        while (cur && cur !== this.tail) {
            out.push(cur.value);
            cur = cur.next;
        }
        return out;
    }

    /** Stats snapshot */
    stats() {
        return {
            size: this.size(),
            capacity: this.capacity,
            hits: this._hits,
            misses: this._misses,
            evictions: this._evictions,
            sets: this._sets,
            gets: this._gets,
            deletes: this._deletes,
            mruKey: this.head.next && this.head.next !== this.tail ? this.head.next.key : undefined,
            lruKey: this.tail.prev && this.tail.prev !== this.head ? this.tail.prev.key : undefined,
        };
    }

    // ---------------- internal list ops ----------------

    private addToFront(node: Node<K, V>) {
        node.prev = this.head;
        node.next = this.head.next;
        this.head.next!.prev = node;
        this.head.next = node;
    }

    private removeNode(node: Node<K, V>) {
        const prev = node.prev!;
        const next = node.next!;
        prev.next = next;
        next.prev = prev;
        node.prev = null;
        node.next = null;
    }

    private moveToFront(node: Node<K, V>) {
        this.removeNode(node);
        this.addToFront(node);
    }

    private popTail(): Node<K, V> | null {
        const node = this.tail.prev;
        if (!node || node === this.head) return null;
        this.removeNode(node);
        return node;
    }

    private evictOne() {
        const victim = this.popTail();
        if (victim) {
            this.map.delete(victim.key);
            this._evictions++;
        }
    }
}

interface Node<K, V> {
    key: K;
    value: V;
    prev: Node<K, V> | null;
    next: Node<K, V> | null;
}