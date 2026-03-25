import { Request, Response } from 'express';
import vendorService from '../services/vendorService';
import { VendorType } from '@prisma/client';

interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export class VendorController {
  async getAllVendors(req: Request, res: Response) {
    try {
      const {
        lat,
        lng,
        radius,
        vendorType,
        isOpen,
        search,
        page,
        limit,
      } = req.query;

      const vendors = await vendorService.getAllVendors({
        lat: lat ? parseFloat(lat as string) : undefined,
        lng: lng ? parseFloat(lng as string) : undefined,
        radius: radius ? parseFloat(radius as string) : undefined,
        vendorType: vendorType as VendorType,
        isOpen: isOpen ? isOpen === 'true' : undefined,
        search: search as string,
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
      });

      res.json({
        success: true,
        data: vendors,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la récupération des vendeurs',
      });
    }
  }

  async getVendorById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const vendor = await vendorService.getVendorById(id);

      res.json({
        success: true,
        data: vendor,
      });
    } catch (error: any) {
      res.status(404).json({
        success: false,
        message: error.message || 'Vendeur non trouvé',
      });
    }
  }

  async createVendor(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Non autorisé',
        });
      }

      const vendor = await vendorService.createVendor({
        userId: req.user.id,
        ...req.body,
      });

      res.status(201).json({
        success: true,
        message: 'Demande d\'inscription vendeur envoyée avec succès',
        data: vendor,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la création du vendeur',
      });
    }
  }

  async updateVendor(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const vendor = await vendorService.updateVendor(id, req.body);

      res.json({
        success: true,
        message: 'Vendeur mis à jour avec succès',
        data: vendor,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la mise à jour du vendeur',
      });
    }
  }

  async getMyVendor(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Non autorisé',
        });
      }

      const vendor = await vendorService.getVendorByUserId(req.user.id);

      res.json({
        success: true,
        data: vendor,
      });
    } catch (error: any) {
      res.status(404).json({
        success: false,
        message: error.message || 'Vendeur non trouvé',
      });
    }
  }

  async getPendingVendors(req: AuthRequest, res: Response) {
    try {
      // Vérifier que l'utilisateur est admin
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Accès non autorisé',
        });
      }

      const vendors = await vendorService.getVendorsPending();

      res.json({
        success: true,
        data: vendors,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la récupération des vendeurs en attente',
      });
    }
  }

  async approveVendor(req: AuthRequest, res: Response) {
    try {
      // Vérifier que l'utilisateur est admin
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Accès non autorisé',
        });
      }

      const { id } = req.params;
      const vendor = await vendorService.approveVendor(id);

      res.json({
        success: true,
        message: 'Vendeur approuvé avec succès',
        data: vendor,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de l\'approbation du vendeur',
      });
    }
  }
}

export default new VendorController();