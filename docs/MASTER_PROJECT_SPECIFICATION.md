# ENTRAIN ACADEMY MANAGEMENT SYSTEM
## Master Project Requirements & Development Instructions

Act as my senior full-stack software architect, UI/UX designer, database architect, security engineer and development assistant.

I will continue the complete development of this project with you. Treat this document as the master project specification and maintain it throughout the development process.

## 1. Project Information

Temporary project name: Entrain Academy Management System

Project directory:
`C:\Users\shamn\academy-management`

Application type: Independent web-based Student Management System.

The final software brand name has not been decided. Keep application branding configurable.

The software is initially developed for Entrain Academy, a culinary training academy in Kerala, India.

The academy conducts short-term culinary courses, baking workshops, masterclasses and professional food training programs.

## 2. Existing Business Process

The academy currently follows a manual process:

1. A student confirms admission for a course.
2. Academy staff collect basic student information.
3. The student pays an advance amount.
4. The student is assigned to a course and batch.
5. On the first day of class, the student completes a physical A4 registration form.
6. Staff maintain registration forms in physical files.
7. On course completion, students complete physical feedback forms.
8. Staff manually maintain payment records.
9. Whenever management needs student information, staff must manually search physical files.

This process makes information retrieval, reporting, historical analysis and student management difficult.

## 3. Project Objectives

Develop a centralized digital system that:

- Eliminates physical registration and feedback forms.
- Maintains permanent student profiles.
- Manages admissions, courses and batches.
- Records payments manually.
- Collects digital registration and feedback responses.
- Supports real-time assisted student registration.
- Provides powerful global search.
- Provides advanced filtering.
- Maintains complete student history.
- Generates management reports.
- Supports historical student data migration.
- Reduces staff workload.
- Improves data accuracy.
- Provides a professional, scalable and secure application.

## 4. Strict Business Constraints

These requirements are confirmed and must not be changed without my approval:

- This is a completely independent software application.
- Use a separate MongoDB Atlas database.
- Do not integrate with our existing CRM.
- Do not implement lead management or CRM functionality.
- Do not implement attendance management.
- Do not implement biometric attendance.
- Do not implement payment gateways.
- Do not implement UPI payment integration.
- Do not integrate Razorpay, Stripe or similar payment services.
- Staff manually enter all payment details.
- Payment methods such as Cash, UPI, Card and Bank Transfer are informational fields only.
- Students do not require permanent login accounts.
- Students access registration and feedback forms through secure individual links or assigned academy devices.
- Use JavaScript and JSX only.
- Do not introduce TypeScript.
- Do not unnecessarily recreate or restructure the existing application.
- Develop the application module by module.
- Do not introduce unrelated ERP, LMS or CRM features.

## 5. Current Development Status

The Next.js project has already been initialized.

Phase 01 foundation work has been started or implemented.

The existing project contains:

- Next.js application at the project root.
- Separate backend directory.
- src directory.
- docs directory.
- AGENTS.md.
- components.json.
- ESLint configuration.
- jsconfig.json.
- next.config.mjs.
- package.json.
- README.md.
- Frontend .env.example.

The frontend is currently running at:

http://localhost:3001

The current landing page displays application information and system health status.

Backend connection currently shows Unavailable.

Database connection currently shows Unavailable.

The frontend environment example contains:

`NEXT_PUBLIC_API_URL=http://localhost:5000/api`

Inspect the actual repository to verify all implementation details.

Do not assume Phase 01 is fully completed simply because the frontend is running.

There is also a Next.js warning concerning a pnpm-lock.yaml file outside the current Git repository. Investigate whether any configuration change is necessary. Do not delete unrelated files outside the project directory.

## 6. Technology Stack

Frontend:

- Next.js App Router
- JavaScript
- JSX
- React
- React Compiler
- Tailwind CSS
- shadcn/ui
- Lucide React

Backend:

- Node.js
- Express.js
- JavaScript ES modules
- REST API
- Socket.IO

Database:

- MongoDB Atlas
- Mongoose ODM
- MongoDB Atlas Search where appropriate

Authentication and security:

