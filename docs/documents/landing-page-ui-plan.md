Implementation Plan - Redesign Landing Page with Holographic Civic Hex-Shield
Redesign the CivicAudit landing page (frontend/src/pages/AuthPage.tsx) featuring an interactive, infinite Holographic Civic Hex-Shield (Cyberpunk 3D Radar) visual animation alongside a modern glassmorphic role-selection login/signup panel.

User Choice
The user selected the Holographic Civic Hex-Shield: Cyberpunk 3D Radar concept:

Concentric 3D rotating radar rings with scanning laser sweeps.
Central glowing 3D hexagonal shield core.
Live SHA-256 hash stream ticker.
6 orbiting Nagpur spot ward nodes (Deekshabhoomi, Sitabuldi Fort, Zero Mile, Futala Lake, Koradi Tech, Ambazari Eco-Hub) with live audit badges.
Infinite smooth animation cycle built with Canvas 2D + SVG + Framer Motion.
Proposed Changes
[Frontend UI & Animation]
[NEW] 
CyberpunkRadarAnimation.tsx
Create a dedicated high-performance animation component featuring:
Canvas 2D particle & scanning beam background.
Rotating concentric hexagon grid and 3D radar rings.
Live animated SHA-256 block hash ticker stream.
6 floating Nagpur ward nodes positioned hexagonally, pulsing as the radar beam scans over them:
Deekshabhoomi Ward: Safety & Lighting (99% Verified)
Sitabuldi Fort Zone: Heritage Infra (₹2.4M Allocated)
Zero Mile Marker: Transport Grid (Active Bidding)
Futala Lakefront: Water & Sanitation (SHA-256 Secured)
Koradi Tech Corridor: Energy Grid (Under Audit)
Ambazari Eco-Hub: Grievances (100% Resolved)
Interactive hover state: hovering any ward node pauses the radar sweep and highlights node details.
[MODIFY] 
AuthPage.tsx
Redesign the layout into a split-screen container:
Left Visual Stage: Embed CyberpunkRadarAnimation, platform brand header, real-time civic statistics badges (24 Wards, SHA-256 Ledger, 99.8% Trust Index), and glowing gradient accents.
Right Auth Stage: Glassmorphic panel with interactive role cards (Citizen, Contractor, Admin), smooth tabbed Login/Signup forms, instant demo login helper buttons, error toasts, and responsive layout for mobile/tablet.
Verification Plan
Automated Tests
Validate TypeScript compilation (npm run check or tsc --noEmit).
Manual Verification
Render the redesigned landing page in dev server (npm run dev).
Verify smooth infinite animation loop of the 3D Hex-Shield radar and 6 Nagpur ward nodes.
Test interactive node hovering and responsiveness across desktop & mobile screen sizes.
Verify role selection, login, signup, and demo credential population functions seamlessly.