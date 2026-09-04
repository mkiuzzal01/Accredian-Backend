const FIELD_TO_COLUMN = {
  name: "Name",
  email: "Email",
  refereeName: "refereeName",
  refereeEmail: "refereeEmail",
};

/**
 * Build SQL WHERE clause and parameters for referral search filtering.
 * @param {string} [search]
 */
function buildSearchFilter(search) {
  if (!search) {
    return { whereSql: "", params: [] };
  }
  const likeTerm = `%${search}%`;
  return {
    whereSql: "WHERE Name LIKE ? OR Email LIKE ? OR refereeName LIKE ? OR refereeEmail LIKE ?",
    params: [likeTerm, likeTerm, likeTerm, likeTerm],
  };
}

/**
 * Create a referral repository bound to a MySQL connection pool.
 * @param {import("mysql2/promise").Pool} pool
 */
function createReferralRepository(pool) {
  return {
    async create({ name, email, refereeName, refereeEmail }) {
      const [result] = await pool.query(
        "INSERT INTO refer_info (Name, Email, refereeName, refereeEmail) VALUES (?, ?, ?, ?)",
        [name, email, refereeName, refereeEmail]
      );
      return result.insertId;
    },

    async findAll({ search = "", limit = null, offset = 0 } = {}) {
      const { whereSql, params } = buildSearchFilter(search);
      if (limit !== null) {
        const [rows] = await pool.query(
          `SELECT * FROM refer_info ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`.trim(),
          [...params, limit, offset]
        );
        return rows;
      }
      const [rows] = await pool.query(`SELECT * FROM refer_info ${whereSql}`.trim(), params);
      return rows;
    },

    async count({ search = "" } = {}) {
      const { whereSql, params } = buildSearchFilter(search);
      const [rows] = await pool.query(
        `SELECT COUNT(*) AS total FROM refer_info ${whereSql}`.trim(),
        params
      );
      return Number(rows[0]?.total || 0);
    },

    async findById(id) {
      const [rows] = await pool.query("SELECT * FROM refer_info WHERE id = ? LIMIT 1", [id]);
      return rows[0] || null;
    },

    async findDuplicate(email, refereeEmail, excludeId = null) {
      const sql = excludeId
        ? "SELECT id FROM refer_info WHERE LOWER(Email) = ? AND LOWER(refereeEmail) = ? AND id != ? LIMIT 1"
        : "SELECT id FROM refer_info WHERE LOWER(Email) = ? AND LOWER(refereeEmail) = ? LIMIT 1";
      const params = excludeId
        ? [email.toLowerCase(), refereeEmail.toLowerCase(), excludeId]
        : [email.toLowerCase(), refereeEmail.toLowerCase()];
      const [rows] = await pool.query(sql, params);
      return rows[0] || null;
    },

    async updateById(id, fields) {
      const setClauses = [];
      const values = [];

      for (const [key, value] of Object.entries(fields)) {
        const column = FIELD_TO_COLUMN[key];
        if (column && value !== undefined) {
          setClauses.push(`${column} = ?`);
          values.push(value);
        }
      }

      if (setClauses.length === 0) {
        return 0;
      }

      values.push(id);
      const [result] = await pool.query(
        `UPDATE refer_info SET ${setClauses.join(", ")} WHERE id = ?`,
        values
      );
      return result.affectedRows;
    },

    async deleteById(id) {
      const [result] = await pool.query("DELETE FROM refer_info WHERE id = ?", [id]);
      return result.affectedRows;
    },

    async getStats() {
      const [rows] = await pool.query(
        "SELECT COUNT(*) AS totalReferrals, COUNT(DISTINCT LOWER(Email)) AS uniqueReferrers, COUNT(DISTINCT LOWER(refereeEmail)) AS uniqueReferees FROM refer_info"
      );
      const row = rows[0] || {};
      return {
        totalReferrals: Number(row.totalReferrals || 0),
        uniqueReferrers: Number(row.uniqueReferrers || 0),
        uniqueReferees: Number(row.uniqueReferees || 0),
      };
    },
  };
}

module.exports = { createReferralRepository };