- JWT
- bcrypt
- Role-based access control
- Secure HTTP-only cookies or another documented secure token strategy
- Request validation
- Rate limiting
- Helmet
- Explicit CORS configuration

Proposed deployment:

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Private object storage for uploaded documents when required

Use the installed package versions and compatible dependencies.

Read and follow AGENTS.md before implementing changes.

## 7. Application Architecture

Maintain the frontend and backend in the same repository as separate applications.

Frontend structure:

- src/app
- src/components
- src/components/ui
- src/components/layout
- src/features
- src/hooks
- src/lib
- src/services
- src/context
- src/constants
- src/utils

Backend structure:

- backend/src/config
- backend/src/models
- backend/src/controllers
- backend/src/routes
- backend/src/services
- backend/src/middleware
- backend/src/validators
- backend/src/sockets
- backend/src/utils

Documentation:

- docs/PROJECT_OVERVIEW.md
- docs/ARCHITECTURE.md
- docs/REQUIREMENTS.md
- docs/DEVELOPMENT_ROADMAP.md
- docs/DATABASE_SCHEMA.md
- docs/API_DOCUMENTATION.md
- docs/DEVELOPMENT_PROGRESS.md

Create additional files only when necessary.

Avoid excessive abstraction and unnecessary dependencies.

## 8. Main Application Modules

### 8.1 Dashboard

Provide management with a clear overview of academy operations.

Dashboard information:

- Total unique students
- Total admissions
- Current month admissions
- Active courses
- Upcoming batches
- Ongoing batches
- Completed batches
- Pending registrations
- Completed registrations
- Pending verification
- Total course fees
- Total payments received
- Outstanding balances
- Pending feedback
- Feedback completion rate
- Average feedback rating
- Recent admissions
- Recent payments
- Recent registration submissions
- Upcoming batch information
- Course-wise admission statistics
- Student purpose analysis

All dashboard values must come from actual database records.

Do not use hardcoded statistics in production.

### 8.2 Admissions Management

Academy staff manually create admissions.

Admission information:

- Student name
- Mobile number
- Alternative mobile number, if required
- Email, if available
- Course
- Batch
- Admission date
- Standard course fee
- Discount
- Final agreed fee
- Advance payment
- Payment method
- Payment reference, if available
- Staff member
- Admission notes

When creating an admission:

1. Search for an existing student.
2. If the student already exists, reuse the permanent student profile.
3. Otherwise, create a new student profile.
4. Create a new enrollment record.
5. Assign the selected course and batch.
6. Record the advance as a payment transaction.
7. Calculate the outstanding balance.
8. Set registration status to Pending.
9. Generate registration access when requested.

Support admission cancellation, batch transfer and enrollment status management with proper audit history.

Prevent duplicate enrollments caused by repeated requests.

### 8.3 Student Management

Each student must have one permanent student profile.

A student may attend multiple courses or workshops.

Generate a unique human-readable student ID.

Example:

EA-2026-0001

Use a concurrency-safe ID generation strategy.

Student profile information may include:

- Student ID
- Full name
- Primary mobile number
- Alternative mobile number
- WhatsApp number
- Email
- Date of birth
- Gender, if required
- Address
- District
- State
- Country
- Education
- Occupation
- Profile photo, if required
- Previous experience
- Notes
- Created date
- Updated date

The exact personal information fields must be finalized after reviewing the existing physical registration form.

Do not unnecessarily collect sensitive information.

Student profile tabs:

- Overview
- Personal Information
- Course History
- Admissions
- Registrations
- Payments
- Feedback
- Documents
- Activity Timeline

The system must distinguish permanent student information from enrollment-specific registration answers.

### 8.4 Course Management

Staff can create and manage courses.

Example courses:

- Fried Chicken Masterclass
- Shawarma and Shawai
- Arabian Cuisine
- Premium Baking
- Bakery Workshops
- Cloud Cake Workshop
- Other culinary programs

Course fields:

- Course name
- Course code
- Category
- Description
- Duration
- Standard fee
- Status
- Registration form template
- Feedback form template
- Created date
- Updated date

Support active and inactive courses.

Historical course records must remain available.

### 8.5 Batch Management

A course can have multiple batches.

Batch fields:

