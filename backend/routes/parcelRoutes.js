const crypto = require('crypto');
const express = require('express');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const NEXT_STATUS_MAP = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

function generateTrackingId() {
  const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SP${Date.now()}${randomSuffix}`;
}

function findParcelByIdOrTracking(identifier) {
  if (typeof identifier === 'string' && /^SP\d+[A-Z0-9]+$/i.test(identifier)) {
    return Parcel.findOne({ trackingId: identifier });
  }
  return Parcel.findById(identifier);
}

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required.',
      });
    }

    const originHub = await Hub.findById(originHubId);
    if (!originHub || !originHub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub is unavailable or does not exist.',
      });
    }

    // Compute charge strictly server-side; ignore any client-supplied charge
    const baseCharge = 50 + 20 * weightKg;
    const computedCharge = Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge);

    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId: originHub._id,
      destinationCity,
      weightKg,
      serviceType,
      charge: computedCharge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    try {
      parcelEvents.emit('parcel-booked', {
        trackingId: parcel.trackingId,
        destinationCity: parcel.destinationCity,
        customerEmail: customer?.email || 'unknown',
      });
    } catch (emitErr) {
      console.error(`[NOTIFY] emit error | ${emitErr.message}`);
    }

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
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

router.get('/', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email')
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

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await findParcelByIdOrTracking(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the parcel owner can cancel this booking.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel in '${parcel.status}' status. Only booked parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: 'Parcel booking cancelled.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body || {};
    if (!nextStatus || typeof nextStatus !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const parcel = await findParcelByIdOrTracking(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const expectedNext = NEXT_STATUS_MAP[parcel.status];
    if (!expectedNext || expectedNext !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid transition from '${parcel.status}' to '${nextStatus}'. Next allowed status is '${expectedNext}'.`
          : `Parcel in '${parcel.status}' status cannot be transitioned further.`,
      });
    }

    parcel.status = nextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to '${nextStatus}'.`,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
