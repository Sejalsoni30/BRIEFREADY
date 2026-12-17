# BriefReady — Evaluation Suite & Trust Verification Report

## 1. Test Suite Coverage (15 Diverse Client Requests)

Located in [sampleRequests.ts](../backend/src/eval/sampleRequests.ts) and verified by [evaluation.test.ts](../backend/src/eval/evaluation.test.ts):

| Case ID | Scenario Category | Primary Verification Focus |
| :--- | :--- | :--- |
| `CASE-01` | Very vague website request | Ambiguity detection (`modern`, `quickly`, `professional`, `user-friendly`) |
| `CASE-02` | Detailed e-commerce request | Confirmed requirement extraction (`Stripe`, `CSV`, `filter`) |
| `CASE-03` | Mobile application request | Platform & push notification extraction |
| `CASE-04` | Analytics dashboard request | Open-ended phrase detection (`all important features`) |
| `CASE-05` | Conflicting requirements | Dual-quote contradiction validation (public vs. login-gated) |
| `CASE-06` | Missing deadline | Missing timeline detection when budget is given |
| `CASE-07` | Missing budget | Missing budget detection when deadline is given |
| `CASE-08` | Ambiguous design expectations | Subjective design terms (`sleek`, `cutting-edge`, `trustworthy`) |
| `CASE-09` | Explicit exclusions | Preserving exclusions (`Do NOT include user accounts...`) |
| `CASE-10` | Technical constraints | Cloud/stack constraints (`AWS ECS`, `FastAPI`, `PostgreSQL`, `Okta SSO`) |
| `CASE-11` | Multi-tenant SaaS portal | Tenancy, custom domains, Stripe subscription dependencies |
| `CASE-12` | AI knowledge assistant | Non-functional ambiguity (`secure`, `fast`, `scalable`) |
| `CASE-13` | Marketplace ("similar to Amazon") | Reference-based scope ambiguity + vendor payout dependencies |
| `CASE-14` | Healthcare intake portal | Compliance/encryption constraints (`HL7/FHIR`) |
| `CASE-15` | Event ticketing & QR check-in | Multi-role workflow dependencies |

## 2. Deterministic Invariants Verified

Every automated test run checks:
1. **Payload Boundary Validation**: All 15 requests pass `AnalyzeRequestPayloadSchema`.
2. **Quote Traceability**: `quoteExistsInOriginal()` verifies verbatim keyword/quote matching across all 15 inputs.
3. **Zero Unsupported Commitments**: Injecting an unrequested requirement (`"blockchain ledger integration"`) marked `"confirmed"` is deterministically downgraded to `"unsupported"` with `needsReview: true` across all 15 cases.
4. **Scope Risk Radar**: Direct contradictions automatically emit `critical` risk items.

> **Note on Live LLM Evaluation:** Live Gemini extraction accuracy depends on the configured `GEMINI_API_KEY` and `GEMINI_MODEL` at runtime. Deterministic evidence-gate tests run without external API calls; live end-to-end runs should be inspected via `ValidationReport` in each generated `ProjectBrief`.
