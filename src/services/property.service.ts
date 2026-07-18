// import { Property } from "../../generated/prisma/client";
// import { PropertyStatus } from "../../generated/prisma/enums";
// import { prisma} from "../lib/prisma";

// // const prisma = new PrismaClient();

// export class PropertyService {
//   // Get all properties
//   async getAllProperties(filters?: {
//     city?: string;
//     type?: string;
//     minPrice?: number;
//     maxPrice?: number;
//     status?: PropertyStatus;
//   }) {
//     const where: any = {};

//     if (filters?.city) {
//       where.city = { contains: filters.city, mode: 'insensitive' };
//     }

//     if (filters?.type) {
//       where.type = filters.type;
//     }

//     if (filters?.minPrice || filters?.maxPrice) {
//       where.price = {};
//       if (filters.minPrice) where.price.gte = filters.minPrice;
//       if (filters.maxPrice) where.price.lte = filters.maxPrice;
//     }

//     if (filters?.status) {
//       where.status = filters.status;
//     }

//     return prisma.property.findMany({
//       where,
//       orderBy: { createdAt: 'desc' },
//     });
//   }

//   // Get property by ID
//   async getPropertyById(id: string) {
//     return prisma.property.findUnique({
//       where: { id },
//       include: { reservations: true },
//     });
//   }

//   // Create property
//   async createProperty(data: {
//     title: string;
//     description?: string;
//     price: number;
//     city: string;
//     address: string;
//     type: string;
//     bedrooms?: number;
//     bathrooms?: number;
//     area?: number;
//     image?: string;
//   }) {
//     return prisma.property.create({
//       data: {
//         title: data.title,
//         description: data.description,
//         price: data.price,
//         city: data.city,
//         address: data.address,
//         type: data.type as any,
//         bedrooms: data.bedrooms,
//         bathrooms: data.bathrooms,
//         area: data.area,
//         image: data.image,
//         status: 'AVAILABLE',
//       },
//     });
//   }

//   // Update property
//   async updateProperty(id: string, data: Partial<Property>) {
//     return prisma.property.update({
//       where: { id },
//       data,
//     });
//   }

//   // Delete property
//   async deleteProperty(id: string) {
//     return prisma.property.delete({
//       where: { id },
//     });
//   }

//   // Search properties
//   async searchProperties(query: string) {
//     return prisma.property.findMany({
//       where: {
//         OR: [
//           { title: { contains: query, mode: 'insensitive' } },
//           { description: { contains: query, mode: 'insensitive' } },
//           { address: { contains: query, mode: 'insensitive' } },
//           { city: { contains: query, mode: 'insensitive' } },
//         ],
//       },
//     });
//   }
// }

// properties.service.ts
import { Prisma, Property, PropertyStatus, PropertyType } from "../../generated/prisma/client";
import { prisma } from "../lib/prisma";

// DTOs pour une meilleure validation
export interface CreatePropertyInput {
  title: string;
  description?: string;
  price: number;
  city: string;
  address: string;
  type: PropertyType;
  bedrooms?: number;
  bathrooms?: number;
  area?: number;
  image?: string;
}

export interface UpdatePropertyInput {
  title?: string;
  description?: string;
  price?: number;
  city?: string;
  address?: string;
  type?: PropertyType;
  bedrooms?: number;
  bathrooms?: number;
  area?: number;
  image?: string;
  status?: PropertyStatus;
}

export interface PropertyFilters {
  city?: string;
  type?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  status?: PropertyStatus;
  minBedrooms?: number;
  maxBedrooms?: number;
  page?: number;
  limit?: number;
  sortBy?: 'price' | 'createdAt' | 'updatedAt' | 'bedrooms' | 'area';
  sortOrder?: 'asc' | 'desc';
}

export class PropertyService {
  
