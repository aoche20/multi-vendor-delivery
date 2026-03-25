import { Prisma } from '@prisma/client';
import { prisma } from '../app';

export class ProductService {
  async getAllProducts(filters: {
    vendorId?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    isAvailable?: boolean;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (filters.vendorId) {
      where.vendorId = filters.vendorId;
    }

    if (filters.category) {
      where.category = filters.category;
    }

    // Correction: Gérer les filtres de prix correctement
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.price = {};
      
      if (filters.minPrice !== undefined) {
        where.price.gte = filters.minPrice;
      }
      
      if (filters.maxPrice !== undefined) {
        where.price.lte = filters.maxPrice;
      }
    }

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { description: { contains: filters.search } },
      ];
    }

    if (filters.isAvailable !== undefined) {
      where.isAvailable = filters.isAvailable;
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        vendor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    const total = await prisma.product.count({ where });

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getProductById(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        vendor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
            addresses: true,
          },
        },
      },
    });

    if (!product) {
      throw new Error('Produit non trouvé');
    }

    return product;
  }

  async createProduct(data: {
    vendorId: string;
    name: string;
    description?: string;
    price: number;
    compareAtPrice?: number;
    stock: number;
    images?: string[];
    category?: string;
    tags?: string[];
    attributes?: Record<string, any>;
  }) {
    // Vérifier que le vendeur existe et est approuvé
    const vendor = await prisma.vendorProfile.findUnique({
      where: { id: data.vendorId },
    });

    if (!vendor) {
      throw new Error('Vendeur non trouvé');
    }

    if (!vendor.isApproved) {
      throw new Error('Le vendeur n\'est pas encore approuvé');
    }

    const product = await prisma.product.create({
      data: {
        vendorId: data.vendorId,
        name: data.name,
        description: data.description,
        price: data.price,
        compareAtPrice: data.compareAtPrice,
        stock: data.stock,
        images: JSON.stringify(data.images || []),
        category: data.category,
        tags: JSON.stringify(data.tags || []),
        attributes: JSON.stringify(data.attributes || {}),
        isAvailable: true,
      },
    });

    return product;
  }

  async updateProduct(id: string, data: {
    name?: string;
    description?: string;
    price?: number;
    compareAtPrice?: number;
    stock?: number;
    images?: string[];
    category?: string;
    tags?: string[];
    attributes?: Record<string, any>;
    isAvailable?: boolean;
  }) {
    const product = await prisma.product.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        compareAtPrice: data.compareAtPrice,
        stock: data.stock,
        images: data.images ? JSON.stringify(data.images) : undefined,
        category: data.category,
        tags: data.tags ? JSON.stringify(data.tags) : undefined,
        attributes: data.attributes ? JSON.stringify(data.attributes) : undefined,
        isAvailable: data.isAvailable,
      },
    });

    return product;
  }

  async deleteProduct(id: string) {
    await prisma.product.delete({
      where: { id },
    });

    return { success: true };
  }

  async updateStock(productId: string, quantity: number) {
    const product = await prisma.product.update({
      where: { id: productId },
      data: {
        stock: {
          decrement: quantity,
        },
      },
    });

    return product;
  }

  async getProductsByCategory(category: string) {
    const products = await prisma.product.findMany({
      where: {
        category,
        isAvailable: true,
      },
      include: {
        vendor: {
          select: {
            businessName: true,
            rating: true,
          },
        },
      },
      take: 50,
    });

    return products;
  }

  async getCategories() {
    const products = await prisma.product.findMany({
      where: { isAvailable: true },
      select: { category: true },
      distinct: ['category'],
    });

    return products.map(p => p.category).filter(Boolean);
  }

  async getProductsByVendor(vendorId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const products = await prisma.product.findMany({
      where: {
        vendorId,
        isAvailable: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    const total = await prisma.product.count({
      where: {
        vendorId,
        isAvailable: true,
      },
    });

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

export default new ProductService();