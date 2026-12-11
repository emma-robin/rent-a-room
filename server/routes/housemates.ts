import type { Request, Response } from 'express';
import pool from '../config/db.js';
import { Router } from 'express'; 

const router = Router();

//api for housemates
router.get('/', async (request:Request, response: Response) => {
  try {
    const conditions: string[] = [];
    const values: any[] = [];

 conditions.push("profiles.looking_for = 'room'");
    // Max budget
    if (request.query.maxBudget) {
      values.push(request.query.maxBudget);
      conditions.push(`profiles.budget_max <= $${values.length}`);
    }

    // Min Budget
    if (request.query.minBudget) {
      values.push(request.query.minBudget);
      conditions.push(`profiles.budget_min >= $${values.length}`);
    }

    //Shift pattern
      if (request.query.shiftPattern) {
      values.push(request.query.shiftPattern);
      conditions.push(`profiles.shift_pattern = $${values.length}`);
    }
  //Looking for
      if (request.query.lookingFor) {
      values.push(request.query.lookingFor);
      conditions.push(`profiles.looking_for = $${values.length}`);
    }

 //Has car
if (request.query.hasCar === 'true') {
  conditions.push(`profiles.has_car = TRUE`);
}
if (request.query.hasCar === 'false') {
  conditions.push(`profiles.has_car = FALSE`);
}
//move-in date
    if (request.query.moveInDate) {
      values.push(request.query.moveInDate);
      conditions.push(`profiles.move_in_date <= $${values.length}`);
    }

//move-out date
    if (request.query.moveOutDate) {
      values.push(request.query.moveOutDate);
      conditions.push(`profiles.move_out_date <= $${values.length}`);
    }

    //bio
    if (request.query.profileBio) {
  values.push(`%${request.query.profileBio}%`);
  conditions.push(`profiles.bio ILIKE $${values.length}`);
}

//gender 
if (request.query.gender) {
  values.push(request.query.gender);
  conditions.push(`profiles.gender = $${values.length}`);
}

//profile tags
if (request.query.profileTags) {
  const tags = String(request.query.profileTags).split(',');
  values.push(tags);
  conditions.push(`
    EXISTS (
      SELECT 1 FROM profile_tags pt
      JOIN tags t ON t.id = pt.tag_id
      WHERE pt.profile_id = profiles.id
      AND t.label = ANY($${values.length})
    )
  `);
}

//searchbox 
if (request.query.search) {
  values.push(`%${request.query.search}%`);
  conditions.push(`(
    users.username ILIKE $${values.length}
    OR profiles.bio ILIKE $${values.length} 
  )`); }

    //SQL needed to add where seperate as no standard listing_type

const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

const sql = `
  SELECT 
    profiles.*, users.username,
    COALESCE(array_agg(DISTINCT tags.label) FILTER (WHERE tags.label IS NOT NULL), '{}') AS tags
  FROM profiles 
  JOIN users ON users.id = profiles.user_id
  LEFT JOIN profile_tags ON profile_tags.profile_id = profiles.id
  LEFT JOIN tags ON tags.id = profile_tags.tag_id
  ${where}
  GROUP BY profiles.id, users.username
`;
    const listings = await pool.query(sql, values);
    response.json({ status: 'success', data: listings.rows });
  } catch (err:any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }
});


//api for housemate details
router.get('/:id', async (request:Request, response: Response) => {
  try {
  const { id } = request.params;
const sql = `
  SELECT
    profiles.*, users.username,
    COALESCE(array_agg(DISTINCT tags.label) FILTER (WHERE tags.label IS NOT NULL), '{}') AS tags
  FROM profiles
  JOIN users ON users.id = profiles.user_id
  LEFT JOIN profile_tags ON profile_tags.profile_id = profiles.id
  LEFT JOIN tags ON tags.id = profile_tags.tag_id
  WHERE profiles.id = $1
  GROUP BY profiles.id, users.username
`;
const housemate = await pool.query(sql, [id]);
    response.json({ status: 'success', data: housemate.rows[0] });
  } catch (err:any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }
});

export default router;