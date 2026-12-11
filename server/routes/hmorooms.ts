import type { Request, Response } from 'express';
import pool from '../config/db.js';
import { Router } from 'express'; 

const router = Router();

//api for HMO Room 
router.get('/', async (request: Request, response: Response) => {
  try {
    const conditions: string[] = [];
    const values: any[] = [];

    conditions.push("listings.listing_type = 'hmo_room'");

    if (request.query.maxPrice) {
      values.push(request.query.maxPrice);
      conditions.push(`listings.price_pcm <= $${values.length}`);
    }
    if (request.query.minPrice) {
      values.push(request.query.minPrice);
      conditions.push(`listings.price_pcm >= $${values.length}`);
    }
    if (request.query.bedrooms) {
      values.push(request.query.bedrooms);
      conditions.push(`listings.bedrooms = $${values.length}`);
    }
    if (request.query.enSuite === 'true') {
      conditions.push(`listings.en_suite = TRUE`);
    }
    if (request.query.parking === 'true') {
      conditions.push(`listings.parking = TRUE`);
    }
    if (request.query.outdoorSpace === 'true') {
      conditions.push(`listings.outdoor_space = TRUE`);
    }
    if (request.query.acceptsPets === 'true') {
      conditions.push(`listings.accepts_pets = TRUE`);
    }
    if (request.query.acceptsBenefits === 'true') {
      conditions.push(`listings.accepts_benefits = TRUE`);
    }
    if (request.query.contractType) {
      values.push(request.query.contractType);
      conditions.push(`listings.contract_type = $${values.length}`);
    }
    if (request.query.search) {
      values.push(`%${request.query.search}%`);
      conditions.push(`(
        listings.title ILIKE $${values.length}
        OR listings.description ILIKE $${values.length}
        OR listings.address ILIKE $${values.length}
      )`);
    }
    if (request.query.listingTags) {
      const tags = String(request.query.listingTags).split(',');
      values.push(tags);
      conditions.push(`
        EXISTS (
          SELECT 1 FROM listing_tags lt
          JOIN tags t ON t.id = lt.tag_id
          WHERE lt.listing_id = listings.id
          AND t.label = ANY($${values.length})
        )
      `);
    }

    const sql = `
      SELECT listings.*, users.username,
        COALESCE(array_agg(DISTINCT tags.label) FILTER (WHERE tags.label IS NOT NULL), '{}') AS tags
      FROM listings
      JOIN users ON users.id = listings.user_id
      LEFT JOIN listing_tags ON listing_tags.listing_id = listings.id
      LEFT JOIN tags ON tags.id = listing_tags.tag_id
      WHERE ${conditions.join(' AND ')}
      GROUP BY listings.id, users.username
    `;

    const listings = await pool.query(sql, values);
    response.json({ status: 'success', data: listings.rows });
  } catch (err: any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }
});


//api for HMO Room details
router.get('/:id', async (request:Request, response: Response) => {

      try {
  const { id } = request.params;
 
   const sql = `
      SELECT listings.*, users.username, profiles.bio, profiles.budget_min, profiles.budget_max,
        COALESCE(array_agg(DISTINCT tags.label) FILTER (WHERE tags.label IS NOT NULL), '{}') AS tags
      FROM listings
      JOIN users ON users.id = listings.user_id
      LEFT JOIN profiles ON profiles.user_id = users.id
      LEFT JOIN listing_tags ON listing_tags.listing_id = listings.id
      LEFT JOIN tags ON tags.id = listing_tags.tag_id
     WHERE listings.id = $1
GROUP BY listings.id, users.username, profiles.bio, profiles.budget_min, profiles.budget_max;`
const sharedhome = await pool.query(sql, [id]);
    response.json({ status: 'success', data: sharedhome.rows[0] });
  } catch (err:any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }});


export default router;