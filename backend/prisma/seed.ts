import { PrismaClient, UserRole, VendorType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  try {
    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 10);

    // 1. Create admin user
    const admin = await prisma.user.upsert({
      where: { email: 'admin@multivendor.com' },
      update: {},
      create: {
        email: 'admin@multivendor.com',
        password: hashedPassword,
        role: UserRole.admin,
        firstName: 'Admin',
        lastName: 'Super',
        isActive: true,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`✅ Created admin: ${admin.email}`);

    // 2. Create customer user
    const customer = await prisma.user.upsert({
      where: { email: 'customer@example.com' },
      update: {},
      create: {
        email: 'customer@example.com',
        password: hashedPassword,
        role: UserRole.customer,
        firstName: 'Jean',
        lastName: 'Dupont',
        phone: '+33612345678',
        isActive: true,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`✅ Created customer: ${customer.email}`);

    // Create cart for customer
    await prisma.cart.upsert({
      where: { userId: customer.id },
      update: {},
      create: {
        userId: customer.id,
      },
    });
    console.log('✅ Created cart for customer');

    // 3. Create vendor user
    const vendorUser = await prisma.user.upsert({
      where: { email: 'vendor@example.com' },
      update: {},
      create: {
        email: 'vendor@example.com',
        password: hashedPassword,
        role: UserRole.vendor,
        firstName: 'Marie',
        lastName: 'Martin',
        phone: '+33687654321',
        isActive: true,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`✅ Created vendor user: ${vendorUser.email}`);

    // Create vendor profile
    const vendor = await prisma.vendorProfile.upsert({
      where: { userId: vendorUser.id },
      update: {},
      create: {
        userId: vendorUser.id,
        businessName: 'Super Pizza',
        vendorType: VendorType.restaurant,
        description: 'La meilleure pizza de la ville, préparée avec des ingrédients frais',
        logo: 'https://via.placeholder.com/150',
        coverImage: 'https://via.placeholder.com/1200x400',
        isApproved: true,
        isOpen: true,
        commissionRate: 10.0,
        deliveryFee: 2.5,
        minOrderAmount: 10.0,
        freeDeliveryThreshold: 30.0,
        rating: 4.5,
        totalReviews: 10,
      },
    });
    console.log(`✅ Created vendor profile: ${vendor.businessName}`);

    // Create vendor address
    await prisma.vendorAddress.upsert({
      where: {
        vendorId_isPrimary: {
          vendorId: vendor.id,
          isPrimary: true,
        },
      },
      update: {},
      create: {
        vendorId: vendor.id,
        street: '123 Rue de la Paix',
        city: 'Paris',
        state: 'Île-de-France',
        country: 'France',
        postalCode: '75001',
        latitude: 48.8566,
        longitude: 2.3522,
        isPrimary: true,
      },
    });
    console.log('✅ Created vendor address');

    // Create opening hours - Version simplifiée sans upsert
    const days = [0, 1, 2, 3, 4, 5, 6];
    
    // Supprimer les anciens horaires s'ils existent
    await prisma.openingHour.deleteMany({
      where: { vendorId: vendor.id },
    });
    
    // Créer les nouveaux horaires
    for (const day of days) {
      await prisma.openingHour.create({
        data: {
          vendorId: vendor.id,
          dayOfWeek: day,
          openTime: day === 0 ? '12:00' : '11:00',
          closeTime: day === 0 ? '22:00' : '23:00',
          isClosed: false,
        },
      });
    }
    console.log('✅ Created opening hours');

    // Create products
    const products = [
      { 
        name: 'Pizza Margherita', 
        price: 12.90, 
        description: 'Sauce tomate, mozzarella fraîche, basilic, huile d\'olive',
      },
      { 
        name: 'Pizza Pepperoni', 
        price: 14.90, 
        description: 'Sauce tomate, mozzarella, pepperoni épicé',
      },
      { 
        name: 'Pizza 4 Fromages', 
        price: 15.90, 
        description: 'Mozzarella, chèvre, roquefort, parmesan, crème fraîche',
      },
      { 
        name: 'Pizza Végétarienne', 
        price: 13.90, 
        description: 'Légumes frais (poivrons, champignons, oignons, olives), sauce tomate, mozzarella',
      },
      { 
        name: 'Pizza Royale', 
        price: 16.90, 
        description: 'Jambon, champignons, olives, artichaut, œuf, sauce tomate, mozzarella',
      },
      { 
        name: 'Coca-Cola 33cl', 
        price: 2.50, 
        description: 'Boisson gazeuse',
      },
      { 
        name: 'Tiramisu', 
        price: 5.90, 
        description: 'Dessert italien au café et mascarpone',
      },
      { 
        name: 'Eau Minérale 50cl', 
        price: 1.50, 
        description: 'Eau plate',
      },
    ];

    for (const product of products) {
      await prisma.product.create({
        data: {
          vendorId: vendor.id,
          name: product.name,
          description: product.description,
          price: product.price,
          stock: 100,
          isAvailable: true,
          images: JSON.stringify(['https://via.placeholder.com/300']),
          category: 'Pizzas',
        },
      });
    }
    console.log(`✅ Created ${products.length} products`);

    // 4. Create delivery user and profile
    const deliveryUser = await prisma.user.upsert({
      where: { email: 'delivery@example.com' },
      update: {},
      create: {
        email: 'delivery@example.com',
        password: hashedPassword,
        role: UserRole.delivery,
        firstName: 'Thomas',
        lastName: 'Durand',
        phone: '+33712345678',
        isActive: true,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`✅ Created delivery user: ${deliveryUser.email}`);

    await prisma.deliveryProfile.upsert({
      where: { userId: deliveryUser.id },
      update: {},
      create: {
        userId: deliveryUser.id,
        vehicleType: 'scooter',
        vehiclePlate: 'AB-123-CD',
        isAvailable: true,
        isVerified: true,
        rating: 4.8,
        totalDeliveries: 0,
      },
    });
    console.log('✅ Created delivery profile');

    // 5. Create second vendor (épicerie)
    const vendorUser2 = await prisma.user.upsert({
      where: { email: 'grocery@example.com' },
      update: {},
      create: {
        email: 'grocery@example.com',
        password: hashedPassword,
        role: UserRole.vendor,
        firstName: 'Pierre',
        lastName: 'Dubois',
        phone: '+33698765432',
        isActive: true,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`✅ Created second vendor user: ${vendorUser2.email}`);

    const vendor2 = await prisma.vendorProfile.upsert({
      where: { userId: vendorUser2.id },
      update: {},
      create: {
        userId: vendorUser2.id,
        businessName: 'Super Marché Bio',
        vendorType: VendorType.grocery,
        description: 'Produits frais et bio, livraison rapide',
        logo: 'https://via.placeholder.com/150',
        isApproved: true,
        isOpen: true,
        commissionRate: 8.0,
        deliveryFee: 3.0,
        minOrderAmount: 15.0,
        rating: 4.7,
        totalReviews: 8,
      },
    });
    console.log(`✅ Created vendor profile: ${vendor2.businessName}`);

    // Create grocery products
    const groceryProducts = [
      { name: 'Pommes Bio', price: 3.90, description: 'Pommes Golden bio - 1kg' },
      { name: 'Bananes Bio', price: 2.90, description: 'Bananes bio - 1kg' },
      { name: 'Lait Demi-Écrémé', price: 1.20, description: 'Lait frais 1L' },
      { name: 'Pain Complet', price: 2.30, description: 'Pain au levain bio' },
    ];

    for (const product of groceryProducts) {
      await prisma.product.create({
        data: {
          vendorId: vendor2.id,
          name: product.name,
          description: product.description,
          price: product.price,
          stock: 200,
          isAvailable: true,
          images: JSON.stringify(['https://via.placeholder.com/300']),
          category: 'Épicerie',
        },
      });
    }
    console.log(`✅ Created ${groceryProducts.length} grocery products`);

    console.log('🎉 Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding error:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });