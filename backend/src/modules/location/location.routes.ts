import { Router } from 'express';
import * as locationController from './location.controller';

const router = Router();

// Search by pincode or locality name
router.get('/search', locationController.search);

// Get all states
router.get('/states', locationController.getStates);

// Get districts of a state
router.get('/states/:state/districts', locationController.getDistricts);

// Get location details by pincode
router.get('/:pincode', locationController.getByPincode);

export default router;