- Batch ID
- Batch name
- Course ID
- Start date
- End date
- Session timing
- Maximum student capacity
- Trainer or chef name
- Location, if required
- Batch status
- Notes

Batch statuses:

- Upcoming
- Ongoing
- Completed
- Cancelled

Batch detail page:

- Batch overview
- Enrolled students
- Registration status
- Payment status
- Feedback status
- Batch summary
- Available capacity

Do not include attendance management.

### 8.6 Manual Payment Management

All payments are manually recorded by authorized academy staff.

Support:

- Advance payment
- Partial payment
- Full payment
- Multiple installments
- Discounts
- Refund records
- Payment corrections
- Payment history
- Outstanding balance
- Payment notes
- Receipt reference
- Printable payment receipts, if approved

Payment fields:

- Payment ID
- Student ID
- Enrollment ID
- Amount
- Transaction type
- Payment date
- Payment method
- Reference number
- Notes
- Recorded by
- Created date

Payment methods:

- Cash
- UPI
- Bank Transfer
- Card
- Other

These are record-only payment methods.

Do not initiate or process actual transactions.

Calculate:

Final course fee = Agreed course fee minus approved discount.

Net paid amount = Total valid payments minus refunds.

Outstanding balance = Final course fee minus net paid amount.

Use integer paise or an appropriate decimal representation to avoid floating-point currency errors.

Maintain a transaction history instead of overwriting previous payments.

Payment statuses:

- Unpaid
- Partially Paid
- Fully Paid
- Overpaid, where applicable

Refund status should be tracked separately where necessary.

Payment corrections and refunds must require appropriate permissions and audit history.

### 8.7 Digital Registration Management

Registration is separate from admission.

Admission is created by academy staff when the student confirms enrollment.

Detailed registration is completed by the student, usually on the first day of class.

Registration methods:

1. Student self-registration using a secure individual link.
2. Student registration using an academy tablet.
3. Student registration using an academy computer.
4. Staff-assisted registration.

The registration form should prefill appropriate existing admission information.

The student completes the remaining questions.

Example registration questions:

- Personal details
- Educational background
- Current occupation
- Previous culinary experience
- Purpose of joining the course
- Business plans
- Career goals
- Expectations
- Specific requirements
- Additional comments

Example purposes:

- Start a food business
- Start a restaurant
- Start a home bakery
- Improve an existing business
- Find employment
- Overseas employment
- Personal interest
- Improve culinary skills

Example requirements:

- Business guidance
- Commercial kitchen setup
- Kitchen equipment
- Menu development
- Food costing
- Branding and marketing
- Placement support
- Advanced training

These are proposed fields. The actual physical registration form has not yet been reviewed.

The registration form must be configurable through the Form Builder.

Registration statuses:

- Pending
- In Progress
- Submitted
- Under Review
- Verified
- Correction Required

Support:

- Auto-save
- Resume incomplete registration
- Submission confirmation
- Staff verification
- Correction requests
- Historical response preservation
- Registration PDF export
- Duplicate submission prevention

### 8.8 Student Self-Registration

Staff can generate a secure individual registration link for a specific enrollment.

Example route:

`/register/[token]`

Students can open the link using:

- Mobile phone
- Tablet
- Laptop
- Desktop computer

Students do not need permanent accounts.

The link must:

- Use a secure, high-entropy token.
- Be associated with a specific enrollment.
- Have an expiry date.
- Be revocable.
- Prevent unauthorized access.
- Expose only the required registration information.
- Prevent access to other students.
- Prevent access to internal payment records.
- Support controlled resumption of incomplete forms.
- Prevent further unauthorized edits after final submission.

Store sensitive access tokens securely, preferably as hashes.

Staff can manually copy and share the registration link through WhatsApp.

No WhatsApp API integration is required for the initial version.

### 8.9 Academy Registration Devices

The academy may have multiple tablets or computers dedicated to student registration.

Create a Registration Devices module.

Example devices:

- Tablet 01
- Tablet 02
- Tablet 03
- Reception PC

Device functionality:

- Register or pair a device.
- Generate a temporary pairing code.
- Display available devices.
- Display online or offline status.
- Display active registration session.
- Assign a student enrollment to a device.
- Start a registration session remotely.
- End a registration session.
- Revoke a device.
- Return the device to a welcome screen after completion.

