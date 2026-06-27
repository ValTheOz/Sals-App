-- SAL'S Detailed Shine — Supabase Schema
-- Run once: psql $DATABASE_URL -f schema.sql

-- Services menu
CREATE TABLE IF NOT EXISTS sas_services (
    id              SERIAL PRIMARY KEY,
    slug            VARCHAR(100) UNIQUE NOT NULL,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    category        VARCHAR(50) NOT NULL,  -- 'wash', 'detail', 'interior', 'quick'
    duration_minutes INTEGER,
    price_sedan     NUMERIC(8,2) NOT NULL,
    price_suv       NUMERIC(8,2) NOT NULL,  -- SUV & Van
    includes        TEXT[],                  -- array of service inclusions
    available_mobile BOOLEAN DEFAULT TRUE,   -- available for mobile wash?
    available_store  BOOLEAN DEFAULT TRUE,   -- available at store?
    is_membership_only BOOLEAN DEFAULT FALSE,
    is_active       BOOLEAN DEFAULT TRUE,
    sort_order      INTEGER DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Members (Brentwood Country Club members)
CREATE TABLE IF NOT EXISTS sas_members (
    id              SERIAL PRIMARY KEY,
    member_ref      VARCHAR(20) UNIQUE NOT NULL,  -- SAS-001, SAS-002
    full_name       VARCHAR(150) NOT NULL,
    email           VARCHAR(150),
    phone           VARCHAR(20),
    membership_tier VARCHAR(30) DEFAULT 'standard',  -- standard, premium, vip
    vehicle_type    VARCHAR(20),               -- sedan, suv
    vehicle_make    VARCHAR(50),
    vehicle_model   VARCHAR(50),
    vehicle_year    INTEGER,
    vehicle_color   VARCHAR(30),
    license_plate   VARCHAR(20),
    notes           TEXT,
    is_active       BOOLEAN DEFAULT TRUE,
    joined_at       TIMESTAMPTZ DEFAULT NOW(),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Staff (detailers, managers, front desk)
CREATE TABLE IF NOT EXISTS sas_staff (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(150) NOT NULL,
    phone           VARCHAR(20),
    email           VARCHAR(150),
    role            VARCHAR(30) DEFAULT 'detailer',  -- detailer, manager, front_desk
    hourly_rate     NUMERIC(6,2),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Tickets (core operational table)
CREATE TABLE IF NOT EXISTS sas_tickets (
    id              SERIAL PRIMARY KEY,
    ticket_ref      VARCHAR(20) UNIQUE NOT NULL,     -- T-0001
    member_id       INTEGER REFERENCES sas_members(id),
    service_id      INTEGER REFERENCES sas_services(id) NOT NULL,
    staff_id        INTEGER REFERENCES sas_staff(id),
    -- Customer info (for walk-ins / non-members)
    customer_name   VARCHAR(150),
    customer_phone  VARCHAR(20),
    -- Vehicle
    vehicle_type    VARCHAR(20) NOT NULL DEFAULT 'sedan',  -- sedan, suv
    vehicle_info    VARCHAR(150),  -- "2023 Black BMW X5" free text
    license_plate   VARCHAR(20),
    -- Price & Duration (snapshot at time of ticket creation)
    service_price   NUMERIC(8,2) NOT NULL,
    duration_minutes INTEGER,      -- estimated time for this service
    -- Status
    status          VARCHAR(20) DEFAULT 'queued',    -- queued, in_progress, done, cancelled, voided
    source          VARCHAR(20) DEFAULT 'walk_in',   -- walk_in, mobile, member_portal
    notes           TEXT,
    -- Service flags
    urgent          BOOLEAN DEFAULT FALSE,           -- URGENT/priority service
    pickup_time     TIMESTAMPTZ,                      -- scheduled pickup time
    -- Payment (walk-ins only)
    payment_method  VARCHAR(50),                      -- 'square', 'cash', 'brentwood' (members)
    payment_amount  NUMERIC(8,2),                     -- amount charged
    square_payment_id VARCHAR(255),                   -- Square API payment ID
    paid_at         TIMESTAMPTZ,                      -- when payment was processed
    -- Void tracking
    void_reason     TEXT,                             -- reason for cancellation
    -- Timestamps
    queued_at       TIMESTAMPTZ DEFAULT NOW(),
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Shifts (staff hours tracking)
CREATE TABLE IF NOT EXISTS sas_shifts (
    id              SERIAL PRIMARY KEY,
    staff_id        INTEGER REFERENCES sas_staff(id) NOT NULL,
    shift_date      DATE NOT NULL,
    clock_in        TIMESTAMPTZ,
    clock_out       TIMESTAMPTZ,
    hours_worked    NUMERIC(5,2),
    tickets_completed INTEGER DEFAULT 0,
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_tickets_status ON sas_tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_date ON sas_tickets(queued_at);
CREATE INDEX IF NOT EXISTS idx_tickets_member ON sas_tickets(member_id);
CREATE INDEX IF NOT EXISTS idx_tickets_staff ON sas_tickets(staff_id);
CREATE INDEX IF NOT EXISTS idx_shifts_staff_date ON sas_shifts(staff_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_members_plate ON sas_members(license_plate);

-- Seed services menu (from salsdetailedshine.com)
INSERT INTO sas_services (slug, name, description, category, duration_minutes, price_sedan, price_suv, includes, available_mobile, available_store, sort_order)
VALUES
    ('vacuum-only', 'Vacuum Only', 'Quick clean-up with thorough vacuuming of all interior carpets, mats, and seats. Ideal for removing daily dirt and debris.', 'quick', 15, 15.00, 20.00, ARRAY['Interior vacuum', 'Carpets & mats', 'Seats'], FALSE, TRUE, 1),
    ('exterior-wash', 'Exterior Wash Only', 'Quick spruce-up with hand wash, wheel cleaning, and tire dressing.', 'wash', 30, 20.00, 30.00, ARRAY['Hand wash', 'Wheel cleaning', 'Tire dressing'], FALSE, TRUE, 2),
    ('super-wash', 'Super Wash', 'Thorough exterior hand wash, wheel cleaning, tire dressing, light interior vacuuming and wipe down of all surfaces.', 'wash', 45, 36.00, 46.00, ARRAY['Exterior hand wash', 'Wheel cleaning', 'Tire dressing', 'Interior vacuum', 'Surface wipe down', 'Window cleaning'], TRUE, TRUE, 3),
    ('interior-detail', 'Interior Detail Only', 'Thorough vacuuming, shampooing of carpets and upholstery, conditioning of all interior surfaces.', 'interior', 60, 65.00, 80.00, ARRAY['Full vacuum', 'Carpet shampooing', 'Upholstery cleaning', 'Surface conditioning'], TRUE, TRUE, 4),
    ('deluxe-wash', 'Deluxe Wash', 'Everything in Super Wash plus enhanced interior clean with dashboard and console conditioning, premium wax application.', 'detail', 75, 75.00, 95.00, ARRAY['All Super Wash services', 'Dashboard conditioning', 'Console detailing', 'Door panel cleaning', 'Door jams', 'Spot cleaning carpets & seats', 'Hand drying', 'Tire dressing', 'Premium wax'], TRUE, TRUE, 5),
    ('executive-detail', 'Executive Detail', 'Ultimate pampering: comprehensive interior and exterior cleaning, clay bar treatment, high-quality polish, paint sealant, deep interior cleaning, upholstery shampooing, air vent cleaning, glossy leather conditioning.', 'detail', 120, 175.00, 195.00, ARRAY['All Super Wash + Deluxe services', 'Deep interior detailing', 'Upholstery shampooing', 'Air vent cleaning', 'Clay bar treatment', 'Bug & tar removal', 'Exterior wax & polish', 'Paint protection', 'Glossy leather conditioning'], TRUE, TRUE, 6)
ON CONFLICT (slug) DO NOTHING;
