Root Causes
The Create Report form used a free-text complaintType input while the backend requires one of the database enum values, causing valid-looking submissions to fail Zod validation when the typed text did not exactly match the enum. The form now uses the shared complaint-type enum as its source of truth. 

Report images were collected in the frontend but were not validated consistently by the backend and were not persisted with the report. The backend schema now accepts/validates image payloads, and report creation stores report + image rows in a single DB transaction. 

Report retrieval did not attach stored report images, so citizen/admin detail flows and CV/cost eligibility could not access citizen-uploaded images after creation. Retrieval now attaches serialized image data from report_assets. 

The frontend collapsed create-report API failures into a generic "Failed to create report" error. The mutation now uses the shared API helper so backend validation/auth messages are surfaced to the toast. 

The cost-estimation vision step had comments expecting citizen-uploaded images to be fetched from the report, but it only read request-body images. It now reads stored report images and combines them with admin-added images, preserving the rule that CV runs only from the admin verification/cost flow. 

Report list/detail authorization was too broad for contractors because /api/reports exposed all reports to authenticated users. Admin listing is now admin-only, /api/reports/me returns only reports related to the current user, and detail access denies non-admins unless the report belongs to/relates to them. 

Fixes
frontend/src/pages/CreateReport.tsx

Replaced free-text report type entry with a shared enum-backed selector to match backend Zod/database enum values. 

Added client-side image type, count, and size validation for JPEG/PNG/WebP images before compression/upload. 

Sent images as structured JSON objects instead of a stringified blob so backend validation receives the intended shape. 

shared/constants/report.ts

Exported COMPLAINT_TYPES and its type from the existing enum so frontend and backend use the same report-type source. 

backend/src/zod/report.schema.ts

Added structured report image validation, including MIME whitelist, max count, and size limit. 

Kept optional images truly optional while validating required report fields against the current schema. 

backend/src/controllers/report.controller.ts

Restricted all-report listing to admins. 

Made /api/reports/me return current-user-related reports instead of being citizen-only, allowing contractors to retrieve only assigned/related report data without using the admin list. 

Added non-admin report-detail authorization checks. 

Preserved translation fallback while logging skipped translation errors instead of silently swallowing them. 

Passed validated images into report creation. 

Kept existing admin verification behavior and ensured Admin Verified still triggers the existing cost-estimation pipeline rather than introducing new CV logic. 

backend/src/services/storage/reports.storage.ts

Added image serialization/attachment from report_assets for report lists, current-user reports, available contracts, and single-report retrieval. 

Created reports and report image assets inside one DB transaction so a report is not considered successfully created if required image persistence fails. 

Returned 404-style errors when status updates target nonexistent reports. 

backend/src/controllers/cost-estimation.controller.ts

Loaded citizen-uploaded report images from stored report data before adding any admin-supplied additional images, keeping citizen images out of CV until the admin-only cost flow runs. 

frontend/src/components/ReportCard.tsx

Parsed attached report images defensively and rendered them in the admin/contractor report details dialog without crashing when images are missing or malformed. 

frontend/src/hooks/use-reports.ts

Switched report creation to apiJson, preserving backend status/message details for validation, auth, and server errors. 

frontend/src/pages/Dashboard.tsx

Stopped contractors from fetching the admin all-reports endpoint and used current-user report retrieval for contractor dashboard data instead. 

shared/models/reports.ts

Added the optional images field to the shared Report type so retrieved report payloads can include serialized image data. 

Complete Report Flow
Citizen
→ Create Report uses shared COMPLAINT_TYPES, validates image count/type/size, compresses selected images, and submits JSON to POST /api/reports. 
→ Backend validates required fields and optional image payloads with Zod. 
→ Controller enforces citizen role, translates if possible, logs translation failures, and forwards validated images to storage. 
→ Storage resolves current citizen/admin relationships, creates the report, persists images in report_assets, invalidates report caches, and returns the report with attached images. 
→ Citizen Dashboard uses /api/reports/me and receives only the citizen’s own reports with attached images and display status mapping. 
→ Admin Dashboard uses admin-only /api/reports and sees submitted reports. 
→ Admin opens report details and sees description/images without a white screen if images are absent or malformed. 
→ Admin verifies the report with existing Admin Verified status. 
→ Verification triggers the existing cost-estimation pipeline, and the CV vision step now pulls stored citizen images only inside the admin-only cost flow. 