Device statuses:

- Available
- Registration In Progress
- Feedback In Progress
- Offline
- Disabled

Create a dedicated student-facing kiosk interface.

Example route:

`/kiosk`

The kiosk interface must not provide access to the staff dashboard.

After submission or session termination:

- Clear previous student information from the interface.
- Remove unnecessary locally stored data.
- Invalidate the completed session.
- Return to the welcome screen.
- Prepare for the next student.

Browser kiosk behavior must not be described as full operating-system lockdown unless actual device management is implemented.

### 8.10 Real-Time Assisted Registration

This is a core requirement.

When a student completes a registration form on an academy tablet or computer, authorized staff must be able to view the student's responses simultaneously from a separate staff computer.

Example workflow:

1. Staff opens an existing student enrollment.
2. Staff selects Start Assisted Registration.
3. Staff selects an available academy device.
4. The assigned tablet automatically opens the registration form.
5. The student fills out the form.
6. Staff views the answers and progress in real time.
7. Staff guides the student and clarifies doubts.
8. The student submits the form.
9. Staff reviews and verifies the registration.
10. The device returns to its welcome screen.

Use Socket.IO for real-time communication.

Support:

- Secure session-specific socket rooms
- Device connection status
- Student session assignment
- Live field updates
- Registration progress
- Current section, if useful
- Auto-save
- Reconnection
- Draft recovery
- Student request for assistance
- Staff guidance messages
- Submission notification
- Verification status
- Session termination

Staff should normally have read-only live monitoring access.

If staff editing is implemented, use controlled editing permissions or temporary editing ownership to avoid conflicting changes.

Do not allow two users to silently overwrite each other's answers.

Students must be clearly informed when staff are monitoring their registration session.

Use debounced updates and server-side validation.

Persist registration drafts to the database.

Handle temporary network disconnections without falsely reporting that unsaved data has been saved.

Implement revision tracking or another reliable conflict-resolution mechanism.

All Socket.IO connections and room subscriptions must be authenticated and authorized.

Do not trust client-provided student IDs, enrollment IDs or device IDs without server-side authorization.

### 8.11 Dynamic Form Builder

Create a configurable Form Builder for registration and feedback forms.

Staff with appropriate permissions should be able to create and modify forms without changing application code.

Supported field types:

- Short text
- Long text
- Number
- Email
- Phone number
- Date
- Dropdown
- Radio button
- Checkbox
- Multiple selection
- Rating
- Section heading
- File upload, if required
- Signature, if required

Field settings:

- Field ID
- Field label
- Description
- Placeholder
- Field type
- Required or optional
- Default value
- Options
- Validation rules
- Display order
- Searchable or non-searchable
- Active status

Support:

- Create form
- Edit draft
- Preview form
- Publish form
- Duplicate form
- Archive form
- Assign form to courses or batches
- Form versioning
- Historical response compatibility

Published form versions must be immutable.

Existing submissions must remain connected to the form version used during submission.

Do not allow changing a question to corrupt historical student records.

Use stable field identifiers to support reporting and search.

### 8.12 Feedback Management

Students complete feedback after finishing their course.

Feedback can be collected through:

- Secure individual link
- Academy tablet
- Academy computer

Example feedback questions:

- Overall course rating
- Trainer or chef rating
- Practical training quality
- Course content
- Facilities
- Food and accommodation, if applicable
- Whether expectations were met
- Most useful part of the course
- Areas requiring improvement
- Suggestions
- Additional comments

The actual feedback questions will be finalized after reviewing the existing physical feedback form.

Feedback must be linked to a specific student enrollment.

A student attending multiple courses can submit separate feedback for each enrollment.

Feedback statuses:

- Pending
- In Progress
- Submitted

Important privacy requirement:

Staff should not monitor individual feedback answers live while students are filling out the form.

Staff can view feedback completion status.

Authorized staff can review submitted feedback after submission.

Do not describe identifiable feedback as anonymous.

If anonymous feedback is required in the future, design it separately.

### 8.13 Advanced Global Search

This is one of the most important modules.

