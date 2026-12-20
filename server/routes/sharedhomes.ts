import type { Request, Response } from 'express';
import pool from '../config/db.js';
import { Router } from 'express'; 

const router = Router();

//api for Shared Room 
router.get('/', async (request:Request, response: Response) => {
   try {
    const conditions: string[] = [];
    const values: any[] = [];

    conditions.push("listings.listing_type = 'household_room'");

    // Max Price
    if (request.query.maxPrice) {
      values.push(request.query.maxPrice);
      conditions.push(`listings.price_pcm <= $${values.length}`);
    }

    // Min Price
    if (request.query.minPrice) {
      values.push(request.query.minPrice);
      conditions.push(`listings.price_pcm >= $${values.length}`);
    }
    
//address
if (request.query.location) {
  values.push(`%${request.query.location}%`);
  conditions.push(`listings.address ILIKE $${values.length}`);
}

    // Bedrooms
    if (request.query.bedrooms) {
      values.push(request.query.bedrooms);
      conditions.push(`listings.bedrooms = $${values.length}`);
    }

    //en-suite
if (request.query.enSuite === 'true') {
  conditions.push(`listings.en_suite = TRUE`);
} else if (request.query.enSuite === 'false') {
  conditions.push(`listings.en_suite = FALSE`);
}

//move-in date
    if (request.query.moveInDate) {
      values.push(request.query.moveInDate);
       conditions.push(`listings.move_in_date <= $${values.length}`);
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

  //title
    if (request.query.title) {
  values.push(`%${request.query.title}%`);
  conditions.push(`listings.title ILIKE $${values.length}`);
}

    //description
    if (request.query.description) {
  values.push(`%${request.query.description}%`);
  conditions.push(`listings.description ILIKE $${values.length}`);
}

// contract type
if (request.query.contractType) {
  values.push(request.query.contractType);
  conditions.push(`listings.contract_type = $${values.length}`);
}

// accepts pets
if (request.query.acceptsPets === 'true') {
  conditions.push(`listings.accepts_pets = TRUE`);
} else if (request.query.acceptsPets === 'false') {
  conditions.push(`listings.acceptsPets = FALSE`);
}


// accepts benefits
if (request.query.acceptsBenefits === 'true') {
  conditions.push(`listings.accepts_benefits = TRUE`);
} else if (request.query.acceptsBenefits === 'false') {
  conditions.push(`listings.acceptsBenefits = FALSE`);
}


//parking
if (request.query.parking === 'true') {
  conditions.push(`listings.parking = TRUE`);
} else if (request.query.parking === 'false') {
  conditions.push(`listings.parking = FALSE`);
}

//outdoor space
if (request.query.outdoorSpace === 'true') {
  conditions.push(`listings.outdoor_space = TRUE`);
} else if (request.query.outdoorSpace === 'false') {
  conditions.push(`listings.outdoorSpace = FALSE`);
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

  //listing tags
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

//searchbox 
if (request.query.search) {
  values.push(`%${request.query.search}%`);
  conditions.push(`(
    listings.title ILIKE $${values.length}
    OR listings.description ILIKE $${values.length}
    OR listings.address ILIKE $${values.length}
    OR profiles.bio ILIKE $${values.length}
  )`);}

    //SQL

     const sql = `
SELECT listings.*, users.username,
  profiles.bio, profiles.gender, profiles.occupation, profiles.budget_min, profiles.budget_max,
  profiles.shift_pattern, profiles.has_car, profiles.has_pets, profiles.interests,
  profiles.location_preferred, profiles.minimum_term_months, profiles.maximum_term_months,
  profiles.age, profiles.move_in_date AS profile_move_in_date,
  COALESCE(array_agg(DISTINCT tags.label) FILTER (WHERE tags.label IS NOT NULL), '{}') AS tags
FROM listings
JOIN users ON users.id = listings.user_id
LEFT JOIN profiles ON profiles.user_id = users.id
LEFT JOIN listing_tags ON listing_tags.listing_id = listings.id
LEFT JOIN tags ON tags.id = listing_tags.tag_id
WHERE ${conditions.join(' AND ')}
GROUP BY listings.id, users.username, profiles.id
`;
    const listings = await pool.query(sql, values);
    response.json({ status: 'success', data: listings.rows });
  } catch (err:any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }
});


//api for Shared Room details
router.get('/:id', async (request:Request, response: Response) => {

      try {
  const { id } = request.params;
 
        const sql = `
   SELECT listings.*, users.username, profiles.*,
  COALESCE(array_agg(DISTINCT tags.label) FILTER (WHERE tags.label IS NOT NULL), '{}') AS tags
FROM listings
JOIN users ON users.id = listings.user_id
LEFT JOIN profiles ON profiles.user_id = users.id
LEFT JOIN listing_tags ON listing_tags.listing_id = listings.id
LEFT JOIN tags ON tags.id = listing_tags.tag_id
WHERE listings.id = $1
GROUP BY listings.id, users.username, profiles.id
`
const sharedhome = await pool.query(sql, [id]);
    response.json({ status: 'success', data: sharedhome.rows[0] });
  } catch (err:any) {
    console.error(err);
    response.status(500).json({ status: 'error', message: err.message });
  }});


export default router;