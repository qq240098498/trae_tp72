import { Router } from 'express';
import * as inventoryCtrl from '../controllers/inventoryController.js';
import * as memberCtrl from '../controllers/memberController.js';
import * as salesCtrl from '../controllers/salesController.js';
import * as fishingCtrl from '../controllers/fishingController.js';
import * as catchCtrl from '../controllers/catchController.js';
import * as dashboardCtrl from '../controllers/dashboardController.js';
import * as recipeCtrl from '../controllers/recipeController.js';

const router = Router();

router.get('/dashboard/stats', dashboardCtrl.getDashboardStats);

router.get('/inventory', inventoryCtrl.getProducts);
router.get('/inventory/:id', inventoryCtrl.getProduct);
router.post('/inventory', inventoryCtrl.createProduct);
router.put('/inventory/:id', inventoryCtrl.updateProduct);
router.delete('/inventory/:id', inventoryCtrl.deleteProduct);
router.post('/stock-in', inventoryCtrl.stockIn);
router.get('/stock-in/records', inventoryCtrl.getStockInRecords);

router.get('/sales', salesCtrl.getSales);
router.post('/sales', salesCtrl.createSale);

router.get('/members', memberCtrl.getMembers);
router.get('/members/:id', memberCtrl.getMember);
router.post('/members', memberCtrl.createMember);
router.post('/members/:id/recharge', memberCtrl.rechargeMember);

router.get('/fishing/sessions', fishingCtrl.getSessions);
router.get('/fishing/prices', fishingCtrl.getPrices);
router.post('/fishing/sessions', fishingCtrl.openSession);
router.post('/fishing/sessions/:id/settle', fishingCtrl.settleSession);
router.put('/fishing/prices', fishingCtrl.updatePrices);

router.get('/catches', catchCtrl.getCatches);
router.get('/config/fish-species', catchCtrl.getFishSpecies);
router.post('/catches', catchCtrl.createCatch);
router.post('/config/fish-species', catchCtrl.addFishSpecies);

router.get('/recipes', recipeCtrl.getRecipes);
router.get('/recipes/:id', recipeCtrl.getRecipe);
router.post('/recipes', recipeCtrl.createRecipe);
router.put('/recipes/:id', recipeCtrl.updateRecipe);
router.delete('/recipes/:id', recipeCtrl.deleteRecipe);
router.post('/recipes/:id/like', recipeCtrl.likeRecipe);
router.post('/recipes/:id/purchase', recipeCtrl.purchaseRecipe);
router.get('/recipe-purchases', recipeCtrl.getPurchases);

export default router;