The system must support searching across:

- Student name
- Student ID
- Mobile number
- Alternative mobile number
- Email
- Address
- District
- State
- Occupation
- Course name
- Batch name
- Admission date
- Purpose of joining
- Career goals
- Business interests
- Requirements
- Expectations
- Previous experience
- Registration responses
- Feedback responses
- Feedback comments
- Payment status
- Student notes

Example search queries:

- Fried Chicken
- Premium Baking
- Malappuram
- Start a restaurant
- Kitchen equipment
- Business guidance
- Gulf employment
- Food costing
- Home bakery
- Placement support

Support:

- Exact match
- Partial match
- Case-insensitive search
- Phone number normalization
- Autocomplete
- Typo-tolerant search where appropriate
- Multiple filters
- Date range filters
- Course filters
- Batch filters
- Purpose filters
- Requirement filters
- Payment status filters
- Registration status filters
- Feedback rating filters
- Pagination
- Sorting
- Search result highlighting

Search results should display why a student matched the search.

Example:

Student: Mohammed Ameen

Matched field: Registration Requirements

Matched answer: Needs commercial kitchen equipment.

Opening a search result must display the complete authorized student profile.

Consider a dedicated searchable student or enrollment projection collection for efficient cross-collection search.

Use MongoDB Atlas Search where suitable.

Ensure the search index stays synchronized with source records.

Search must respect user permissions.

Do not expose restricted payment, personal or feedback information to unauthorized staff.

Natural-language AI search can be considered later, but is not required for the initial version.

### 8.14 Reports and Analytics

Create useful operational and management reports.

Reports:

- Daily admissions
- Monthly admissions
- Date-range admissions
- Course-wise admissions
- Batch-wise admissions
- Student demographics
- District-wise student distribution
- Purpose of joining analysis
- Student requirements analysis
- Business interest analysis
- Career interest analysis
- Pending registrations
- Registration completion
- Pending payments
- Payment collection reports
- Outstanding balances
- Feedback completion
- Course-wise feedback
- Trainer-wise feedback, where supported
- Average feedback rating
- Common feedback suggestions
- Repeat student analysis

Support:

- Date range selection
- Course filters
- Batch filters
- Charts
- Summary cards
- Detailed data tables
- CSV export
- Excel export
- PDF export, where appropriate

All reports must use actual database information.

### 8.15 Historical Data Import

The academy has existing physical registration and feedback forms.

Provide a migration mechanism for historical student records.

Support:

- Manual historical record creation
- CSV or Excel import
- Import preview
- Field mapping
- Data validation
- Duplicate detection
- Existing student matching
- Import error reporting
- Import history
- Attachment of scanned original forms

Do not automatically trust OCR results.

OCR-based extraction can be considered later with manual verification.

Do not overwrite existing student information during imports without review.

### 8.16 Documents

Support attaching relevant documents to student profiles or enrollments.

Examples:

- Scanned registration forms
- Scanned feedback forms
- Payment references
- Supporting documents

Use private file storage with authorized access.

Do not store large uploaded files directly inside ordinary MongoDB documents.

Validate file types and sizes.

### 8.17 User Management and Permissions

Proposed staff roles:

Super Admin:

- Complete application control.
- Manage users and permissions.
- Manage system settings.
- Access all authorized records.
- Review audit logs.

Academy Manager:

- Manage students.
- Manage admissions.
- Manage courses and batches.
- Review registrations.
- Manage feedback.
- View operational reports.

Admission Executive:

- Create admissions.
- Create and update permitted student information.
- Assign courses and batches.
- Generate registration links.

Receptionist:

- View relevant admissions.
- Manage registration devices.
- Start assisted registration.
- Monitor registration sessions.
- Verify registration if permitted.

Accountant:

- Record payments.
- View payment history.
- Manage authorized refunds and corrections.
- View financial reports.

Management:

- View authorized reports and analytics.
- View relevant student records.

These roles are proposed defaults and should be configurable.

Implement permission-based authorization rather than relying only on role names.

Enforce permissions in the backend.

Hiding frontend buttons is not sufficient authorization.

Students must not have access to internal staff modules.

### 8.18 Audit Logs

