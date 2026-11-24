# Accredian Backend API

Express and MySQL backend service for the Accredian **Learn and Earn** referral program.

## Features

- Submit referrals with field, email, and duplicate-pair validation
- List all referrals or filter with pagination (`page`, `limit`) and `search`
- Fetch referral summary metrics (`totalReferrals`, `uniqueReferrers`, `uniqueReferees`)
- Retrieve, update, and delete individual referral records
- Health diagnostics endpoint (`GET /health`) checking database connectivity
- In-memory sliding-window rate limiting on write endpoints and defensive HTTP headers

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file from the template:

   ```bash
   cp .env.example .env
   ```

3. Initialize the MySQL schema using `sql/schema.sql`.

4. Start the server:

   ```bash
   npm start
   ```

## API Endpoints

All referral routes are mounted at `/refer-info`, `/refer_info`, and `/api/referrals`.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Service status banner |
| `GET` | `/health` | Database connectivity and uptime check |
| `POST` | `/refer_info` | Create a new referral |
| `GET` | `/refer-info` | List referrals (supports `?page=&limit=&search=`) |
| `GET` | `/refer-info/stats` | Referral aggregate statistics |
| `GET` | `/refer-info/:id` | Get a referral by ID |
| `PATCH` | `/refer-info/:id` | Update referral fields |
| `DELETE` | `/refer-info/:id` | Delete a referral by ID |

## Running Tests

```bash
npm test
```
