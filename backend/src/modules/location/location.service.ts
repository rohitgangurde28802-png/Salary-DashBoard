import prisma from '../../config/database';

export async function searchByPincode(pincode: string) {
    const locations = await prisma.pincode.findMany({
        where: { pincode },
        take: 10,
    });
    return locations;
}

export async function searchByLocality(query: string) {
    const locations = await prisma.pincode.findMany({
        where: {
            OR: [
                { locality: { contains: query } },
                { district: { contains: query } },
            ],
        },
        take: 20,
    });
    return locations;
}

export async function getByPincode(pincode: string) {
    return prisma.pincode.findFirst({ where: { pincode } });
}

export async function getDistinctStates() {
    const states = await prisma.pincode.findMany({
        distinct: ['state'],
        select: { state: true },
        orderBy: { state: 'asc' },
    });
    return states.map((s) => s.state);
}

export async function getDistrictsByState(state: string) {
    const districts = await prisma.pincode.findMany({
        where: { state: { equals: state } },
        distinct: ['district'],
        select: { district: true },
        orderBy: { district: 'asc' },
    });
    return districts.map((d) => d.district);
}
