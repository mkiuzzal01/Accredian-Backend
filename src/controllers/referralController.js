const ApiError = require("../utils/ApiError");
const { validateReferralFields } = require("../utils/validators");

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
  };
}

module.exports = { createReferralController };
