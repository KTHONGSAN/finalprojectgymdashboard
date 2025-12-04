// server.js
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Path to your DB file (FinalProject.db in the project root)
const dbPath = path.join(__dirname, 'FinalProject.db');

// Connect to SQLite
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    console.error('Failed to connect to database:', err.message);
  } else {
    console.log('✅ Connected to FinalProject.db at:', dbPath);
  }
});

// Log incoming requests (for debugging)
app.use((req, res, next) => {
  console.log('➡️  Incoming request:', req.method, req.url);
  next();
});

// Serve static files from "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// All 10 reports mapped to SQL (your queries)
const reports = {
  1: {
    title: 'Faculty Members (Person records that are Faculty)',
    sql: `
      SELECT PersonId,
             FirstName,
             LastName,
             City,
             State,
             Zip,
             Email,
             PhoneNumber,
             DOB,
             Gender,
             PersonType
      FROM Person p
      WHERE EXISTS (
              SELECT 1
              FROM Faculty f
              WHERE f.PersonID = p.PersonID
      );
    `
  },
  2: {
    title: 'Payments by Method and Status (Grouped)',
    sql: `
      SELECT PaymentMethod,
             PaymentStatus,
             Amount
      FROM Payments
      GROUP BY PaymentMethod, PaymentStatus
      ORDER BY PaymentStatus, Amount;
    `
  },
  3: {
    title: 'People who are Students or Faculty',
    sql: `
      SELECT PersonID,
             FirstName,
             LastName,
             City,
             Email,
             PhoneNumber,
             DOB,
             Gender,
             PersonType
      FROM Person
      WHERE PersonType IN ('Student', 'Faculty');
    `
  },
  4: {
    title: 'Memberships with Member Name and Payment Amount',
    sql: `
      SELECT a.MembershipID,
             b.PersonID,
             b.FirstName,
             b.LastName,
             c.Amount
      FROM Memberships a
      INNER JOIN Person b
              ON b.PersonID = a.PersonID
      INNER JOIN Payments c
              ON c.MembershipID = a.MembershipID
             AND c.PaymentID = a.PaymentID;
    `
  },
  5: {
    title: 'Memberships Paid by Card',
    sql: `
      SELECT MembershipID,
             PersonID,
             MembershipStart,
             MembershipStatus,
             MembershipType,
             PaymentId
      FROM Memberships
      WHERE PaymentID IN (
        SELECT PaymentID
        FROM Payments
        WHERE PaymentMethod = 'Card'
      );
    `
  },
  6: {
    title: 'People who are External or Instructor',
    sql: `
      SELECT PersonID,
             FirstName,
             LastName,
             City,
             Email,
             PhoneNumber,
             DOB,
             Gender,
             PersonType
      FROM Person
      WHERE PersonType = 'External'
         OR PersonType = 'Instructor';
    `
  },
  7: {
    title: 'People who are Students or Employees (UNION)',
    sql: `
      SELECT FirstName,
             LastName,
             City,
             Email,
             PhoneNumber,
             DOB,
             Gender,
             PersonType
      FROM Person a
      INNER JOIN Students b
              ON b.PersonID = a.PersonID
      UNION
      SELECT FirstName,
             LastName,
             City,
             Email,
             PhoneNumber,
             DOB,
             Gender,
             PersonType
      FROM Person c
      INNER JOIN Employee d
              ON d.PersonID = c.PersonID;
    `
  },
  8: {
    title: 'Total Amount per Payment Method and Status (0–450)',
    sql: `
      SELECT PaymentMethod,
             PaymentStatus,
             SUM(Amount) AS [Amount per Method]
      FROM Payments
      GROUP BY PaymentMethod,
               PaymentStatus
      HAVING Amount BETWEEN 0.0 AND 450
      ORDER BY PaymentStatus,
               Amount;
    `
  },
  9: {
    title: 'Employees with Person Info',
    sql: `
      SELECT e.EmployeeID,
             p.PersonID,
             p.FirstName,
             p.LastName
      FROM Employee e
      INNER JOIN Person p
              ON p.PersonID = e.PersonID;
    `
  },
  10: {
    title: 'Yoga Courses',
    sql: `
      SELECT CourseID,
             CourseName,
             Category,
             Semester
      FROM Courses
      WHERE CourseName LIKE '%Yoga%';
    `
  }
};

// API endpoint to run each report
app.get('/api/report/:id', (req, res) => {
  const id = req.params.id;
  const report = reports[id];

  console.log(`📊 Request for report ${id}`);

  if (!report) {
    console.error(`❌ Report ${id} not found`);
    return res.status(404).json({ error: 'Report not found' });
  }

  db.all(report.sql, [], (err, rows) => {
    if (err) {
      console.error('❌ Error running query for report', id, err.message);
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }

    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
    console.log(`✅ Report ${id} returned ${rows.length} row(s)`);

    res.json({
      id,
      title: report.title,
      columns,
      rows
    });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Gym dashboard running at http://localhost:${PORT}`);
});
