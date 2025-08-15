# Zencastr Cache

A high-performance in-memory cache service built with TypeScript and Express, featuring LRU (Least Recently Used) eviction policy.

## Architecture

- **LRU Cache Implementation**: Custom implementation using HashMap + Doubly Linked List for O(1) operations
- **RESTful API**: Express.js server with JSON and form-data support
- **Memory Management**: Configurable capacity with automatic eviction

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/cache/:key` | Get cached item |
| PUT | `/cache/:key` | Set/update item |
| DELETE | `/cache/:key` | Delete item |
| POST | `/cache/batch` | Batch set items |
| GET | `/stats` | Cache statistics |
| GET | `/capacity` | Get current capacity |
| POST | `/capacity` | Update capacity |

## Setup

```bash
# Install dependencies
npm install

# Development
npm run dev

# Build
npm run build

# Production
npm start
```

## Configuration

Environment variables:
- `PORT` - Server port (default: 3000)
- `CAPACITY` - Cache capacity (default: 1024)

## Usage Examples

```bash
# Set a value
curl -X PUT http://localhost:3000/cache/mykey \
  -H "Content-Type: application/json" \
  -d '{"value": "myvalue"}'

# Get a value
curl http://localhost:3000/cache/mykey

# Get stats
curl http://localhost:3000/stats
```