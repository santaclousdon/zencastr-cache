import express from "express";
import { LRUCache } from "./cache/LRUCache";

// Config via env
const DEFAULT_CAPACITY = parseInt(process.env.CAPACITY || "1024", 10);
export const cache = new LRUCache<string, unknown>(DEFAULT_CAPACITY);

export function createServer() {
    const app = express();
    app.use(express.json({ limit: "2mb" }));
    app.use(express.urlencoded({ extended: true, limit: "2mb" }));

    // Health
    app.get("/health", (_req, res) => {
        res.json({ ok: true, version: "1.0.0" });
    });

    // Get item
    app.get("/cache/:key", (req, res) => {
        const value = cache.get(req.params.key);
        if (value === undefined) return res.status(404).json({ error: "not_found" });
        res.json({ key: req.params.key, value });
    });

    // Put/Set item (idempotent set)
    app.put("/cache/:key", (req, res) => {
        if (!req.body || !("value" in req.body)) {
            return res.status(400).json({ error: "missing 'value' in body" });
        }
        cache.set(req.params.key, req.body.value);
        res.status(204).send();
    });

    // Delete item
    app.delete("/cache/:key", (req, res) => {
        const existed = cache.delete(req.params.key);
        if (!existed) return res.status(404).json({ error: "not_found" });
        res.status(204).send();
    });

    // Batch set: { items: [{key, value}, ...] }
    app.post("/cache/batch", (req, res) => {
        const items = Array.isArray(req.body?.items) ? req.body.items : null;
        if (!items) return res.status(400).json({ error: "missing items[]" });
        let count = 0;
        for (const it of items) {
            if (typeof it?.key !== "string" || !("value" in it)) continue;
            cache.set(it.key, it.value);
            count++;
        }
        res.json({ written: count });
    });

    // Stats
    app.get("/stats", (_req, res) => {
        res.json(cache.stats());
    });

    // Capacity controls
    app.get("/capacity", (_req, res) => {
        res.json({ capacity: cache.getCapacity() });
    });

    app.post("/capacity", (req, res) => {
        const n = parseInt(String(req.body?.capacity), 10);
        if (!Number.isInteger(n) || n <= 0) return res.status(400).json({ error: "capacity must be positive integer" });
        cache.setCapacity(n);
        res.json({ capacity: cache.getCapacity() });
    });

    return app;
}