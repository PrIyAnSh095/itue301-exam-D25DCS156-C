const express = require('express');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { hubCache, HUBS_CACHE_KEY } = require('../config/cache');

const router = express.Router();

const PARCEL_STATUSES = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

router.use(authGuard, authorize('admin'));

router.get('/parcels', async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('customerId', 'name email')
      .populate('originHubId', 'name city')
      .lean();

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/stats', async (req, res, next) => {
  try {
    const grouped = await Parcel.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const byStatus = PARCEL_STATUSES.reduce((acc, status) => {
      acc[status] = 0;
      return acc;
    }, {});

    let total = 0;
    for (const row of grouped) {
      if (row._id && Object.prototype.hasOwnProperty.call(byStatus, row._id)) {
        byStatus[row._id] = row.count;
      }
      total += row.count;
    }

    return res.status(200).json({
      success: true,
      stats: {
        total,
        byStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/hubs', async (req, res, next) => {
  try {
    const hubs = await Hub.find().sort({ name: 1 }).lean();

    return res.status(200).json({
      success: true,
      count: hubs.length,
      hubs,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/hubs/:id', async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    hub.isOperational =
      typeof req.body?.isOperational === 'boolean' ? req.body.isOperational : !hub.isOperational;

    await hub.save();
    hubCache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Hub ${hub.name} is now ${hub.isOperational ? 'operational' : 'non-operational'}.`,
      hub,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
