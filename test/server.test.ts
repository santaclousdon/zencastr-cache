import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createServer } from '../src/server';
import { cache } from '../src/server';

describe('Cache Server API', () => {
    const app = createServer();

    beforeEach(() => {
        cache.clear();
    });

    describe('GET /health', () => {
        it('should return health status', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            expect(response.body).toEqual({
                ok: true,
                version: '1.0.0'
            });
        });
    });

    describe('Cache operations', () => {
        describe('PUT /cache/:key', () => {
            it('should set a cache value', async () => {
                await request(app)
                    .put('/cache/testkey')
                    .send({ value: 'testvalue' })
                    .expect(204);

                expect(cache.get('testkey')).toBe('testvalue');
            });

            it('should return 400 for missing value', async () => {
                const response = await request(app)
                    .put('/cache/testkey')
                    .send({})
                    .expect(400);

                expect(response.body.error).toBe("missing 'value' in body");
            });

            it('should handle complex values', async () => {
                const complexValue = { nested: { data: [1, 2, 3] }, flag: true };
                
                await request(app)
                    .put('/cache/complex')
                    .send({ value: complexValue })
                    .expect(204);

                expect(cache.get('complex')).toEqual(complexValue);
            });
        });

        describe('GET /cache/:key', () => {
            it('should get existing cache value', async () => {
                cache.set('testkey', 'testvalue');

                const response = await request(app)
                    .get('/cache/testkey')
                    .expect(200);

                expect(response.body).toEqual({
                    key: 'testkey',
                    value: 'testvalue'
                });
            });

            it('should return 404 for non-existent key', async () => {
                const response = await request(app)
                    .get('/cache/nonexistent')
                    .expect(404);

                expect(response.body.error).toBe('not_found');
            });
        });

        describe('DELETE /cache/:key', () => {
            it('should delete existing key', async () => {
                cache.set('testkey', 'testvalue');

                await request(app)
                    .delete('/cache/testkey')
                    .expect(204);

                expect(cache.get('testkey')).toBeUndefined();
            });

            it('should return 404 for non-existent key', async () => {
                const response = await request(app)
                    .delete('/cache/nonexistent')
                    .expect(404);

                expect(response.body.error).toBe('not_found');
            });
        });

        describe('POST /cache/batch', () => {
            it('should batch set multiple items', async () => {
                const items = [
                    { key: 'key1', value: 'value1' },
                    { key: 'key2', value: 'value2' },
                    { key: 'key3', value: { nested: true } }
                ];

                const response = await request(app)
                    .post('/cache/batch')
                    .send({ items })
                    .expect(200);

                expect(response.body.written).toBe(3);
                expect(cache.get('key1')).toBe('value1');
                expect(cache.get('key2')).toBe('value2');
                expect(cache.get('key3')).toEqual({ nested: true });
            });

            it('should handle invalid items gracefully', async () => {
                const items = [
                    { key: 'valid', value: 'value1' },
                    { invalid: 'item' }, // missing key
                    { key: 'missing_value' }, // missing value
                    { key: 'valid2', value: 'value2' }
                ];

                const response = await request(app)
                    .post('/cache/batch')
                    .send({ items })
                    .expect(200);

                expect(response.body.written).toBe(2);
                expect(cache.get('valid')).toBe('value1');
                expect(cache.get('valid2')).toBe('value2');
            });

            it('should return 400 for missing items array', async () => {
                const response = await request(app)
                    .post('/cache/batch')
                    .send({})
                    .expect(400);

                expect(response.body.error).toBe('missing items[]');
            });
        });
    });

    describe('Stats and capacity', () => {
        describe('GET /stats', () => {
            it('should return cache statistics', async () => {
                cache.set('key1', 'value1');
                cache.get('key1');
                cache.get('nonexistent');

                const response = await request(app)
                    .get('/stats')
                    .expect(200);

                expect(response.body).toMatchObject({
                    size: expect.any(Number),
                    capacity: expect.any(Number),
                    hits: expect.any(Number),
                    misses: expect.any(Number),
                    sets: expect.any(Number),
                    gets: expect.any(Number)
                });
            });
        });

        describe('GET /capacity', () => {
            it('should return current capacity', async () => {
                const response = await request(app)
                    .get('/capacity')
                    .expect(200);

                expect(response.body).toEqual({
                    capacity: expect.any(Number)
                });
            });
        });

        describe('POST /capacity', () => {
            it('should update capacity', async () => {
                const response = await request(app)
                    .post('/capacity')
                    .send({ capacity: 100 })
                    .expect(200);

                expect(response.body.capacity).toBe(100);
                expect(cache.getCapacity()).toBe(100);
            });

            it('should return 400 for invalid capacity', async () => {
                const response = await request(app)
                    .post('/capacity')
                    .send({ capacity: -1 })
                    .expect(400);

                expect(response.body.error).toBe('capacity must be positive integer');
            });

            it('should handle float capacity by truncating to integer', async () => {
                const response = await request(app)
                    .post('/capacity')
                    .send({ capacity: 1.5 })
                    .expect(200);

                expect(response.body.capacity).toBe(1);
            });
        });
    });

    describe('Integration scenarios', () => {
        it('should handle cache eviction scenario', async () => {
            // Set small capacity
            await request(app)
                .post('/capacity')
                .send({ capacity: 2 });

            // Fill cache
            await request(app).put('/cache/key1').send({ value: 'value1' });
            await request(app).put('/cache/key2').send({ value: 'value2' });
            
            // Add third item, should evict first
            await request(app).put('/cache/key3').send({ value: 'value3' });

            // Verify eviction
            await request(app).get('/cache/key1').expect(404);
            await request(app).get('/cache/key2').expect(200);
            await request(app).get('/cache/key3').expect(200);
        });

        it('should update LRU order on access', async () => {
            await request(app)
                .post('/capacity')
                .send({ capacity: 2 });

            await request(app).put('/cache/key1').send({ value: 'value1' });
            await request(app).put('/cache/key2').send({ value: 'value2' });
            
            // Access key1 to make it most recent
            await request(app).get('/cache/key1').expect(200);
            
            // Add key3, should evict key2 (now LRU)
            await request(app).put('/cache/key3').send({ value: 'value3' });

            await request(app).get('/cache/key1').expect(200);
            await request(app).get('/cache/key2').expect(404);
            await request(app).get('/cache/key3').expect(200);
        });
    });
});