import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const dbPath = process.env.DB_PATH 
  ? path.resolve(__dirname, '..', process.env.DB_PATH)
  : path.join(__dirname, '..', 'suraksha.db');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Drop and recreate all tables
const tables = ['feedback','dispatches','reports','advisories','patrols','alerts','firs','zones','users'];
tables.forEach(t => db.exec(`DROP TABLE IF EXISTS ${t}`));

db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('official','public')),
    full_name TEXT,
    badge_number TEXT,
    station TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE zones (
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
  CREATE TABLE firs (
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
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (officer_id) REFERENCES users(id)
  );
  CREATE TABLE alerts (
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
  CREATE TABLE patrols (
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
  CREATE TABLE dispatches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_id TEXT,
    zone_name TEXT,
    directive TEXT,
    status TEXT DEFAULT 'Pending',
    issued_by INTEGER,
    issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (issued_by) REFERENCES users(id)
  );
  CREATE TABLE reports (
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
  CREATE TABLE feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    station TEXT,
    officer_id_ref TEXT,
    rating INTEGER CHECK(rating BETWEEN 1 AND 5),
    comment TEXT,
    anonymous INTEGER DEFAULT 1,
    submitted_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE advisories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log('✅ Tables created');

// Seed users
const insertUser = db.prepare('INSERT INTO users (username, password, role, full_name, badge_number, station) VALUES (?,?,?,?,?,?)');
insertUser.run('officer1', 'pass123', 'official', 'Inspector Rajesh Kumar', 'TN-4521', 'T.Nagar PS');
insertUser.run('officer2', 'pass123', 'official', 'SI Priya Sharma', 'TN-3387', 'Adyar PS');
insertUser.run('admin', 'admin123', 'official', 'DCP Arun Vikram', 'TN-0001', 'Chennai HQ');
insertUser.run('public1', 'pass123', 'public', 'Karthik Subramanian', null, null);
console.log('✅ Users seeded');

// Seed zones
const insertZone = db.prepare('INSERT INTO zones (id, name, latitude, longitude, radius, risk_level, crime_index, patrol_coverage, last_incident, street_lighting, cctv_coverage, women_safety_score) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
insertZone.run('chennai-north', 'Chennai North Sector', 13.1067, 80.2906, 3000, 'HIGH', 8.7, 45, '2026-04-06T14:20:00', 38, 22, 3.2);
insertZone.run('t-nagar', 'T.Nagar Commercial Zone', 13.0418, 80.2341, 2000, 'HIGH', 7.9, 62, '2026-04-06T14:22:00', 65, 48, 4.1);
insertZone.run('koyambedu', 'Koyambedu Market Hub', 13.0694, 80.1948, 2500, 'HIGH', 7.2, 38, '2026-04-06T12:48:00', 42, 30, 3.8);
insertZone.run('adyar', 'Adyar Residential Belt', 13.0012, 80.2565, 1800, 'MEDIUM', 5.4, 71, '2026-04-06T13:55:00', 72, 55, 5.2);
insertZone.run('avadi', 'Avadi Industrial Corridor', 13.1067, 80.0970, 2200, 'MEDIUM', 4.8, 55, '2026-04-06T11:30:00', 58, 40, 5.8);
insertZone.run('mylapore', 'Mylapore Heritage Zone', 13.0368, 80.2676, 1500, 'LOW', 2.1, 85, '2026-04-05T22:00:00', 88, 72, 7.5);
console.log('✅ Zones seeded');

// Seed FIRs
const insertFIR = db.prepare('INSERT INTO firs (fir_number, date_reported, district, crime_category, ipc_section, severity, latitude, longitude, description, accused_count, police_station, officer_id, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
const firData = [
  ['TN-FIR-2026-001','2026-04-06T08:30:00','Chennai','Violent Crime','302','High',13.0827,80.2707,'Armed robbery at jewellery store, 2 suspects fled on motorcycle',2,'T.Nagar PS',1,'Active'],
  ['TN-FIR-2026-002','2026-04-06T09:15:00','Chennai','Women Safety','354, 509','High',13.0012,80.2565,'Eve-teasing and stalking reported near Adyar bus stop',1,'Adyar PS',2,'Active'],
  ['TN-FIR-2026-003','2026-04-06T10:00:00','Chennai','NDPS/Narcotics','20, 22','Medium',13.0694,80.1948,'Suspected drug deal at Koyambedu wholesale market parking area',3,'Koyambedu PS',1,'Active'],
  ['TN-FIR-2026-004','2026-04-06T10:45:00','Chennai','Property Crime','379','Medium',13.0418,80.2341,'Chain snatching incident near Panagal Park',1,'T.Nagar PS',1,'Active'],
  ['TN-FIR-2026-005','2026-04-06T11:30:00','Chennai','IRAD/Accident','304A','Medium',13.1067,80.0970,'Hit and run on NH-48, victim critically injured',1,'Avadi PS',2,'Active'],
  ['TN-FIR-2026-006','2026-04-05T22:00:00','Chennai','Violent Crime','307','High',13.1067,80.2906,'Attempted murder with knife near Chennai North railway station',1,'Chennai North PS',1,'Active'],
  ['TN-FIR-2026-007','2026-04-05T20:30:00','Chennai','Gambling','3, 4','Low',13.0368,80.2676,'Illegal gambling den found in basement of commercial building',8,'Mylapore PS',2,'Active'],
  ['TN-FIR-2026-008','2026-04-05T18:00:00','Chennai','Arms Act','25','High',13.0694,80.1948,'Illegal arms cache discovered during routine search',2,'Koyambedu PS',1,'Active'],
  ['TN-FIR-2026-009','2026-04-05T16:30:00','Madurai','Violent Crime','302, 376','High',9.9252,78.1198,'Assault and robbery reported in residential area',2,'Madurai South PS',1,'Active'],
  ['TN-FIR-2026-010','2026-04-05T14:00:00','Coimbatore','Property Crime','420','Medium',11.0168,76.9558,'Online fraud case, victim lost ₹5.2 lakhs',1,'Coimbatore Central PS',1,'Active'],
  ['TN-FIR-2026-011','2026-04-05T12:00:00','Chennai','Women Safety','498A','Medium',13.0418,80.2341,'Domestic violence complaint filed',1,'T.Nagar PS',2,'Active'],
  ['TN-FIR-2026-012','2026-04-05T10:00:00','Salem','Excise','4','Low',11.6643,78.1460,'Unlicensed liquor manufacturing unit raided',4,'Salem Town PS',1,'Closed'],
  ['TN-FIR-2026-013','2026-04-04T22:00:00','Chennai','Violent Crime','324','Medium',13.0012,80.2565,'Bar brawl resulting in grievous injury',3,'Adyar PS',2,'Active'],
  ['TN-FIR-2026-014','2026-04-04T18:00:00','Tiruchirappalli','NDPS/Narcotics','20','Medium',10.7905,78.7047,'Ganja smuggling intercepted at toll plaza',2,'Trichy PS',1,'Active'],
  ['TN-FIR-2026-015','2026-04-04T15:00:00','Chennai','Property Crime','379, 392','High',13.1067,80.2906,'Organized robbery gang arrested, stolen goods recovered',5,'Chennai North PS',1,'Closed']
];
firData.forEach(f => insertFIR.run(...f));
console.log('✅ FIRs seeded');

// Seed alerts
const insertAlert = db.prepare('INSERT INTO alerts (title, description, severity, zone_id, zone_name, police_station, source_type, confidence_score, recommended_action, latitude, longitude, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
const alertData = [
  ['Robbery Cluster Detected — T.Nagar','AI model predicts 73% probability of chain-snatching cluster in T.Nagar commercial zone between 14:00-18:00. 3 similar incidents in last 48 hours.','HIGH','t-nagar','T.Nagar Commercial Zone','T.Nagar PS','ML Prediction',0.91,'Deploy additional plainclothes patrol units to Panagal Park and Ranganathan Street. Increase CCTV monitoring.',13.0418,80.2341,'2026-04-06T14:22:00'],
  ['Women Safety Alert — Adyar Beach','Real-time spike in distress calls from Adyar beach promenade area. 4 calls in last 2 hours. IPC 354/509 pattern detected.','HIGH','adyar','Adyar Residential Belt','Adyar PS','Real-time',0.88,'Immediate deployment of women safety patrol to Adyar beach. Activate CCTV corridor monitoring.',13.0012,80.2565,'2026-04-06T13:55:00'],
  ['NDPS Hot Zone — Koyambedu','ML model flags unusual activity patterns near Koyambedu wholesale market consistent with narcotics distribution network. Night-time activity spike detected.','MEDIUM','koyambedu','Koyambedu Market Hub','Koyambedu PS','ML Prediction',0.79,'Setup surveillance operation at Koyambedu market entry points during 22:00-04:00 hours.',13.0694,80.1948,'2026-04-06T12:48:00'],
  ['Accident Prone Zone Active — NH-48','IRAD data indicates 340% spike in accident frequency on NH-48 Avadi stretch. Road surface degradation and poor lighting flagged as contributing factors.','MEDIUM','avadi','Avadi Industrial Corridor','Avadi PS','IRAD',0.82,'Coordinate with NHAI for emergency road repairs. Deploy traffic regulation units at km 23-31.',13.1067,80.0970,'2026-04-06T11:30:00'],
  ['Seasonal Gasht Required — Pongal','Historical data shows 67% increase in property crimes during Pongal festival period. Recommend enhanced patrolling in commercial and residential areas.','MEDIUM',null,'All Chennai Districts','All Stations','Seasonal',0.75,'Activate festival security protocol. Increase foot patrol frequency by 40% in commercial zones.',13.0827,80.2707,'2026-04-06T10:00:00'],
  ['Illegal Arms Tip-off — Koyambedu','Intelligence input received about illegal arms cache in Koyambedu area. Source reliability: B+. Possible connection to inter-state smuggling network.','HIGH','koyambedu','Koyambedu Market Hub','Koyambedu PS','Intelligence',0.86,'Execute search operation with armed backup. Coordinate with STF. Seal exit routes before operation.',13.0694,80.1948,'2026-04-06T09:15:00'],
  ['Habitual Offender Spotted — Anna Nagar','CCTNS facial recognition flagged known habitual offender (HO-1247) in Anna Nagar area. Subject has 5 prior convictions for burglary.','LOW','chennai-north','Chennai North Sector','Anna Nagar PS','CCTNS Match',0.72,'Alert beat patrol officers. Share HO photograph on secure channel. Monitor movement pattern.',13.0850,80.2101,'2026-04-06T08:00:00']
];
alertData.forEach(a => insertAlert.run(...a));
console.log('✅ Alerts seeded');

// Seed patrols
const insertPatrol = db.prepare('INSERT INTO patrols (id, unit_name, latitude, longitude, status, zone_id, route, shift_start, shift_end, gasht_type) VALUES (?,?,?,?,?,?,?,?,?,?)');
insertPatrol.run('PCR-01','PCR Unit Alpha',13.0500,80.2500,'Active','t-nagar','R1','2026-04-06T20:00:00','2026-04-07T04:00:00','Night Patrol');
insertPatrol.run('PCR-02','PCR Unit Bravo',13.0800,80.2200,'Active','koyambedu','R2','2026-04-06T20:30:00','2026-04-07T04:30:00','Night Patrol');
insertPatrol.run('PCR-03','PCR Unit Charlie',13.0100,80.2600,'Active','adyar','R3','2026-04-06T18:00:00','2026-04-07T02:00:00','Women Safety Patrol');
insertPatrol.run('PCR-04','PCR Unit Delta',13.1100,80.2900,'Active','chennai-north','R4','2026-04-06T20:00:00','2026-04-07T04:00:00','Night Patrol');
insertPatrol.run('PCR-05','PCR Unit Echo',13.1000,80.1000,'Active','avadi','R5','2026-04-06T22:00:00','2026-04-07T06:00:00','NDPS Surveillance');
console.log('✅ Patrols seeded');

// Seed advisories
const insertAdvisory = db.prepare('INSERT INTO advisories (title, description, category, created_at) VALUES (?,?,?,?)');
insertAdvisory.run('Pongal Festival Safety Advisory','With Pongal celebrations approaching, citizens are advised to secure homes before leaving for festivities. Avoid displaying valuables. Report suspicious activity to 100.','Festivals','2026-04-06T09:00:00');
insertAdvisory.run('Women Safety — Night Travel Guidelines','Tamil Nadu Police recommends using verified ride-sharing apps for late-night travel. Share live location with trusted contacts. Emergency helpline: 1091.','Women Safety','2026-04-05T14:00:00');
insertAdvisory.run('Cyber Fraud Alert — UPI Scams','Rising cases of UPI payment fraud. Never share OTP or UPI PIN with anyone. Banks will never call asking for these details. Report fraud: cybercrime.gov.in','Traffic','2026-04-04T11:00:00');
console.log('✅ Advisories seeded');

console.log('\\n🎯 Database seeded successfully!');
console.log('📁 Database path:', dbPath);
db.close();
