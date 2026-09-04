const ApiError = require("../utils/ApiError");
const { parsePositiveId, parseListQuery, validateReferralFields } = require("../utils/validators");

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
        const parsed = parseListQuery(req.query);
        if (parsed.error) {
          throw new ApiError(400, parsed.error);
        }

        // Preserve plain array response for legacy callers without query parameters
        if (!parsed.paginated) {
          const rows = await referralRepo.findAll();
          return res.json(rows);
        }

        const [rows, total] = await Promise.all([
          referralRepo.findAll({
            search: parsed.search,
            limit: parsed.limit,
            offset: parsed.offset,
          }),
          referralRepo.count({ search: parsed.search }),
        ]);

        const totalPages = total === 0 ? 0 : Math.ceil(total / parsed.limit);
        return res.json({
          data: rows,
          pagination: {
            page: parsed.page,
            limit: parsed.limit,
            total,
            totalPages,
          },
        });
      } catch (err) {
        next(err);
      }
    },

    async getReferralStats(req, res, next) {
      try {
        const stats = await referralRepo.getStats();
        res.json(stats);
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

    async updateReferral(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id);
        if (!id) {
          throw new ApiError(400, "Invalid referral ID");
        }

        const existing = await referralRepo.findById(id);
        if (!existing) {
          throw new ApiError(404, "Referral not found");
        }

        const { data, errors } = validateReferralFields(req.body, { partial: true });
        if (errors.length > 0) {
          throw new ApiError(400, "Validation failed", errors);
        }

        const nextEmail = (data.email || existing.Email).toLowerCase();
        const nextRefereeEmail = (data.refereeEmail || existing.refereeEmail).toLowerCase();
        if (nextEmail === nextRefereeEmail) {
          throw new ApiError(400, "Referrer email and referee email cannot be the same");
        }

        const duplicate = await referralRepo.findDuplicate(nextEmail, nextRefereeEmail, id);
        if (duplicate) {
          throw new ApiError(409, "This referee has already been referred by this email");
        }

        await referralRepo.updateById(id, data);
        const updated = await referralRepo.findById(id);
        res.json({ message: "Referral updated successfully", data: updated });
      } catch (err) {
        next(err);
      }
    },

    async deleteReferral(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id);
        if (!id) {
          throw new ApiError(400, "Invalid referral ID");
        }

        const affectedRows = await referralRepo.deleteById(id);
        if (!affectedRows) {
          throw new ApiError(404, "Referral not found");
        }

        res.json({ message: "Referral deleted successfully", id });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = { createReferralController };
