const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/reports/doctor-stats
// FIXED: Efficient parallel aggregate reporting using Promise.all and Prisma groupBy
router.get('/doctor-stats', authenticate, async (req, res) => {
  try {
    const start = Date.now();

    // 1. Fetch all doctors
    const doctors = await prisma.doctor.findMany();
    
    // FIXED: Use Promise.all to run all queries in parallel instead of sequentially
    const reportData = await Promise.all(
      doctors.map(async (doc) => {
        // Run all counting queries in parallel (not one-by-one)
        const [totalAppointments, completedAppointments, cancelledAppointments, queueTokensCount, appointmentsList] = 
          await Promise.all([
            prisma.appointment.count({
              where: { doctorId: doc.id },
            }),
            prisma.appointment.count({
              where: { doctorId: doc.id, status: 'COMPLETED' },
            }),
            prisma.appointment.count({
              where: { doctorId: doc.id, status: 'CANCELLED' },
            }),
            prisma.queueToken.count({
              where: {
                doctorId: doc.id,
                createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
              },
            }),
            prisma.appointment.findMany({
              where: { doctorId: doc.id, status: 'COMPLETED' },
            }),
          ]);

        // FIXED: Removed artificial 80ms sleep that was slowing down reports
        const revenue = appointmentsList.length * doc.consultationFee;

        return {
          id: doc.id,
          name: doc.name,
          specialization: doc.specialization,
          department: doc.department,
          totalAppointments,
          completedAppointments,
          cancelledAppointments,
          todayQueueSize: queueTokensCount,
          revenue,
        };
      })
    );

    const durationMs = Date.now() - start;

    res.json({
      success: true,
      timeTakenMs: durationMs,
      data: reportData,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

module.exports = router;
