import { Request, Response } from 'express';
import authService from '../services/authService';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} from '../utils/ValidationSchemas';

// Définir l'interface locale pour Request avec user
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export class AuthController {
  async register(req: Request, res: Response) {
    try {
      const validatedData = registerSchema.parse(req.body);
      const result = await authService.register(validatedData);

      res.status(201).json({
        success: true,
        message: 'Inscription réussie',
        data: result,
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Données invalides',
          errors: error.errors,
        });
      }

      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de l\'inscription',
      });
    }
  }

  async login(req: Request, res: Response) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const result = await authService.login(validatedData);

      res.json({
        success: true,
        message: 'Connexion réussie',
        data: result,
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Données invalides',
          errors: error.errors,
        });
      }

      res.status(401).json({
        success: false,
        message: error.message || 'Erreur lors de la connexion',
      });
    }
  }

  async getMe(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Non autorisé',
        });
      }

      const user = await authService.getMe(req.user.id);

      res.json({
        success: true,
        data: user,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la récupération du profil',
      });
    }
  }

  async forgotPassword(req: Request, res: Response) {
    try {
      const validatedData = forgotPasswordSchema.parse(req.body);
      await authService.forgotPassword(validatedData.email);

      res.json({
        success: true,
        message: 'Si l\'email existe, un lien de réinitialisation vous a été envoyé',
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Données invalides',
          errors: error.errors,
        });
      }

      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la demande de réinitialisation',
      });
    }
  }

  async resetPassword(req: Request, res: Response) {
    try {
      const validatedData = resetPasswordSchema.parse(req.body);
      await authService.resetPassword(validatedData.token, validatedData.password);

      res.json({
        success: true,
        message: 'Mot de passe réinitialisé avec succès',
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Données invalides',
          errors: error.errors,
        });
      }

      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la réinitialisation du mot de passe',
      });
    }
  }

  async changePassword(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Non autorisé',
        });
      }

      const validatedData = changePasswordSchema.parse(req.body);
      await authService.changePassword(
        req.user.id,
        validatedData.currentPassword,
        validatedData.newPassword
      );

      res.json({
        success: true,
        message: 'Mot de passe modifié avec succès',
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Données invalides',
          errors: error.errors,
        });
      }

      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors du changement de mot de passe',
      });
    }
  }

  async updateProfile(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Non autorisé',
        });
      }

      const validatedData = updateProfileSchema.parse(req.body);
      const user = await authService.updateProfile(req.user.id, validatedData);

      res.json({
        success: true,
        message: 'Profil mis à jour avec succès',
        data: user,
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Données invalides',
          errors: error.errors,
        });
      }

      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la mise à jour du profil',
      });
    }
  }

  async logout(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Non autorisé',
        });
      }

      await authService.logout(req.user.id);

      res.json({
        success: true,
        message: 'Déconnexion réussie',
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la déconnexion',
      });
    }
  }
}

export default new AuthController();