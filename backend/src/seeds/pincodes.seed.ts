import prisma from '../../config/database';
import logger from '../../utils/logger';

/**
 * Seed Pincode data — major Indian cities and localities
 * Source: India Post Pincode Directory (subset for MVP)
 * Full dataset: ~155,000 records from data.gov.in
 */
export async function seedPincodes() {
    logger.info('Seeding pincode data...');

    const pincodes = [
        // ─── Mumbai, Maharashtra ────────────────────────
        { pincode: '400001', locality: 'Mumbai GPO', district: 'Mumbai', state: 'Maharashtra', region: 'Western' },
        { pincode: '400002', locality: 'Kalbadevi', district: 'Mumbai', state: 'Maharashtra', region: 'Western' },
        { pincode: '400003', locality: 'Masjid Bunder', district: 'Mumbai', state: 'Maharashtra', region: 'Western' },
        { pincode: '400004', locality: 'Girgaon', district: 'Mumbai', state: 'Maharashtra', region: 'Western' },
        { pincode: '400005', locality: 'Colaba', district: 'Mumbai', state: 'Maharashtra', region: 'Western' },
        { pincode: '400020', locality: 'Churchgate', district: 'Mumbai', state: 'Maharashtra', region: 'Western' },
        { pincode: '400050', locality: 'Bandra West', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '400051', locality: 'Bandra East', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '400053', locality: 'Andheri West', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '400059', locality: 'Andheri East', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '400076', locality: 'Powai', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '400070', locality: 'Kurla', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '411001', locality: 'Pune GPO', district: 'Pune', state: 'Maharashtra', region: 'Western' },
        { pincode: '411004', locality: 'Pune Camp', district: 'Pune', state: 'Maharashtra', region: 'Western' },
        { pincode: '411014', locality: 'Hinjewadi', district: 'Pune', state: 'Maharashtra', region: 'Western' },
        { pincode: '411057', locality: 'Kharadi', district: 'Pune', state: 'Maharashtra', region: 'Western' },
        { pincode: '440001', locality: 'Nagpur GPO', district: 'Nagpur', state: 'Maharashtra', region: 'Western' },

        // ─── Delhi/NCR ──────────────────────────────────
        { pincode: '110001', locality: 'Connaught Place', district: 'New Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '110002', locality: 'Darya Ganj', district: 'Central Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '110017', locality: 'Hauz Khas', district: 'South Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '110020', locality: 'Nehru Place', district: 'South Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '110030', locality: 'Mehrauli', district: 'South Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '110070', locality: 'Dwarka', district: 'South West Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '122001', locality: 'Gurgaon', district: 'Gurugram', state: 'Haryana', region: 'Northern' },
        { pincode: '122002', locality: 'Cyber City', district: 'Gurugram', state: 'Haryana', region: 'Northern' },
        { pincode: '201301', locality: 'Noida Sector 1', district: 'Gautam Buddha Nagar', state: 'Uttar Pradesh', region: 'Northern' },
        { pincode: '201303', locality: 'Noida Sector 62', district: 'Gautam Buddha Nagar', state: 'Uttar Pradesh', region: 'Northern' },

        // ─── Bangalore, Karnataka ───────────────────────
        { pincode: '560001', locality: 'Bangalore GPO', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560002', locality: 'Bangalore Bazaar', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560034', locality: 'Koramangala', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560037', locality: 'Whitefield', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560066', locality: 'Electronic City', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560100', locality: 'Sarjapur Road', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560103', locality: 'Marathahalli', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },

        // ─── Hyderabad, Telangana ───────────────────────
        { pincode: '500001', locality: 'Hyderabad GPO', district: 'Hyderabad', state: 'Telangana', region: 'Southern' },
        { pincode: '500032', locality: 'Jubilee Hills', district: 'Hyderabad', state: 'Telangana', region: 'Southern' },
        { pincode: '500033', locality: 'Madhapur', district: 'Hyderabad', state: 'Telangana', region: 'Southern' },
        { pincode: '500081', locality: 'HITEC City', district: 'Hyderabad', state: 'Telangana', region: 'Southern' },
        { pincode: '500084', locality: 'Gachibowli', district: 'Hyderabad', state: 'Telangana', region: 'Southern' },

        // ─── Chennai, Tamil Nadu ────────────────────────
        { pincode: '600001', locality: 'Chennai GPO', district: 'Chennai', state: 'Tamil Nadu', region: 'Southern' },
        { pincode: '600004', locality: 'T Nagar', district: 'Chennai', state: 'Tamil Nadu', region: 'Southern' },
        { pincode: '600040', locality: 'Velachery', district: 'Chennai', state: 'Tamil Nadu', region: 'Southern' },
        { pincode: '600096', locality: 'OMR Sholinganallur', district: 'Chennai', state: 'Tamil Nadu', region: 'Southern' },
        { pincode: '600119', locality: 'Siruseri IT Park', district: 'Kanchipuram', state: 'Tamil Nadu', region: 'Southern' },

        // ─── Kolkata, West Bengal ───────────────────────
        { pincode: '700001', locality: 'Kolkata GPO', district: 'Kolkata', state: 'West Bengal', region: 'Eastern' },
        { pincode: '700091', locality: 'Salt Lake', district: 'Kolkata', state: 'West Bengal', region: 'Eastern' },
        { pincode: '700156', locality: 'New Town', district: 'North 24 Parganas', state: 'West Bengal', region: 'Eastern' },

        // ─── Ahmedabad, Gujarat ─────────────────────────
        { pincode: '380001', locality: 'Ahmedabad GPO', district: 'Ahmedabad', state: 'Gujarat', region: 'Western' },
        { pincode: '380015', locality: 'SG Highway', district: 'Ahmedabad', state: 'Gujarat', region: 'Western' },
        { pincode: '382007', locality: 'Gandhinagar', district: 'Gandhinagar', state: 'Gujarat', region: 'Western' },
    ];

    let count = 0;
    for (const p of pincodes) {
        const existing = await prisma.pincode.findFirst({ where: { pincode: p.pincode, locality: p.locality } });
        if (!existing) {
            await prisma.pincode.create({ data: p });
            count++;
        }
    }

    logger.info(`Seeded ${count} new pincode records (${pincodes.length} total defined)`);
}
