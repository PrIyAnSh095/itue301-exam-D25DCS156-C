const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body || {};

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Destination city is required and cannot be empty.',
    });
  }

  const isInvalidType =
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    typeof weightKg === 'boolean' ||
    typeof weightKg === 'object';

  const numericWeight = Number(weightKg);

  if (isInvalidType || Number.isNaN(numericWeight) || !Number.isFinite(numericWeight)) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid numeric value.',
    });
  }

  if (serviceType !== undefined && !ALLOWED_SERVICE_TYPES.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express.',
    });
  }

  req.body.destinationCity = destinationCity.trim();
  req.body.weightKg = numericWeight;
  if (serviceType === undefined) {
    req.body.serviceType = 'standard';
  }

  return next();
}

module.exports = validateParcel;
