import { Property } from "../../generated/prisma/client";
import { PropertyStatus } from "../../generated/prisma/enums";
import { prisma} from "../lib/prisma";

// const prisma = new PrismaClient();

export class PropertyService {
  // Get all properties
  async getAllProperties(filters?: {
    city?: string;
    type?: string;
    minPrice?: number;
    maxPrice?: number;
    status?: PropertyStatus;
  }) {
    const where: any = {};

    if (filters?.city) {
      where.city = { contains: filters.city, mode: 'insensitive' };
    }

    if (filters?.type) {
      where.type = filters.type;
    }

    if (filters?.minPrice || filters?.maxPrice) {
      where.price = {};
      if (filters.minPrice) where.price.gte = filters.minPrice;
      if (filters.maxPrice) where.price.lte = filters.maxPrice;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    return prisma.property.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get property by ID
  async getPropertyById(id: string) {
    return prisma.property.findUnique({
      where: { id },
      include: { reservations: true },
    });
  }

  // Create property
  async createProperty(data: {
    title: string;
    description?: string;
    price: number;
    city: string;
    address: string;
    type: string;
    bedrooms?: number;
    bathrooms?: number;
    area?: number;
    image?: string;
  }) {
    return prisma.property.create({
      data: {
        title: data.title,
        description: data.description,
        price: data.price,
        city: data.city,
        address: data.address,
        type: data.type as any,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        area: data.area,
        image: data.image,
        status: 'AVAILABLE',
      },
    });
  }

  // Update property
  async updateProperty(id: string, data: Partial<Property>) {
    return prisma.property.update({
      where: { id },
      data,
    });
  }

  // Delete property
  async deleteProperty(id: string) {
    return prisma.property.delete({
      where: { id },
    });
  }

  // Search properties
  async searchProperties(query: string) {
    return prisma.property.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { address: { contains: query, mode: 'insensitive' } },
          { city: { contains: query, mode: 'insensitive' } },
        ],
      },
    });
  }
}
