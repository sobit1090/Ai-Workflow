const Document = require('../models/Document');
const Validation = require('../models/Validation');
const AuditLog = require('../models/AuditLog');
const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * @desc    Get dashboard metrics, card values, and chart datasets aggregated via $unwind across records
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const totalUploads = await Document.countDocuments({});
    const processedDocs = await Document.countDocuments({ status: 'reviewed' });
    const pendingReviews = await Document.countDocuments({ status: 'pending_review' });
    const validationFailures = await Document.countDocuments({ hasValidationErrors: true });

    // 1. Calculate Total Quantity Produced via aggregation and $unwind
    const qtyAggregate = await Document.aggregate([
      { $unwind: '$records' },
      {
        $addFields: {
          qtyNum: { $convert: { input: '$records.quantityProduced.value', to: 'double', onError: 0, onNull: 0 } }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$qtyNum' }
        }
      }
    ]);
    const totalQuantityProduced = qtyAggregate.length > 0 ? qtyAggregate[0].total : 0;

    // 2. Shift Wise Production Chart Data & Shift Averages via aggregation and $unwind
    const shiftAggregate = await Document.aggregate([
      { $unwind: '$records' },
      {
        $addFields: {
          qtyNum: { $convert: { input: '$records.quantityProduced.value', to: 'double', onError: 0, onNull: 0 } },
          shiftVal: { $toUpper: '$records.shift.value' }
        }
      },
      {
        $group: {
          _id: '$shiftVal',
          total: { $sum: '$qtyNum' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Format shifts for Recharts
    const shiftProduction = [];
    const shiftAverages = [];
    
    // Ensure we list dynamic shifts or fallbacks
    const foundShifts = shiftAggregate.map(s => s._id).filter(Boolean);
    const shiftsToDisplay = foundShifts.length > 0 ? foundShifts : ['I', 'II', 'III'];

    shiftsToDisplay.forEach(shift => {
      const match = shiftAggregate.find(a => a._id === shift);
      shiftProduction.push({
        name: `Shift ${shift}`,
        quantity: match ? match.total : 0
      });
      shiftAverages.push({
        name: `Shift ${shift}`,
        average: match && match.count > 0 ? Math.round(match.total / match.count) : 0
      });
    });

    // 3. Machine Production & Utilization Ranking via aggregation and $unwind
    const machineAggregate = await Document.aggregate([
      { $unwind: '$records' },
      {
        $addFields: {
          qtyNum: { $convert: { input: '$records.quantityProduced.value', to: 'double', onError: 0, onNull: 0 } },
          machineVal: { $toUpper: '$records.machineNumber.value' }
        }
      },
      {
        $group: {
          _id: '$machineVal',
          total: { $sum: '$qtyNum' }
        }
      },
      { $sort: { total: -1 } }
    ]);

    const machineProduction = machineAggregate.map(item => {
      const machineName = item._id || 'Unassigned';
      return {
        name: machineName,
        quantity: item.total,
        utilization: totalQuantityProduced > 0 ? Math.round((item.total / totalQuantityProduced) * 100) : 0
      };
    });

    // 4. Daily Upload Trend Chart Data (Last 10 Days) & Failure Rates
    const documents = await Document.find({});
    const dailyUploads = {};
    const dailyFailures = {};
    
    documents.forEach(doc => {
      const dateStr = new Date(doc.createdAt).toISOString().split('T')[0];
      dailyUploads[dateStr] = (dailyUploads[dateStr] || 0) + 1;
      if (doc.hasValidationErrors) {
        dailyFailures[dateStr] = (dailyFailures[dateStr] || 0) + 1;
      }
    });

    const dailyUploadTrend = Object.keys(dailyUploads)
      .sort()
      .slice(-10)
      .map(date => ({
        date,
        uploads: dailyUploads[date],
        errorRate: dailyUploads[date] > 0 ? Math.round(((dailyFailures[date] || 0) / dailyUploads[date]) * 100) : 0
      }));

    // 5. Validation Failure Breakdown Chart Data
    const validationErrors = await Validation.find({});
    const validationMap = {};
    validationErrors.forEach(err => {
      const type = err.errorType || 'unknown_error';
      const label = type
        .split('_')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      validationMap[label] = (validationMap[label] || 0) + 1;
    });
    
    const validationFailureBreakdown = Object.keys(validationMap).map(key => ({
      name: key,
      count: validationMap[key]
    }));

    // 6. Recent Activity Feed (Latest 6 Actions)
    const recentEdits = await AuditLog.find({})
      .populate('editedBy', 'username')
      .sort({ editedAt: -1 })
      .limit(6);

    const activityFeed = recentEdits.map(log => ({
      _id: log._id,
      type: 'edit',
      message: `User '${log.editedBy?.username || 'operator'}' corrected field '${log.field}' to '${log.newValue}'`,
      timestamp: log.editedAt
    }));

    if (activityFeed.length < 6) {
      const recentDocs = await Document.find({})
        .populate('uploadedBy', 'username')
        .sort({ createdAt: -1 })
        .limit(6);
      
      recentDocs.forEach(doc => {
        if (activityFeed.length < 6 && !activityFeed.some(a => a._id.toString() === doc._id.toString())) {
          activityFeed.push({
            _id: doc._id,
            type: 'upload',
            message: `User '${doc.uploadedBy?.username || 'operator'}' uploaded log: '${doc.originalName}'`,
            timestamp: doc.createdAt
          });
        }
      });
    }
    activityFeed.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.status(200).json({
      success: true,
      data: {
        cards: {
          totalUploads,
          processedDocuments: processedDocs,
          pendingReviews,
          validationFailures,
          totalQuantityProduced
        },
        charts: {
          shiftProduction,
          shiftAverages,
          machineProduction,
          dailyUploadTrend,
          validationFailureBreakdown
        },
        activityFeed
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate AI operational summary widget content using Gemini
 * @route   GET /api/dashboard/insights
 * @access  Private
 */
const getOperationalInsights = async (req, res, next) => {
  try {
    const totalUploads = await Document.countDocuments({});
    const validationFailures = await Document.countDocuments({ hasValidationErrors: true });

    // 1. Calculate Total Quantity Produced via aggregation and $unwind
    const totalQtyAggregate = await Document.aggregate([
      { $unwind: '$records' },
      {
        $addFields: {
          qtyNum: { $convert: { input: '$records.quantityProduced.value', to: 'double', onError: 0, onNull: 0 } }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$qtyNum' }
        }
      }
    ]);
    const totalQty = totalQtyAggregate.length > 0 ? totalQtyAggregate[0].total : 0;

    // 2. Shift outputs via $unwind
    const shiftAggregate = await Document.aggregate([
      { $unwind: '$records' },
      {
        $addFields: {
          qtyNum: { $convert: { input: '$records.quantityProduced.value', to: 'double', onError: 0, onNull: 0 } },
          shiftVal: { $toUpper: '$records.shift.value' }
        }
      },
      {
        $group: {
          _id: '$shiftVal',
          total: { $sum: '$qtyNum' }
        }
      }
    ]);

    const shiftMap = { A: 0, B: 0, C: 0, I: 0, II: 0, III: 0 };
    shiftAggregate.forEach(s => {
      if (s._id) {
        shiftMap[s._id] = s.total;
      }
    });

    // 3. Machine ranking via $unwind
    const machineAggregate = await Document.aggregate([
      { $unwind: '$records' },
      {
        $addFields: {
          qtyNum: { $convert: { input: '$records.quantityProduced.value', to: 'double', onError: 0, onNull: 0 } },
          machineVal: { $toUpper: '$records.machineNumber.value' }
        }
      },
      {
        $group: {
          _id: '$machineVal',
          total: { $sum: '$qtyNum' }
        }
      }
    ]);

    let topMachine = 'None';
    let topMachineQty = 0;
    machineAggregate.forEach(m => {
      if (m.total > topMachineQty) {
        topMachine = m._id || 'Unassigned';
        topMachineQty = m.total;
      }
    });

    const validationErrors = await Validation.find({});
    const errorsBreakdown = {};
    validationErrors.forEach(e => {
      errorsBreakdown[e.errorType] = (errorsBreakdown[e.errorType] || 0) + 1;
    });

    const statsSummary = {
      totalUploads,
      totalQty,
      validationFailures,
      shifts: shiftMap,
      topMachine: `${topMachine} (${topMachineQty} units)`,
      errorsBreakdown
    };

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE' || apiKey.trim() === '' || !apiKey.startsWith('AIzaSy')) {
      return res.status(200).json({
        success: true,
        data: getFallbackInsights(statsSummary)
      });
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const prompt = `
You are an executive operational dashboard AI analyst. Review the manufacturing stats below:
- Total Digitized Logs: ${statsSummary.totalUploads}
- Total Output: ${statsSummary.totalQty} units
- Flagged Anomalous Logs: ${statsSummary.validationFailures}
- Output by Shift: ${JSON.stringify(statsSummary.shifts)}
- Top Performing Machine: ${statsSummary.topMachine}
- Errors Logged: ${JSON.stringify(statsSummary.errorsBreakdown)}

Write a professional report in markdown (max 250 words):
1. **Production & Utilization**: Detail shift outputs and highlight top performing equipment.
2. **Anomaly Diagnostics**: Summarize why validations are failing (e.g. identify duplicate orders or pattern checks).
3. **Operational Recommendation**: Suggest 2 actionable steps for training or logistics based on these anomalies.
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const markdownText = response.text();

      return res.status(200).json({
        success: true,
        data: markdownText
      });
    } catch (apiError) {
      console.error('Gemini Insights failed:', apiError.message);
      return res.status(200).json({
        success: true,
        data: getFallbackInsights(statsSummary)
      });
    }
  } catch (error) {
    next(error);
  }
};

function getFallbackInsights(stats) {
  // Find highest producing shift
  let highestShift = 'Shift I';
  let highestShiftQty = 0;
  Object.keys(stats.shifts).forEach(key => {
    if (stats.shifts[key] > highestShiftQty) {
      highestShift = `Shift ${key}`;
      highestShiftQty = stats.shifts[key];
    }
  });

  const errorsList = Object.keys(stats.errorsBreakdown).map(k => {
    const label = k.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return `* **${label}**: ${stats.errorsBreakdown[k]} occurrences`;
  }).join('\n') || '* No active anomalies cataloged.';

  return `### 📊 Operational Insights Report (System Generated)

#### 1. Production Performance
* The highest producing shift is **${highestShift}** with a total of **${highestShiftQty} units** recorded.
* The most active machine is **${stats.topMachine}**, contributing the bulk of operational volume.
* Total production across all shifts stands at **${stats.totalQty} units** from **${stats.totalUploads}** digitized logs.

#### 2. Quality & Validation Anomalies
* **Validation Failure Rate**: **${((stats.validationFailures / (stats.totalUploads || 1)) * 100).toFixed(1)}%** of processed sheets contained business rule violations.
* **Common Errors**:
${errorsList}

#### 3. Actionable Recommendations
* **Validation Auditing**: Investigate machines/operators flagging "Invalid Machine Format" to standardize logging conventions.
* **Standardize Shift Handover**: Ensure operators on lower performing shifts are training under higher performing shift leaders to optimize throughput.
`;
}

module.exports = {
  getDashboardStats,
  getOperationalInsights
};
