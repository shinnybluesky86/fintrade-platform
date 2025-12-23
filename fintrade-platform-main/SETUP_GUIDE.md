# 🚀 FinTrade Platform - Quick Setup Guide

## 📋 **Step 1: Rename Environment File**
```bash
# Rename the production environment file
mv env-production.txt .env
```

## 🔑 **Step 2: Update Required Values**

### **CRITICAL - Must Update These:**

#### **1. Database Connection:**
```env
MONGODB_URI=add_yours
```

#### **2. API Keys (Get from respective services):**
```env
TWELVE_KEY=your_actual_twelve_data_key
POLYGON_KEY=your_actual_polygon_key  
FMP_KEY=your_actual_fmp_key
```

#### **3. Google OAuth (Get from Google Console):**
```env
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

#### **4. Payment Keys (Get from Stripe/PayPal):**
```env
STRIPE_SECRET_KEY=sk_live_your_stripe_key
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_client_secret
```

#### **5. Email Settings:**
```env
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_specific_password
```

## 🛡️ **Step 3: Security Checklist**

### **✅ Already Secured:**
- ✅ **JWT Secrets**: 32+ character secure secrets
- ✅ **Database Encryption**: Encryption key set
- ✅ **Rate Limiting**: Configured for all endpoints
- ✅ **CORS**: Restricted to your domains
- ✅ **File Upload**: Restricted to safe file types
- ✅ **Security Headers**: Helmet.js enabled

### **🔧 Need to Configure:**
- 🔧 **MongoDB Atlas**: Create cluster and get connection string
- 🔧 **API Keys**: Get from Twelve Data, Polygon, FMP
- 🔧 **OAuth**: Setup Google OAuth app
- 🔧 **Payments**: Setup Stripe/PayPal accounts
- 🔧 **Email**: Setup SMTP credentials

## 🚀 **Step 4: Deploy to Production**

### **Option A: Railway (Recommended)**
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Deploy all services
./deploy.sh
```

### **Option B: Manual Deployment**
```bash
# Deploy Frontend
cd fintrade-platform-main
railway init --name fintrade-frontend
railway up

# Deploy Backend
cd backend
railway init --name fintrade-backend
railway up

# Deploy Admin
cd ../backend-admin
railway init --name fintrade-admin
railway up

# Deploy Proxy
cd ../backend/src/routes
railway init --name fintrade-proxy
railway up
```

## 🔗 **Step 5: Get API Keys**

### **Twelve Data API:**
1. Go to: https://twelvedata.com/
2. Sign up for free account
3. Get API key from dashboard
4. Update `TWELVE_KEY` in .env

### **Polygon.io API:**
1. Go to: https://polygon.io/
2. Sign up for free account
3. Get API key from dashboard
4. Update `POLYGON_KEY` in .env

### **Financial Modeling Prep:**
1. Go to: https://financialmodelingprep.com/
2. Sign up for free account
3. Get API key from dashboard
4. Update `FMP_KEY` in .env

## 📧 **Step 6: Setup Email**

### **Gmail SMTP:**
1. Enable 2FA on Gmail account
2. Generate App Password
3. Update `SMTP_USER` and `SMTP_PASS` in .env

## 🔐 **Step 7: Setup OAuth**

### **Google OAuth:**
1. Go to: https://console.developers.google.com/
2. Create new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Update `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`

## 💳 **Step 8: Setup Payments**

### **Stripe:**
1. Go to: https://stripe.com/
2. Create account
3. Get API keys from dashboard
4. Update `STRIPE_SECRET_KEY` in .env

### **PayPal:**
1. Go to: https://developer.paypal.com/
2. Create app
3. Get client ID and secret
4. Update PayPal credentials in .env

## 🎯 **Step 9: Test Deployment**

### **Test Endpoints:**
```bash
# Test API Proxy
curl https://fintrade-proxy.railway.app/api/proxy/test

# Test Backend
curl https://fintrade-backend.railway.app/api/health

# Test Admin
curl https://fintrade-admin.railway.app/api/admin/status
```

## 🎉 **Step 10: Go Live!**

Your FinTrade platform will be live at:
- **Frontend**: https://fintrade.vercel.app
- **Backend**: https://fintrade-backend.railway.app
- **Admin**: https://fintrade-admin.railway.app
- **Proxy**: https://fintrade-proxy.railway.app

## 🆘 **Need Help?**

If you need help with any step:
1. Check the `PRODUCTION_DEPLOYMENT.md` file
2. Run `./deploy.sh` for automated deployment
3. Check Railway logs for any errors

---

**🚀 Your FinTrade platform is ready for production deployment!**
