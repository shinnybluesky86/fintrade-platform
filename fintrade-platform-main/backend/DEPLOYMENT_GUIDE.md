# FinTrade API Proxy Service - Deployment Configuration

## 🚀 Quick Deploy Options

### 1. Vercel (Recommended - Easiest)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Your service will be available at:
# https://fintrade-api-proxy.vercel.app
```

### 2. Railway
```bash
# Install Railway CLI
npm i -g @railway/cli

# Login and deploy
railway login
railway deploy

# Your service will be available at:
# https://fintrade-proxy-service.railway.app
```

### 3. Render
```bash
# Connect your GitHub repo to Render
# Set build command: bun install
# Set start command: bun run start
# Set environment variables in Render dashboard

# Your service will be available at:
# https://fintrade-api-proxy.onrender.com
```

## 📋 Environment Variables to Set

```env
# Required for production
PORT=5000
NODE_ENV=production

# API Keys (get these from respective services)
TWELVE_KEY=your_twelve_data_api_key
POLYGON_KEY=your_polygon_api_key
FMP_KEY=your_financial_modeling_prep_key

# Database (if using MongoDB)
MONGODB_URI=your_mongodb_connection_string

# CORS (for production)
CORS_ORIGIN=https://yourdomain.com,https://anotherdomain.com
```

## 🌐 Production URLs

Once deployed, your API proxy service will be available at:

### **Public Endpoints:**
```
GET https://your-service-url/api/proxy/test
GET https://your-service-url/api/proxy/prices?symbols=EURUSD,GBPUSD
GET https://your-service-url/api/proxy/status
GET https://your-service-url/api-proxy-demo.html
```

### **Authenticated Endpoints:**
```
POST https://your-service-url/api/proxy/generate-key
GET https://your-service-url/api/proxy/v1/prices (with X-API-Key header)
```

## 📊 Usage Examples for External Projects

### **JavaScript/Node.js:**
```javascript
// Replace with your deployed URL
const API_BASE_URL = 'https://fintrade-api-proxy.vercel.app';

// Get prices
const response = await fetch(`${API_BASE_URL}/api/proxy/prices?symbols=EURUSD,GBPUSD&format=simple`);
const data = await response.json();
console.log(data.prices);
```

### **Python:**
```python
import requests

API_BASE_URL = 'https://fintrade-api-proxy.vercel.app'

# Get prices
response = requests.get(f'{API_BASE_URL}/api/proxy/prices', params={
    'symbols': 'EURUSD,GBPUSD,BTCUSD',
    'format': 'simple'
})
prices = response.json()['prices']
print(f"EURUSD: {prices['EURUSD']}")
```

### **PHP:**
```php
<?php
$apiBaseUrl = 'https://fintrade-api-proxy.vercel.app';

// Get prices
$response = file_get_contents($apiBaseUrl . '/api/proxy/prices?symbols=EURUSD,GBPUSD&format=simple');
$data = json_decode($response, true);
echo "EURUSD: " . $data['prices']['EURUSD'];
?>
```

## 🔒 Security Considerations

1. **Rate Limiting**: Already implemented (100 requests/minute per IP)
2. **API Keys**: Generate keys for external projects
3. **CORS**: Configure allowed origins
4. **HTTPS**: All cloud platforms provide SSL automatically

## 📈 Scaling Options

### **Free Tiers:**
- Vercel: 100GB bandwidth/month
- Railway: $5 credit/month
- Render: 750 hours/month

### **Paid Plans:**
- Vercel Pro: $20/month
- Railway Pro: $5/month + usage
- Render: $7/month

## 🎯 Recommended Deployment Strategy

1. **Start with Vercel** (easiest, free tier)
2. **Test thoroughly** with the demo interface
3. **Configure API keys** for real market data
4. **Scale up** to paid plans as usage grows
5. **Add custom domain** for professional appearance

## 📞 Support

Once deployed, external projects can:
- Use the demo interface to test endpoints
- Generate API keys for authentication
- Monitor usage via status endpoints
- Get help from the comprehensive documentation

---

**🎉 Your API proxy service is ready for deployment! Choose your preferred platform and start serving unlimited projects!**
