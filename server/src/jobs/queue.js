// PLACEHOLDER so submitApplication can already call it.
// Replace the body with the real queue (in-process first, BullMQ later) when you write the worker.
const enqueueVerification = (applicationId) => {
    console.log(`[queue] TODO: run verification for application ${applicationId}`);
};

export { enqueueVerification };
