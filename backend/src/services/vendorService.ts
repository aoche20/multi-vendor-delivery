import { PrismaClient, VendorType, Prisma } from '@prisma/client';
import { prisma } from '../app';

export class VendorService {
  async getAllVendors(filters: {
    lat?: number;
    lng?: number;
    radius?: number;
    vendorType?: VendorType;
    isOpen?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.VendorProfileWhereInput = {
      isApproved: true,
    };

    if (filters.vendorType) {
      where.vendorType = filters.vendorType;
    }

    if (filters.search) {
      where.OR = [
        { businessName: { contains: filters.search } },
        { description: { contains: filters.search } },
      ];
    }

    if (filters.isOpen !== undefined) {
      where.isOpen = filters.isOpen;
    }

    const vendors = await prisma.vendorProfile.findMany({
      where,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        addresses: {
          where: { isPrimary: true },
          take: 1,
        },
        products: {
          where: { isAvailable: true },
          take: 4,
        },
      },
      skip,
      take: limit,
      orderBy: {
        rating: 'desc',
      },
    });

    if (filters.lat && filters.lng && filters.radius) {
      const vendorsWithDistance = vendors.filter(vendor => {
        const address = vendor.addresses[0];
        if (!address?.latitude || !address?.longitude) return false;

        const distance = this.calculateDistance(
          filters.lat!,
          filters.lng!,
          address.latitude,
          address.longitude
        );

        return distance <= filters.radius!;
      });

      const total = await prisma.vendorProfile.count({ where });

      return {
        vendors: vendorsWithDistance,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    const total = await prisma.vendorProfile.count({ where });

    return {
      vendors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getVendorById(id: string) {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            avatar: true,
            email: true,
            phone: true,
          },
        },
        addresses: true,
        openingHours: true,
        products: {
          where: { isAvailable: true },
          orderBy: { createdAt: 'desc' },
        },
        reviews: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    if (!vendor) {
      throw new Error('Vendeur non trouvé');
    }

    return vendor;
  }

  // ✅ MÉTHODE AJOUTÉE - Récupérer un vendeur par userId
  async getVendorByUserId(userId: string) {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            avatar: true,
            email: true,
            phone: true,
          },
        },
        addresses: true,
        openingHours: true,
        products: {
          where: { isAvailable: true },
          orderBy: { createdAt: 'desc' },
        },
        reviews: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    if (!vendor) {
      throw new Error('Vendeur non trouvé');
    }

    return vendor;
  }

  async createVendor(data: {
    userId: string;
    businessName: string;
    vendorType: VendorType;
    description?: string;
    logo?: string;
    coverImage?: string;
    deliveryFee?: number;
    minOrderAmount?: number;
    address: {
      street: string;
      city: string;
      state: string;
      country: string;
      postalCode: string;
      latitude?: number;
      longitude?: number;
    };
    openingHours?: Array<{
      dayOfWeek: number;
      openTime: string;
      closeTime: string;
      isClosed?: boolean;
    }>;
  }) {
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    const vendor = await prisma.vendorProfile.create({
      data: {
        userId: data.userId,
        businessName: data.businessName,
        vendorType: data.vendorType,
        description: data.description,
        logo: data.logo,
        coverImage: data.coverImage,
        deliveryFee: data.deliveryFee || 0,
        minOrderAmount: data.minOrderAmount,
        isApproved: false,
        isOpen: true,
      },
    });

    await prisma.vendorAddress.create({
      data: {
        vendorId: vendor.id,
        ...data.address,
        isPrimary: true,
      },
    });

    if (data.openingHours && data.openingHours.length > 0) {
      await prisma.openingHour.createMany({
        data: data.openingHours.map(hour => ({
          vendorId: vendor.id,
          ...hour,
        })),
      });
    } else {
      const defaultHours = [0, 1, 2, 3, 4, 5, 6].map(day => ({
        vendorId: vendor.id,
        dayOfWeek: day,
        openTime: day === 0 ? '12:00' : '09:00',
        closeTime: day === 0 ? '22:00' : '20:00',
        isClosed: false,
      }));
      await prisma.openingHour.createMany({ data: defaultHours });
    }

    return vendor;
  }

  async updateVendor(id: string, data: {
    businessName?: string;
    vendorType?: VendorType;
    description?: string;
    logo?: string;
    coverImage?: string;
    isOpen?: boolean;
    deliveryFee?: number;
    minOrderAmount?: number;
  }) {
    const vendor = await prisma.vendorProfile.update({
      where: { id },
      data,
    });

    return vendor;
  }

  async updateVendorAddress(vendorId: string, addressId: string, data: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
    isPrimary?: boolean;
  }) {
    if (data.isPrimary) {
      await prisma.vendorAddress.updateMany({
        where: { vendorId, id: { not: addressId } },
        data: { isPrimary: false },
      });
    }

    const address = await prisma.vendorAddress.update({
      where: { id: addressId },
      data,
    });

    return address;
  }

  async updateOpeningHours(vendorId: string, hours: Array<{
    dayOfWeek: number;
    openTime: string;
    closeTime: string;
    isClosed?: boolean;
  }>) {
    await prisma.openingHour.deleteMany({
      where: { vendorId },
    });

    const createdHours = await prisma.openingHour.createMany({
      data: hours.map(hour => ({
        vendorId,
        ...hour,
      })),
    });

    return createdHours;
  }

  async approveVendor(id: string) {
    const vendor = await prisma.vendorProfile.update({
      where: { id },
      data: { isApproved: true },
    });

    return vendor;
  }

  async getVendorsPending() {
    const vendors = await prisma.vendorProfile.findMany({
      where: { isApproved: false },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        addresses: true,
      },
    });

    return vendors;
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}

export default new VendorService();