import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'suraksha.db');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('official','public')),
    full_name TEXT,
    badge_number TEXT,
    station TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS firs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fir_number TEXT UNIQUE NOT NULL,
    date_reported DATETIME NOT NULL,
    district TEXT NOT NULL,
    crime_category TEXT NOT NULL,
    ipc_section TEXT,
    severity TEXT NOT NULL CHECK(severity IN ('High','Medium','Low')),
    latitude REAL,
    longitude REAL,
    description TEXT,
    modus_operandi TEXT,
    accused_count INTEGER DEFAULT 1,
    police_station TEXT,
    officer_id INTEGER,
    status TEXT DEFAULT 'Active',
    evidence_file TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (officer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS citizen_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL CHECK(category IN ('Unsafe Area','Broken Street Light','No CCTV','Harassment Hotspot','General Complaint')),
    title TEXT,
    description TEXT,
    image_url TEXT,
    latitude REAL,
    longitude REAL,
    anonymous INTEGER DEFAULT 0,
    status TEXT DEFAULT 'New',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    severity TEXT NOT NULL CHECK(severity IN ('HIGH','MEDIUM','LOW')),
    zone_id TEXT,
    zone_name TEXT,
    police_station TEXT,
    source_type TEXT,
    confidence_score REAL DEFAULT 0.85,
    recommended_action TEXT,
    latitude REAL,
    longitude REAL,
    acknowledged INTEGER DEFAULT 0,
    acknowledged_by INTEGER,
    acknowledged_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (acknowledged_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS zones (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    radius INTEGER DEFAULT 2000,
    risk_level TEXT CHECK(risk_level IN ('HIGH','MEDIUM','LOW')),
    crime_index REAL DEFAULT 0,
    patrol_coverage REAL DEFAULT 0,
    last_incident DATETIME,
    street_lighting REAL DEFAULT 0,
    cctv_coverage REAL DEFAULT 0,
    women_safety_score REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS patrols (
    id TEXT PRIMARY KEY,
    unit_name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    status TEXT DEFAULT 'Active',
    zone_id TEXT,
    route TEXT,
    shift_start DATETIME,
    shift_end DATETIME,
    gasht_type TEXT DEFAULT 'Night Patrol',
    FOREIGN KEY (zone_id) REFERENCES zones(id)
  );

  CREATE TABLE IF NOT EXISTS dispatches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_id TEXT,
    zone_name TEXT,
    directive TEXT,
    status TEXT DEFAULT 'Pending',
    issued_by INTEGER,
    issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (issued_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    report_type TEXT,
    station TEXT,
    content TEXT,
    generated_by INTEGER,
    date_from DATE,
    date_to DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (generated_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    station TEXT,
    officer_id_ref TEXT,
    rating INTEGER CHECK(rating BETWEEN 1 AND 5),
    comment TEXT,
    anonymous INTEGER DEFAULT 1,
    submitted_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS advisories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