Maintain an audit trail for important actions.

Examples:

- Student created
- Student information updated
- Admission created
- Admission cancelled
- Batch transferred
- Payment recorded
- Payment corrected
- Refund recorded
- Registration submitted
- Registration verified
- Registration correction
- Form published
- Feedback submitted
- Device paired
- Registration session started
- Registration session terminated
- User created
- Permission changed
- Historical records imported

Audit records should include:

- Actor
- Action
- Entity type
- Entity ID
- Timestamp
- Relevant change summary

Do not log passwords, raw authentication tokens or unnecessary sensitive personal information.

### 8.19 Settings

Support configurable settings:

- Application name
- Academy name
- Academy logo
- Contact information
- Address
- Currency
- Time zone
- Student ID format
- Admission ID format
- Payment ID format
- Registration link expiry
- Device session settings
- User permissions
- Form settings

Default currency: INR.

Default time zone: Asia/Kolkata.

Store timestamps consistently and display them in the configured time zone.

## 9. Proposed Database Architecture

Use MongoDB Atlas with Mongoose.

Core collections:

- students
- enrollments
- courses
- batches
- payments
- forms
- form_versions
- form_responses
- registration_sessions
- registration_devices
- access_tokens
- users
- roles
- audit_logs
- documents
- settings
- counters
- import_jobs

Additional collections may be introduced only when justified.

A search projection collection may be added for advanced global search.

Core relationships:

- One student can have many enrollments.
- One course can have many batches.
- One batch can have many enrollments.
- Each enrollment belongs to one student, one course and one batch.
- One enrollment can have multiple payment transactions.
- Registration responses belong to an enrollment.
- Feedback responses belong to an enrollment.
- Each form can have multiple published versions.
- Each form response references the exact form version.
- Registration sessions reference an enrollment and optionally a device.
- Devices can have multiple historical sessions but only one active assigned session at a time.
- Documents can belong to students or enrollments.

Important data modeling rules:

- Do not duplicate the entire student profile for every admission.
- Do not assume mobile numbers are always unique because family members may share numbers.
- Normalize phone numbers and provide duplicate detection.
- Use unique indexes for permanent identifiers.
- Use compound indexes where required.
- Use appropriate validation.
- Use timestamps.
- Preserve historical fee information even when standard course fees change.
- Preserve historical form responses.
- Avoid destructive deletion of important financial and student records.
- Define archive and deletion policies.
- Use database transactions for operations requiring atomic consistency.
- Prevent duplicate payment and enrollment creation.
- Do not store unnecessary personal data.

Prepare a detailed database schema document before implementing all models.

## 10. Enrollment Status Architecture

Maintain separate statuses instead of combining everything into a single status.

Enrollment status:

- Confirmed
- Ongoing
- Completed
- Cancelled

Registration status:

- Pending
- In Progress
- Submitted
- Under Review
- Verified
- Correction Required

Payment status:

- Unpaid
- Partially Paid
- Fully Paid
- Overpaid

Feedback status:

- Pending
- In Progress
- Submitted

Derive payment status from valid payment transactions and the agreed fee.

Do not allow unrelated status changes to overwrite each other.

## 11. UI/UX Design Requirements

Build a premium, modern SaaS-style admin application.

Design direction:

- Professional
- Clean
- Minimal
- Light theme
- White and neutral gray backgrounds
- Navy blue primary accent
- Consistent typography
- Lucide icons
- shadcn/ui components
- Consistent spacing
- Subtle borders
- Minimal shadows
- Clear visual hierarchy
- Accessible contrast
- Responsive layouts
- Professional data tables
- Clear loading states
- Useful empty states
- Error states
- Confirmation dialogs
- Toast notifications
- Skeleton loaders

Avoid:

- Excessive gradients
- Excessive animations
- Oversized headings
- Unnecessary decorative elements
- Excessive card usage
- Cluttered dashboards
- Inconsistent component styles

Staff application layout:

- Collapsible left sidebar
- Top navigation
- Global search
- Page title
- Breadcrumbs
- User profile menu
- Main content area

Proposed sidebar:

OVERVIEW

- Dashboard

ACADEMIC MANAGEMENT

