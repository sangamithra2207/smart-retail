# Integrations & Mocking Status

As requested, here is the explicit status of the integrations and data sources in the application:

### 1. Redis Integration
**Status: REAL**
- The application uses a real Redis instance (running via Docker) on `localhost:6379`.
- All Redis operations (caching, sessions, fast lookups) execute against this real Redis server.

### 2. AI Chat Assistant (Anthropic/OpenAI)
**Status: FUNCTIONAL (against local API, mocked LLM fallback)**
- The frontend AIChatAssistant.js correctly makes POST requests to the backend FastAPI endpoint /api/ai/nl-query.
- The FastAPI backend handles the natural language queries. By default, it expects an Anthropic API key (ANTHROPIC_API_KEY). Since the key is set to a mock value, it returns a hardcoded error.

### 3. Endpoint-by-Endpoint Dashboard Data
Here is a breakdown of which specific /api/... routes return real DB data versus mock data:

**FastAPI Backend (ai-service):**
- /nl-query (AI Chat): **MOCKED FALLBACK**. When `ANTHROPIC_API_KEY` is mock, it strictly returns: `{"reply": "LLM Key not configured properly."}`. It does not invoke the local SQL fallback.
- /forecast/{branch_id}: **REAL DB DATA**. Pulls the last 90 days of sales/inventory from MySQL, runs Holt-Winters exponential smoothing, and writes the forecast log back to the database.
- /anomalies/score: **REAL DB DATA**. Pulls real historical sales data and runs an Isolation Forest model on it.
- /cfo-brief: **MOCKED FALLBACK**. When `ANTHROPIC_API_KEY` is mock, it bypasses the DB and returns a static string: `{"recommendation": "Staffing recommendation: Boost cashier coverage on weekends. Inventory recommendation: Reorder high-velocity items immediately."}`.
- /predict-revenue: **REAL DB DATA**. Pulls the last 90 days of revenue from the database and runs Holt-Winters exponential smoothing to forecast baseline revenue and apply simulated price elasticity.
- /shelf-audit: **FULLY NON-FUNCTIONAL**. The endpoint accepts an image upload but completely ignores it, returning a hardcoded, static list of detected shelf gaps and misplaced items. (Do not present this as working)

**Spring Boot Backend (smart-retail-management-system):**
- /api/customer/wishlist/*: **REAL DB DATA**. Hits CustomerFeatureController.java and persists the state in the real MySQL database via WishlistItemRepository (JPA).
- /api/customer/loyalty/*: **REAL DB DATA**. Hits CustomerFeatureController.java and persists transactions in the real MySQL database via LoyaltyTransactionRepository.
- /api/auth/*: **REAL DB DATA**. User authentication is checked against the database via Spring Security. Registration is a single-step standard flow returning a JWT immediately.
