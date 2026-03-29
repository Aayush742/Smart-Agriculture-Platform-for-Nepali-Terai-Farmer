# Weather Setup (Open-Meteo)

## Step 1: No API Key Required

This project now uses [Open-Meteo](https://open-meteo.com/) for weather data.
No weather API key is needed in `backend/.env`.

## Step 2: Restart the Backend Server

After adding the API key, restart your backend server:
- Stop the current server (Ctrl+C in the terminal)
- Start it again: `npm run backend` or `cd backend && npm start`

## Example .env file structure:

```
DATABASE_URL=postgres://username:password@localhost:5432/agriculture_db
PORT=5000
JWT_SECRET=your_jwt_secret_key
```

## Notes:

- Open-Meteo does not require API keys for standard usage
- Weather is fetched live from latitude/longitude
- Make sure your `.env` file is in the `backend` folder, not the root folder

## Troubleshooting:

- If weather fails, check:
  1. Backend server is running
  2. Latitude/longitude values are valid
  3. Internet access to `api.open-meteo.com` is available