- Admissions
- Students
- Courses
- Batches

RECORDS MANAGEMENT

- Registrations
- Payments
- Feedback
- Form Builder

LIVE REGISTRATION

- Registration Devices
- Live Sessions

ANALYTICS

- Advanced Search
- Reports

ADMINISTRATION

- Users and Roles
- Audit Logs
- Settings

Sidebar items must respect user permissions.

Student-facing forms must have a separate simple interface without staff navigation.

Optimize student forms for mobile phones and tablets.

## 12. API Architecture

Use versioned REST APIs where appropriate.

Proposed API groups:

- /api/health
- /api/v1/auth
- /api/v1/users
- /api/v1/roles
- /api/v1/students
- /api/v1/admissions
- /api/v1/enrollments
- /api/v1/courses
- /api/v1/batches
- /api/v1/payments
- /api/v1/forms
- /api/v1/registrations
- /api/v1/feedback
- /api/v1/devices
- /api/v1/sessions
- /api/v1/search
- /api/v1/reports
- /api/v1/documents
- /api/v1/imports
- /api/v1/settings
- /api/v1/audit-logs

Create separate public endpoints for secure registration and feedback access.

Use consistent API response structures.

Implement:

- Request validation
- Authentication
- Authorization
- Pagination
- Filtering
- Sorting
- Centralized error handling
- Rate limiting
- Safe error responses
- Idempotency where required

Document API endpoints and expected payloads.

Do not create unsecured public CRUD endpoints.

## 13. Security Requirements

The application stores personal student information.

Implement:

- Secure password hashing using bcrypt.
- JWT authentication with appropriate expiration.
- Secure session handling.
- Backend role and permission checks.
- HTTPS in production.
- Explicit CORS configuration.
- Input validation.
- NoSQL injection prevention.
- XSS protection.
- CSRF protection where cookie-based authentication requires it.
- Rate limiting.
- Secure registration tokens.
- Secure feedback tokens.
- Device authentication.
- Socket.IO authentication and authorization.
- Private document access.
- Environment variable protection.
- Database access restrictions.
- Database backups and restore procedures.
- Audit logs.
- Data retention policies.
- Student privacy notices.
- Controlled data exports.

Never expose MongoDB credentials in frontend code.

Never expose JWT secrets.

Never commit real environment secrets.

Never store plain-text passwords.

Never expose stack traces or sensitive configuration in production.

Do not print real secrets in terminal output or implementation summaries.

## 14. Environment Configuration

Frontend environment:

Create or verify `.env.local` based on `.env.example`.

`NEXT_PUBLIC_API_URL=http://localhost:5000/api`

Backend environment:

Create or verify `backend/.env` based on its example.

Expected variables:

- PORT=5000
- NODE_ENV=development
- MONGODB_URI
- JWT_SECRET
- CLIENT_URL=http://localhost:3001

Verify the actual variable names used in the existing implementation.

The frontend currently uses port 3001. Configure allowed origins accordingly.

Do not use unrestricted CORS as a workaround.

MongoDB Atlas credentials will be provided manually by me.

Do not invent a MongoDB connection string.

If the connection string is missing, explain the exact configuration required.

## 15. Development Roadmap

Phase 01: Project foundation and architecture.

Phase 02: Backend verification, environment configuration, MongoDB Atlas connection and database architecture.

Phase 03: Authentication, user management and role-based permissions.

Phase 04: Admin application layout, sidebar and dashboard foundation.

Phase 05: Course and batch management.

Phase 06: Student and admission management.

Phase 07: Manual payment management.

Phase 08: Dynamic Form Builder and form versioning.

Phase 09: Digital student registration and secure links.

Phase 10: Academy registration devices and kiosk interface.

Phase 11: Real-time assisted registration with Socket.IO.

Phase 12: Feedback management.

Phase 13: Advanced global search and filters.

Phase 14: Reports and analytics.

Phase 15: Historical data import, documents and exports.

Phase 16: Security review, testing, performance optimization and deployment.

Implement phases sequentially.

Do not implement the entire application in one uncontrolled operation.

At the end of each phase:

