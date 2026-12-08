const parcelEvents = require('../events/parcelEvents');

let isRegistered = false;

function registerNotificationListeners() {
  if (isRegistered) {
    return;
  }

  parcelEvents.on('parcel-booked', async (payload) => {
    const { trackingId, destinationCity, customerEmail } = payload || {};
    const startTs = new Date().toISOString();
    console.log(
      `[NOTIFY] start | ${startTs} | trackingId=${trackingId} | destination=${destinationCity} | email=${customerEmail}`
    );

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const doneTs = new Date().toISOString();
      console.log(
        `[NOTIFY] done  | ${doneTs} | trackingId=${trackingId} | destination=${destinationCity} | email=${customerEmail}`
      );
    } catch (err) {
      console.error(`[NOTIFY] error | ${new Date().toISOString()} | ${err.message}`);
    }
  });

  isRegistered = true;
}

module.exports = {
  registerNotificationListeners,
};
