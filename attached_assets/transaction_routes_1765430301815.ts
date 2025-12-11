// backend/src/routes/transaction.routes.ts
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import * as escrowService from '../services/escrow.service';
import { uploadToS3 } from '../utils/fileUpload';
import multer from 'multer';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /api/transactions/initiate
 * Initier une transaction en séquestre
 */
router.post('/initiate', authMiddleware, async (req, res, next) => {
  try {
    const { listingId } = req.body;
    const buyerId = req.user!.id; // Injecté par authMiddleware

    const result = await escrowService.createEscrowTransaction({
      listingId,
      buyerId,
    });

    res.status(201).json({
      success: true,
      data: {
        transaction: result.transaction,
        clientSecret: result.clientSecret, // Pour Stripe Elements
      },
    });
  } catch (error: any) {
    next(error);
  }
});

/**
 * GET /api/transactions/:id
 * Récupérer les détails d'une transaction
 */
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        listing: true,
        buyer: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        seller: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction introuvable',
      });
    }

    // Vérifier que l'utilisateur est partie prenante
    if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Non autorisé',
      });
    }

    res.json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/transactions/:id/submit-proof
 * Le vendeur soumet la preuve de transfert de nom
 */
router.post(
  '/:id/submit-proof',
  authMiddleware,
  upload.array('proofDocs', 5), // Max 5 fichiers
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { notes } = req.body;
      const sellerId = req.user!.id;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Au moins un fichier de preuve est requis',
        });
      }

      // Upload des fichiers vers S3
      const uploadPromises = files.map((file) =>
        uploadToS3({
          file: file.buffer,
          fileName: `transfer-proofs/${id}/${Date.now()}-${file.originalname}`,
          contentType: file.mimetype,
        })
      );

      const uploadedUrls = await Promise.all(uploadPromises);

      // Enregistrer la preuve
      await escrowService.submitTransferProof(
        id,
        sellerId,
        uploadedUrls,
        notes
      );

      res.json({
        success: true,
        message: 'Preuve de transfert soumise avec succès',
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/transactions/:id/confirm-transfer
 * L'acheteur confirme la réception du transfert
 */
router.post('/:id/confirm-transfer', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const buyerId = req.user!.id;

    await escrowService.confirmTransferByBuyer(id, buyerId);

    res.json({
      success: true,
      message: 'Transfert confirmé, fonds libérés au vendeur',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/transactions/:id/dispute
 * Ouvrir un litige
 */
router.post('/:id/dispute', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user!.id;

    if (!reason || reason.length < 20) {
      return res.status(400).json({
        success: false,
        error: 'Veuillez fournir une raison détaillée (min 20 caractères)',
      });
    }

    await escrowService.openDispute(id, userId, reason);

    res.json({
      success: true,
      message: 'Litige ouvert, notre équipe va examiner votre demande',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/transactions/my-purchases
 * Liste des achats de l'utilisateur
 */
router.get('/my/purchases', authMiddleware, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const transactions = await prisma.transaction.findMany({
      where: { buyerId: userId },
      include: {
        listing: true,
        seller: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/transactions/my-sales
 * Liste des ventes de l'utilisateur
 */
router.get('/my/sales', authMiddleware, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const transactions = await prisma.transaction.findMany({
      where: { sellerId: userId },
      include: {
        listing: true,
        buyer: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
});

export default router;