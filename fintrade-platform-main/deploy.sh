#!/bin/bash

# FinTrade Platform - Production Deployment Script
# This script deploys your entire FinTrade platform with maximum security

echo "🚀 Starting FinTrade Platform Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Railway CLI is installed
check_railway() {
    if ! command -v railway &> /dev/null; then
        print_error "Railway CLI is not installed. Installing now..."
        npm install -g @railway/cli
        if [ $? -eq 0 ]; then
            print_success "Railway CLI installed successfully"
        else
            print_error "Failed to install Railway CLI"
            exit 1
        fi
    else
        print_success "Railway CLI is already installed"
    fi
}

# Check if user is logged in to Railway
check_railway_login() {
    if ! railway whoami &> /dev/null; then
        print_warning "Not logged in to Railway. Please login..."
        railway login
        if [ $? -eq 0 ]; then
            print_success "Successfully logged in to Railway"
        else
            print_error "Failed to login to Railway"
            exit 1
        fi
    else
        print_success "Already logged in to Railway"
    fi
}

# Deploy Frontend
deploy_frontend() {
    print_status "Deploying Frontend..."
    
    cd fintrade-platform-main
    
    # Initialize Railway project
    railway init --name fintrade-frontend
    
    # Set environment variables
    railway variables set NODE_ENV=production
    railway variables set VITE_API_URL=https://fintrade-backend.railway.app
    railway variables set VITE_ADMIN_URL=https://fintrade-admin.railway.app
    
    # Deploy
    railway up
    
    if [ $? -eq 0 ]; then
        print_success "Frontend deployed successfully"
        FRONTEND_URL=$(railway domain)
        print_success "Frontend URL: $FRONTEND_URL"
    else
        print_error "Frontend deployment failed"
        exit 1
    fi
    
    cd ..
}

# Deploy Main Backend
deploy_backend() {
    print_status "Deploying Main Backend..."
    
    cd fintrade-platform-main/backend
    
    # Initialize Railway project
    railway init --name fintrade-backend
    
    # Set environment variables
    railway variables set NODE_ENV=production
    railway variables set PORT=5000
    railway variables set MONGODB_URI=$MONGODB_URI
    railway variables set JWT_SECRET=$JWT_SECRET
    railway variables set TWELVE_KEY=$TWELVE_KEY
    railway variables set POLYGON_KEY=$POLYGON_KEY
    railway variables set FMP_KEY=$FMP_KEY
    railway variables set CORS_ORIGIN=$CORS_ORIGIN
    
    # Deploy
    railway up
    
    if [ $? -eq 0 ]; then
        print_success "Backend deployed successfully"
        BACKEND_URL=$(railway domain)
        print_success "Backend URL: $BACKEND_URL"
    else
        print_error "Backend deployment failed"
        exit 1
    fi
    
    cd ../..
}

# Deploy Admin Backend
deploy_admin() {
    print_status "Deploying Admin Backend..."
    
    cd fintrade-platform-main/backend-admin
    
    # Initialize Railway project
    railway init --name fintrade-admin
    
    # Set environment variables
    railway variables set NODE_ENV=production
    railway variables set PORT=5001
    railway variables set MONGODB_URI=$MONGODB_URI
    railway variables set ADMIN_JWT_SECRET=$ADMIN_JWT_SECRET
    railway variables set ADMIN_RATE_LIMIT=1000
    
    # Deploy
    railway up
    
    if [ $? -eq 0 ]; then
        print_success "Admin Backend deployed successfully"
        ADMIN_URL=$(railway domain)
        print_success "Admin URL: $ADMIN_URL"
    else
        print_error "Admin Backend deployment failed"
        exit 1
    fi
    
    cd ../..
}

# Deploy API Proxy
deploy_proxy() {
    print_status "Deploying API Proxy..."
    
    cd fintrade-platform-main/backend/src/routes
    
    # Initialize Railway project
    railway init --name fintrade-proxy
    
    # Set environment variables
    railway variables set NODE_ENV=production
    railway variables set PORT=5002
    railway variables set PROXY_RATE_LIMIT=100
    railway variables set PROXY_CACHE_TTL=5000
    railway variables set TWELVE_KEY=$TWELVE_KEY
    railway variables set POLYGON_KEY=$POLYGON_KEY
    railway variables set FMP_KEY=$FMP_KEY
    
    # Deploy
    railway up
    
    if [ $? -eq 0 ]; then
        print_success "API Proxy deployed successfully"
        PROXY_URL=$(railway domain)
        print_success "Proxy URL: $PROXY_URL"
    else
        print_error "API Proxy deployment failed"
        exit 1
    fi
    
    cd ../../..
}

# Setup custom domains
setup_domains() {
    print_status "Setting up custom domains..."
    
    # Frontend domain
    cd fintrade-platform-main
    railway domain add $FRONTEND_DOMAIN
    print_success "Frontend domain: $FRONTEND_DOMAIN"
    cd ..
    
    # Backend domain
    cd fintrade-platform-main/backend
    railway domain add $BACKEND_DOMAIN
    print_success "Backend domain: $BACKEND_DOMAIN"
    cd ../..
    
    # Admin domain
    cd fintrade-platform-main/backend-admin
    railway domain add $ADMIN_DOMAIN
    print_success "Admin domain: $ADMIN_DOMAIN"
    cd ../..
    
    # Proxy domain
    cd fintrade-platform-main/backend/src/routes
    railway domain add $PROXY_DOMAIN
    print_success "Proxy domain: $PROXY_DOMAIN"
    cd ../../..
}

# Main deployment function
main() {
    print_status "FinTrade Platform Deployment Started"
    print_status "====================================="
    
    # Check prerequisites
    check_railway
    check_railway_login
    
    # Get environment variables
    print_warning "Please ensure you have set the following environment variables:"
    echo "- MONGODB_URI"
    echo "- JWT_SECRET"
    echo "- TWELVE_KEY"
    echo "- POLYGON_KEY"
    echo "- FMP_KEY"
    echo "- CORS_ORIGIN"
    echo "- ADMIN_JWT_SECRET"
    echo "- FRONTEND_DOMAIN"
    echo "- BACKEND_DOMAIN"
    echo "- ADMIN_DOMAIN"
    echo "- PROXY_DOMAIN"
    
    read -p "Press Enter to continue with deployment..."
    
    # Deploy services
    deploy_frontend
    deploy_backend
    deploy_admin
    deploy_proxy
    
    # Setup domains
    setup_domains
    
    print_success "🎉 FinTrade Platform Deployment Complete!"
    print_success "=========================================="
    print_success "Frontend: $FRONTEND_URL"
    print_success "Backend: $BACKEND_URL"
    print_success "Admin: $ADMIN_URL"
    print_success "Proxy: $PROXY_URL"
    print_success "=========================================="
    
    print_warning "Next Steps:"
    echo "1. Update DNS records to point to Railway domains"
    echo "2. Configure SSL certificates"
    echo "3. Test all endpoints"
    echo "4. Set up monitoring"
    echo "5. Configure backups"
}

# Run main function
main
