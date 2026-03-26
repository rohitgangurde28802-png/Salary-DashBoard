import { Request, Response, NextFunction } from 'express';
import * as locationService from './location.service';

export async function search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const { pincode, locality } = req.query;

        if (pincode) {
            const locations = await locationService.searchByPincode(pincode as string);
            res.json({ locations });
            return;
        }

        if (locality) {
            const locations = await locationService.searchByLocality(locality as string);
            res.json({ locations });
            return;
        }

        res.status(400).json({ error: 'Provide pincode or locality query parameter' });
    } catch (error) {
        next(error);
    }
}

export async function getByPincode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const { pincode } = req.params;
        const location = await locationService.getByPincode(pincode);

        if (!location) {
            res.status(404).json({ error: 'Pincode not found' });
            return;
        }

        res.json(location);
    } catch (error) {
        next(error);
    }
}

export async function getStates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const states = await locationService.getDistinctStates();
        res.json({ states });
    } catch (error) {
        next(error);
    }
}

export async function getDistricts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const { state } = req.params;
        const districts = await locationService.getDistrictsByState(state);
        res.json({ districts });
    } catch (error) {
        next(error);
    }
}
