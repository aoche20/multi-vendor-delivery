import { PrismaClient, User, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { generateToken } from '../utils/jwt';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: UserRole;
}

export interface LoginData {
  email: string;
  password: string;
}

export class AuthService {
  async register(data: RegisterData) {
    try {
      // Vérifier si l'utilisateur existe déjà
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new Error('Cet email est déjà utilisé');
      }

      // Hasher le mot de passe
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(data.password, salt);

      // Créer l'utilisateur
      const user = await prisma.user.create({
        data: {
          email: data.email,
          password: hashedPassword,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          role: data.role || UserRole.customer,
          isActive: true,
          isEmailVerified: false,
        },
      });

      // Créer un panier vide pour l'utilisateur
      await prisma.cart.create({
        data: {
          userId: user.id,
        },
      });

      // Si le rôle est vendeur, créer un profil vendeur en attente
      if (data.role === UserRole.vendor) {
        await prisma.vendorProfile.create({
          data: {
            userId: user.id,
            businessName: `${data.firstName} ${data.lastName}`,
            vendorType: 'ecommerce',
            isApproved: false,
          },
        });
      }

      // Si le rôle est livreur, créer un profil livreur
      if (data.role === UserRole.delivery) {
        await prisma.deliveryProfile.create({
          data: {
            userId: user.id,
            vehicleType: 'bike',
            isVerified: false,
          },
        });
      }

      // Générer le token JWT
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      logger.info(`Nouvel utilisateur inscrit: ${user.email} (${user.role})`);

      return {
        user: this.sanitizeUser(user),
        token,
      };
    } catch (error) {
      logger.error('Erreur lors de l\'inscription:', error);
      throw error;
    }
  }

  async login(data: LoginData) {
    try {
      // Trouver l'utilisateur
      const user = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (!user) {
        throw new Error('Email ou mot de passe incorrect');
      }

      // Vérifier si le compte est actif
      if (!user.isActive) {
        throw new Error('Votre compte est désactivé. Contactez l\'administrateur.');
      }

      // Vérifier le mot de passe
      const isPasswordValid = await bcrypt.compare(data.password, user.password);
      if (!isPasswordValid) {
        throw new Error('Email ou mot de passe incorrect');
      }

      // Mettre à jour la date de dernière connexion
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      // Générer le token JWT
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      logger.info(`Utilisateur connecté: ${user.email}`);

      return {
        user: this.sanitizeUser(user),
        token,
      };
    } catch (error) {
      logger.error('Erreur lors de la connexion:', error);
      throw error;
    }
  }

  async getMe(userId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          vendorProfile: true,
          deliveryProfile: true,
        },
      });

      if (!user) {
        throw new Error('Utilisateur non trouvé');
      }

      return this.sanitizeUser(user);
    } catch (error) {
      logger.error('Erreur lors de la récupération du profil:', error);
      throw error;
    }
  }

  async forgotPassword(email: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        // Ne pas révéler que l'email n'existe pas pour des raisons de sécurité
        logger.info(`Tentative de réinitialisation pour email inexistant: ${email}`);
        return;
      }

      // Générer un token de réinitialisation
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetTokenExpires = new Date(Date.now() + 3600000); // 1 heure

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: resetToken,
          resetPasswordExpires: resetTokenExpires,
        },
      });

      // TODO: Envoyer l'email avec le token
      logger.info(`Token de réinitialisation généré pour ${email}: ${resetToken}`);

      return { resetToken };
    } catch (error) {
      logger.error('Erreur lors de la demande de réinitialisation:', error);
      throw error;
    }
  }

  async resetPassword(token: string, newPassword: string) {
    try {
      const user = await prisma.user.findFirst({
        where: {
          resetPasswordToken: token,
          resetPasswordExpires: {
            gt: new Date(),
          },
        },
      });

      if (!user) {
        throw new Error('Token invalide ou expiré');
      }

      // Hasher le nouveau mot de passe
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      // Mettre à jour le mot de passe et supprimer le token
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      });

      logger.info(`Mot de passe réinitialisé pour: ${user.email}`);
    } catch (error) {
      logger.error('Erreur lors de la réinitialisation du mot de passe:', error);
      throw error;
    }
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new Error('Utilisateur non trouvé');
      }

      // Vérifier le mot de passe actuel
      const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isPasswordValid) {
        throw new Error('Mot de passe actuel incorrect');
      }

      // Hasher le nouveau mot de passe
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      // Mettre à jour le mot de passe
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      logger.info(`Mot de passe changé pour: ${user.email}`);
    } catch (error) {
      logger.error('Erreur lors du changement de mot de passe:', error);
      throw error;
    }
  }

  async updateProfile(userId: string, data: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    avatar?: string;
  }) {
    try {
      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          avatar: data.avatar,
        },
      });

      logger.info(`Profil mis à jour pour: ${user.email}`);
      return this.sanitizeUser(user);
    } catch (error) {
      logger.error('Erreur lors de la mise à jour du profil:', error);
      throw error;
    }
  }

  async logout(userId: string) {
    try {
      // Logique de déconnexion (invalider le token côté serveur si nécessaire)
      // Pour l'instant, on se contente de logger
      logger.info(`Utilisateur déconnecté: ${userId}`);
    } catch (error) {
      logger.error('Erreur lors de la déconnexion:', error);
      throw error;
    }
  }

  private sanitizeUser(user: any) {
    const { password, resetPasswordToken, resetPasswordExpires, ...userWithoutSensitive } = user;
    return userWithoutSensitive;
  }
}

export default new AuthService();