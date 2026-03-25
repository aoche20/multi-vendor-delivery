import { Request, Response } from 'express';
import productService from '../services/productService';

interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export class ProductController {
  async getAllProducts(req: Request, res: Response) {
    try {
      const {
        vendorId,
        category,
        minPrice,
        maxPrice,
        search,
        isAvailable,
        page,
        limit,
      } = req.query;

      const products = await productService.getAllProducts({
        vendorId: vendorId as string,
        category: category as string,
        minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
        search: search as string,
        isAvailable: isAvailable ? isAvailable === 'true' : undefined,
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
      });

      res.json({
        success: true,
        data: products,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la récupération des produits',
      });
    }
  }

  async getProductById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const product = await productService.getProductById(id);

      res.json({
        success: true,
        data: product,
      });
    } catch (error: any) {
      res.status(404).json({
        success: false,
        message: error.message || 'Produit non trouvé',
      });
    }
  }

  async createProduct(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Non autorisé',
        });
      }

      const product = await productService.createProduct({
        vendorId: req.body.vendorId,
        name: req.body.name,
        description: req.body.description,
        price: req.body.price,
        compareAtPrice: req.body.compareAtPrice,
        stock: req.body.stock,
        images: req.body.images,
        category: req.body.category,
        tags: req.body.tags,
        attributes: req.body.attributes,
      });

      res.status(201).json({
        success: true,
        message: 'Produit créé avec succès',
        data: product,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la création du produit',
      });
    }
  }

  async updateProduct(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const product = await productService.updateProduct(id, req.body);

      res.json({
        success: true,
        message: 'Produit mis à jour avec succès',
        data: product,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la mise à jour du produit',
      });
    }
  }

  async deleteProduct(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      await productService.deleteProduct(id);

      res.json({
        success: true,
        message: 'Produit supprimé avec succès',
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la suppression du produit',
      });
    }
  }

  async getCategories(req: Request, res: Response) {
    try {
      const categories = await productService.getCategories();

      res.json({
        success: true,
        data: categories,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la récupération des catégories',
      });
    }
  }

  async getProductsByVendor(req: Request, res: Response) {
    try {
      const { vendorId } = req.params;
      const { page, limit } = req.query;

      const products = await productService.getAllProducts({
        vendorId,
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
      });

      res.json({
        success: true,
        data: products,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Erreur lors de la récupération des produits',
      });
    }
  }
}

export default new ProductController();