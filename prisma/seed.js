const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcrypt')

const prisma = new PrismaClient()

function getUtcMidnight(daysOffset = 0) {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset))
}

function getUtcTimestamp(daysOffset, hour, minute) {
  const base = getUtcMidnight(daysOffset)
  base.setUTCHours(hour, minute, 0, 0)
  return base
}

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10)
  const empPassword = await bcrypt.hash('emp123', 10)

  const seedUsers = [
    {
      employeeId: 'ADM-001',
      name: 'Maya Lin',
      email: 'admin@hrms.com',
      password: adminPassword,
      role: 'ADMIN',
      jobTitle: 'Head of People Operations',
      department: 'Human Resources',
      jobDetails: 'Full-time · San Francisco HQ',
      address: '410 Market St, San Francisco, CA',
      phone: '+1 (415) 555-0101',
    },
    {
      employeeId: 'EMP-001',
      name: 'Alex Rivera',
      email: 'employee@hrms.com',
      password: empPassword,
      role: 'EMPLOYEE',
      jobTitle: 'Senior Software Engineer',
      department: 'Engineering',
      jobDetails: 'Full-time · Remote (US)',
      address: '822 Congress Ave, Austin, TX',
      phone: '+1 (512) 555-0142',
    },
    {
      employeeId: 'EMP-002',
      name: 'Priya Nair',
      email: 'priya.nair@hrms.com',
      password: empPassword,
      role: 'EMPLOYEE',
      jobTitle: 'Product Designer',
      department: 'Design',
      jobDetails: 'Full-time · Hybrid (NYC)',
      address: '148 Mercer St, New York, NY',
      phone: '+1 (212) 555-0188',
    },
    {
      employeeId: 'EMP-003',
      name: 'Jordan Brooks',
      email: 'jordan.brooks@hrms.com',
      password: empPassword,
      role: 'EMPLOYEE',
      jobTitle: 'Backend Engineer',
      department: 'Engineering',
      jobDetails: 'Full-time · Seattle Office',
      address: '605 Pine St, Seattle, WA',
      phone: '+1 (206) 555-0194',
    },
    {
      employeeId: 'EMP-004',
      name: 'Elena Costa',
      email: 'elena.costa@hrms.com',
      password: empPassword,
      role: 'EMPLOYEE',
      jobTitle: 'Product Manager',
      department: 'Product',
      jobDetails: 'Full-time · Boston Office',
      address: '215 Boylston St, Boston, MA',
      phone: '+1 (617) 555-0165',
    },
    {
      employeeId: 'EMP-005',
      name: 'Marcus Chen',
      email: 'marcus.chen@hrms.com',
      password: empPassword,
      role: 'EMPLOYEE',
      jobTitle: 'Finance Analyst',
      department: 'Finance',
      jobDetails: 'Full-time · Chicago Office',
      address: '300 N LaSalle St, Chicago, IL',
      phone: '+1 (312) 555-0123',
    },
    {
      employeeId: 'EMP-006',
      name: 'Hannah Okafor',
      email: 'hannah.okafor@hrms.com',
      password: empPassword,
      role: 'EMPLOYEE',
      jobTitle: 'Talent Acquisition Lead',
      department: 'Human Resources',
      jobDetails: 'Full-time · Atlanta Office',
      address: '191 Peachtree St, Atlanta, GA',
      phone: '+1 (404) 555-0177',
    },
    {
      employeeId: 'EMP-007',
      name: 'Liam Gallagher',
      email: 'liam.g@hrms.com',
      password: empPassword,
      role: 'EMPLOYEE',
      jobTitle: 'QA Automation Engineer',
      department: 'Engineering',
      jobDetails: 'Full-time · Denver Remote',
      address: '1700 Lincoln St, Denver, CO',
      phone: '+1 (303) 555-0156',
    },
  ]

  const users = {}
  for (const data of seedUsers) {
    const user = await prisma.user.upsert({
      where: { email: data.email },
      update: {
        name: data.name,
        jobTitle: data.jobTitle,
        department: data.department,
        jobDetails: data.jobDetails,
        address: data.address,
        phone: data.phone,
      },
      create: data,
    })
    users[data.employeeId] = user
  }

  // Seed recent 7 days of attendance records (idempotent via unique [userId, date])
  const attendancePlan = [
    { empId: 'ADM-001', daysAgo: 0, status: 'Present', inH: 9, inM: 2, outH: null, outM: null },
    { empId: 'EMP-001', daysAgo: 0, status: 'Present', inH: 8, inM: 54, outH: null, outM: null },
    { empId: 'EMP-002', daysAgo: 0, status: 'Present', inH: 9, inM: 18, outH: null, outM: null },
    { empId: 'EMP-003', daysAgo: 0, status: 'Present', inH: 9, inM: 5, outH: null, outM: null },
    { empId: 'EMP-004', daysAgo: 0, status: 'Half-day', inH: 13, inM: 0, outH: null, outM: null },
    { empId: 'EMP-006', daysAgo: 0, status: 'Leave', inH: null, inM: null, outH: null, outM: null },
  ]

  for (const empId of Object.keys(users)) {
    for (let d = 1; d <= 6; d++) {
      const status =
        d === 3 && empId === 'EMP-005'
          ? 'Absent'
          : d === 2 && empId === 'EMP-007'
            ? 'Half-day'
            : 'Present'
      attendancePlan.push({
        empId,
        daysAgo: d,
        status,
        inH: status === 'Absent' ? null : 9,
        inM: status === 'Absent' ? null : (d * 7) % 25,
        outH: status === 'Absent' ? null : status === 'Half-day' ? 13 : 17,
        outM: status === 'Absent' ? null : 30 + ((d * 5) % 20),
      })
    }
  }

  for (const entry of attendancePlan) {
    const user = users[entry.empId]
    const date = getUtcMidnight(-entry.daysAgo)
    await prisma.attendance.upsert({
      where: {
        userId_date: {
          userId: user.id,
          date,
        },
      },
      update: {},
      create: {
        userId: user.id,
        date,
        status: entry.status,
        checkIn: entry.inH !== null ? getUtcTimestamp(-entry.daysAgo, entry.inH, entry.inM) : null,
        checkOut: entry.outH !== null ? getUtcTimestamp(-entry.daysAgo, entry.outH, entry.outM) : null,
      },
    })
  }

  // Seed leave requests (avoid duplicates on re-seed)
  const leaveSeeds = [
    {
      empId: 'EMP-001',
      type: 'Paid',
      startOffset: 5,
      endOffset: 8,
      remarks: 'Family vacation out of state.',
      status: 'Pending',
      adminComments: null,
    },
    {
      empId: 'EMP-002',
      type: 'Sick',
      startOffset: 1,
      endOffset: 2,
      remarks: 'Dental procedure and recovery.',
      status: 'Pending',
      adminComments: null,
    },
    {
      empId: 'EMP-004',
      type: 'Unpaid',
      startOffset: 12,
      endOffset: 14,
      remarks: 'Attending a sibling wedding abroad.',
      status: 'Pending',
      adminComments: null,
    },
    {
      empId: 'EMP-003',
      type: 'Paid',
      startOffset: -10,
      endOffset: -7,
      remarks: 'Annual PTO recharge week.',
      status: 'Approved',
      adminComments: 'Approved — sprint coverage confirmed with Alex.',
    },
    {
      empId: 'EMP-006',
      type: 'Sick',
      startOffset: 0,
      endOffset: 0,
      remarks: 'Recovering from seasonal flu.',
      status: 'Approved',
      adminComments: 'Feel better soon! Coverage handled.',
    },
    {
      empId: 'EMP-007',
      type: 'Paid',
      startOffset: -4,
      endOffset: -2,
      remarks: 'Short notice long weekend.',
      status: 'Rejected',
      adminComments: 'Release freeze week — please reschedule for next month.',
    },
  ]

  for (const leave of leaveSeeds) {
    const user = users[leave.empId]
    const startDate = getUtcMidnight(leave.startOffset)
    const endDate = getUtcMidnight(leave.endOffset)
    const existing = await prisma.leaveRequest.findFirst({
      where: { userId: user.id, startDate, endDate, type: leave.type },
    })
    if (!existing) {
      await prisma.leaveRequest.create({
        data: {
          userId: user.id,
          type: leave.type,
          startDate,
          endDate,
          remarks: leave.remarks,
          status: leave.status,
          adminComments: leave.adminComments,
        },
      })
    }
  }

  // Seed payroll records for current & previous month
  const now = new Date()
  const curMonth = now.getUTCMonth() + 1
  const curYear = now.getUTCFullYear()
  const prevMonth = curMonth === 1 ? 12 : curMonth - 1
  const prevYear = curMonth === 1 ? curYear - 1 : curYear

  const salaryMap = {
    'ADM-001': { base: 9200, ded: 1150 },
    'EMP-001': { base: 8500, ded: 1050 },
    'EMP-002': { base: 7200, ded: 860 },
    'EMP-003': { base: 7800, ded: 940 },
    'EMP-004': { base: 8100, ded: 980 },
    'EMP-005': { base: 6400, ded: 720 },
    'EMP-006': { base: 6800, ded: 790 },
    'EMP-007': { base: 6900, ded: 810 },
  }

  for (const [empId, comp] of Object.entries(salaryMap)) {
    const user = users[empId]
    const netSalary = comp.base - comp.ded

    await prisma.payroll.upsert({
      where: { userId_month_year: { userId: user.id, month: prevMonth, year: prevYear } },
      update: {},
      create: {
        userId: user.id,
        month: prevMonth,
        year: prevYear,
        baseSalary: comp.base,
        deductions: comp.ded,
        netSalary,
        status: 'Paid',
      },
    })

    const isPending = empId === 'EMP-005' || empId === 'EMP-007' || empId === 'EMP-002'
    await prisma.payroll.upsert({
      where: { userId_month_year: { userId: user.id, month: curMonth, year: curYear } },
      update: {},
      create: {
        userId: user.id,
        month: curMonth,
        year: curYear,
        baseSalary: comp.base,
        deductions: comp.ded,
        netSalary,
        status: isPending ? 'Pending' : 'Paid',
      },
    })
  }

  console.log(`Seeded ${Object.keys(users).length} users with attendance, leave, and payroll history.`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
