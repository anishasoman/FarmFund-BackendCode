const express = require('express')
const userController = require('../controllers/userController')
const proposalController = require('../controllers/proposalController')
const jwtMiddleware = require('../middleware/jwtMiddleware')
const route = express.Router()
const multerConfig = require('../middleware/multerMiddleware')
const adminMiddleware = require('../middleware/adminMiddleware')
const reviewController = require("../controllers/reviewController");

route.post('/api/register',userController.userRegister)
route.post('/api/login',userController.userLogin)
route.post('/api/googlelogin',userController.googleLogin);
route.get('/api/getUser',jwtMiddleware,userController.getUser);
route.put('/api/update-user', jwtMiddleware, multerConfig.single('profile'), userController.updateUser);

//admin side get admindetails
route.get('/api/getAdmin',adminMiddleware,userController.getAdmin);
//admin update profiledetails
route.put('/api/update-admin',adminMiddleware,multerConfig.single('profile'),userController.updateUser);
//admin side get users
route.get('/api/getUsers',adminMiddleware,userController.getUsers);
route.put("/api/updateFarmer",adminMiddleware,userController.updateFarmer);

route.post("/api/createproposal", jwtMiddleware,multerConfig.fields([{ name: "bgimage", maxCount: 1 },{ name: "image", maxCount: 1 },]),proposalController.createProposal);

route.get("/api/latest", proposalController.getLatestProposals);
route.get("/api/farmer/my-proposals", jwtMiddleware, proposalController.getProposalsByFarmer);
route.put("/api/proposals/last-date",jwtMiddleware,proposalController.updateProposalLastDate);

route.get("/api/activeproposal", proposalController.getActiveProposals);
route.get("/api/proposals/:id",jwtMiddleware ,proposalController.getProposalById);
route.get("/api/all-proposals",adminMiddleware,proposalController.getAllProposals);

route.delete("/api/admin/delete-user/:id",adminMiddleware,proposalController.deleteUserbyId);

// Invest in a proposal
route.post("/api/invest/checkout/:proposalId",jwtMiddleware,proposalController.createInvestmentCheckout);

route.post("/api/invest/verify",jwtMiddleware,proposalController.verifyInvestmentPayment);

route.get("/api/invest/my-investments",jwtMiddleware,proposalController.getMyInvestments);
// Farmer adds update
route.post("/api/addUpdate/:proposalId",jwtMiddleware,multerConfig.array("media", 5),proposalController.addUpdateToProposal);

// Investor adds comment to an update
route.post("/api/comment/:proposalId/:updateId", jwtMiddleware, proposalController.commentOnUpdate);
// Submit a review (authenticated)
route.post("/api/reviews", jwtMiddleware, reviewController.addReview);
// Get all reviews
route.get("/api/reviews", reviewController.getAllReviews);
// Get pdf details
route.get("/api/proposal/:proposalId/details", jwtMiddleware,proposalController.getProposalFullDetails);
module.exports = route


