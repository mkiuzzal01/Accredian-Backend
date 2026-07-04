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

    async findAll() {
      const [rows] = await pool.query("SELECT * FROM refer_info");
      return rows;
    },

    async findById(id) {
      const [rows] = await pool.query("SELECT * FROM refer_info WHERE id = ? LIMIT 1", [id]);
      return rows[0] || null;
    },
  };
}

module.exports = { createReferralRepository };
