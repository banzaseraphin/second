# Security Guard Patrol Platform - TODO

## Phase 1: Database Schema & Authentication Setup
- [x] Create database schema: users table with roles (guard, controller, admin)
- [x] Create areas table: location/zone data with QR code assignments
- [x] Create qr_codes table: QR code data linked to areas
- [x] Create patrol_scans table: track when guards scan QR codes
- [x] Create patrol_hours table: hourly status tracking (green/red) per guard per area
- [x] Create worker_requests table: controller requests to add/remove workers (pending approval)
- [x] Create guard_assignments table: link guards to areas/zones
- [x] Set up pre-seeded admin account with unique system ID
- [x] Implement role-based access control (RBAC) middleware
- [x] Create database migration and apply to live database

## Phase 2: Authentication Flows
- [x] Build guard sign-up page with email, password, name
- [x] Build guard sign-in page
- [x] Build controller sign-up page with email, password, name
- [x] Build controller sign-in page
- [x] Build admin login page (system ID + password only)
- [x] Implement session management and JWT tokens
- [x] Add logout functionality for all roles
- [x] Create role-based route protection

## Phase 3: UI Design & Premium Styling
- [x] Choose elegant color palette and typography (premium look)
- [x] Set up global CSS variables and Tailwind theme
- [x] Create reusable component library (buttons, cards, modals, etc.)
- [x] Design navigation patterns for each role
- [x] Implement responsive mobile-first design
- [x] Add smooth animations and micro-interactions
- [x] Create loading states and empty states
- [x] Test accessibility across all components

## Phase 4: Security Guard Features
- [x] Build guard dashboard with assigned areas
- [ ] Implement QR code scanner (mobile-friendly camera interface)
- [ ] Create QR code scanning logic and validation
- [x] Build patrol tracking display (hourly status: green/red)
- [ ] Create guard profile page (view/edit name, password, profile picture)
- [ ] Implement profile picture upload to S3
- [ ] Add real-time patrol status updates
- [ ] Create guard patrol history view
- [ ] Build mobile-optimized QR scanning flow

## Phase 5: Controller Dashboard
- [ ] Build controller main dashboard
- [ ] Create real-time patrol report view for all assigned guards
- [ ] Implement worker management interface
- [ ] Build "add worker" request form with approval workflow
- [ ] Build "remove worker" request form with approval workflow
- [ ] Create request status tracking (pending/approved/rejected)
- [ ] Display list of pending requests awaiting admin approval
- [ ] Implement real-time updates for patrol status
- [ ] Add filtering and search for guards/areas

## Phase 6: Administrator Dashboard
- [ ] Build admin main dashboard with overview statistics
- [ ] Create controller management interface
- [ ] Create guard management interface
- [ ] Build approval workflow interface for worker requests
- [ ] Implement approve/reject functionality for add/remove requests
- [ ] Create area/zone management interface
- [ ] Build QR code assignment interface (link QR codes to areas)
- [ ] Create guard-to-area assignment interface
- [ ] Add user management (view, edit, deactivate users)
- [ ] Implement audit logging for all admin actions

## Phase 7: Reporting System
- [ ] Build calendar component for date selection
- [ ] Create time picker for filtering by time
- [ ] Build report view with all patrol data
- [ ] Implement filtering by day and time
- [ ] Create real-time status indicator (current patrol progress)
- [ ] Build report export functionality (optional)
- [ ] Add detailed patrol history per guard
- [ ] Create area-wise patrol summary
- [ ] Implement live updates without page refresh

## Phase 8: Real-time Updates & Mobile Optimization
- [ ] Implement WebSocket or polling for real-time updates
- [ ] Test QR scanner on various mobile devices
- [ ] Optimize mobile UI for small screens
- [ ] Add mobile-specific touch interactions
- [ ] Test responsive design across breakpoints
- [ ] Implement offline fallback for critical features
- [ ] Add loading indicators for async operations
- [ ] Test all features on mobile browsers

## Phase 9: Testing, Polishing & Delivery
- [ ] Write vitest unit tests for critical functions
- [ ] Test authentication flows across all roles
- [ ] Test QR code scanning and patrol tracking
- [ ] Test approval workflows
- [ ] Test real-time updates
- [ ] Perform cross-browser testing
- [ ] Perform mobile device testing
- [ ] Fix any bugs or UI inconsistencies
- [ ] Create user documentation
- [ ] Final polish and refinement
- [ ] Create final checkpoint and deliver to user
