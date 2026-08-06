const ApiError = require("../utils/ApiError");
const { parsePositiveId, validateReferralFields } = require("../utils/validators");

/**
 * Create HTTP request handlers for referral resources.
 * @param {ReturnType<typeof import("../repositories/referralRepository").createReferralRepository>} referralRepo
 */
function createReferralController(referralRepo) {
  return {
    async createReferral(req, res, next) {
      try {
        const { data, errors } = validateReferralFields(req.body);
        if (errors.length > 0) {
          throw new ApiError(400, "Validation failed", errors);
        }

        const existing = await referralRepo.findDuplicate(data.email, data.refereeEmail);
        if (existing) {
          throw new ApiError(409, "This referee has already been referred by this email");
        }

        const id = await referralRepo.create(data);
        res.status(201).json({ message: "Data inserted successfully", id });
      } catch (err) {
        next(err);
      }
    },

    async listReferrals(req, res, next) {
      try {
        const rows = await referralRepo.findAll();
        res.json(rows);
      } catch (err) {
        next(err);
      }
    },

    async getReferralById(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id);
        if (!id) {
          throw new ApiError(400, "Invalid referral ID");
        }

        const referral = await referralRepo.findById(id);
        if (!referral) {
          throw new ApiError(404, "Referral not found");
        }

        res.json(referral);
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = { createReferralController };
