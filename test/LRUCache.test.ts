import { describe, it, expect, beforeEach } from 'vitest';
import { LRUCache } from '../src/cache/LRUCache';

describe('LRUCache', () => {
    let cache: LRUCache<string, string>;

    beforeEach(() => {
        cache = new LRUCache<string, string>(3);
    });

    describe('constructor', () => {
        it('should create cache with valid capacity', () => {
            expect(cache.getCapacity()).toBe(3);
            expect(cache.size()).toBe(0);
        });

        it('should throw error for invalid capacity', () => {
            expect(() => new LRUCache(0)).toThrow('Capacity must be a positive integer');
            expect(() => new LRUCache(-1)).toThrow('Capacity must be a positive integer');
            expect(() => new LRUCache(1.5)).toThrow('Capacity must be a positive integer');
        });
    });

    describe('basic operations', () => {
        it('should set and get values', () => {
            cache.set('key1', 'value1');
            expect(cache.get('key1')).toBe('value1');
            expect(cache.size()).toBe(1);
        });

        it('should return undefined for non-existent keys', () => {
            expect(cache.get('nonexistent')).toBeUndefined();
        });

        it('should update existing values', () => {
            cache.set('key1', 'value1');
            cache.set('key1', 'updated');
            expect(cache.get('key1')).toBe('updated');
            expect(cache.size()).toBe(1);
        });

        it('should delete existing keys', () => {
            cache.set('key1', 'value1');
            expect(cache.delete('key1')).toBe(true);
            expect(cache.get('key1')).toBeUndefined();
            expect(cache.size()).toBe(0);
        });

        it('should return false when deleting non-existent keys', () => {
            expect(cache.delete('nonexistent')).toBe(false);
        });
    });

    describe('LRU eviction', () => {
        it('should evict least recently used item when capacity exceeded', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');
            cache.set('key3', 'value3');
            cache.set('key4', 'value4'); // Should evict key1

            expect(cache.get('key1')).toBeUndefined();
            expect(cache.get('key2')).toBe('value2');
            expect(cache.get('key3')).toBe('value3');
            expect(cache.get('key4')).toBe('value4');
            expect(cache.size()).toBe(3);
        });

        it('should update LRU order on access', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');
            cache.set('key3', 'value3');
            
            cache.get('key1'); // Move key1 to most recent
            cache.set('key4', 'value4'); // Should evict key2

            expect(cache.get('key1')).toBe('value1');
            expect(cache.get('key2')).toBeUndefined();
            expect(cache.get('key3')).toBe('value3');
            expect(cache.get('key4')).toBe('value4');
        });
    });

    describe('capacity management', () => {
        it('should change capacity and evict if necessary', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');
            cache.set('key3', 'value3');

            cache.setCapacity(2); // Should evict key1

            expect(cache.getCapacity()).toBe(2);
            expect(cache.size()).toBe(2);
            expect(cache.get('key1')).toBeUndefined();
            expect(cache.get('key2')).toBe('value2');
            expect(cache.get('key3')).toBe('value3');
        });

        it('should throw error for invalid capacity', () => {
            expect(() => cache.setCapacity(0)).toThrow('Capacity must be a positive integer');
            expect(() => cache.setCapacity(-1)).toThrow('Capacity must be a positive integer');
        });
    });

    describe('clear operation', () => {
        it('should clear all entries', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');
            cache.clear();

            expect(cache.size()).toBe(0);
            expect(cache.get('key1')).toBeUndefined();
            expect(cache.get('key2')).toBeUndefined();
        });
    });

    describe('keys and values', () => {
        it('should return keys in MRU order', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');
            cache.get('key1'); // Move to front

            const keys = cache.keys();
            expect(keys[0]).toBe('key1');
            expect(keys[1]).toBe('key2');
        });

        it('should return values in MRU order', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');
            cache.get('key1'); // Move to front

            const values = cache.values();
            expect(values[0]).toBe('value1');
            expect(values[1]).toBe('value2');
        });
    });

    describe('statistics', () => {
        it('should track hits and misses', () => {
            cache.set('key1', 'value1');
            cache.get('key1'); // hit
            cache.get('nonexistent'); // miss

            const stats = cache.stats();
            expect(stats.hits).toBe(1);
            expect(stats.misses).toBe(1);
            expect(stats.sets).toBe(1);
            expect(stats.gets).toBe(2);
        });

        it('should track evictions', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');
            cache.set('key3', 'value3');
            cache.set('key4', 'value4'); // Triggers eviction

            const stats = cache.stats();
            expect(stats.evictions).toBe(1);
        });

        it('should track MRU and LRU keys', () => {
            cache.set('key1', 'value1');
            cache.set('key2', 'value2');

            const stats = cache.stats();
            expect(stats.mruKey).toBe('key2');
            expect(stats.lruKey).toBe('key1');
        });
    });
});