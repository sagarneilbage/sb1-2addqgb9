# Container Tracking API Setup

This application supports multiple container tracking API providers. The system automatically falls back to mock data if no API keys are configured.

## Supported API Providers

### 1. SeaRates API (Recommended)
**Free Tier:** Available with booking through SeaRates platform
**Website:** https://www.searates.com/integrations/api-tracking-system/

#### Setup Instructions:
1. Visit https://www.searates.com/pricing/tracking-system
2. Sign up for an account
3. Book a shipment through their platform to get free API access, or contact sales for a subscription
4. Get your API key from the dashboard
5. Add to Supabase Edge Function secrets:
   - Secret name: `SEARATES_API_KEY`
   - Value: Your API key

#### API Details:
- Endpoint: `https://tracking.searates.com/get/apiv2`
- Rate limit: Not specified
- Coverage: Multiple carriers worldwide
- Documentation: https://docs.searates.com/reference/tracking/introduction

---

### 2. ShipsGo API
**Free Tier:** Free signup, unlimited API calls
**Website:** https://shipsgo.com/ocean/container-tracking-api

#### Setup Instructions:
1. Visit https://shipsgo.com and sign up
2. Navigate to API settings to generate your API key
3. Add to Supabase Edge Function secrets:
   - Secret name: `SHIPSGO_API_KEY`
   - Value: Your API key

#### API Details:
- Endpoint: `https://api.shipsgo.com/api/v1.5/track/container/{container_number}`
- Rate limit: 100 requests per minute per company
- Coverage: 160+ carriers
- No setup fee or unexpected costs

---

### 3. Terminal49 (Alternative)
**Free Tier:** Developer key for up to 100 containers
**Website:** https://terminal49.com/container-tracking-api

#### Setup Instructions:
1. Visit https://terminal49.com and request a developer key
2. Interfaces with all major ocean carriers and US/Canada terminals
3. Can track by container, B/L, or booking number

**Note:** Integration code not included yet. Contact support if you need this provider.

---

## How to Configure API Keys

### Option 1: Using Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to Edge Functions
3. Select the `track-container` function
4. Add environment variables:
   - `SEARATES_API_KEY` (your SeaRates API key)
   - `SHIPSGO_API_KEY` (your ShipsGo API key)

### Option 2: Using Supabase CLI (if available locally)
```bash
supabase secrets set SEARATES_API_KEY=your_key_here
supabase secrets set SHIPSGO_API_KEY=your_key_here
```

---

## How It Works

The tracking function tries API providers in this order:
1. **SeaRates** (if `SEARATES_API_KEY` is set)
2. **ShipsGo** (if `SHIPSGO_API_KEY` is set and SeaRates failed)
3. **Mock Data** (if no API keys configured or all APIs fail)

### Fallback Behavior
If no API keys are configured, the system uses intelligent mock data that:
- Automatically detects carrier from container number prefix
- Generates realistic tracking data
- Maintains consistency across refreshes (based on container number)
- Perfect for development and testing

---

## Carrier Detection

The system automatically detects carriers from container number prefixes:

| Prefix | Carrier |
|--------|---------|
| MAEU | Maersk Line |
| MSCU | MSC |
| CMAU | CMA CGM |
| CSLU | COSCO |
| OOLU | OOCL |
| HLCU | Hapag-Lloyd |
| ONEU | ONE (Ocean Network Express) |
| YMLU | Yang Ming |
| EITU | Evergreen |
| NYKU | NYK Line |
| And more... | |

---

## Testing Without API Keys

You can test the application without any API keys. The system will:
1. Accept any container number
2. Detect the carrier from the prefix
3. Generate realistic mock tracking data
4. Store everything in the database

Example test container numbers:
- `MAEU1234567` (Maersk)
- `MSCU9876543` (MSC)
- `CMAU5555555` (CMA CGM)

---

## Free API Recommendations

### Best for Most Users: ShipsGo
- ✅ Truly free with signup
- ✅ Unlimited API calls
- ✅ 160+ carriers
- ✅ No credit card required
- ✅ Easy integration

### Best for SeaRates Users: SeaRates API
- ✅ Free if you book shipments through them
- ✅ Comprehensive tracking data
- ✅ Well-documented API
- ⚠️ Requires booking or paid subscription

### Best for Developers: Terminal49
- ✅ Free developer key
- ✅ Up to 100 containers
- ✅ Direct carrier integration
- ⚠️ Limited to 100 containers on free tier

---

## Troubleshooting

### API Not Working
1. Check that environment variables are set correctly in Supabase
2. Verify API key is valid and active
3. Check Edge Function logs for error messages
4. Ensure container number format is correct (11 characters: 4 letters + 7 numbers)

### Mock Data Being Used Instead of Real API
1. Verify environment variables are deployed to the Edge Function
2. Check Edge Function logs for "Successfully fetched from [API]" messages
3. If you see "Using mock data", either no API keys are set or the API calls failed

### Rate Limiting
- SeaRates: Contact support for limits
- ShipsGo: 100 requests/minute per company
- If you hit limits, requests will fail and fall back to mock data

---

## Questions?

For API-specific questions:
- **SeaRates:** https://www.searates.com/contact-us/
- **ShipsGo:** Contact through their website
- **Terminal49:** https://terminal49.com/contact

For application issues, check the Supabase Edge Function logs for detailed error messages.