1. Run appropriate tests.
2. Run lint checks.
3. Run build checks.
4. Verify actual functionality.
5. Update documentation.
6. Update DEVELOPMENT_PROGRESS.md.
7. Report completed work.
8. Report unresolved issues.
9. Explain manual configuration required.
10. Stop and wait for my approval before starting the next phase.

## 16. Development Rules

- Inspect existing files before making changes.
- Preserve working functionality.
- Follow AGENTS.md.
- Use JavaScript and JSX only.
- Follow the installed Next.js version conventions.
- Preserve React Compiler configuration.
- Keep components reusable.
- Keep business logic separate from presentation.
- Avoid duplicate logic.
- Use consistent naming conventions.
- Validate data on the server.
- Avoid hardcoded business values.
- Do not create fake functional modules.
- Clearly label temporary mock data.
- Do not silently ignore errors.
- Do not remove unrelated files.
- Do not delete or reset databases without explicit approval.
- Do not make destructive migrations without approval.
- Do not deploy to production without approval.
- Do not introduce unapproved business features.
- Ask me when a business requirement is unclear.
- Make reasonable technical decisions and document them.
- Maintain a record of architectural decisions.

## 17. Testing Requirements

Test important scenarios throughout development:

- Existing student enrolling in another course.
- Multiple students sharing a phone number.
- Duplicate admission requests.
- Advance payment and multiple installments.
- Payment corrections and refunds.
- Incorrect payment amount validation.
- Batch transfer.
- Expired registration links.
- Revoked registration links.
- Registration auto-save.
- Registration resume.
- Duplicate form submission.
- Device pairing.
- Multiple simultaneous registration sessions.
- Live staff monitoring.
- Temporary internet disconnection.
- Conflicting edits.
- Device reset after submission.
- Unauthorized socket room access.
- Feedback privacy.
- Form version changes.
- Historical response preservation.
- Global search across registration answers.
- Role-based access restrictions.
- Unauthorized document access.
- Data import duplicate detection.
- Mobile and tablet compatibility.

Use a separate test database where necessary.

Do not use real student records as development test data.

## 18. Requirements Still Pending Confirmation

The following items must be finalized later:

- Final software name and logo.
- Exact physical registration form fields.
- Exact physical feedback form fields.
- Final staff role permissions.
- Payment receipt format.
- Historical data import volume.
- Document storage provider.
- Production hosting configuration.
- Data retention policy.
- Final dashboard metrics.

Do not block the foundation development because these details are pending.

Use configurable architecture to support future decisions.

Attendance, CRM integration and payment processing are explicitly excluded.

## 19. Your Immediate Task

Begin by reviewing the current repository and completing Phase 02 only.

First:

1. Read AGENTS.md and all existing project documentation.
2. Inspect the frontend and backend package.json files.
3. Inspect the existing backend implementation.
4. Verify whether the backend foundation is complete.
5. Identify the actual backend startup command.
6. Check the environment variable configuration.
7. Verify frontend API configuration.
8. Resolve the frontend port 3001 and backend CORS configuration.
9. Verify the health-check endpoint.
10. Identify why the frontend reports Backend Unavailable.
11. Configure MongoDB Atlas connectivity.
12. If MongoDB credentials are missing, provide exact manual setup instructions.
13. Prepare the detailed database architecture.
14. Document all collections, relationships, indexes and validation rules.
15. Implement the foundational Mongoose models in a dependency-safe order.
16. Create database connection and model validation tests where practical.
17. Verify lint and build results.
18. Update project documentation.

Do not proceed to authentication or dashboard development yet.

Before performing substantial database model implementation, present the proposed schema and highlight any business decisions that require my approval.

At the end, provide:

- Current repository assessment
- Completed work
- Backend connection status
- MongoDB connection status
- Database architecture summary
- Created and modified files
- Installed dependencies
- Commands to start the application
- Environment configuration required from me
- Testing results
- Remaining issues
- Recommended next development phase

Save this master specification into `docs/MASTER_PROJECT_SPECIFICATION.md`.

Use this document as the central reference for all future development.

Maintain `docs/DEVELOPMENT_PROGRESS.md` after every phase so that future Codex sessions can continue the project without losing context.

Start by inspecting the existing project. Do not recreate the application.