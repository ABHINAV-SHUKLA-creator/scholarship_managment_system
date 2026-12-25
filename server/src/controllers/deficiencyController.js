import asyncHandler from "express-async-handler";
import Deficiency from "../models/deficiencyModel.js";

/**
    * @desc    Raise a deficiency for an application
    * @route   POST /api/deficiencies/raise
    * @access  Private (Officer)
    */
const raiseDeficiency = asyncHandler(async (req, res) => {
    const { applicationId, description } = req.body;
    const { userId } = req.user;
    const deficiency = new Deficiency({
        application: applicationId,
        description,
        raisedBy: userId,
        status: "Raised",
    });
    await deficiency.save();
    res.status(201).json({ success: true, data: deficiency });
});

/**
 * @desc    List deficiencies for a specific application
 * @route   GET /api/deficiencies/application/:applicationId
 * @access  Private (Officer)
 */
const listDeficienciesForApplication = asyncHandler(async (req, res) => {
    const { applicationId } = req.params;
    const deficiencies = await Deficiency.find({ application: applicationId }).sort({ createdAt: -1}).populate('raisedBy', 'name email');

    res.status(200).json({ success: true, data: deficiencies });
});

export { raiseDeficiency, listDeficienciesForApplication };