  // 1. GET ALL avec pagination et filtres avancés
  async getAllProperties(filters: PropertyFilters = {}) {
    const {
      city,
      type,
      minPrice,
      maxPrice,
      status,
      minBedrooms,
      maxBedrooms,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    const skip = (page - 1) * limit;
    const where: Prisma.PropertyWhereInput = {};

    // Filtres dynamiques
    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }

    if (type) {
      where.type = type;
    }

    if (status) {
      where.status = status;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    if (minBedrooms !== undefined || maxBedrooms !== undefined) {
      where.bedrooms = {};
      if (minBedrooms !== undefined) where.bedrooms.gte = minBedrooms;
      if (maxBedrooms !== undefined) where.bedrooms.lte = maxBedrooms;
    }

    try {
      // Exécution parallèle pour performance
      const [properties, total] = await Promise.all([
        prisma.property.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            reservations: {
              where: { status: 'CONFIRMED' },
              select: { id: true, status: true, requestedAt: true },
            },
          },
        }),
        prisma.property.count({ where }),
      ]);

      return {
        data: properties,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      throw new Error(`Failed to fetch properties: ${error.message}`);
    }
  }

  // 2. GET BY ID avec validation d'existence
  async getPropertyById(id: string) {
    try {
      const property = await prisma.property.findUnique({
        where: { id },
        include: {
          reservations: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              payments: {
                select: {
                  id: true,
                  provider: true,
                  status: true,
                  amount: true,
                  reference: true,
                  createdAt: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!property) {
        throw new Error(`Property with id ${id} not found`);
      }

      return property;
    } catch (error: Error | any) {
      throw new Error(`Failed to fetch property: ${error.message}`);
    }
  }

  // 3. CREATE avec validation
  async createProperty(data: CreatePropertyInput) {
    // Validation supplémentaire
    this.validatePropertyData(data);

    try {
      return await prisma.property.create({
        data: {
          ...data,
          status: 'AVAILABLE',
        },
        include: {
          reservations: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new Error('A property with this data already exists');
        }
      }
      throw new Error(`Failed to create property: ${error.message}`);
    }
  }

  // 4. UPDATE avec validation et vérification d'existence
  async updateProperty(id: string, data: UpdatePropertyInput) {
    // Vérifier que la propriété existe
    await this.ensurePropertyExists(id);

    // Valider les données si nécessaire
    if (data.price !== undefined && data.price < 0) {
      throw new Error('Price cannot be negative');
    }

    if (data.bedrooms !== undefined && data.bedrooms < 0) {
      throw new Error('Bedrooms cannot be negative');
    }

    try {
      return await prisma.property.update({
        where: { id },
        data,
        include: {
          reservations: {
            where: { status: 'CONFIRMED' },
            select: { id: true, status: true, requestedAt: true },
          },
        },
      });
    } catch (error) {
      throw new Error(`Failed to update property: ${error.message}`);
    }
  }

  // 5. DELETE avec vérifications de sécurité
  async deleteProperty(id: string) {
    // Vérifier que la propriété existe
    await this.ensurePropertyExists(id);

    // Vérifier s'il y a des réservations actives
    const activeReservations = await prisma.reservation.findFirst({
      where: {
        propertyId: id,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });

    if (activeReservations) {
      throw new Error(
        'Cannot delete property with active reservations. Please cancel all reservations first.'
      );
    }

    try {
      return await prisma.property.delete({
        where: { id },
      });
    } catch (error) {
      throw new Error(`Failed to delete property: ${error.message}`);
    }
  }

  // 6. SEARCH amélioré avec options
  async searchProperties(
    query: string,
    options?: {
      limit?: number;
      page?: number;
      status?: PropertyStatus;
    }
  ) {
    if (!query || query.trim().length === 0) {
      return this.getAllProperties(options);
    }

    const page = options?.page || 1;
    const limit = options?.limit || 10;
    const skip = (page - 1) * limit;

    try {
      const where: Prisma.PropertyWhereInput = {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { address: { contains: query, mode: 'insensitive' } },
          { city: { contains: query, mode: 'insensitive' } },
        ],
        ...(options?.status && { status: options.status }),
      };

      const [properties, total] = await Promise.all([
        prisma.property.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            reservations: {
              where: { status: 'CONFIRMED' },
              select: { id: true, status: true },
            },
          },
        }),
        prisma.property.count({ where }),
      ]);

      return {
        data: properties,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        searchTerm: query,
      };
    } catch (error) {
      throw new Error(`Failed to search properties: ${error.message}`);
    }
  }

  // 7. CHANGER LE STATUT
  async changePropertyStatus(id: string, status: PropertyStatus) {
    await this.ensurePropertyExists(id);

    try {
      return await prisma.property.update({
        where: { id },
        data: { status },
      });
    } catch (error) {
      throw new Error(`Failed to change property status: ${error.message}`);
    }
  }

  // 8. STATISTIQUES
  async getPropertyStats() {
    try {
      const [
        total,
        available,
        unavailable,
        rented,
        avgPrice,
        totalArea,
        propertiesByType,
        propertiesByCity,
      ] = await Promise.all([
        prisma.property.count(),
        prisma.property.count({ where: { status: 'AVAILABLE' } }),
        prisma.property.count({ where: { status: 'UNAVAILABLE' } }),
        prisma.property.count({ where: { status: 'RENTED' } }),
        prisma.property.aggregate({
          _avg: { price: true },
        }),
        prisma.property.aggregate({
          _sum: { area: true },
        }),
        prisma.property.groupBy({
          by: ['type'],
          _count: true,
        }),
        prisma.property.groupBy({
          by: ['city'],
          _count: true,
          _avg: { price: true },
        }),
      ]);

      return {
        total,
        available,
        unavailable,
        rented,
        averagePrice: avgPrice._avg.price || 0,
        totalArea: totalArea._sum.area || 0,
        byType: propertiesByType.reduce((acc, curr) => {
          acc[curr.type] = curr._count;
          return acc;
        }, {} as Record<PropertyType, number>),
        byCity: propertiesByCity.map((city) => ({
          city: city.city,
          count: city._count,
          averagePrice: city._avg.price || 0,
        })),
      };
    } catch (error) {
      throw new Error(`Failed to get property statistics: ${error.message}`);
    }
  }

  // 9. MÉTHODE UTILITAIRE : Vérifier l'existence
  private async ensurePropertyExists(id: string): Promise<void> {
    const property = await prisma.property.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!property) {
      throw new Error(`Property with id ${id} not found`);
    }
  }

  // 10. VALIDATION des données
  private validatePropertyData(data: CreatePropertyInput): void {
    const errors: string[] = [];

    if (!data.title || data.title.trim().length === 0) {
      errors.push('Title is required');
    }

    if (!data.price || data.price <= 0) {
      errors.push('Price must be greater than 0');
    }

    if (!data.city || data.city.trim().length === 0) {
      errors.push('City is required');
    }

    if (!data.address || data.address.trim().length === 0) {
      errors.push('Address is required');
    }

    if (!data.type) {
      errors.push('Property type is required');
    }

    if (data.bedrooms !== undefined && data.bedrooms < 0) {
      errors.push('Bedrooms cannot be negative');
    }

    if (data.bathrooms !== undefined && data.bathrooms < 0) {
      errors.push('Bathrooms cannot be negative');
    }

    if (data.area !== undefined && data.area <= 0) {
      errors.push('Area must be greater than 0');
    }

    if (errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(', ')}`);
    }
  }

  // 11. MÉTHODES SPÉCIFIQUES supplémentaires
  async getPropertiesByCity(city: string) {
    return this.getAllProperties({ city });
  }

  async getAvailableProperties() {
    return this.getAllProperties({ status: 'AVAILABLE' });
  }

  async getPropertiesByType(type: PropertyType) {
    return this.getAllProperties({ type });
  }
}